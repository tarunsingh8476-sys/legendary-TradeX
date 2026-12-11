package com.tradex.config;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Thread-safe In-Memory Token Bucket / Window Rate Limiter.
 * Limits users to a maximum number of requests per window (e.g., 10 orders per 10 seconds).
 */
@Component
public class RateLimiter {

    private static class RateWindow {
        long windowStartTime;
        AtomicInteger count;

        RateWindow(long windowStartTime) {
            this.windowStartTime = windowStartTime;
            this.count = new AtomicInteger(1);
        }
    }

    private final Map<String, RateWindow> userWindows = new ConcurrentHashMap<>();

    /**
     * Checks if a request is allowed.
     *
     * @param key           Identifier (e.g. user email or IP)
     * @param maxRequests   Allowed requests per window
     * @param windowMillis  Window duration in milliseconds
     * @return true if request is allowed, false if limit exceeded
     */
    public boolean allowRequest(String key, int maxRequests, long windowMillis) {
        long now = System.currentTimeMillis();

        userWindows.compute(key, (k, window) -> {
            if (window == null || (now - window.windowStartTime) > windowMillis) {
                return new RateWindow(now);
            }
            window.count.incrementAndGet();
            return window;
        });

        RateWindow currentWindow = userWindows.get(key);
        return currentWindow != null && currentWindow.count.get() <= maxRequests;
    }
}
