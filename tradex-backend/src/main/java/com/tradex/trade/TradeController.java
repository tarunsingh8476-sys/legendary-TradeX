package com.tradex.trade;

import com.tradex.common.ApiResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/trades")
public class TradeController {

    private final TradeService tradeService;

    public TradeController(TradeService tradeService) {
        this.tradeService = tradeService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<TradeResponse>>> getUserTrades(
            @PageableDefault(page = 0, size = 10, sort = "executedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<TradeResponse> response = tradeService.getUserTrades(pageable);
        return ResponseEntity.ok(ApiResponse.ok("User trade history retrieved successfully", response));
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ApiResponse<List<TradeResponse>>> getTradesForOrder(@PathVariable Long orderId) {
        List<TradeResponse> response = tradeService.getTradesForOrder(orderId);
        return ResponseEntity.ok(ApiResponse.ok("Order trades retrieved successfully", response));
    }
}
