package com.tradex.portfolio;

import com.tradex.market.Stock;
import com.tradex.user.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HoldingRepository extends JpaRepository<Holding, Long> {

    Optional<Holding> findByUserAndStock(User user, Stock stock);

    List<Holding> findByUser(User user);

    List<Holding> findByUserAndQuantityGreaterThan(User user, Integer minQuantity);
}
