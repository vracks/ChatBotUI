package com.chatbot.gateway.controller;

import com.chatbot.gateway.model.ChatRequest;
import com.chatbot.gateway.service.ModelRouterService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ModelRouterService modelRouterService;

    public ChatController(ModelRouterService modelRouterService) {
        this.modelRouterService = modelRouterService;
    }

    @PostMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> streamChat(
            @Valid @RequestBody ChatRequest request,
            @AuthenticationPrincipal String subject
    ) {
        Flux<ServerSentEvent<String>> tokenEvents = modelRouterService
                .stream(request.message())
                .map(token -> ServerSentEvent.<String>builder()
                        .event("token")
                        .data(token)
                        .build());

        Flux<ServerSentEvent<String>> doneEvent = Flux.just(
                ServerSentEvent.<String>builder()
                        .event("done")
                        .data("[DONE]")
                        .build()
        );

        return tokenEvents.concatWith(doneEvent);
    }
}
