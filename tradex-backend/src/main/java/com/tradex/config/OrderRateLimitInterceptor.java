package com.tradex.config;

import com.tradex.exception.BadRequestException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class OrderRateLimitInterceptor implements HandlerInterceptor {

    private final RateLimiter rateLimiter;

    public OrderRateLimitInterceptor(RateLimiter rateLimiter) {
        this.rateLimiter = rateLimiter;
    }

    @Override
    public boolean preHandle(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull Object handler
    ) {
        // Only rate limit order placement POST requests
        if ("POST".equalsIgnoreCase(request.getMethod()) && request.getRequestURI().endsWith("/api/orders")) {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String key = (auth != null && auth.getName() != null) ? auth.getName() : request.getRemoteAddr();

            // Allow maximum 10 order placements per 10 seconds per user
            boolean allowed = rateLimiter.allowRequest(key, 10, 10000);
            if (!allowed) {
                throw new BadRequestException("Rate limit exceeded: Maximum 10 orders per 10 seconds. Please wait before placing another order.");
            }
        }
        return true;
    }
}
