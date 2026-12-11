package com.tradex.order;

import com.tradex.exception.BadRequestException;
import com.tradex.exception.ResourceNotFoundException;
import com.tradex.market.Stock;
import com.tradex.market.StockRepository;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final StockRepository stockRepository;
    private final UserRepository userRepository;
    private final OrderExecutionEngine orderExecutionEngine;

    public OrderService(
            OrderRepository orderRepository,
            StockRepository stockRepository,
            UserRepository userRepository,
            OrderExecutionEngine orderExecutionEngine
    ) {
        this.orderRepository = orderRepository;
        this.stockRepository = stockRepository;
        this.userRepository = userRepository;
        this.orderExecutionEngine = orderExecutionEngine;
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    @Transactional
    public OrderResponse placeOrder(PlaceOrderRequest request, String rawIdempotencyKey) {
        User user = getCurrentUser();

        String cleanIdempotencyKey = (rawIdempotencyKey != null && !rawIdempotencyKey.isBlank())
                ? rawIdempotencyKey.trim()
                : null;

        if (cleanIdempotencyKey != null) {
            if (cleanIdempotencyKey.length() > 64) {
                throw new BadRequestException("Idempotency-Key cannot exceed 64 characters");
            }
            Optional<Order> existingOrder = orderRepository.findByUserAndIdempotencyKey(user, cleanIdempotencyKey);
            if (existingOrder.isPresent()) {
                return OrderResponse.fromEntity(existingOrder.get());
            }
        }

        Stock stock = stockRepository.findBySymbolIgnoreCase(request.getStockSymbol().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Stock not found with symbol: " + request.getStockSymbol()));

        BigDecimal orderPrice;
        if (request.getType() == OrderType.LIMIT) {
            if (request.getPrice() == null || request.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Limit order requires a positive price");
            }
            orderPrice = request.getPrice();
        } else {
            orderPrice = stock.getCurrentPrice();
        }

        BigDecimal totalAmount = orderPrice.multiply(BigDecimal.valueOf(request.getQuantity()));
        String orderNum = "ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        Order order = Order.builder()
                .orderNumber(orderNum)
                .idempotencyKey(cleanIdempotencyKey)
                .user(user)
                .stock(stock)
                .type(request.getType())
                .side(request.getSide())
                .status(OrderStatus.PENDING)
                .quantity(request.getQuantity())
                .executedQuantity(0)
                .price(orderPrice)
                .totalAmount(totalAmount)
                .build();

        Order saved = orderRepository.save(order);
        Order processed = orderExecutionEngine.processOrder(saved, user, stock);

        return OrderResponse.fromEntity(processed);
    }

    @Transactional
    public OrderResponse cancelOrder(Long orderId) {
        User user = getCurrentUser();
        Order order = orderRepository.findByIdAndUser(orderId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        Order cancelled = orderExecutionEngine.cancelOrder(order, user);
        return OrderResponse.fromEntity(cancelled);
    }

    @Transactional(readOnly = true)
    public Page<OrderResponse> getUserOrders(OrderStatus status, Pageable pageable) {
        User user = getCurrentUser();
        Page<Order> page;
        if (status != null) {
            page = orderRepository.findByUserAndStatusOrderByCreatedAtDesc(user, status, pageable);
        } else {
            page = orderRepository.findByUserOrderByCreatedAtDesc(user, pageable);
        }
        return page.map(OrderResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long orderId) {
        User user = getCurrentUser();
        Order order = orderRepository.findByIdAndUser(orderId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));
        return OrderResponse.fromEntity(order);
    }
}
