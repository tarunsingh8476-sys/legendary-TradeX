package com.tradex.ledger;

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
public class LedgerResponse {

    private Long id;
    private Long userId;
    private BigDecimal amount;
    private LedgerEntryType type;
    private BigDecimal balanceAfter;
    private LedgerCategory category;
    private String referenceId;
    private String description;
    private LocalDateTime createdAt;

    public static LedgerResponse fromEntity(LedgerEntry entry) {
        return LedgerResponse.builder()
                .id(entry.getId())
                .userId(entry.getUserId())
                .amount(entry.getAmount())
                .type(entry.getType())
                .balanceAfter(entry.getBalanceAfter())
                .category(entry.getCategory())
                .referenceId(entry.getReferenceId())
                .description(entry.getDescription())
                .createdAt(entry.getCreatedAt())
                .build();
    }
}
