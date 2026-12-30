package com.tradex.market;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@EnableScheduling
@ConditionalOnProperty(name = "tradex.market.simulation.enabled", havingValue = "true", matchIfMissing = true)
public class MarketSimulatorScheduler {

    private static final Logger log = LoggerFactory.getLogger(MarketSimulatorScheduler.class);

    private final StockService stockService;

    public MarketSimulatorScheduler(StockService stockService) {
        this.stockService = stockService;
    }

    /**
     * Periodically simulates realistic stock market fluctuations every 5 seconds.
     * Fires MarketPriceTickEvent, which automatically:
     * 1. Matches and fills pending limit orders (Trading Engine)
     * 2. Pushes live price quotes via WebSockets to /topic/market-ticks
     */
    @Scheduled(fixedDelayString = "${tradex.market.simulation.interval-ms:5000}", initialDelay = 10000)
    public void runMarketSimulation() {
        try {
            stockService.simulatePriceFluctuations();
            log.debug("Simulated market price fluctuations generated successfully");
        } catch (Exception e) {
            log.error("Error occurred during scheduled market simulation: {}", e.getMessage());
        }
    }
}
