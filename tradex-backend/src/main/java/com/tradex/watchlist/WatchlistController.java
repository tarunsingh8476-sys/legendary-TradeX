package com.tradex.watchlist;

import com.tradex.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/watchlists")
public class WatchlistController {

    private final WatchlistService watchlistService;

    public WatchlistController(WatchlistService watchlistService) {
        this.watchlistService = watchlistService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<WatchlistResponse>> createWatchlist(
            @Valid @RequestBody CreateWatchlistRequest request
    ) {
        WatchlistResponse response = watchlistService.createWatchlist(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Watchlist created successfully", response));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<WatchlistSummaryResponse>>> getUserWatchlists() {
        List<WatchlistSummaryResponse> response = watchlistService.getUserWatchlists();
        return ResponseEntity.ok(ApiResponse.ok("User watchlists retrieved successfully", response));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<WatchlistResponse>> getWatchlistById(@PathVariable Long id) {
        WatchlistResponse response = watchlistService.getWatchlistById(id);
        return ResponseEntity.ok(ApiResponse.ok("Watchlist details retrieved successfully", response));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<WatchlistResponse>> updateWatchlistName(
            @PathVariable Long id,
            @Valid @RequestBody UpdateWatchlistRequest request
    ) {
        WatchlistResponse response = watchlistService.updateWatchlistName(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Watchlist renamed successfully", response));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteWatchlist(@PathVariable Long id) {
        watchlistService.deleteWatchlist(id);
        return ResponseEntity.ok(ApiResponse.ok("Watchlist deleted successfully", null));
    }

    @PostMapping("/{id}/stocks")
    public ResponseEntity<ApiResponse<WatchlistResponse>> addStockToWatchlist(
            @PathVariable Long id,
            @Valid @RequestBody AddStockRequest request
    ) {
        WatchlistResponse response = watchlistService.addStockToWatchlist(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Stock added to watchlist successfully", response));
    }

    @DeleteMapping("/{id}/stocks/{symbol}")
    public ResponseEntity<ApiResponse<WatchlistResponse>> removeStockFromWatchlist(
            @PathVariable Long id,
            @PathVariable String symbol
    ) {
        WatchlistResponse response = watchlistService.removeStockFromWatchlist(id, symbol);
        return ResponseEntity.ok(ApiResponse.ok("Stock removed from watchlist successfully", response));
    }
}
