package com.tradex.auth;

import com.tradex.exception.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class RecaptchaServiceTest {

    @Test
    void verifySkipsWhenDisabled() {
        RecaptchaService service = new RecaptchaService(
                RestClient.create(), false, "", "", 0.5, "https://www.google.com/recaptcha/api/siteverify"
        );
        assertDoesNotThrow(() -> service.verify(null, "login"));
    }

    @Test
    void verifyPassesForValidTokenMatchingActionAndGoodScore() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://www.google.com/recaptcha/api/siteverify"))
                .andRespond(withSuccess(
                        "{\"success\":true,\"score\":0.9,\"action\":\"login\",\"hostname\":\"localhost\"}",
                        MediaType.APPLICATION_JSON
                ));

        RecaptchaService service = new RecaptchaService(
                builder.build(), true, "site-key", "secret-key", 0.5, "https://www.google.com/recaptcha/api/siteverify"
        );

        assertDoesNotThrow(() -> service.verify("valid-token", "login"));
        server.verify();
    }

    @Test
    void verifyRejectsActionMismatchOrLowScore() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://www.google.com/recaptcha/api/siteverify"))
                .andRespond(withSuccess(
                        "{\"success\":true,\"score\":0.9,\"action\":\"register\"}",
                        MediaType.APPLICATION_JSON
                ));

        RecaptchaService service = new RecaptchaService(
                builder.build(), true, "site-key", "secret-key", 0.5, "https://www.google.com/recaptcha/api/siteverify"
        );

        assertThrows(BadRequestException.class, () -> service.verify("token", "login"));
        server.verify();
    }

    @Test
    void verifyRejectsMissingTokenWhenEnabled() {
        RecaptchaService service = new RecaptchaService(
                RestClient.create(), true, "site-key", "secret-key", 0.5, "https://www.google.com/recaptcha/api/siteverify"
        );
        assertThrows(BadRequestException.class, () -> service.verify("   ", "login"));
    }
}
