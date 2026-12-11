
package com.tradex.config;

import java.time.Duration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.core.StringRedisTemplate;

@Configuration
public class RedisHealthCheckRunner {

    private static final Logger log =
            LoggerFactory.getLogger(RedisHealthCheckRunner.class);

    @Bean
    ApplicationRunner redisHealthCheck(
            StringRedisTemplate redisTemplate) {

        return args -> {
            try {

                redisTemplate.opsForValue().set(
                        "tradex:health-check",
                        "Spring Boot connected to Redis",
                        Duration.ofSeconds(60)
                );


                String result = redisTemplate.opsForValue()
                        .get("tradex:health-check");

                log.info("Redis health check result: {}", result);

                if ("Spring Boot connected to Redis".equals(result)) {
                    log.info("REDIS CONNECTION SUCCESSFUL!");
                } else {
                    log.error("Redis returned an unexpected value");
                }

            } catch (Exception e) {
                log.error("REDIS CONNECTION FAILED!", e);
            }
        };
    }
}
