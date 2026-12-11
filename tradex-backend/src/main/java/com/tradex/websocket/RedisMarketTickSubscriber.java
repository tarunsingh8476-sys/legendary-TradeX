package com.tradex.websocket;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tradex.market.StockResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Listens to Redis Pub/Sub channel (tradex:market:ticks) and pushes received
 * market price updates to connected WebSocket STOMP subscribers.
 */
@Component
public class RedisMarketTickSubscriber implements MessageListener {

    private static final Logger log = LoggerFactory.getLogger(RedisMarketTickSubscriber.class);

    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;

    public RedisMarketTickSubscriber(SimpMessagingTemplate messagingTemplate, ObjectMapper objectMapper) {
        this.messagingTemplate = messagingTemplate;
        this.objectMapper = objectMapper;
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            List<StockResponse> ticks = objectMapper.readValue(
                    message.getBody(),
                    new TypeReference<List<StockResponse>>() {}
            );
            messagingTemplate.convertAndSend("/topic/market-ticks", ticks);
        } catch (Exception ex) {
            log.warn("Failed to parse or forward Redis market tick message: {}", ex.getMessage());
        }
    }
}
