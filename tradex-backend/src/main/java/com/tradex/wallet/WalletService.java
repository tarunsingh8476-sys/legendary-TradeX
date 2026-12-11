package com.tradex.wallet;

import com.tradex.exception.ResourceNotFoundException;
import com.tradex.ledger.LedgerCategory;
import com.tradex.ledger.LedgerEntryType;
import com.tradex.ledger.LedgerService;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
public class WalletService {

    public static final BigDecimal INITIAL_VIRTUAL_BALANCE = BigDecimal.valueOf(100000.00);

    private final WalletRepository walletRepository;
    private final WalletTransactionRepository walletTransactionRepository;
    private final LedgerService ledgerService;
    private final UserRepository userRepository;

    public WalletService(
            WalletRepository walletRepository,
            WalletTransactionRepository walletTransactionRepository,
            LedgerService ledgerService,
            UserRepository userRepository
    ) {
        this.walletRepository = walletRepository;
        this.walletTransactionRepository = walletTransactionRepository;
        this.ledgerService = ledgerService;
        this.userRepository = userRepository;
    }

    private User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    @Transactional
    public Wallet getOrCreateWalletForUser(User user) {
        return walletRepository.findByUser(user).orElseGet(() -> {
            Wallet newWallet = Wallet.builder()
                    .user(user)
                    .balance(INITIAL_VIRTUAL_BALANCE)
                    .reservedBalance(BigDecimal.ZERO)
                    .build();

            Wallet saved = walletRepository.save(newWallet);

            String ref = "INIT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

            ledgerService.recordEntry(
                    user.getId(),
                    INITIAL_VIRTUAL_BALANCE,
                    LedgerEntryType.CREDIT,
                    INITIAL_VIRTUAL_BALANCE,
                    LedgerCategory.ACCOUNT_OPENING,
                    ref,
                    "Initial virtual welcome bonus credit of ₹1,00,000"
            );

            WalletTransaction tx = WalletTransaction.builder()
                    .wallet(saved)
                    .amount(INITIAL_VIRTUAL_BALANCE)
                    .type(TransactionType.DEPOSIT)
                    .status(TransactionStatus.SUCCESS)
                    .balanceAfter(INITIAL_VIRTUAL_BALANCE)
                    .referenceId(ref)
                    .description("Initial virtual welcome bonus credit")
                    .build();

            walletTransactionRepository.save(tx);

            return saved;
        });
    }

    @Transactional
    public WalletResponse getWallet() {
        User currentUser = getCurrentUser();
        Wallet wallet = getOrCreateWalletForUser(currentUser);
        return WalletResponse.fromEntity(wallet);
    }

    @Transactional
    public WalletResponse depositVirtualMoney(DepositRequest request) {
        User currentUser = getCurrentUser();
        Wallet wallet = getOrCreateWalletForUser(currentUser);

        wallet.deposit(request.getAmount());
        Wallet updatedWallet = walletRepository.save(wallet);

        String ref = "DEP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        ledgerService.recordEntry(
                currentUser.getId(),
                request.getAmount(),
                LedgerEntryType.CREDIT,
                updatedWallet.getBalance(),
                LedgerCategory.VIRTUAL_DEPOSIT,
                ref,
                "Virtual wallet deposit of ₹" + request.getAmount()
        );

        WalletTransaction tx = WalletTransaction.builder()
                .wallet(updatedWallet)
                .amount(request.getAmount())
                .type(TransactionType.DEPOSIT)
                .status(TransactionStatus.SUCCESS)
                .balanceAfter(updatedWallet.getBalance())
                .referenceId(ref)
                .description("Virtual funds deposit")
                .build();

        walletTransactionRepository.save(tx);

        return WalletResponse.fromEntity(updatedWallet);
    }

    @Transactional
    public WalletResponse withdrawVirtualMoney(WithdrawRequest request) {
        User currentUser = getCurrentUser();
        Wallet wallet = getOrCreateWalletForUser(currentUser);

        wallet.withdraw(request.getAmount());
        Wallet updatedWallet = walletRepository.save(wallet);

        String ref = "WTH-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        ledgerService.recordEntry(
                currentUser.getId(),
                request.getAmount(),
                LedgerEntryType.DEBIT,
                updatedWallet.getBalance(),
                LedgerCategory.VIRTUAL_WITHDRAWAL,
                ref,
                "Virtual wallet withdrawal of ₹" + request.getAmount()
        );

        WalletTransaction tx = WalletTransaction.builder()
                .wallet(updatedWallet)
                .amount(request.getAmount())
                .type(TransactionType.WITHDRAWAL)
                .status(TransactionStatus.SUCCESS)
                .balanceAfter(updatedWallet.getBalance())
                .referenceId(ref)
                .description("Virtual funds withdrawal")
                .build();

        walletTransactionRepository.save(tx);

        return WalletResponse.fromEntity(updatedWallet);
    }

    @Transactional(readOnly = true)
    public Page<WalletTransactionResponse> getTransactions(Pageable pageable) {
        User currentUser = getCurrentUser();
        Wallet wallet = getOrCreateWalletForUser(currentUser);
        return walletTransactionRepository.findByWalletOrderByCreatedAtDesc(wallet, pageable)
                .map(WalletTransactionResponse::fromEntity);
    }

    // --- Trading Engine Lifecycle Methods (Used in Phase 6) ---

    @Transactional
    public void reserveFunds(User user, BigDecimal amount, String orderRef) {
        Wallet wallet = walletRepository.findByUserWithPessimisticLock(user)
                .orElseThrow(() -> new ResourceNotFoundException("Wallet not found for user: " + user.getId()));

        wallet.reserve(amount);
        walletRepository.save(wallet);

        ledgerService.recordEntry(
                user.getId(),
                amount,
                LedgerEntryType.DEBIT,
                wallet.getBalance(),
                LedgerCategory.ORDER_RESERVED,
                orderRef,
                "Funds reserved for order: " + orderRef
        );

        WalletTransaction tx = WalletTransaction.builder()
                .wallet(wallet)
                .amount(amount)
                .type(TransactionType.ORDER_HOLD)
                .status(TransactionStatus.SUCCESS)
                .balanceAfter(wallet.getBalance())
                .referenceId(orderRef)
                .description("Funds reserved for order " + orderRef)
                .build();

        walletTransactionRepository.save(tx);
    }

    @Transactional
    public void releaseFunds(User user, BigDecimal amount, String orderRef) {
        Wallet wallet = walletRepository.findByUserWithPessimisticLock(user)
                .orElseThrow(() -> new ResourceNotFoundException("Wallet not found for user: " + user.getId()));

        wallet.releaseReservation(amount);
        walletRepository.save(wallet);

        ledgerService.recordEntry(
                user.getId(),
                amount,
                LedgerEntryType.CREDIT,
                wallet.getBalance(),
                LedgerCategory.ORDER_RELEASED,
                orderRef,
                "Funds released from cancelled order: " + orderRef
        );

        WalletTransaction tx = WalletTransaction.builder()
                .wallet(wallet)
                .amount(amount)
                .type(TransactionType.ORDER_RELEASE)
                .status(TransactionStatus.SUCCESS)
                .balanceAfter(wallet.getBalance())
                .referenceId(orderRef)
                .description("Funds released from order " + orderRef)
                .build();

        walletTransactionRepository.save(tx);
    }

    @Transactional
    public void settleBuyTrade(User user, BigDecimal amount, String tradeRef) {
        Wallet wallet = walletRepository.findByUserWithPessimisticLock(user)
                .orElseThrow(() -> new ResourceNotFoundException("Wallet not found for user: " + user.getId()));

        wallet.deductReserved(amount);
        walletRepository.save(wallet);

        ledgerService.recordEntry(
                user.getId(),
                amount,
                LedgerEntryType.DEBIT,
                wallet.getBalance(),
                LedgerCategory.TRADE_BUY,
                tradeRef,
                "Funds deducted for executed buy trade: " + tradeRef
        );

        WalletTransaction tx = WalletTransaction.builder()
                .wallet(wallet)
                .amount(amount)
                .type(TransactionType.TRADE_DEBIT)
                .status(TransactionStatus.SUCCESS)
                .balanceAfter(wallet.getBalance())
                .referenceId(tradeRef)
                .description("Trade settlement debit for " + tradeRef)
                .build();

        walletTransactionRepository.save(tx);
    }

    @Transactional
    public void settleSellTrade(User user, BigDecimal amount, String tradeRef) {
        Wallet wallet = walletRepository.findByUserWithPessimisticLock(user)
                .orElseThrow(() -> new ResourceNotFoundException("Wallet not found for user: " + user.getId()));

        wallet.deposit(amount);
        walletRepository.save(wallet);

        ledgerService.recordEntry(
                user.getId(),
                amount,
                LedgerEntryType.CREDIT,
                wallet.getBalance(),
                LedgerCategory.TRADE_SELL,
                tradeRef,
                "Proceeds credited from executed sell trade: " + tradeRef
        );

        WalletTransaction tx = WalletTransaction.builder()
                .wallet(wallet)
                .amount(amount)
                .type(TransactionType.TRADE_CREDIT)
                .status(TransactionStatus.SUCCESS)
                .balanceAfter(wallet.getBalance())
                .referenceId(tradeRef)
                .description("Trade settlement credit for " + tradeRef)
                .build();

        walletTransactionRepository.save(tx);
    }
}
