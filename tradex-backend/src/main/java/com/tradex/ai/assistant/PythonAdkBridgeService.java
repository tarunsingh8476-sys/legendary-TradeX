package com.tradex.ai.assistant;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tradex.exception.BadRequestException;
import com.tradex.exception.ResourceNotFoundException;
import lombok.Data;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Forwards /api/ai/** requests from Spring Boot (port 8080) to the Python
 * FastAPI + Google ADK Agentic AI service (port 8000).
 */
@Service
public class PythonAdkBridgeService {

    private final String pythonAdkUrl;
    private final RestClient restClient;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public PythonAdkBridgeService(
            @Value("${tradex.ai.python-adk.url:http://localhost:8000}") String pythonAdkUrl,
            ObjectMapper objectMapper
    ) {
        String normalizedUrl = pythonAdkUrl.trim().replaceAll("/+$", "");
        if (!normalizedUrl.isEmpty() && !normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://")) {
            normalizedUrl = "https://" + normalizedUrl;
        }
        this.pythonAdkUrl = normalizedUrl;
        this.objectMapper = objectMapper;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(15));
        factory.setReadTimeout(Duration.ofSeconds(60));

        this.restClient = RestClient.builder()
                .baseUrl(this.pythonAdkUrl)
                .requestFactory(factory)
                .build();

        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public AiChatResponse chat(String authHeader, AiChatRequest request) {
        try {
            PythonChatRequest body = new PythonChatRequest(request.getMessage(), request.getConversationId());
            PythonChatResponse pyRes = restClient.post()
                    .uri("/ai/chat")
                    .header("Authorization", authHeader)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> {
                        if (res.getStatusCode().value() == 404) {
                            throw new ResourceNotFoundException("Conversation not found");
                        }
                        throw new BadRequestException("AI service rejected request: " + res.getStatusCode());
                    })
                    .body(PythonChatResponse.class);

            if (pyRes == null) {
                throw new BadRequestException("Empty response from Python Google ADK service");
            }

            return AiChatResponse.builder()
                    .conversationId(pyRes.getConversationId())
                    .reply(pyRes.getReply())
                    .engine("python-google-adk")
                    .toolsUsed(pyRes.getToolsUsed() != null ? pyRes.getToolsUsed() : List.of())
                    .liveLlmUsed(pyRes.isLiveLlmUsed())
                    .disclaimer(pyRes.getDisclaimer())
                    .timestamp(pyRes.getTimestamp() != null ? pyRes.getTimestamp() : LocalDateTime.now())
                    .build();
        } catch (ResourceNotFoundException | BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException(
                    "Python Google ADK AI service is unreachable at " + pythonAdkUrl + ": " + ex.getMessage()
            );
        }
    }

    public StreamingResponseBody streamChat(String authHeader, AiChatRequest request) {
        return outputStream -> {
            try {
                String jsonBody = objectMapper.writeValueAsString(
                        new PythonChatRequest(request.getMessage(), request.getConversationId())
                );

                HttpRequest httpReq = HttpRequest.newBuilder()
                        .uri(URI.create(pythonAdkUrl + "/ai/chat/stream"))
                        .header("Authorization", authHeader)
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                        .build();

                HttpResponse<InputStream> response = httpClient.send(
                        httpReq, HttpResponse.BodyHandlers.ofInputStream()
                );

                try (InputStream in = response.body()) {
                    byte[] buffer = new byte[1024];
                    int bytesRead;
                    while ((bytesRead = in.read(buffer)) != -1) {
                        outputStream.write(buffer, 0, bytesRead);
                        outputStream.flush();
                    }
                }
            } catch (Exception ex) {
                String errChunk = "data: [Error: Python Google ADK service unreachable at " + pythonAdkUrl + "]\n\n";
                outputStream.write(errChunk.getBytes());
                outputStream.flush();
            }
        };
    }

    public List<AiConversationResponse> listConversations(String authHeader) {
        try {
            List<PythonConversationSummary> pyList = restClient.get()
                    .uri("/ai/conversations")
                    .header("Authorization", authHeader)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (pyList == null) {
                return List.of();
            }

            return pyList.stream()
                    .map(c -> AiConversationResponse.builder()
                            .conversationId(c.getConversationId())
                            .title(c.getTitle())
                            .messageCount(c.getMessageCount())
                            .updatedAt(c.getUpdatedAt())
                            .build())
                    .toList();
        } catch (Exception ex) {
            throw new BadRequestException(
                    "Python Google ADK AI service is unreachable at " + pythonAdkUrl + ": " + ex.getMessage()
            );
        }
    }

    public AiConversationResponse getConversation(String authHeader, String conversationId) {
        try {
            PythonConversationDetail pyDetail = restClient.get()
                    .uri("/ai/conversations/{id}", conversationId)
                    .header("Authorization", authHeader)
                    .retrieve()
                    .body(PythonConversationDetail.class);

            if (pyDetail == null) {
                throw new ResourceNotFoundException("Conversation not found with id: " + conversationId);
            }

            List<AiMessageResponse> msgs = pyDetail.getMessages() == null ? List.of() : pyDetail.getMessages().stream()
                    .map(m -> AiMessageResponse.builder()
                            .role(m.getRole())
                            .content(m.getContent())
                            .createdAt(m.getTimestamp())
                            .build())
                    .toList();

            return AiConversationResponse.builder()
                    .conversationId(pyDetail.getConversationId())
                    .title(pyDetail.getTitle())
                    .messageCount(msgs.size())
                    .updatedAt(pyDetail.getUpdatedAt())
                    .messages(msgs)
                    .build();
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ResourceNotFoundException("Conversation not found with id: " + conversationId);
        } catch (ResourceNotFoundException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadRequestException(
                    "Python Google ADK AI service is unreachable at " + pythonAdkUrl + ": " + ex.getMessage()
            );
        }
    }

    public void deleteConversation(String authHeader, String conversationId) {
        try {
            restClient.delete()
                    .uri("/ai/conversations/{id}", conversationId)
                    .header("Authorization", authHeader)
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ResourceNotFoundException("Conversation not found with id: " + conversationId);
        } catch (Exception ex) {
            throw new BadRequestException(
                    "Python Google ADK AI service is unreachable at " + pythonAdkUrl + ": " + ex.getMessage()
            );
        }
    }

    // --- Internal DTOs matching Python FastAPI JSON ---

    private record PythonChatRequest(String message, String conversationId) {}

    @Data
    private static class PythonChatResponse {
        @JsonProperty("conversation_id")
        private String conversationId;
        private String reply;
        @JsonProperty("tools_used")
        private List<String> toolsUsed;
        @JsonProperty("live_llm_used")
        private boolean liveLlmUsed;
        private String disclaimer;
        private LocalDateTime timestamp;
    }

    @Data
    private static class PythonConversationSummary {
        @JsonProperty("conversation_id")
        private String conversationId;
        private String title;
        @JsonProperty("message_count")
        private Integer messageCount;
        @JsonProperty("updated_at")
        private LocalDateTime updatedAt;
    }

    @Data
    private static class PythonConversationDetail {
        @JsonProperty("conversation_id")
        private String conversationId;
        private String title;
        @JsonProperty("updated_at")
        private LocalDateTime updatedAt;
        private List<PythonMessageItem> messages;
    }

    @Data
    private static class PythonMessageItem {
        private String role;
        private String content;
        private LocalDateTime timestamp;
    }
}
