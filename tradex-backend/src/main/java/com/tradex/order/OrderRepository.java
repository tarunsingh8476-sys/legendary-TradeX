package com.tradex.order;

import com.tradex.user.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    Page<Order> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);

    Page<Order> findByUserAndStatusOrderByCreatedAtDesc(User user, OrderStatus status, Pageable pageable);

    Optional<Order> findByIdAndUser(Long id, User user);

    Optional<Order> findByOrderNumberAndUser(String orderNumber, User user);

    Optional<Order> findByUserAndIdempotencyKey(User user, String idempotencyKey);

    List<Order> findByStatus(OrderStatus status);
}
