package com.tradex.admin;

import com.tradex.exception.BadRequestException;
import com.tradex.exception.ResourceNotFoundException;
import com.tradex.market.Stock;
import com.tradex.market.StockRepository;
import com.tradex.market.StockResponse;
import com.tradex.order.OrderRepository;
import com.tradex.trade.TradeRepository;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import com.tradex.wallet.Wallet;
import com.tradex.wallet.WalletRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final WalletRepository walletRepository;
    private final TradeRepository tradeRepository;
    private final OrderRepository orderRepository;
    private final StockRepository stockRepository;

    public AdminService(
            UserRepository userRepository,
            WalletRepository walletRepository,
            TradeRepository tradeRepository,
            OrderRepository orderRepository,
            StockRepository stockRepository
    ) {
        this.userRepository = userRepository;
        this.walletRepository = walletRepository;
        this.tradeRepository = tradeRepository;
        this.orderRepository = orderRepository;
        this.stockRepository = stockRepository;
    }

    @Transactional(readOnly = true)
    public Page<AdminUserResponse> getAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable).map(user -> {
            BigDecimal balance = walletRepository.findByUser(user)
                    .map(Wallet::getBalance)
                    .orElse(BigDecimal.ZERO);

            return AdminUserResponse.builder()
                    .id(user.getId())
                    .email(user.getEmail())
                    .fullName(user.getFullName())
                    .role(user.getRole())
                    .enabled(user.isEnabled())
                    .walletBalance(balance)
                    .createdAt(user.getCreatedAt())
                    .build();
        });
    }

    @Transactional
    public AdminUserResponse toggleUserStatus(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        user.setEnabled(!user.isEnabled());
        User updated = userRepository.save(user);

        BigDecimal balance = walletRepository.findByUser(updated)
                .map(Wallet::getBalance)
                .orElse(BigDecimal.ZERO);

        return AdminUserResponse.builder()
                .id(updated.getId())
                .email(updated.getEmail())
                .fullName(updated.getFullName())
                .role(updated.getRole())
                .enabled(updated.isEnabled())
                .walletBalance(balance)
                .createdAt(updated.getCreatedAt())
                .build();
    }

    @Transactional(readOnly = true)
    public AdminPlatformStatsResponse getPlatformStats() {
        long totalUsers = userRepository.count();
        long totalTrades = tradeRepository.count();
        BigDecimal totalVolume = tradeRepository.calculateTotalPlatformVolume();
        if (totalVolume == null) {
            totalVolume = BigDecimal.ZERO;
        }
        long totalStocks = stockRepository.count();
        long totalOrders = orderRepository.count();

        return AdminPlatformStatsResponse.builder()
                .totalUsers(totalUsers)
                .totalTrades(totalTrades)
                .totalTradeVolume(totalVolume.setScale(2, RoundingMode.HALF_UP))
                .totalListedStocks(totalStocks)
                .totalOrdersPlaced(totalOrders)
                .build();
    }

    @Transactional
    public StockResponse addNewStock(AddStockAdminRequest request) {
        String symbol = request.getSymbol().trim().toUpperCase();
        if (stockRepository.existsBySymbolIgnoreCase(symbol)) {
            throw new BadRequestException("Stock with symbol '" + symbol + "' already exists");
        }

        BigDecimal current = request.getCurrentPrice();
        BigDecimal prevClose = request.getPreviousClosePrice();
        BigDecimal dayHigh = current.multiply(new BigDecimal("1.02")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal dayLow = current.multiply(new BigDecimal("0.98")).setScale(2, RoundingMode.HALF_UP);

        Stock stock = Stock.builder()
                .symbol(symbol)
                .companyName(request.getCompanyName().trim())
                .sector(request.getSector().trim())
                .currentPrice(current)
                .previousClosePrice(prevClose)
                .dayHigh(dayHigh)
                .dayLow(dayLow)
                .build();

        stock.calculateChanges();
        Stock saved = stockRepository.save(stock);
        return StockResponse.fromEntity(saved);
    }

    @Transactional
    public StockResponse updateStock(Long stockId, UpdateStockAdminRequest request) {
        Stock stock = stockRepository.findById(stockId)
                .orElseThrow(() -> new ResourceNotFoundException("Stock not found with id: " + stockId));

        if (request.getCompanyName() != null && !request.getCompanyName().trim().isEmpty()) {
            stock.setCompanyName(request.getCompanyName().trim());
        }
        if (request.getSector() != null && !request.getSector().trim().isEmpty()) {
            stock.setSector(request.getSector().trim());
        }
        if (request.getCurrentPrice() != null) {
            stock.setCurrentPrice(request.getCurrentPrice());
            if (request.getCurrentPrice().compareTo(stock.getDayHigh()) > 0) {
                stock.setDayHigh(request.getCurrentPrice());
            }
            if (request.getCurrentPrice().compareTo(stock.getDayLow()) < 0) {
                stock.setDayLow(request.getCurrentPrice());
            }
        }

        stock.calculateChanges();
        Stock updated = stockRepository.save(stock);
        return StockResponse.fromEntity(updated);
    }
}
