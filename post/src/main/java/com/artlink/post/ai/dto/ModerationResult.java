package com.artlink.post.ai.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.Map;

/**
 * Maps the JSON response from:
 *   POST /ai/moderate/text
 *   POST /ai/moderate/image
 *
 * Example (text):
 * { "safe": true, "action": "SAFE", "scores": { "toxicity": 0.04, ... }, "reason": null }
 *
 * action values: "SAFE" | "REVIEW" | "BLOCK"
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record ModerationResult(
        boolean safe,
        String  action,
        Map<String, Double> scores,
        String  reason
) {
    /** Fallback when the AI service is unreachable — defaults to SAFE to avoid blocking all posts. */
    public static ModerationResult fallbackSafe() {
        return new ModerationResult(true, "SAFE", Map.of(), null);
    }

    public boolean isBlocked()     { return "BLOCK".equals(action); }
    public boolean needsReview()   { return "REVIEW".equals(action); }
}
