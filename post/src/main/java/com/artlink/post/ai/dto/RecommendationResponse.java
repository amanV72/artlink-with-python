package com.artlink.post.ai.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/**
 * Maps the JSON response from:
 *   POST /ai/recommend/feed
 *
 * Example:
 * {
 *   "recommendations": [
 *     { "targetType": "POST", "targetId": 45, "score": 91.4, "reason": "Matches your hip hop interest" },
 *     { "targetType": "POST", "targetId": 12, "score": 86.2, "reason": "Similar to posts you liked" }
 *   ]
 * }
 *
 * After receiving:
 *   1. Extract targetIds → fetch full Post objects from MongoDB
 *   2. Re-sort by score order (not MongoDB default order)
 *   3. Attach reason strings to feed response
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record RecommendationResponse(
        List<RecommendationItem> recommendations
) {
    public static RecommendationResponse empty() {
        return new RecommendationResponse(List.of());
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RecommendationItem(
            String targetType,
            String targetId,   // Post MongoDB ObjectId (String)
            double score,
            String reason
    ) {}
}
