package com.tradex.order;

import com.tradex.exception.BadRequestException;
import com.tradex.market.MarketPriceTickEvent;
import com.tradex.market.Stock;
import com.tradex.portfolio.Holding;
import com.tradex.portfolio.HoldingRepository;
import com.tradex.trade.Trade;
import com.tradex.trade.TradeRepository;
import com.tradex.user.User;
import com.tradex.wallet.Wallet;
import com.tradex.wallet.WalletRepository;
import com.tradex.wallet.WalletService;
import com.tradex.websocket.MarketWebSocketPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Component
public class OrderExecutionEngine {

    private final WalletService walletService;
    private final WalletRepository walletRepository;
    private final HoldingRepository holdingRepository;
    private final TradeRepository tradeRepository;
    private final OrderRepository orderRepository;
    private final MarketWebSocketPublisher marketWebSocketPublisher;

    public OrderExecutionEngine(
            WalletService walletService,
            WalletRepository walletRepository,
            HoldingRepository holdingRepository,
            TradeRepository tradeRepository,
            OrderRepository orderRepository,
            MarketWebSocketPublisher marketWebSocketPublisher
    ) {
        this.walletService = walletService;
        this.walletRepository = walletRepository;
        this.holdingRepository = holdingRepository;
        this.tradeRepository = tradeRepository;
        this.orderRepository = orderRepository;
        this.marketWebSocketPublisher = marketWebSocketPublisher;
    }

    @Transactional
    public Order processOrder(Order order, User user, Stock stock) {
        if (order.getType() == OrderType.MARKET) {
            if (order.getSide() == OrderSide.BUY) {
                return executeMarketBuy(order, user, stock);
            } else {
                return executeMarketSell(order, user, stock);
            }
        } else {
            return processLimitOrder(order, user, stock);
        }
    }

    private Order executeMarketBuy(Order order, User user, Stock stock) {
        BigDecimal fillPrice = stock.getCurrentPrice();
        BigDecimal totalCost = fillPrice.multiply(BigDecimal.valueOf(order.getQuantity()));

        Wallet wallet = walletService.getOrCreateWalletForUser(user);
        if (wallet.getAvailableBalance().compareTo(totalCost) < 0) {
            order.setStatus(OrderStatus.REJECTED);
            order.setRejectionReason("Insufficient available balance. Required: ₹" + totalCost + ", Available: ₹" + wallet.getAvailableBalance());
            return orderRepository.save(order);
        }

        // 1. First reserve then settle buy trade
        walletService.reserveFunds(user, totalCost, order.getOrderNumber());
        walletService.settleBuyTrade(user, totalCost, order.getOrderNumber());

        // 2. Update holdings
        Holding holding = holdingRepository.findByUserAndStock(user, stock)
                .orElseGet(() -> Holding.builder()
                        .user(user)
                        .stock(stock)
                        .quantity(0)
                        .averageBuyPrice(BigDecimal.ZERO)
                        .totalInvestment(BigDecimal.ZERO)
                        .build());

        holding.addShares(order.getQuantity(), fillPrice);
        holdingRepository.save(holding);

        // 3. Record Trade
        recordTrade(order, user, stock, OrderSide.BUY, order.getQuantity(), fillPrice, totalCost, BigDecimal.ZERO);

        // 4. Update Order
        order.setStatus(OrderStatus.COMPLETED);
        order.setExecutedQuantity(order.getQuantity());
        order.setExecutionPrice(fillPrice);
        order.setTotalAmount(totalCost);

        return orderRepository.save(order);
    }

    private Order executeMarketSell(Order order, User user, Stock stock) {
        Holding holding = holdingRepository.findByUserAndStock(user, stock)
                .orElseThrow(() -> new BadRequestException("You do not own any shares of " + stock.getSymbol()));

        if (holding.getQuantity() < order.getQuantity()) {
            order.setStatus(OrderStatus.REJECTED);
            order.setRejectionReason("Insufficient stock holdings. You own " + holding.getQuantity() + " shares, tried to sell " + order.getQuantity());
            return orderRepository.save(order);
        }

        BigDecimal fillPrice = stock.getCurrentPrice();
        BigDecimal totalProceeds = fillPrice.multiply(BigDecimal.valueOf(order.getQuantity()));
        BigDecimal pnl = fillPrice.subtract(holding.getAverageBuyPrice()).multiply(BigDecimal.valueOf(order.getQuantity()));

        // 1. Deduct shares
        holding.removeShares(order.getQuantity());
        holdingRepository.save(holding);

        // 2. Credit wallet
        walletService.settleSellTrade(user, totalProceeds, order.getOrderNumber());

        // 3. Record Trade
        recordTrade(order, user, stock, OrderSide.SELL, order.getQuantity(), fillPrice, totalProceeds, pnl);

        // 4. Update Order
        order.setStatus(OrderStatus.COMPLETED);
        order.setExecutedQuantity(order.getQuantity());
        order.setExecutionPrice(fillPrice);
        order.setTotalAmount(totalProceeds);

        return orderRepository.save(order);
    }

    private Order processLimitOrder(Order order, User user, Stock stock) {
        BigDecimal limitPrice = order.getPrice();
        BigDecimal currentPrice = stock.getCurrentPrice();

        if (order.getSide() == OrderSide.BUY) {
            BigDecimal totalRequired = limitPrice.multiply(BigDecimal.valueOf(order.getQuantity()));
            Wallet wallet = walletService.getOrCreateWalletForUser(user);

            if (wallet.getAvailableBalance().compareTo(totalRequired) < 0) {
                order.setStatus(OrderStatus.REJECTED);
                order.setRejectionReason("Insufficient balance to place limit buy order. Required: ₹" + totalRequired);
                return orderRepository.save(order);
            }

            // Reserve funds while order is placed
            walletService.reserveFunds(user, totalRequired, order.getOrderNumber());

            // Check if limit condition is already satisfied (currentPrice <= limitPrice)
            if (currentPrice.compareTo(limitPrice) <= 0) {
                // Execute immediately at current favorable price
                BigDecimal actualTotal = currentPrice.multiply(BigDecimal.valueOf(order.getQuantity()));
                walletService.settleBuyTrade(user, totalRequired, order.getOrderNumber());

                Holding holding = holdingRepository.findByUserAndStock(user, stock)
                        .orElseGet(() -> Holding.builder()
                                .user(user)
                                .stock(stock)
                                .quantity(0)
                                .averageBuyPrice(BigDecimal.ZERO)
                                .totalInvestment(BigDecimal.ZERO)
                                .build());

                holding.addShares(order.getQuantity(), currentPrice);
                holdingRepository.save(holding);

                recordTrade(order, user, stock, OrderSide.BUY, order.getQuantity(), currentPrice, actualTotal, BigDecimal.ZERO);

                order.setStatus(OrderStatus.COMPLETED);
                order.setExecutedQuantity(order.getQuantity());
                order.setExecutionPrice(currentPrice);
                order.setTotalAmount(actualTotal);
            } else {
                order.setStatus(OrderStatus.PENDING);
                order.setTotalAmount(totalRequired);
            }
        } else {
            // Limit Sell
            Holding holding = holdingRepository.findByUserAndStock(user, stock)
                    .orElseThrow(() -> new BadRequestException("You do not own any shares of " + stock.getSymbol()));

            if (holding.getQuantity() < order.getQuantity()) {
                order.setStatus(OrderStatus.REJECTED);
                order.setRejectionReason("Insufficient holdings for limit sell order");
                return orderRepository.save(order);
            }

            BigDecimal totalProceeds = limitPrice.multiply(BigDecimal.valueOf(order.getQuantity()));

            // Check if limit condition is already satisfied (currentPrice >= limitPrice)
            if (currentPrice.compareTo(limitPrice) >= 0) {
                BigDecimal actualTotal = currentPrice.multiply(BigDecimal.valueOf(order.getQuantity()));
                BigDecimal pnl = currentPrice.subtract(holding.getAverageBuyPrice()).multiply(BigDecimal.valueOf(order.getQuantity()));

                holding.removeShares(order.getQuantity());
                holdingRepository.save(holding);

                walletService.settleSellTrade(user, actualTotal, order.getOrderNumber());
                recordTrade(order, user, stock, OrderSide.SELL, order.getQuantity(), currentPrice, actualTotal, pnl);

                order.setStatus(OrderStatus.COMPLETED);
                order.setExecutedQuantity(order.getQuantity());
                order.setExecutionPrice(currentPrice);
                order.setTotalAmount(actualTotal);
            } else {
                order.setStatus(OrderStatus.PENDING);
                order.setTotalAmount(totalProceeds);
            }
        }

        return orderRepository.save(order);
    }

    @Transactional
    public Order cancelOrder(Order order, User user) {
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BadRequestException("Only PENDING orders can be cancelled. Current status: " + order.getStatus());
        }

        if (order.getSide() == OrderSide.BUY) {
            // Release the reserved funds
            walletService.releaseFunds(user, order.getTotalAmount(), order.getOrderNumber());
        }

        order.setStatus(OrderStatus.CANCELLED);
        return orderRepository.save(order);
    }

    /**
     * Evaluates all PENDING orders against new market prices and executes matching orders.
     */
    @Transactional
    public void matchPendingOrders() {
        List<Order> pendingOrders = orderRepository.findByStatus(OrderStatus.PENDING);

        for (Order order : pendingOrders) {
            Stock stock = order.getStock();
            User user = order.getUser();
            BigDecimal currentPrice = stock.getCurrentPrice();

            if (order.getSide() == OrderSide.BUY && currentPrice.compareTo(order.getPrice()) <= 0) {
                // Limit Buy condition met!
                BigDecimal actualTotal = currentPrice.multiply(BigDecimal.valueOf(order.getQuantity()));
                walletService.settleBuyTrade(user, order.getTotalAmount(), order.getOrderNumber());

                Holding holding = holdingRepository.findByUserAndStock(user, stock)
                        .orElseGet(() -> Holding.builder()
                                .user(user)
                                .stock(stock)
                                .quantity(0)
                                .averageBuyPrice(BigDecimal.ZERO)
                                .totalInvestment(BigDecimal.ZERO)
                                .build());

                holding.addShares(order.getQuantity(), currentPrice);
                holdingRepository.save(holding);

                recordTrade(order, user, stock, OrderSide.BUY, order.getQuantity(), currentPrice, actualTotal, BigDecimal.ZERO);

                order.setStatus(OrderStatus.COMPLETED);
                order.setExecutedQuantity(order.getQuantity());
                order.setExecutionPrice(currentPrice);
                order.setTotalAmount(actualTotal);
                orderRepository.save(order);

            } else if (order.getSide() == OrderSide.SELL && currentPrice.compareTo(order.getPrice()) >= 0) {
                // Limit Sell condition met!
                Holding holding = holdingRepository.findByUserAndStock(user, stock).orElse(null);
                if (holding != null && holding.getQuantity() >= order.getQuantity()) {
                    BigDecimal actualTotal = currentPrice.multiply(BigDecimal.valueOf(order.getQuantity()));
                    BigDecimal pnl = currentPrice.subtract(holding.getAverageBuyPrice()).multiply(BigDecimal.valueOf(order.getQuantity()));

                    holding.removeShares(order.getQuantity());
                    holdingRepository.save(holding);

                    walletService.settleSellTrade(user, actualTotal, order.getOrderNumber());
                    recordTrade(order, user, stock, OrderSide.SELL, order.getQuantity(), currentPrice, actualTotal, pnl);

                    order.setStatus(OrderStatus.COMPLETED);
                    order.setExecutedQuantity(order.getQuantity());
                    order.setExecutionPrice(currentPrice);
                    order.setTotalAmount(actualTotal);
                    orderRepository.save(order);
                }
            }
        }
    }

    @EventListener
    public void onMarketPriceTick(MarketPriceTickEvent event) {
        matchPendingOrders();
    }

    private void recordTrade(Order order, User user, Stock stock, OrderSide side, int qty, BigDecimal price, BigDecimal total, BigDecimal realizedPnL) {
        String tradeNum = "TRD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Trade trade = Trade.builder()
                .tradeNumber(tradeNum)
                .order(order)
                .user(user)
                .stock(stock)
                .side(side)
                .quantity(qty)
                .executionPrice(price)
                .totalAmount(total)
                .realizedPnL(realizedPnL)
                .build();

        Trade savedTrade = tradeRepository.save(trade);
        marketWebSocketPublisher.broadcastTradeExecution(savedTrade);
    }
}
