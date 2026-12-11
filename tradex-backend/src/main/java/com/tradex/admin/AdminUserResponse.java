package com.tradex.admin;

import com.tradex.user.Role;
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
public class AdminUserResponse {

    private Long id;
    private String email;
    private String fullName;
    private Role role;
    private boolean enabled;
    private BigDecimal walletBalance;
    private LocalDateTime createdAt;
}
