package com.tradex.ledger;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
public class LedgerService {

    private final LedgerEntryRepository ledgerEntryRepository;

    public LedgerService(LedgerEntryRepository ledgerEntryRepository) {
        this.ledgerEntryRepository = ledgerEntryRepository;
    }

    /**
     * Appends an immutable ledger entry.
     * Uses MANDATORY or REQUIRED propagation to guarantee it runs within an existing financial transaction.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public LedgerEntry recordEntry(
            Long userId,
            BigDecimal amount,
            LedgerEntryType type,
            BigDecimal balanceAfter,
            LedgerCategory category,
            String referenceId,
            String description
    ) {
        LedgerEntry entry = LedgerEntry.builder()
                .userId(userId)
                .amount(amount)
                .type(type)
                .balanceAfter(balanceAfter)
                .category(category)
                .referenceId(referenceId)
                .description(description)
                .build();

        return ledgerEntryRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public Page<LedgerResponse> getUserLedgerEntries(Long userId, Pageable pageable) {
        return ledgerEntryRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable)
                .map(LedgerResponse::fromEntity);
    }
}
