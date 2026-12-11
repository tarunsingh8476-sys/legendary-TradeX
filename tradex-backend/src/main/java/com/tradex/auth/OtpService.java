package com.tradex.auth;

import com.tradex.exception.BadRequestException;
import com.tradex.user.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class OtpService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final EmailVerificationOtpRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final int expirationMinutes;
    private final long resendCooldownSeconds;
    private final int maxAttempts;

    public OtpService(
            EmailVerificationOtpRepository otpRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService,
            @Value("${tradex.otp.expiration-minutes:10}") int expirationMinutes,
            @Value("${tradex.otp.resend-cooldown-seconds:60}") long resendCooldownSeconds,
            @Value("${tradex.otp.max-attempts:5}") int maxAttempts
    ) {
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.expirationMinutes = expirationMinutes;
        this.resendCooldownSeconds = resendCooldownSeconds;
        this.maxAttempts = maxAttempts;
    }

    @Transactional
    public void generateAndSendOtp(User user, boolean enforceCooldown) {
        if (enforceCooldown) {
            otpRepository.findTopByUserOrderByCreatedAtDesc(user).ifPresent(lastOtp -> {
                long secondsElapsed = Duration.between(lastOtp.getCreatedAt(), LocalDateTime.now()).getSeconds();
                if (secondsElapsed < resendCooldownSeconds) {
                    long waitSeconds = resendCooldownSeconds - secondsElapsed;
                    throw new BadRequestException("Please wait " + waitSeconds + " seconds before requesting another OTP.");
                }
            });
        }

        // Invalidate any previous unused OTPs for this user so only the latest OTP works
        List<EmailVerificationOtp> activeOtps = otpRepository.findByUserAndUsedFalse(user);
        for (EmailVerificationOtp existing : activeOtps) {
            existing.setUsed(true);
        }
        otpRepository.saveAll(activeOtps);

        String rawOtp = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));

        EmailVerificationOtp otpEntity = EmailVerificationOtp.builder()
                .user(user)
                .otpHash(passwordEncoder.encode(rawOtp))
                .expiresAt(LocalDateTime.now().plusMinutes(expirationMinutes))
                .attempts(0)
                .used(false)
                .build();

        otpRepository.save(otpEntity);
        emailService.sendVerificationOtp(user.getEmail(), user.getFullName(), rawOtp, expirationMinutes);
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public void verifyOtp(User user, String rawOtp) {
        EmailVerificationOtp otpEntity = otpRepository.findTopByUserAndUsedFalseOrderByCreatedAtDesc(user)
                .orElseThrow(() -> new BadRequestException("No active verification OTP found. Please request a new OTP."));

        if (otpEntity.getExpiresAt().isBefore(LocalDateTime.now())) {
            otpEntity.setUsed(true);
            otpRepository.save(otpEntity);
            throw new BadRequestException("OTP has expired. Please request a new OTP.");
        }

        if (otpEntity.getAttempts() >= maxAttempts) {
            otpEntity.setUsed(true);
            otpRepository.save(otpEntity);
            throw new BadRequestException("Maximum OTP verification attempts exceeded. Please request a new OTP.");
        }

        if (!passwordEncoder.matches(rawOtp, otpEntity.getOtpHash())) {
            otpEntity.setAttempts(otpEntity.getAttempts() + 1);
            if (otpEntity.getAttempts() >= maxAttempts) {
                otpEntity.setUsed(true);
            }
            otpRepository.save(otpEntity);
            int remaining = Math.max(0, maxAttempts - otpEntity.getAttempts());
            throw new BadRequestException("Invalid OTP. " + remaining + " attempt(s) remaining.");
        }

        otpEntity.setUsed(true);
        otpRepository.save(otpEntity);
    }
}
