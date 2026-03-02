package com.chatbot.gateway.security;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;

@Component
@Order(-199)
public class RateLimitWebFilter implements WebFilter {

    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final long capacity;
    private final long refillPerMinute;

    public RateLimitWebFilter(
            @Value("${app.rate-limit.capacity:20}") long capacity,
            @Value("${app.rate-limit.refill-per-minute:20}") long refillPerMinute
    ) {
        this.capacity = capacity;
        this.refillPerMinute = refillPerMinute;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String path = exchange.getRequest().getPath().value();

        if (!path.startsWith("/api/")) {
            return chain.filter(exchange);
        }

        return exchange.getPrincipal()
                .map(p -> p.getName())
                .defaultIfEmpty("anonymous")
                .flatMap(username -> {
                    Bucket bucket = buckets.computeIfAbsent(username, this::newBucket);

                    if (bucket.tryConsume(1)) {
                        return chain.filter(exchange);
                    }

                    exchange.getResponse().setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
                    exchange.getResponse().getHeaders().set("Retry-After", "60");
                    return exchange.getResponse().setComplete();
                });
    }

    private Bucket newBucket(String username) {
        Bandwidth limit = Bandwidth.builder()
                .capacity(capacity)
                .refillGreedy(refillPerMinute, Duration.ofMinutes(1))
                .build();
        return Bucket.builder()
                .addLimit(limit)
                .build();
    }
}
