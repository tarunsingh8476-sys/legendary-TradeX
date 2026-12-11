package com.tradex.wallet;

import com.tradex.common.ApiResponse;
import com.tradex.ledger.LedgerResponse;
import com.tradex.ledger.LedgerService;
import com.tradex.user.User;
import com.tradex.user.UserRepository;
import com.tradex.exception.ResourceNotFoundException;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/wallet")
public class WalletController {

    private final WalletService walletService;
    private final LedgerService ledgerService;
    private final UserRepository userRepository;

    public WalletController(
            WalletService walletService,
            LedgerService ledgerService,
            UserRepository userRepository
    ) {
        this.walletService = walletService;
        this.ledgerService = ledgerService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<WalletResponse>> getWallet() {
        WalletResponse response = walletService.getWallet();
        return ResponseEntity.ok(ApiResponse.ok("Wallet details fetched successfully", response));
    }

    @PostMapping("/deposit")
    public ResponseEntity<ApiResponse<WalletResponse>> deposit(
            @Valid @RequestBody DepositRequest request
    ) {
        WalletResponse response = walletService.depositVirtualMoney(request);
        return ResponseEntity.ok(ApiResponse.ok("Virtual deposit successful", response));
    }

    @PostMapping("/withdraw")
    public ResponseEntity<ApiResponse<WalletResponse>> withdraw(
            @Valid @RequestBody WithdrawRequest request
    ) {
        WalletResponse response = walletService.withdrawVirtualMoney(request);
        return ResponseEntity.ok(ApiResponse.ok("Virtual withdrawal successful", response));
    }

    @GetMapping("/transactions")
    public ResponseEntity<ApiResponse<Page<WalletTransactionResponse>>> getTransactions(
            @PageableDefault(page = 0, size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<WalletTransactionResponse> response = walletService.getTransactions(pageable);
        return ResponseEntity.ok(ApiResponse.ok("Wallet transactions fetched successfully", response));
    }

    @GetMapping("/ledger")
    public ResponseEntity<ApiResponse<Page<LedgerResponse>>> getLedger(
            @PageableDefault(page = 0, size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));

        Page<LedgerResponse> response = ledgerService.getUserLedgerEntries(currentUser.getId(), pageable);
        return ResponseEntity.ok(ApiResponse.ok("Ledger audit trail fetched successfully", response));
    }
}
