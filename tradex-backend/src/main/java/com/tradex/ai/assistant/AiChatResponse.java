package com.tradex.ai.assistant;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiChatResponse {

    private String conversationId;
    private String reply;
    private String engine;
    private List<String> toolsUsed;
    private boolean liveLlmUsed;
    private String disclaimer;
    private LocalDateTime timestamp;
}
