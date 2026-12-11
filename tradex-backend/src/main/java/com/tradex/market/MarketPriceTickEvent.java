package com.tradex.market;

public record MarketPriceTickEvent(long timestamp) {
    public MarketPriceTickEvent() {
        this(System.currentTimeMillis());
    }
}
