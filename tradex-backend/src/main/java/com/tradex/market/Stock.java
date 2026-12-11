package com.tradex.market;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

@Entity
@Table(name = "stocks", indexes = {
        @Index(name = "idx_stock_symbol", columnList = "symbol", unique = true),
        @Index(name = "idx_stock_sector", columnList = "sector")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Stock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String symbol;

    @Column(nullable = false, length = 100)
    private String companyName;

    @Column(nullable = false, length = 50)
    private String sector;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal currentPrice;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal previousClosePrice;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal dayHigh;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal dayLow;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal changeAmount;

    @Column(nullable = false, precision = 6, scale = 2)
    private BigDecimal changePercentage;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void calculateChanges() {
        this.updatedAt = LocalDateTime.now();
        if (this.currentPrice != null && this.previousClosePrice != null && this.previousClosePrice.compareTo(BigDecimal.ZERO) > 0) {
            this.changeAmount = this.currentPrice.subtract(this.previousClosePrice);
            this.changePercentage = this.changeAmount
                    .divide(this.previousClosePrice, 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(2, RoundingMode.HALF_UP);
        }
    }
}
