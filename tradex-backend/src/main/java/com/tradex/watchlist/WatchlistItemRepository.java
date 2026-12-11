package com.tradex.watchlist;

import com.tradex.market.Stock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface WatchlistItemRepository extends JpaRepository<WatchlistItem, Long> {

    Optional<WatchlistItem> findByWatchlistAndStock(Watchlist watchlist, Stock stock);

    boolean existsByWatchlistAndStock(Watchlist watchlist, Stock stock);

    void deleteByWatchlistAndStock(Watchlist watchlist, Stock stock);
}
