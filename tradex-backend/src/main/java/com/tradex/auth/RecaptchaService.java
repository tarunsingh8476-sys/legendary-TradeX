package com.tradex.auth;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.tradex.exception.BadRequestException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;

@Service
public class RecaptchaService {

    private static final Logger log = LoggerFactory.getLogger(RecaptchaService.class);

    private final RestClient restClient;
    private final boolean enabled;
    private final String siteKey;
    private final String secretKey;
    private final double minScore;
    private final String verifyUrl;

    @Autowired
    public RecaptchaService(
            @Value("${tradex.recaptcha.enabled:false}") boolean enabled,
            @Value("${tradex.recaptcha.site-key:}") String siteKey,
            @Value("${tradex.recaptcha.secret-key:}") String secretKey,
            @Value("${tradex.recaptcha.min-score:0.5}") double minScore,
            @Value("${tradex.recaptcha.verify-url:https://www.google.com/recaptcha/api/siteverify}") String verifyUrl
    ) {
        this(RestClient.create(), enabled, siteKey, secretKey, minScore, verifyUrl);
    }

    RecaptchaService(
            RestClient restClient,
            boolean enabled,
            String siteKey,
            String secretKey,
            double minScore,
            String verifyUrl
    ) {
        this.restClient = restClient;
        this.enabled = enabled;
        this.siteKey = siteKey != null ? siteKey.trim() : "";
        this.secretKey = secretKey != null ? secretKey.trim() : "";
        this.minScore = minScore;
        this.verifyUrl = verifyUrl;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public String getSiteKey() {
        return siteKey;
    }

    public void verify(String recaptchaToken, String expectedAction) {
        if (!enabled) {
            return;
        }

        if (secretKey.isBlank()) {
            log.error("reCAPTCHA is enabled (tradex.recaptcha.enabled=true) but secret-key is blank.");
            throw new BadRequestException("reCAPTCHA verification is enabled but server secret key is missing.");
        }

        if (recaptchaToken == null || recaptchaToken.isBlank()) {
            throw new BadRequestException("reCAPTCHA verification failed: token is missing.");
        }

        MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
        formData.add("secret", secretKey);
        formData.add("response", recaptchaToken);

        RecaptchaVerifyResponse response;
        try {
            response = restClient.post()
                    .uri(verifyUrl)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(formData)
                    .retrieve()
                    .body(RecaptchaVerifyResponse.class);
        } catch (RestClientException ex) {
            log.error("Error calling Google reCAPTCHA siteverify API", ex);
            throw new BadRequestException("Unable to verify reCAPTCHA right now. Please try again.");
        }

        if (response == null || !Boolean.TRUE.equals(response.success())) {
            log.warn("reCAPTCHA rejected token for action '{}'. Error codes: {}",
                    expectedAction, response != null ? response.errorCodes() : "null response");
            throw new BadRequestException("reCAPTCHA verification failed. Please try again.");
        }

        if (expectedAction != null && !expectedAction.equals(response.action())) {
            log.warn("reCAPTCHA action mismatch: expected='{}', actual='{}'", expectedAction, response.action());
            throw new BadRequestException("reCAPTCHA action mismatch. Please refresh the page and try again.");
        }

        if (response.score() == null || response.score() < minScore) {
            log.warn("reCAPTCHA score {} below threshold {} for action '{}'", response.score(), minScore, expectedAction);
            throw new BadRequestException("Suspicious activity detected by reCAPTCHA. Please try again.");
        }
    }

    public record RecaptchaVerifyResponse(
            Boolean success,
            Double score,
            String action,
            String hostname,
            @JsonProperty("error-codes") List<String> errorCodes
    ) {
    }
}
