package com.tradex.market;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockResponse {

    private Long id;
    private String symbol;
    private String companyName;
    private String sector;
    private BigDecimal currentPrice;
    private BigDecimal previousClosePrice;
    private BigDecimal dayHigh;
    private BigDecimal dayLow;
    private BigDecimal changeAmount;
    private BigDecimal changePercentage;
    private LocalDateTime updatedAt;

    public static StockResponse fromEntity(Stock stock) {
        return StockResponse.builder()
                .id(stock.getId())
                .symbol(stock.getSymbol())
                .companyName(stock.getCompanyName())
                .sector(stock.getSector())
                .currentPrice(stock.getCurrentPrice())
                .previousClosePrice(stock.getPreviousClosePrice())
                .dayHigh(stock.getDayHigh())
                .dayLow(stock.getDayLow())
                .changeAmount(stock.getChangeAmount())
                .changePercentage(stock.getChangePercentage())
                .updatedAt(stock.getUpdatedAt())
                .build();
    }
}
