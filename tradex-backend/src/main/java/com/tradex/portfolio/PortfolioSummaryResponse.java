package com.tradex.portfolio;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PortfolioSummaryResponse {

    private BigDecimal totalInvestedValue;
    private BigDecimal currentPortfolioValue;
    private BigDecimal totalUnrealizedPnL;
    private BigDecimal totalUnrealizedPnLPercentage;
    private BigDecimal totalRealizedPnL;
    private BigDecimal walletBalance;
    private BigDecimal totalAccountValue;
    private int holdingsCount;
}
