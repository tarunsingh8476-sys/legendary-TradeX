package com.tradex.ai.assistant;

import com.tradex.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.util.List;

@RestController
@RequestMapping("/api/ai")
public class AiAssistantController {

    private final PythonAdkBridgeService pythonAdkBridgeService;

    public AiAssistantController(PythonAdkBridgeService pythonAdkBridgeService) {
        this.pythonAdkBridgeService = pythonAdkBridgeService;
    }

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<AiChatResponse>> chat(
            @RequestHeader("Authorization") String authHeader,
            @Valid @RequestBody AiChatRequest request
    ) {
        AiChatResponse response = pythonAdkBridgeService.chat(authHeader, request);
        return ResponseEntity.ok(ApiResponse.ok("AI response generated via Google ADK", response));
    }

    @PostMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<StreamingResponseBody> streamChat(
            @RequestHeader("Authorization") String authHeader,
            @Valid @RequestBody AiChatRequest request
    ) {
        StreamingResponseBody stream = pythonAdkBridgeService.streamChat(authHeader, request);
        return ResponseEntity.ok()
                .contentType(MediaType.TEXT_EVENT_STREAM)
                .body(stream);
    }

    @GetMapping("/conversations")
    public ResponseEntity<ApiResponse<List<AiConversationResponse>>> getConversations(
            @RequestHeader("Authorization") String authHeader
    ) {
        List<AiConversationResponse> conversations = pythonAdkBridgeService.listConversations(authHeader);
        return ResponseEntity.ok(ApiResponse.ok("AI conversations fetched successfully", conversations));
    }

    @GetMapping("/conversations/{conversationId}")
    public ResponseEntity<ApiResponse<AiConversationResponse>> getConversation(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable String conversationId
    ) {
        AiConversationResponse conversation = pythonAdkBridgeService.getConversation(authHeader, conversationId);
        return ResponseEntity.ok(ApiResponse.ok("Conversation history fetched successfully", conversation));
    }

    @DeleteMapping("/conversations/{conversationId}")
    public ResponseEntity<ApiResponse<Void>> deleteConversation(
            @RequestHeader("Authorization") String authHeader,
            @PathVariable String conversationId
    ) {
        pythonAdkBridgeService.deleteConversation(authHeader, conversationId);
        return ResponseEntity.ok(ApiResponse.ok("Conversation deleted successfully", null));
    }
}
