package com.tradex.admin;

import jakarta.validation.constraints.DecimalMin;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateStockAdminRequest {

    private String companyName;
    private String sector;

    @DecimalMin(value = "0.05", message = "Price must be at least ₹0.05")
    private BigDecimal currentPrice;
}
