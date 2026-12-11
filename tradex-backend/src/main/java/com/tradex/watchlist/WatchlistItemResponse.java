package com.tradex.watchlist;

import com.tradex.market.StockResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WatchlistItemResponse {

    private Long id;
    private StockResponse stock;
    private LocalDateTime addedAt;

    public static WatchlistItemResponse fromEntity(WatchlistItem item) {
        return WatchlistItemResponse.builder()
                .id(item.getId())
                .stock(StockResponse.fromEntity(item.getStock()))
                .addedAt(item.getAddedAt())
                .build();
    }
}
