package com.tradex.auth;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthConfigResponse {

    private boolean googleEnabled;
    private String googleClientId;
    private boolean recaptchaEnabled;
    private String recaptchaSiteKey;
    private long otpResendCooldownSeconds;
}
