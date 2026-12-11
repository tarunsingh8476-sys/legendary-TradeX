package com.tradex.auth;

import com.tradex.user.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileResponse {

    private Long id;
    private String email;
    private String fullName;
    private Role role;
    private String authProvider;
    private boolean emailVerified;
    private LocalDateTime createdAt;
}
