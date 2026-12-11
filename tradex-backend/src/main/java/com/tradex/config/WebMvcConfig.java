package com.tradex.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    private final OrderRateLimitInterceptor orderRateLimitInterceptor;

    public WebMvcConfig(OrderRateLimitInterceptor orderRateLimitInterceptor) {
        this.orderRateLimitInterceptor = orderRateLimitInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(orderRateLimitInterceptor)
                .addPathPatterns("/api/orders/**");
    }
}
