package com.tradex.market;

import com.tradex.exception.ResourceNotFoundException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class StockService {

    private final StockRepository stockRepository;
    private final ApplicationEventPublisher eventPublisher;

    public StockService(StockRepository stockRepository, ApplicationEventPublisher eventPublisher) {
        this.stockRepository = stockRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public Page<StockResponse> getStocks(String query, String sector, Pageable pageable) {
        Page<Stock> page;
        if (query != null && !query.trim().isEmpty()) {
            page = stockRepository.findBySymbolContainingIgnoreCaseOrCompanyNameContainingIgnoreCase(
                    query.trim(), query.trim(), pageable
            );
        } else if (sector != null && !sector.trim().isEmpty()) {
            page = stockRepository.findBySectorIgnoreCase(sector.trim(), pageable);
        } else {
            page = stockRepository.findAll(pageable);
        }
        return page.map(StockResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "stock_detail", key = "#symbol.toUpperCase()")
    public StockResponse getStockBySymbol(String symbol) {
        Stock stock = stockRepository.findBySymbolIgnoreCase(symbol)
                .orElseThrow(() -> new ResourceNotFoundException("Stock not found with symbol: " + symbol));
        return StockResponse.fromEntity(stock);
    }

    @Transactional
    @CacheEvict(value = "stock_detail", allEntries = true)
    public List<StockResponse> simulatePriceFluctuations() {
        List<Stock> stocks = stockRepository.findAll();

        for (Stock stock : stocks) {
            // Generate a small percentage change: between -1.50% and +1.50%
            double deltaPercent = ThreadLocalRandom.current().nextDouble(-1.5, 1.5);
            BigDecimal multiplier = BigDecimal.valueOf(1 + (deltaPercent / 100.0));

            BigDecimal newPrice = stock.getCurrentPrice()
                    .multiply(multiplier)
                    .setScale(2, RoundingMode.HALF_UP);

            // Avoid price dropping to zero or negative
            if (newPrice.compareTo(BigDecimal.valueOf(1.00)) < 0) {
                newPrice = BigDecimal.valueOf(1.00);
            }

            stock.setCurrentPrice(newPrice);

            // Update dayHigh and dayLow
            if (newPrice.compareTo(stock.getDayHigh()) > 0) {
                stock.setDayHigh(newPrice);
            }
            if (newPrice.compareTo(stock.getDayLow()) < 0) {
                stock.setDayLow(newPrice);
            }

            stock.calculateChanges();
        }

        List<Stock> updatedStocks = stockRepository.saveAll(stocks);
        eventPublisher.publishEvent(new MarketPriceTickEvent());
        return updatedStocks.stream().map(StockResponse::fromEntity).toList();
    }
}
