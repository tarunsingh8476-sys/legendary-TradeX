package com.tradex.market;

import com.tradex.common.ApiResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/market")
public class StockController {

    private final StockService stockService;

    public StockController(StockService stockService) {
        this.stockService = stockService;
    }

    @GetMapping("/stocks")
    public ResponseEntity<ApiResponse<Page<StockResponse>>> getStocks(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String sector,
            @PageableDefault(page = 0, size = 10, sort = "symbol", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        Page<StockResponse> stocks = stockService.getStocks(query, sector, pageable);
        return ResponseEntity.ok(ApiResponse.ok("Stocks fetched successfully", stocks));
    }

    @GetMapping("/stocks/{symbol}")
    public ResponseEntity<ApiResponse<StockResponse>> getStockBySymbol(@PathVariable String symbol) {
        StockResponse stock = stockService.getStockBySymbol(symbol);
        return ResponseEntity.ok(ApiResponse.ok("Stock details fetched successfully", stock));
    }

    @PostMapping("/stocks/simulate-ticks")
    public ResponseEntity<ApiResponse<List<StockResponse>>> simulatePriceTicks() {
        List<StockResponse> updatedStocks = stockService.simulatePriceFluctuations();
        return ResponseEntity.ok(ApiResponse.ok("Simulated stock price ticks successfully", updatedStocks));
    }
}
