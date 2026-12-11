package com.tradex.watchlist;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WatchlistResponse {

    private Long id;
    private String name;
    private int itemCount;
    private List<WatchlistItemResponse> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static WatchlistResponse fromEntity(Watchlist watchlist) {
        List<WatchlistItemResponse> itemResponses = watchlist.getItems() != null
                ? watchlist.getItems().stream().map(WatchlistItemResponse::fromEntity).toList()
                : List.of();

        return WatchlistResponse.builder()
                .id(watchlist.getId())
                .name(watchlist.getName())
                .itemCount(itemResponses.size())
                .items(itemResponses)
                .createdAt(watchlist.getCreatedAt())
                .updatedAt(watchlist.getUpdatedAt())
                .build();
    }
}
