package com.artlink.post.ai.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * Maps the JSON response from:
 *   POST /ai/embeddings/post
 *
 * Example:
 * { "postId": 101, "embeddingStored": true, "vectorId": "POST_101" }
 *
 * vectorId is always "POST_{postId}". Save it to MongoDB post_ai_metadata.embedding.vectorId.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record EmbeddingResult(
        String  postId,
        boolean embeddingStored,
        String  vectorId
) {}
