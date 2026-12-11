package com.tradex.trade;

import com.tradex.exception.ResourceNotFoundException;
import com.tradex.order.Order;
import com.tradex.order.OrderRepository;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TradeService {

    private final TradeRepository tradeRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public TradeService(TradeRepository tradeRepository, OrderRepository orderRepository, UserRepository userRepository) {
        this.tradeRepository = tradeRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    @Transactional(readOnly = true)
    public Page<TradeResponse> getUserTrades(Pageable pageable) {
        User user = getCurrentUser();
        return tradeRepository.findByUserOrderByExecutedAtDesc(user, pageable)
                .map(TradeResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    public List<TradeResponse> getTradesForOrder(Long orderId) {
        User user = getCurrentUser();
        Order order = orderRepository.findByIdAndUser(orderId, user)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));

        return tradeRepository.findByOrder(order)
                .stream()
                .map(TradeResponse::fromEntity)
                .toList();
    }
}
