package com.tradex.admin;

import com.tradex.common.ApiResponse;
import com.tradex.market.StockResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<Page<AdminUserResponse>>> getAllUsers(
            @PageableDefault(page = 0, size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<AdminUserResponse> users = adminService.getAllUsers(pageable);
        return ResponseEntity.ok(ApiResponse.ok("Users fetched successfully", users));
    }

    @PatchMapping("/users/{id}/toggle-status")
    public ResponseEntity<ApiResponse<AdminUserResponse>> toggleUserStatus(@PathVariable Long id) {
        AdminUserResponse response = adminService.toggleUserStatus(id);
        return ResponseEntity.ok(ApiResponse.ok("User status updated successfully", response));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<AdminPlatformStatsResponse>> getPlatformStats() {
        AdminPlatformStatsResponse stats = adminService.getPlatformStats();
        return ResponseEntity.ok(ApiResponse.ok("Platform statistics fetched successfully", stats));
    }

    @PostMapping("/stocks")
    public ResponseEntity<ApiResponse<StockResponse>> addNewStock(
            @Valid @RequestBody AddStockAdminRequest request
    ) {
        StockResponse response = adminService.addNewStock(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("New stock added successfully", response));
    }

    @PutMapping("/stocks/{id}")
    public ResponseEntity<ApiResponse<StockResponse>> updateStock(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStockAdminRequest request
    ) {
        StockResponse response = adminService.updateStock(id, request);
        return ResponseEntity.ok(ApiResponse.ok("Stock updated successfully", response));
    }
}
