package com.tradex.order;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderResponse {

    private Long id;
    private String orderNumber;
    private String idempotencyKey;
    private String stockSymbol;
    private String companyName;
    private OrderType type;
    private OrderSide side;
    private OrderStatus status;
    private Integer quantity;
    private Integer executedQuantity;
    private BigDecimal price;
    private BigDecimal executionPrice;
    private BigDecimal totalAmount;
    private String rejectionReason;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static OrderResponse fromEntity(Order order) {
        return OrderResponse.builder()
                .id(order.getId())
                .orderNumber(order.getOrderNumber())
                .idempotencyKey(order.getIdempotencyKey())
                .stockSymbol(order.getStock().getSymbol())
                .companyName(order.getStock().getCompanyName())
                .type(order.getType())
                .side(order.getSide())
                .status(order.getStatus())
                .quantity(order.getQuantity())
                .executedQuantity(order.getExecutedQuantity())
                .price(order.getPrice())
                .executionPrice(order.getExecutionPrice())
                .totalAmount(order.getTotalAmount())
                .rejectionReason(order.getRejectionReason())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();
    }
}
