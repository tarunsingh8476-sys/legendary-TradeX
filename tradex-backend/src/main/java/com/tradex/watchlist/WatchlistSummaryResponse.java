package com.tradex.watchlist;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WatchlistSummaryResponse {

    private Long id;
    private String name;
    private int itemCount;
    private LocalDateTime createdAt;

    public static WatchlistSummaryResponse fromEntity(Watchlist watchlist) {
        return WatchlistSummaryResponse.builder()
                .id(watchlist.getId())
                .name(watchlist.getName())
                .itemCount(watchlist.getItems() != null ? watchlist.getItems().size() : 0)
                .createdAt(watchlist.getCreatedAt())
                .build();
    }
}
