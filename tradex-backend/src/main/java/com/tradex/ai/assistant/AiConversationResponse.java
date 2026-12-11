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
public class AiConversationResponse {

    private String conversationId;
    private String title;
    private Integer messageCount;
    private LocalDateTime updatedAt;
    private List<AiMessageResponse> messages;
}
