package com.tradex.auth;

import com.tradex.exception.BadRequestException;
import com.tradex.exception.EmailNotVerifiedException;
import com.tradex.security.JwtService;
import com.tradex.user.AuthProvider;
import com.tradex.user.Role;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import com.tradex.wallet.WalletService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private EmailVerificationOtpRepository otpRepository;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private WalletService walletService;
    @Mock
    private GoogleTokenVerifierService googleTokenVerifierService;
    @Mock
    private RecaptchaService recaptchaService;
    @Mock
    private ObjectProvider<JavaMailSender> mailSenderProvider;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private EmailService emailService;
    private OtpService otpService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtService = new JwtService(
                "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970",
                900000L,
                604800000L
        );
        emailService = new EmailService(mailSenderProvider, false, "no-reply@tradex.local", "");
        otpService = new OtpService(otpRepository, passwordEncoder, emailService, 10, 60, 5);
        authService = new AuthService(
                userRepository,
                passwordEncoder,
                jwtService,
                authenticationManager,
                walletService,
                otpService,
                googleTokenVerifierService,
                recaptchaService,
                true,
                60L
        );
    }

    @Test
    void registerCreatesUnverifiedUserSendsOtpWithoutIssuingJwt() {
        when(userRepository.findByEmail("student@tradex.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });
        when(otpRepository.findByUserAndUsedFalse(any(User.class))).thenReturn(Collections.emptyList());

        RegisterRequest request = RegisterRequest.builder()
                .email("  Student@TradeX.com ")
                .password("secret123")
                .fullName("Tarun Sharma")
                .recaptchaToken("tok")
                .build();

        AuthResponse response = authService.register(request);

        assertTrue(response.isVerificationRequired());
        assertFalse(response.isEmailVerified());
        assertNull(response.getAccessToken());
        assertNull(response.getRefreshToken());
        assertEquals("student@tradex.com", response.getEmail());

        verify(recaptchaService).verify("tok", "register");
        verify(walletService).getOrCreateWalletForUser(any(User.class));
        verify(otpRepository).save(any(EmailVerificationOtp.class));
    }

    @Test
    void loginRejectsUnverifiedEmail() {
        User unverified = User.builder()
                .id(1L)
                .email("student@tradex.com")
                .password(passwordEncoder.encode("secret123"))
                .fullName("Tarun")
                .role(Role.ROLE_USER)
                .authProvider(AuthProvider.LOCAL)
                .emailVerified(false)
                .enabled(true)
                .build();

        when(userRepository.findByEmail("student@tradex.com")).thenReturn(Optional.of(unverified));

        LoginRequest request = LoginRequest.builder()
                .email("student@tradex.com")
                .password("secret123")
                .build();

        assertThrows(EmailNotVerifiedException.class, () -> authService.login(request));
    }

    @Test
    void verifyEmailOtpMarksUserVerifiedAndIssuesTokens() {
        User user = User.builder()
                .id(2L)
                .email("student@tradex.com")
                .password(passwordEncoder.encode("secret123"))
                .fullName("Tarun")
                .role(Role.ROLE_USER)
                .authProvider(AuthProvider.LOCAL)
                .emailVerified(false)
                .enabled(true)
                .build();

        EmailVerificationOtp otpRecord = EmailVerificationOtp.builder()
                .id(10L)
                .user(user)
                .otpHash(passwordEncoder.encode("654321"))
                .expiresAt(LocalDateTime.now().plusMinutes(5))
                .attempts(0)
                .used(false)
                .createdAt(LocalDateTime.now())
                .build();

        when(userRepository.findByEmail("student@tradex.com")).thenReturn(Optional.of(user));
        when(otpRepository.findTopByUserAndUsedFalseOrderByCreatedAtDesc(user)).thenReturn(Optional.of(otpRecord));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        AuthResponse response = authService.verifyEmailOtp(
                VerifyOtpRequest.builder().email("student@tradex.com").otp("654321").build()
        );

        assertTrue(response.isEmailVerified());
        assertFalse(response.isVerificationRequired());
        assertNotNull(response.getAccessToken());
        assertNotNull(response.getRefreshToken());
        assertTrue(otpRecord.isUsed());
    }

    @Test
    void verifyEmailOtpIncrementsAttemptsAndLocksAfterMaxFailures() {
        User user = User.builder()
                .id(3L)
                .email("student@tradex.com")
                .fullName("Tarun")
                .role(Role.ROLE_USER)
                .emailVerified(false)
                .enabled(true)
                .build();

        EmailVerificationOtp otpRecord = EmailVerificationOtp.builder()
                .id(11L)
                .user(user)
                .otpHash(passwordEncoder.encode("111111"))
                .expiresAt(LocalDateTime.now().plusMinutes(5))
                .attempts(4)
                .used(false)
                .createdAt(LocalDateTime.now())
                .build();

        when(userRepository.findByEmail("student@tradex.com")).thenReturn(Optional.of(user));
        when(otpRepository.findTopByUserAndUsedFalseOrderByCreatedAtDesc(user)).thenReturn(Optional.of(otpRecord));

        assertThrows(BadRequestException.class, () ->
                authService.verifyEmailOtp(VerifyOtpRequest.builder().email("student@tradex.com").otp("999999").build())
        );

        assertEquals(5, otpRecord.getAttempts());
        assertTrue(otpRecord.isUsed());
    }

    @Test
    void resendVerificationOtpEnforcesCooldown() {
        User user = User.builder()
                .id(4L)
                .email("student@tradex.com")
                .emailVerified(false)
                .enabled(true)
                .build();

        EmailVerificationOtp recentOtp = EmailVerificationOtp.builder()
                .user(user)
                .createdAt(LocalDateTime.now().minusSeconds(15))
                .build();

        when(userRepository.findByEmail("student@tradex.com")).thenReturn(Optional.of(user));
        when(otpRepository.findTopByUserOrderByCreatedAtDesc(user)).thenReturn(Optional.of(recentOtp));

        assertThrows(BadRequestException.class, () ->
                authService.resendVerificationOtp(ResendOtpRequest.builder().email("student@tradex.com").build())
        );
    }

    @Test
    void googleSignUpCreatesVerifiedUserAndProvisionsWallet() {
        when(googleTokenVerifierService.verifyIdToken("google-id-token"))
                .thenReturn(new GoogleTokenVerifierService.GoogleUserInfo("sub-123", "tarun@gmail.com", "Tarun Google"));
        when(userRepository.findByGoogleId("sub-123")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("tarun@gmail.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(9L);
            return u;
        });

        AuthResponse response = authService.authenticateWithGoogle(
                GoogleAuthRequest.builder().idToken("google-id-token").recaptchaToken("rc").build()
        );

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        User saved = userCaptor.getValue();

        assertEquals(AuthProvider.GOOGLE, saved.getAuthProvider());
        assertEquals("sub-123", saved.getGoogleId());
        assertTrue(saved.isEmailVerified());
        assertNull(saved.getPassword());

        assertTrue(response.isEmailVerified());
        assertEquals("GOOGLE", response.getAuthProvider());
        assertNotNull(response.getAccessToken());
        verify(walletService).getOrCreateWalletForUser(saved);
        verify(recaptchaService).verify("rc", "google_auth");
    }

    @Test
    void googleSignInLinksVerifiedLocalUserToBothProviders() {
        User existingVerifiedLocal = User.builder()
                .id(12L)
                .email("tarun@gmail.com")
                .password(passwordEncoder.encode("secret123"))
                .fullName("Tarun Local")
                .role(Role.ROLE_USER)
                .authProvider(AuthProvider.LOCAL)
                .emailVerified(true)
                .enabled(true)
                .build();

        when(googleTokenVerifierService.verifyIdToken("google-id-token"))
                .thenReturn(new GoogleTokenVerifierService.GoogleUserInfo("sub-999", "tarun@gmail.com", "Tarun Google"));
        when(userRepository.findByGoogleId("sub-999")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("tarun@gmail.com")).thenReturn(Optional.of(existingVerifiedLocal));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        AuthResponse response = authService.authenticateWithGoogle(
                GoogleAuthRequest.builder().idToken("google-id-token").build()
        );

        assertEquals(AuthProvider.BOTH, existingVerifiedLocal.getAuthProvider());
        assertEquals("sub-999", existingVerifiedLocal.getGoogleId());
        assertEquals("BOTH", response.getAuthProvider());
        assertNotNull(response.getAccessToken());
    }
}
