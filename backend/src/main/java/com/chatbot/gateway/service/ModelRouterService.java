package com.chatbot.gateway.service;

import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

@Service
public class ModelRouterService {

    private final VllmService vllmService;

    public ModelRouterService(VllmService vllmService) {
        this.vllmService = vllmService;
    }

    public Flux<String> stream(String message) {
        return vllmService.stream(message);
    }
}
