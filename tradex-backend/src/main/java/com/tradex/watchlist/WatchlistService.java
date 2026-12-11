package com.tradex.watchlist;

import com.tradex.exception.BadRequestException;
import com.tradex.exception.ResourceNotFoundException;
import com.tradex.market.Stock;
import com.tradex.market.StockRepository;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class WatchlistService {

    private final WatchlistRepository watchlistRepository;
    private final WatchlistItemRepository watchlistItemRepository;
    private final StockRepository stockRepository;
    private final UserRepository userRepository;

    public WatchlistService(
            WatchlistRepository watchlistRepository,
            WatchlistItemRepository watchlistItemRepository,
            StockRepository stockRepository,
            UserRepository userRepository
    ) {
        this.watchlistRepository = watchlistRepository;
        this.watchlistItemRepository = watchlistItemRepository;
        this.stockRepository = stockRepository;
        this.userRepository = userRepository;
    }

    public String getCurrentUserEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private User getCurrentUser() {
        String email = getCurrentUserEmail();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    @Transactional
    @CacheEvict(value = "watchlists", allEntries = true)
    public WatchlistResponse createWatchlist(CreateWatchlistRequest request) {
        User currentUser = getCurrentUser();
        String name = request.getName().trim();

        if (watchlistRepository.existsByNameIgnoreCaseAndUser(name, currentUser)) {
            throw new BadRequestException("Watchlist with name '" + name + "' already exists");
        }

        Watchlist watchlist = Watchlist.builder()
                .name(name)
                .user(currentUser)
                .build();

        Watchlist saved = watchlistRepository.save(watchlist);
        return WatchlistResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "watchlists", key = "#root.target.getCurrentUserEmail()")
    public List<WatchlistSummaryResponse> getUserWatchlists() {
        User currentUser = getCurrentUser();
        return watchlistRepository.findByUserOrderByCreatedAtDesc(currentUser)
                .stream()
                .map(WatchlistSummaryResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public WatchlistResponse getWatchlistById(Long id) {
        User currentUser = getCurrentUser();
        Watchlist watchlist = watchlistRepository.findByIdAndUser(id, currentUser)
                .orElseThrow(() -> new ResourceNotFoundException("Watchlist not found with id: " + id));

        return WatchlistResponse.fromEntity(watchlist);
    }

    @Transactional
    @CacheEvict(value = "watchlists", allEntries = true)
    public WatchlistResponse updateWatchlistName(Long id, UpdateWatchlistRequest request) {
        User currentUser = getCurrentUser();
        Watchlist watchlist = watchlistRepository.findByIdAndUser(id, currentUser)
                .orElseThrow(() -> new ResourceNotFoundException("Watchlist not found with id: " + id));

        String newName = request.getName().trim();
        if (watchlistRepository.existsByNameIgnoreCaseAndUserAndIdNot(newName, currentUser, id)) {
            throw new BadRequestException("Another watchlist with name '" + newName + "' already exists");
        }

        watchlist.setName(newName);
        Watchlist updated = watchlistRepository.save(watchlist);
        return WatchlistResponse.fromEntity(updated);
    }

    @Transactional
    @CacheEvict(value = "watchlists", allEntries = true)
    public void deleteWatchlist(Long id) {
        User currentUser = getCurrentUser();
        Watchlist watchlist = watchlistRepository.findByIdAndUser(id, currentUser)
                .orElseThrow(() -> new ResourceNotFoundException("Watchlist not found with id: " + id));

        watchlistRepository.delete(watchlist);
    }

    @Transactional
    @CacheEvict(value = "watchlists", allEntries = true)
    public WatchlistResponse addStockToWatchlist(Long watchlistId, AddStockRequest request) {
        User currentUser = getCurrentUser();
        Watchlist watchlist = watchlistRepository.findByIdAndUser(watchlistId, currentUser)
                .orElseThrow(() -> new ResourceNotFoundException("Watchlist not found with id: " + id(watchlistId)));

        String symbol = request.getSymbol().trim().toUpperCase();
        Stock stock = stockRepository.findBySymbolIgnoreCase(symbol)
                .orElseThrow(() -> new ResourceNotFoundException("Stock not found with symbol: " + symbol));

        if (watchlistItemRepository.existsByWatchlistAndStock(watchlist, stock)) {
            throw new BadRequestException("Stock '" + stock.getSymbol() + "' is already in this watchlist");
        }

        WatchlistItem item = WatchlistItem.builder()
                .watchlist(watchlist)
                .stock(stock)
                .build();

        watchlistItemRepository.save(item);
        watchlist.getItems().add(item);

        return WatchlistResponse.fromEntity(watchlist);
    }

    @Transactional
    @CacheEvict(value = "watchlists", allEntries = true)
    public WatchlistResponse removeStockFromWatchlist(Long watchlistId, String symbol) {
        User currentUser = getCurrentUser();
        Watchlist watchlist = watchlistRepository.findByIdAndUser(watchlistId, currentUser)
                .orElseThrow(() -> new ResourceNotFoundException("Watchlist not found with id: " + id(watchlistId)));

        String cleanSymbol = symbol.trim().toUpperCase();
        Stock stock = stockRepository.findBySymbolIgnoreCase(cleanSymbol)
                .orElseThrow(() -> new ResourceNotFoundException("Stock not found with symbol: " + cleanSymbol));

        WatchlistItem item = watchlistItemRepository.findByWatchlistAndStock(watchlist, stock)
                .orElseThrow(() -> new ResourceNotFoundException("Stock '" + cleanSymbol + "' is not present in this watchlist"));

        watchlist.getItems().remove(item);
        watchlistItemRepository.delete(item);

        return WatchlistResponse.fromEntity(watchlist);
    }

    private Long id(Long id) {
        return id;
    }
}
