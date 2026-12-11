package com.tradex.trade;

import com.tradex.order.Order;
import com.tradex.user.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TradeRepository extends JpaRepository<Trade, Long> {

    Page<Trade> findByUserOrderByExecutedAtDesc(User user, Pageable pageable);

    List<Trade> findByOrder(Order order);

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(t.realizedPnL), 0) FROM Trade t WHERE t.user = :user AND t.side = com.tradex.order.OrderSide.SELL")
    java.math.BigDecimal calculateTotalRealizedPnL(@org.springframework.data.repository.query.Param("user") User user);

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(t.totalAmount), 0) FROM Trade t")
    java.math.BigDecimal calculateTotalPlatformVolume();
}
