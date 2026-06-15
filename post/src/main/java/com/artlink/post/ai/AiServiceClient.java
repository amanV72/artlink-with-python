package com.artlink.post.ai;

import com.artlink.post.ai.dto.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

/**
 * AiServiceClient — the ONLY class that calls the Python AI service.
 *
 * Inject this into PostService:
 *   @Autowired private AiServiceClient aiClient;
 *
 * All methods return Mono<T>. Call .block() for synchronous use in PostService.
 *
 * Covered endpoints:
 *   1. moderateText()        → POST /ai/moderate/text
 *   2. moderateImage()       → POST /ai/moderate/image   (multipart)
 *   3. tagContent()          → POST /ai/tag-content      (multipart)
 *   4. createPostEmbedding() → POST /ai/embeddings/post
 *   5. getRecommendations()  → POST /ai/recommend/feed
 *   6. healthCheck()         → GET  /health
 */
@Slf4j
@Service
public class AiServiceClient {

    private final WebClient webClient;

    public AiServiceClient(@Qualifier("aiServiceWebClient") WebClient webClient) {
        this.webClient = webClient;
    }

    // ─────────────────────── SERVICE 1 — MODERATION ────────────────────────────

    /**
     * Moderate text content (caption, comment, bio, etc.).
     *
     * @param userId      Keycloak user ID of the submitter
     * @param contentType "POST_CAPTION" | "COMMENT" | "BIO" | "GIG_DESCRIPTION"
     * @param text        The text to analyse
     * @return ModerationResult: { safe, action (SAFE/REVIEW/BLOCK), scores, reason }
     */
    public Mono<ModerationResult> moderateText(String userId, String contentType, String text) {
        Map<String, Object> body = Map.of(
                "userId",      userId,
                "contentType", contentType,
                "text",        text
        );

        log.debug("[AI] POST /ai/moderate/text | userId={} contentType={}", userId, contentType);

        return webClient.post()
                .uri("/ai/moderate/text")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(ModerationResult.class)
                .doOnSuccess(r -> log.info("[AI] Text moderation | userId={} action={}", userId, r.action()))
                .doOnError(e -> log.error("[AI] Text moderation failed | userId={} error={}", userId, e.getMessage()))
                .onErrorReturn(WebClientResponseException.class, ModerationResult.fallbackSafe())
                .onErrorReturn(Exception.class, ModerationResult.fallbackSafe());
    }

    /**
     * Moderate an uploaded image.
     *
     * @param userId      Keycloak user ID
     * @param imageBytes  Raw bytes of the image file
     * @param filename    Original filename (e.g. "photo.jpg")
     * @return ModerationResult: { safe, action, scores (explicit/violence/...), reason }
     */
    public Mono<ModerationResult> moderateImage(String userId, byte[] imageBytes, String filename) {
        MultipartBodyBuilder builder = new MultipartBodyBuilder();
        builder.part("userId",      userId);
        builder.part("contentType", "POST_IMAGE");
        builder.part("file", new ByteArrayResource(imageBytes) {
            @Override public String getFilename() { return filename; }
        }).header("Content-Disposition",
                "form-data; name=\"file\"; filename=\"" + filename + "\"");

        log.debug("[AI] POST /ai/moderate/image | userId={} filename={}", userId, filename);

        return webClient.post()
                .uri("/ai/moderate/image")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(builder.build()))
                .retrieve()
                .bodyToMono(ModerationResult.class)
                .doOnSuccess(r -> log.info("[AI] Image moderation | userId={} action={}", userId, r.action()))
                .doOnError(e -> log.error("[AI] Image moderation failed | userId={} error={}", userId, e.getMessage()))
                .onErrorReturn(WebClientResponseException.class, ModerationResult.fallbackSafe())
                .onErrorReturn(Exception.class, ModerationResult.fallbackSafe());
    }

    // ─────────────────────── SERVICE 3 — TAGGING ───────────────────────────────

    /**
     * Generate AI tags, genres, moods for a post.
     * Call ONLY after moderation returns SAFE.
     *
     * @param postId     MongoDB post ID (already saved with PENDING_AI_REVIEW status)
     * @param caption    Post caption text
     * @param mediaType  "IMAGE" | "TEXT" | "VIDEO" | "AUDIO"
     * @param imageBytes Raw image bytes (null for TEXT posts)
     * @param filename   Original image filename (null for TEXT posts)
     * @return TaggingResult: { tags, genres, mood, artistCategories, confidence }
     */
    public Mono<TaggingResult> tagContent(
            String postId, String caption, String mediaType,
            byte[] imageBytes, String filename
    ) {
        MultipartBodyBuilder builder = new MultipartBodyBuilder();
        builder.part("postId",    postId);
        builder.part("caption",   caption);
        builder.part("mediaType", mediaType);

        if (imageBytes != null && filename != null) {
            builder.part("imageFile", new ByteArrayResource(imageBytes) {
                @Override public String getFilename() { return filename; }
            }).header("Content-Disposition",
                    "form-data; name=\"imageFile\"; filename=\"" + filename + "\"");
        }

        log.debug("[AI] POST /ai/tag-content | postId={} mediaType={}", postId, mediaType);

        return webClient.post()
                .uri("/ai/tag-content")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(BodyInserters.fromMultipartData(builder.build()))
                .retrieve()
                .bodyToMono(TaggingResult.class)
                .doOnSuccess(r -> log.info("[AI] Tagging | postId={} genres={} confidence={}", postId, r.genres(), r.confidence()))
                .doOnError(e -> log.error("[AI] Tagging failed | postId={} error={}", postId, e.getMessage()));
    }

    // ─────────────────────── SERVICE 3 — EMBEDDINGS ────────────────────────────

    /**
     * Store a semantic embedding in ChromaDB for a post.
     * Call AFTER tagContent() succeeds. This is the final step before PUBLISHED.
     *
     * @param postId        MongoDB post ID
     * @param embeddingText caption + " " + join(tags) + " " + join(genres)
     * @param metadata      { userId, genres, tags, createdAt (ISO), likes: 0, comments: 0, saves: 0 }
     * @return EmbeddingResult: { postId, embeddingStored: true, vectorId: "POST_{id}" }
     */
    public Mono<EmbeddingResult> createPostEmbedding(
            String postId, String embeddingText, Map<String, Object> metadata
    ) {
        Map<String, Object> body = Map.of(
                "postId",   postId,
                "text",     embeddingText,
                "metadata", metadata
        );

        log.debug("[AI] POST /ai/embeddings/post | postId={}", postId);

        return webClient.post()
                .uri("/ai/embeddings/post")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(EmbeddingResult.class)
                .doOnSuccess(r -> log.info("[AI] Embedding stored | postId={} vectorId={}", postId, r.vectorId()))
                .doOnError(e -> log.error("[AI] Embedding failed | postId={} error={}", postId, e.getMessage()));
    }

    // ─────────────────────── SERVICE 2 — RECOMMENDATION ───────────────────────

    /**
     * Get personalized feed recommendations for a user.
     * Spring Boot must gather all user context before calling this.
     *
     * @param userId             Keycloak user ID
     * @param genres             User's genre preferences (e.g. ["hip hop", "digital art"])
     * @param recentSearches     Last 10 search strings from MongoDB search_history
     * @param likedTags          Tags from posts the user liked/saved
     * @param followedUserIds    IDs of users this user follows
     * @param alreadySeenPostIds Post IDs already shown to this user
     * @param limit              Max recommendations to return (default 20)
     * @return RecommendationResponse with ranked list of { targetType, targetId, score, reason }
     */
    public Mono<RecommendationResponse> getRecommendations(
            String userId,
            List<String> genres,
            List<String> recentSearches,
            List<String> likedTags,
            List<String> followedUserIds,
            List<String> alreadySeenPostIds,
            int limit
    ) {
        Map<String, Object> body = Map.of(
                "userId",             userId,
                "genres",             genres,
                "recentSearches",     recentSearches,
                "likedTags",          likedTags,
                "followedUserIds",    followedUserIds,
                "alreadySeenPostIds", alreadySeenPostIds,
                "limit",              limit
        );

        log.debug("[AI] POST /ai/recommend/feed | userId={} limit={}", userId, limit);

        return webClient.post()
                .uri("/ai/recommend/feed")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(RecommendationResponse.class)
                .doOnSuccess(r -> log.info("[AI] Recommendations | userId={} count={}", userId,
                        r.recommendations() != null ? r.recommendations().size() : 0))
                .doOnError(e -> log.error("[AI] Recommendations failed | userId={} error={}", userId, e.getMessage()))
                .onErrorReturn(WebClientResponseException.class, RecommendationResponse.empty())
                .onErrorReturn(Exception.class, RecommendationResponse.empty());
    }

    // ─────────────────────── HEALTH ────────────────────────────────────────────

    /**
     * Check if the Python AI service is up and all models are loaded.
     * Call on Spring Boot startup or before the first post upload.
     */
    public Mono<Map> healthCheck() {
        return webClient.get()
                .uri("/health")
                .retrieve()
                .bodyToMono(Map.class)
                .doOnSuccess(r -> log.info("[AI] Health: {}", r.get("status")))
                .doOnError(e -> log.error("[AI] Health check failed: {}", e.getMessage()));
    }
}
