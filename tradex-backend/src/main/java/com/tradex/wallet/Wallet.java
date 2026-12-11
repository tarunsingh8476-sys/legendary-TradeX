package com.tradex.wallet;

import com.tradex.exception.BadRequestException;
import com.tradex.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "wallets", uniqueConstraints = {
        @UniqueConstraint(name = "uk_wallet_user", columnNames = {"user_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Wallet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal balance = BigDecimal.ZERO;

    @Column(nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal reservedBalance = BigDecimal.ZERO;

    /**
     * Optimistic locking version field.
     * Prevents race conditions and lost updates during concurrent financial operations.
     */
    @Version
    private Long version;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.balance == null) {
            this.balance = BigDecimal.ZERO;
        }
        if (this.reservedBalance == null) {
            this.reservedBalance = BigDecimal.ZERO;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public BigDecimal getAvailableBalance() {
        return this.balance.subtract(this.reservedBalance);
    }

    public void deposit(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Deposit amount must be strictly greater than zero");
        }
        this.balance = this.balance.add(amount);
    }

    public void withdraw(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Withdrawal amount must be strictly greater than zero");
        }
        if (getAvailableBalance().compareTo(amount) < 0) {
            throw new BadRequestException("Insufficient available balance. Available: ₹" + getAvailableBalance() + ", Requested: ₹" + amount);
        }
        this.balance = this.balance.subtract(amount);
    }

    public void reserve(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Reserve amount must be greater than zero");
        }
        if (getAvailableBalance().compareTo(amount) < 0) {
            throw new BadRequestException("Insufficient available balance to reserve funds for order. Available: ₹" + getAvailableBalance());
        }
        this.reservedBalance = this.reservedBalance.add(amount);
    }

    public void releaseReservation(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Release amount must be greater than zero");
        }
        if (this.reservedBalance.compareTo(amount) < 0) {
            throw new BadRequestException("Cannot release more than currently reserved. Reserved: ₹" + this.reservedBalance);
        }
        this.reservedBalance = this.reservedBalance.subtract(amount);
    }

    public void deductReserved(BigDecimal amount) {
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("Deduct amount must be greater than zero");
        }
        if (this.reservedBalance.compareTo(amount) < 0 || this.balance.compareTo(amount) < 0) {
            throw new BadRequestException("Inconsistent balance state during trade settlement");
        }
        this.reservedBalance = this.reservedBalance.subtract(amount);
        this.balance = this.balance.subtract(amount);
    }
}
