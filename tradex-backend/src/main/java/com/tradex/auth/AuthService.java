package com.tradex.auth;

import com.tradex.exception.BadRequestException;
import com.tradex.exception.EmailNotVerifiedException;
import com.tradex.exception.ResourceNotFoundException;
import com.tradex.security.JwtService;
import com.tradex.user.AuthProvider;
import com.tradex.user.Role;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import com.tradex.wallet.WalletService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final WalletService walletService;
    private final OtpService otpService;
    private final GoogleTokenVerifierService googleTokenVerifierService;
    private final RecaptchaService recaptchaService;
    private final boolean otpRequired;
    private final long otpResendCooldownSeconds;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager,
            WalletService walletService,
            OtpService otpService,
            GoogleTokenVerifierService googleTokenVerifierService,
            RecaptchaService recaptchaService,
            @Value("${tradex.otp.required:false}") boolean otpRequired,
            @Value("${tradex.otp.resend-cooldown-seconds:60}") long otpResendCooldownSeconds
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
        this.walletService = walletService;
        this.otpService = otpService;
        this.googleTokenVerifierService = googleTokenVerifierService;
        this.recaptchaService = recaptchaService;
        this.otpRequired = otpRequired;
        this.otpResendCooldownSeconds = otpResendCooldownSeconds;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        recaptchaService.verify(request.getRecaptchaToken(), "register");

        String normalizedEmail = normalizeEmail(request.getEmail());
        User existingUser = userRepository.findByEmail(normalizedEmail).orElse(null);
        boolean autoVerified = !otpRequired;

        User savedUser;
        if (existingUser != null) {
            if (existingUser.isEmailVerified()) {
                throw new BadRequestException("An account with this email already exists");
            }
            // Allow re-registration to update unverified details
            existingUser.setFullName(request.getFullName().trim());
            existingUser.setPassword(passwordEncoder.encode(request.getPassword()));
            existingUser.setAuthProvider(AuthProvider.LOCAL);
            existingUser.setEmailVerified(autoVerified);
            savedUser = userRepository.save(existingUser);
        } else {
            User user = User.builder()
                    .email(normalizedEmail)
                    .password(passwordEncoder.encode(request.getPassword()))
                    .fullName(request.getFullName().trim())
                    .role(Role.ROLE_USER)
                    .authProvider(AuthProvider.LOCAL)
                    .emailVerified(autoVerified)
                    .enabled(true)
                    .build();
            savedUser = userRepository.save(user);
        }

        // Provision initial virtual wallet with ₹1,00,000 (idempotent if already exists)
        walletService.getOrCreateWalletForUser(savedUser);

        if (!otpRequired) {
            return issueAuthTokens(savedUser);
        }

        // Generate 6-digit OTP and send via SMTP (or dev console fallback)
        otpService.generateAndSendOtp(savedUser, false);

        return buildAuthResponse(savedUser, null, null, true);
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public AuthResponse verifyEmailOtp(VerifyOtpRequest request) {
        recaptchaService.verify(request.getRecaptchaToken(), "verify_otp");

        String normalizedEmail = normalizeEmail(request.getEmail());
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("No account found with email: " + normalizedEmail));

        if (!user.isEnabled()) {
            throw new DisabledException("Your account has been disabled.");
        }
        if (user.isEmailVerified()) {
            throw new BadRequestException("Email is already verified. Please sign in.");
        }

        otpService.verifyOtp(user, request.getOtp().trim());
        user.setEmailVerified(true);
        User verifiedUser = userRepository.save(user);

        return issueAuthTokens(verifiedUser);
    }

    @Transactional
    public void resendVerificationOtp(ResendOtpRequest request) {
        recaptchaService.verify(request.getRecaptchaToken(), "resend_otp");

        String normalizedEmail = normalizeEmail(request.getEmail());
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("No account found with email: " + normalizedEmail));

        if (!user.isEnabled()) {
            throw new DisabledException("Your account has been disabled.");
        }
        if (user.isEmailVerified()) {
            throw new BadRequestException("Email is already verified. Please sign in.");
        }

        otpService.generateAndSendOtp(user, true);
    }

    public AuthResponse login(LoginRequest request) {
        recaptchaService.verify(request.getRecaptchaToken(), "login");

        String normalizedEmail = normalizeEmail(request.getEmail());
        userRepository.findByEmail(normalizedEmail).ifPresent(existing -> {
            if (existing.getPassword() == null || existing.getPassword().isBlank()) {
                throw new BadRequestException("This account uses Google Sign-In. Please click 'Continue with Google'.");
            }
        });

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.getPassword())
        );

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (otpRequired && !user.isEmailVerified()) {
            throw new EmailNotVerifiedException(
                    "Your email is not verified yet. Please enter the 6-digit OTP sent to your email or request a new OTP."
            );
        }

        return issueAuthTokens(user);
    }

    @Transactional
    public AuthResponse authenticateWithGoogle(GoogleAuthRequest request) {
        recaptchaService.verify(request.getRecaptchaToken(), "google_auth");

        GoogleTokenVerifierService.GoogleUserInfo googleUser =
                googleTokenVerifierService.verifyIdToken(request.getIdToken());

        User user = userRepository.findByGoogleId(googleUser.sub())
                .orElseGet(() -> userRepository.findByEmail(googleUser.email()).orElse(null));

        if (user != null) {
            if (!user.isEnabled()) {
                throw new DisabledException("Your account has been disabled.");
            }
            if (user.getGoogleId() == null) {
                if (!user.isEmailVerified()) {
                    // Replace unverified local registration so an unverified password cannot remain active
                    user.setPassword(null);
                    user.setAuthProvider(AuthProvider.GOOGLE);
                } else {
                    user.setAuthProvider(AuthProvider.BOTH);
                }
                user.setGoogleId(googleUser.sub());
                user.setEmailVerified(true);
                if (user.getFullName() == null || user.getFullName().isBlank()) {
                    user.setFullName(googleUser.fullName());
                }
                user = userRepository.save(user);
            } else if (!user.isEmailVerified()) {
                user.setEmailVerified(true);
                user = userRepository.save(user);
            }
        } else {
            User newUser = User.builder()
                    .email(googleUser.email())
                    .fullName(googleUser.fullName())
                    .password(null)
                    .role(Role.ROLE_USER)
                    .authProvider(AuthProvider.GOOGLE)
                    .googleId(googleUser.sub())
                    .emailVerified(true)
                    .enabled(true)
                    .build();
            user = userRepository.save(newUser);
            walletService.getOrCreateWalletForUser(user);
        }

        return issueAuthTokens(user);
    }

    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String email = jwtService.extractEmail(request.getRefreshToken());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (!user.isEnabled()) {
            throw new DisabledException("Your account has been disabled.");
        }
        if (otpRequired && !user.isEmailVerified()) {
            throw new EmailNotVerifiedException("Email is not verified yet.");
        }
        if (!jwtService.isTokenValid(request.getRefreshToken(), user.getEmail())) {
            throw new BadRequestException("Invalid or expired refresh token");
        }

        String newAccessToken = jwtService.generateAccessToken(user);
        return buildAuthResponse(user, newAccessToken, request.getRefreshToken(), false);
    }

    public AuthConfigResponse getPublicAuthConfig() {
        return AuthConfigResponse.builder()
                .googleEnabled(googleTokenVerifierService.isConfigured())
                .googleClientId(googleTokenVerifierService.getGoogleClientId())
                .recaptchaEnabled(recaptchaService.isEnabled())
                .recaptchaSiteKey(recaptchaService.getSiteKey())
                .otpResendCooldownSeconds(otpResendCooldownSeconds)
                .build();
    }

    public UserProfileResponse getCurrentUserProfile() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return UserProfileResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .authProvider(user.getAuthProvider().name())
                .emailVerified(user.isEmailVerified())
                .createdAt(user.getCreatedAt())
                .build();
    }

    private AuthResponse issueAuthTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);
        return buildAuthResponse(user, accessToken, refreshToken, false);
    }

    private AuthResponse buildAuthResponse(
            User user,
            String accessToken,
            String refreshToken,
            boolean verificationRequired
    ) {
        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .userId(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .authProvider(user.getAuthProvider().name())
                .emailVerified(user.isEmailVerified())
                .verificationRequired(verificationRequired)
                .build();
    }

    private String normalizeEmail(String email) {
        return email.toLowerCase().trim();
    }
}
