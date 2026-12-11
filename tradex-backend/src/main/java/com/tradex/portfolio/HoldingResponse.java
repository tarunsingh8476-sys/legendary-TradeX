package com.tradex.portfolio;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HoldingResponse {

    private Long id;
    private String stockSymbol;
    private String companyName;
    private String sector;
    private Integer quantity;
    private BigDecimal averageBuyPrice;
    private BigDecimal currentPrice;
    private BigDecimal investedValue;
    private BigDecimal currentValue;
    private BigDecimal unrealizedPnL;
    private BigDecimal unrealizedPnLPercentage;

    public static HoldingResponse fromEntity(Holding holding) {
        BigDecimal currentPrice = holding.getStock().getCurrentPrice();
        BigDecimal qty = BigDecimal.valueOf(holding.getQuantity());

        BigDecimal invested = holding.getTotalInvestment();
        BigDecimal current = currentPrice.multiply(qty).setScale(2, RoundingMode.HALF_UP);
        BigDecimal pnl = current.subtract(invested);

        BigDecimal pnlPercent = BigDecimal.ZERO;
        if (invested.compareTo(BigDecimal.ZERO) > 0) {
            pnlPercent = pnl.divide(invested, 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(2, RoundingMode.HALF_UP);
        }

        return HoldingResponse.builder()
                .id(holding.getId())
                .stockSymbol(holding.getStock().getSymbol())
                .companyName(holding.getStock().getCompanyName())
                .sector(holding.getStock().getSector())
                .quantity(holding.getQuantity())
                .averageBuyPrice(holding.getAverageBuyPrice())
                .currentPrice(currentPrice)
                .investedValue(invested)
                .currentValue(current)
                .unrealizedPnL(pnl)
                .unrealizedPnLPercentage(pnlPercent)
                .build();
    }
}
