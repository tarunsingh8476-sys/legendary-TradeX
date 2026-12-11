package com.tradex.websocket;

import com.tradex.market.MarketPriceTickEvent;
import com.tradex.market.Stock;
import com.tradex.market.StockRepository;
import com.tradex.market.StockResponse;
import com.tradex.trade.Trade;
import com.tradex.trade.TradeResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class MarketWebSocketPublisher {

    private static final Logger log = LoggerFactory.getLogger(MarketWebSocketPublisher.class);

    private final SimpMessagingTemplate messagingTemplate;
    private final StockRepository stockRepository;
    private final RedisTemplate<String, Object> redisTemplate;
    private final ChannelTopic marketTicksTopic;

    public MarketWebSocketPublisher(
            SimpMessagingTemplate messagingTemplate,
            StockRepository stockRepository,
            RedisTemplate<String, Object> redisTemplate,
            ChannelTopic marketTicksTopic
    ) {
        this.messagingTemplate = messagingTemplate;
        this.stockRepository = stockRepository;
        this.redisTemplate = redisTemplate;
        this.marketTicksTopic = marketTicksTopic;
    }

    /**
     * Publishes live market price updates to Redis Pub/Sub (tradex:market:ticks),
     * where RedisMarketTickSubscriber forwards them to WebSocket /topic/market-ticks.
     * Falls back to direct WebSocket broadcasting if Redis is unavailable.
     */
    @EventListener
    public void onMarketPriceTick(MarketPriceTickEvent event) {
        List<Stock> stocks = stockRepository.findAll();
        List<StockResponse> responses = stocks.stream().map(StockResponse::fromEntity).toList();

        try {
            redisTemplate.convertAndSend(marketTicksTopic.getTopic(), responses);
        } catch (Exception ex) {
            log.debug("Redis Pub/Sub unavailable ({}); broadcasting ticks directly to WebSocket.", ex.getMessage());
            messagingTemplate.convertAndSend("/topic/market-ticks", responses);
        }
    }

    /**
     * Broadcasts real-time trade execution notifications to /topic/trades
     */
    public void broadcastTradeExecution(Trade trade) {
        TradeResponse response = TradeResponse.fromEntity(trade);
        messagingTemplate.convertAndSend("/topic/trades", response);
    }
}
