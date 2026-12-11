package com.tradex.auth;

import com.tradex.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
public class GoogleTokenVerifierService {

    private static final String GOOGLE_JWKS_URI = "https://www.googleapis.com/oauth2/v3/certs";
    private static final Set<String> VALID_ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");

    private final String googleClientId;
    private volatile JwtDecoder jwtDecoder;

    public GoogleTokenVerifierService(@Value("${tradex.google.client-id:}") String googleClientId) {
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
    }

    public boolean isConfigured() {
        return !googleClientId.isBlank();
    }

    public String getGoogleClientId() {
        return googleClientId;
    }

    public GoogleUserInfo verifyIdToken(String idToken) {
        if (!isConfigured()) {
            throw new BadRequestException("Google Sign-In is not configured on the server yet.");
        }
        if (idToken == null || idToken.isBlank()) {
            throw new BadRequestException("Google ID token is required.");
        }

        try {
            Jwt jwt = getOrCreateDecoder().decode(idToken);

            Boolean emailVerified = jwt.getClaim("email_verified");
            if (!Boolean.TRUE.equals(emailVerified)) {
                throw new BadRequestException("Your Google account email is not verified.");
            }

            String sub = jwt.getSubject();
            String email = jwt.getClaimAsString("email");
            String name = jwt.getClaimAsString("name");

            if (sub == null || sub.isBlank() || email == null || email.isBlank()) {
                throw new BadRequestException("Google token does not contain required account details.");
            }

            String normalizedEmail = email.toLowerCase().trim();
            String resolvedName = (name != null && !name.isBlank())
                    ? name.trim()
                    : normalizedEmail.substring(0, normalizedEmail.indexOf('@'));

            return new GoogleUserInfo(sub, normalizedEmail, resolvedName);
        } catch (JwtException ex) {
            throw new BadRequestException("Invalid or expired Google Sign-In token.");
        }
    }

    private JwtDecoder getOrCreateDecoder() {
        if (jwtDecoder == null) {
            synchronized (this) {
                if (jwtDecoder == null) {
                    NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(GOOGLE_JWKS_URI).build();
                    OAuth2TokenValidator<Jwt> validator = new DelegatingOAuth2TokenValidator<>(
                            new JwtTimestampValidator(),
                            this::validateIssuerAndAudience
                    );
                    decoder.setJwtValidator(validator);
                    this.jwtDecoder = decoder;
                }
            }
        }
        return jwtDecoder;
    }

    // Allows injecting a custom JwtDecoder in tests
    void setJwtDecoderForTest(JwtDecoder jwtDecoder) {
        this.jwtDecoder = jwtDecoder;
    }

    private OAuth2TokenValidatorResult validateIssuerAndAudience(Jwt jwt) {
        String issuer = jwt.getIssuer() != null ? jwt.getIssuer().toString() : "";
        if (!VALID_ISSUERS.contains(issuer)) {
            return OAuth2TokenValidatorResult.failure(
                    new OAuth2Error("invalid_token", "Invalid Google token issuer", null)
            );
        }
        List<String> audiences = jwt.getAudience();
        if (audiences == null || !audiences.contains(googleClientId)) {
            return OAuth2TokenValidatorResult.failure(
                    new OAuth2Error("invalid_token", "Google token audience mismatch", null)
            );
        }
        return OAuth2TokenValidatorResult.success();
    }

    public record GoogleUserInfo(String sub, String email, String fullName) {
    }
}
