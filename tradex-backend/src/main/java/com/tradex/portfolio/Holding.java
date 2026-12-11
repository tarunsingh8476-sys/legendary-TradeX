package com.tradex.portfolio;

import com.tradex.exception.BadRequestException;
import com.tradex.market.Stock;
import com.tradex.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

@Entity
@Table(name = "holdings", uniqueConstraints = {
        @UniqueConstraint(name = "uk_user_stock_holding", columnNames = {"user_id", "stock_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Holding {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "stock_id", nullable = false)
    private Stock stock;

    @Column(nullable = false)
    @Builder.Default
    private Integer quantity = 0;

    @Column(nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal averageBuyPrice = BigDecimal.ZERO;

    @Column(nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal totalInvestment = BigDecimal.ZERO;

    @Version
    private Long version;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public void addShares(int additionalQty, BigDecimal buyPrice) {
        if (additionalQty <= 0) {
            throw new BadRequestException("Quantity to add must be positive");
        }

        BigDecimal additionalCost = buyPrice.multiply(BigDecimal.valueOf(additionalQty));
        BigDecimal newTotalInvestment = this.totalInvestment.add(additionalCost);
        int newTotalQty = this.quantity + additionalQty;

        this.quantity = newTotalQty;
        this.totalInvestment = newTotalInvestment;
        this.averageBuyPrice = newTotalInvestment.divide(BigDecimal.valueOf(newTotalQty), 2, RoundingMode.HALF_UP);
    }

    public void removeShares(int deductQty) {
        if (deductQty <= 0) {
            throw new BadRequestException("Quantity to deduct must be positive");
        }
        if (this.quantity < deductQty) {
            throw new BadRequestException("Insufficient stock holdings. Available: " + this.quantity + ", Requested: " + deductQty);
        }

        this.quantity -= deductQty;
        this.totalInvestment = this.averageBuyPrice.multiply(BigDecimal.valueOf(this.quantity)).setScale(2, RoundingMode.HALF_UP);
    }
}
