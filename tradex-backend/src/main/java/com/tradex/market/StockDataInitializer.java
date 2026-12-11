package com.tradex.market;

import com.tradex.user.AuthProvider;
import com.tradex.user.Role;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import com.tradex.wallet.WalletService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class StockDataInitializer implements CommandLineRunner {

    private final StockRepository stockRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final WalletService walletService;

    public StockDataInitializer(
            StockRepository stockRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            WalletService walletService
    ) {
        this.stockRepository = stockRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.walletService = walletService;
    }

    @Override
    public void run(String... args) {
        initAdminUser();
        initStocks();
    }

    private void initAdminUser() {
        User existing = userRepository.findByEmail("admin@tradex.com").orElse(null);
        if (existing == null) {
            User admin = User.builder()
                    .email("admin@tradex.com")
                    .fullName("TradeX Administrator")
                    .password(passwordEncoder.encode("admin123"))
                    .role(Role.ROLE_ADMIN)
                    .authProvider(AuthProvider.LOCAL)
                    .emailVerified(true)
                    .enabled(true)
                    .build();

            User saved = userRepository.save(admin);
            walletService.getOrCreateWalletForUser(saved);
        } else if (!existing.isEmailVerified()) {
            existing.setEmailVerified(true);
            userRepository.save(existing);
        }
    }

    private void initStocks() {
        if (stockRepository.count() > 0) {
            return;
        }

        List<Stock> initialStocks = List.of(
                createStock("RELIANCE", "Reliance Industries Ltd", "Energy", "2950.00", "2920.00"),
                createStock("TCS", "Tata Consultancy Services Ltd", "IT", "4120.00", "4150.00"),
                createStock("INFY", "Infosys Ltd", "IT", "1780.00", "1765.00"),
                createStock("HDFCBANK", "HDFC Bank Ltd", "Banking", "1650.00", "1640.00"),
                createStock("ICICIBANK", "ICICI Bank Ltd", "Banking", "1180.00", "1172.00"),
                createStock("TATAMOTORS", "Tata Motors Ltd", "Automobile", "980.00", "965.00"),
                createStock("ITC", "ITC Ltd", "FMCG", "490.00", "492.00"),
                createStock("BHARTIARTL", "Bharti Airtel Ltd", "Telecom", "1420.00", "1405.00"),
                createStock("LT", "Larsen & Toubro Ltd", "Infrastructure", "3600.00", "3580.00"),
                createStock("SBIN", "State Bank of India", "Banking", "810.00", "805.00")
        );

        stockRepository.saveAll(initialStocks);
    }

    private Stock createStock(String symbol, String name, String sector, String currentPriceStr, String prevCloseStr) {
        BigDecimal currentPrice = new BigDecimal(currentPriceStr);
        BigDecimal prevClose = new BigDecimal(prevCloseStr);
        BigDecimal dayHigh = currentPrice.multiply(new BigDecimal("1.015")).setScale(2, java.math.RoundingMode.HALF_UP);
        BigDecimal dayLow = currentPrice.multiply(new BigDecimal("0.985")).setScale(2, java.math.RoundingMode.HALF_UP);

        Stock stock = Stock.builder()
                .symbol(symbol)
                .companyName(name)
                .sector(sector)
                .currentPrice(currentPrice)
                .previousClosePrice(prevClose)
                .dayHigh(dayHigh)
                .dayLow(dayLow)
                .build();

        stock.calculateChanges();
        return stock;
    }
}
