package com.chatbot.gateway.service;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.util.ArrayList;
import java.util.List;

@Service
public class VllmService {

    private static final String OPEN_TAG  = "<think>";
    private static final String CLOSE_TAG = "</think>";

    private final ChatClient chatClient;

    public VllmService(ChatClient chatClient) {
        this.chatClient = chatClient;
    }

    public Flux<String> stream(String message) {
        ThinkingFilter filter = new ThinkingFilter();
        return chatClient.prompt()
                .user(message)
                .stream()
                .content()
                .concatMapIterable(filter::apply)
                .concatWith(Flux.defer(() -> Flux.fromIterable(filter.flush())));
    }

    /**
     * Stateful token-by-token filter that strips {@code <think>…</think>} blocks.
     * Handles tags split across multiple tokens by buffering a small look-ahead.
     */
    private static class ThinkingFilter {

        private final StringBuilder buffer = new StringBuilder();
        private boolean inThink = false;

        List<String> apply(String token) {
            buffer.append(token);
            List<String> output = new ArrayList<>();
            processBuffer(output);
            return output;
        }

        /** Emit any buffered content that remains after the stream completes. */
        List<String> flush() {
            List<String> output = new ArrayList<>();
            if (!inThink && !buffer.isEmpty()) {
                String remaining = buffer.toString().stripLeading();
                if (!remaining.isEmpty()) {
                    output.add(remaining);
                }
                buffer.setLength(0);
            }
            return output;
        }

        private void processBuffer(List<String> output) {
            String buf = buffer.toString();
            buffer.setLength(0);

            while (true) {
                if (inThink) {
                    int closeIdx = buf.indexOf(CLOSE_TAG);
                    if (closeIdx >= 0) {
                        // Discard everything through </think>, strip leading whitespace
                        buf = buf.substring(closeIdx + CLOSE_TAG.length()).stripLeading();
                        inThink = false;
                    } else {
                        // Still inside think block — discard, but keep a tail in case
                        // </think> is split across the next token boundary
                        int keepFrom = Math.max(0, buf.length() - (CLOSE_TAG.length() - 1));
                        buffer.append(buf, keepFrom, buf.length());
                        return;
                    }
                } else {
                    int openIdx = buf.indexOf(OPEN_TAG);
                    if (openIdx >= 0) {
                        // Emit text before the opening tag, then enter think mode
                        if (openIdx > 0) {
                            output.add(buf.substring(0, openIdx));
                        }
                        buf = buf.substring(openIdx + OPEN_TAG.length());
                        inThink = true;
                    } else {
                        // No opening tag — emit safely, keeping a tail for partial-tag detection
                        int safeLen = buf.length() - (OPEN_TAG.length() - 1);
                        if (safeLen > 0) {
                            output.add(buf.substring(0, safeLen));
                            buf = buf.substring(safeLen);
                        }
                        buffer.append(buf);
                        return;
                    }
                }
            }
        }
    }
}
