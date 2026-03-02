package com.chatbot.gateway.controller;

import com.chatbot.gateway.model.AuthRequest;
import com.chatbot.gateway.model.AuthResponse;
import com.chatbot.gateway.security.JwtUtil;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final JwtUtil jwtUtil;
    private final String appUsername;
    private final String appPassword;

    public AuthController(
            JwtUtil jwtUtil,
            @Value("${app.auth.username}") String appUsername,
            @Value("${app.auth.password}") String appPassword
    ) {
        this.jwtUtil = jwtUtil;
        this.appUsername = appUsername;
        this.appPassword = appPassword;
    }

    @PostMapping("/login")
    public Mono<AuthResponse> login(@Valid @RequestBody AuthRequest request) {
        if (!appUsername.equals(request.username()) || !appPassword.equals(request.password())) {
            return Mono.error(new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        }
        String token = jwtUtil.generateToken(request.username());
        return Mono.just(new AuthResponse(token));
    }
}
