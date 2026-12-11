package com.tradex.portfolio;

import com.tradex.exception.ResourceNotFoundException;
import com.tradex.trade.TradeRepository;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import com.tradex.wallet.Wallet;
import com.tradex.wallet.WalletService;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
public class PortfolioService {

    private final HoldingRepository holdingRepository;
    private final TradeRepository tradeRepository;
    private final WalletService walletService;
    private final UserRepository userRepository;

    public PortfolioService(
            HoldingRepository holdingRepository,
            TradeRepository tradeRepository,
            WalletService walletService,
            UserRepository userRepository
    ) {
        this.holdingRepository = holdingRepository;
        this.tradeRepository = tradeRepository;
        this.walletService = walletService;
        this.userRepository = userRepository;
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    @Transactional(readOnly = true)
    public List<HoldingResponse> getUserHoldings() {
        User user = getCurrentUser();
        return holdingRepository.findByUserAndQuantityGreaterThan(user, 0)
                .stream()
                .map(HoldingResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public PortfolioSummaryResponse getPortfolioSummary() {
        User user = getCurrentUser();
        List<Holding> activeHoldings = holdingRepository.findByUserAndQuantityGreaterThan(user, 0);

        BigDecimal totalInvested = BigDecimal.ZERO;
        BigDecimal currentValuation = BigDecimal.ZERO;

        for (Holding holding : activeHoldings) {
            BigDecimal qty = BigDecimal.valueOf(holding.getQuantity());
            BigDecimal stockCurrentPrice = holding.getStock().getCurrentPrice();

            totalInvested = totalInvested.add(holding.getTotalInvestment());
            currentValuation = currentValuation.add(stockCurrentPrice.multiply(qty));
        }

        totalInvested = totalInvested.setScale(2, RoundingMode.HALF_UP);
        currentValuation = currentValuation.setScale(2, RoundingMode.HALF_UP);

        BigDecimal unrealizedPnL = currentValuation.subtract(totalInvested);
        BigDecimal unrealizedPnLPercent = BigDecimal.ZERO;

        if (totalInvested.compareTo(BigDecimal.ZERO) > 0) {
            unrealizedPnLPercent = unrealizedPnL.divide(totalInvested, 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal realizedPnL = tradeRepository.calculateTotalRealizedPnL(user);
        if (realizedPnL == null) {
            realizedPnL = BigDecimal.ZERO;
        }

        Wallet wallet = walletService.getOrCreateWalletForUser(user);
        BigDecimal walletBalance = wallet.getBalance();
        BigDecimal totalAccountValue = currentValuation.add(walletBalance).setScale(2, RoundingMode.HALF_UP);

        return PortfolioSummaryResponse.builder()
                .totalInvestedValue(totalInvested)
                .currentPortfolioValue(currentValuation)
                .totalUnrealizedPnL(unrealizedPnL)
                .totalUnrealizedPnLPercentage(unrealizedPnLPercent)
                .totalRealizedPnL(realizedPnL)
                .walletBalance(walletBalance)
                .totalAccountValue(totalAccountValue)
                .holdingsCount(activeHoldings.size())
                .build();
    }
}
