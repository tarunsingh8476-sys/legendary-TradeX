package com.tradex.portfolio;

import com.tradex.common.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/portfolio")
public class PortfolioController {

    private final PortfolioService portfolioService;

    public PortfolioController(PortfolioService portfolioService) {
        this.portfolioService = portfolioService;
    }

    @GetMapping("/holdings")
    public ResponseEntity<ApiResponse<List<HoldingResponse>>> getUserHoldings() {
        List<HoldingResponse> holdings = portfolioService.getUserHoldings();
        return ResponseEntity.ok(ApiResponse.ok("User holdings fetched successfully", holdings));
    }

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<PortfolioSummaryResponse>> getPortfolioSummary() {
        PortfolioSummaryResponse summary = portfolioService.getPortfolioSummary();
        return ResponseEntity.ok(ApiResponse.ok("Portfolio summary calculated successfully", summary));
    }
}
