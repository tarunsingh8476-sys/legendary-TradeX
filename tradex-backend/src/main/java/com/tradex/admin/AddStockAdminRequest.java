package com.tradex.admin;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AddStockAdminRequest {

    @NotBlank(message = "Stock symbol is required")
    private String symbol;

    @NotBlank(message = "Company name is required")
    private String companyName;

    @NotBlank(message = "Sector is required")
    private String sector;

    @NotNull(message = "Current price is required")
    @DecimalMin(value = "0.05", message = "Price must be at least ₹0.05")
    private BigDecimal currentPrice;

    @NotNull(message = "Previous close price is required")
    @DecimalMin(value = "0.05", message = "Previous close price must be at least ₹0.05")
    private BigDecimal previousClosePrice;
}
