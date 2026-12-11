package com.tradex.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final boolean mailEnabled;
    private final String fromAddress;
    private final String mailUsername;

    public EmailService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${tradex.mail.enabled:false}") boolean mailEnabled,
            @Value("${tradex.mail.from:no-reply@tradex.local}") String fromAddress,
            @Value("${spring.mail.username:}") String mailUsername
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailEnabled = mailEnabled;
        this.fromAddress = fromAddress;
        this.mailUsername = mailUsername;
    }

    public void sendVerificationOtp(String toEmail, String fullName, String otp, int expiryMinutes) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();

        if (!mailEnabled || mailSender == null || mailUsername == null || mailUsername.isBlank()) {
            log.info("=========================================================");
            log.info("[DEV EMAIL FALLBACK] SMTP not enabled/configured.");
            log.info("To: {} ({})", toEmail, fullName);
            log.info("TradeX Email Verification OTP: {} (valid for {} min)", otp, expiryMinutes);
            log.info("=========================================================");
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress != null && !fromAddress.isBlank() ? fromAddress : mailUsername);
        message.setTo(toEmail);
        message.setSubject("TradeX - Verify Your Email Address");
        message.setText(String.format(
                "Hi %s,%n%n"
                        + "Welcome to TradeX (Paper-Trading Platform)!%n%n"
                        + "Your 6-digit email verification code is: %s%n%n"
                        + "This code will expire in %d minutes. Never share this OTP with anyone.%n%n"
                        + "If you did not create a TradeX account, you can safely ignore this email.%n",
                fullName, otp, expiryMinutes
        ));

        mailSender.send(message);
        log.info("Sent email verification OTP to {}", toEmail);
    }
}
