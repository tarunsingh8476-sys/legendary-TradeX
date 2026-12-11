package com.tradex.order;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlaceOrderRequest {

    @NotBlank(message = "Stock symbol is required")
    private String stockSymbol;

    @NotNull(message = "Order type is required (MARKET or LIMIT)")
    private OrderType type;

    @NotNull(message = "Order side is required (BUY or SELL)")
    private OrderSide side;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Minimum order quantity is 1")
    @Max(value = 100000, message = "Maximum single order quantity is 1,00,000")
    private Integer quantity;

    /**
     * Required if type == LIMIT. Ignored or optional if type == MARKET.
     */
    private BigDecimal price;
}
