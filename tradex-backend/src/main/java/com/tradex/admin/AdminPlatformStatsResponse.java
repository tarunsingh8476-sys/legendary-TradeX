package com.tradex.admin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminPlatformStatsResponse {

    private long totalUsers;
    private long totalTrades;
    private BigDecimal totalTradeVolume;
    private long totalListedStocks;
    private long totalOrdersPlaced;
}
