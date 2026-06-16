package com.artlink.post.services;

import com.artlink.post.ai.AiServiceClient;
import com.artlink.post.ai.dto.EmbeddingResult;
import com.artlink.post.ai.dto.ModerationResult;
import com.artlink.post.ai.dto.RecommendationResponse;
import com.artlink.post.ai.dto.TaggingResult;
import com.artlink.post.dto.events.PostPublishedEvent;
import com.artlink.post.dtos.MediaDto;
import com.artlink.post.dtos.PostRequestDto;
import com.artlink.post.dtos.PostResponseDto;
import com.artlink.post.exceptions.ContentBlockedException;
import com.artlink.post.models.Media;
import com.artlink.post.models.Post;
import com.artlink.post.models.PostAiMetadata;
import com.artlink.post.repo.PostAiMetadataRepo;
import com.artlink.post.repo.PostRepo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.stream.function.StreamBridge;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;
import java.util.Comparator;

@Slf4j
@Service
@RequiredArgsConstructor
public class PostService {

    private final PostRepo postRepo;
    private final PostAiMetadataRepo aiMetadataRepo;
    private final AiServiceClient aiServiceClient;
    private final StreamBridge streamBridge;

    // ─────────────────────────── MAPPERS ───────────────────────────────────────

    public Post mapToPost(PostRequestDto requestDto, String userId) {
        Post post = new Post();
        post.setUserId(userId);
        post.setCaption(requestDto.getCaption());
        post.setTags(requestDto.getTags() != null ? requestDto.getTags() : List.of());
        post.setMedia(
                requestDto.getMediaDto() != null
                        ? requestDto.getMediaDto().stream().map(dto -> {
                            Media media = new Media();
                            media.setId(dto.getId());
                            media.setUrl(dto.getUrl());
                            media.setType(dto.getType());
                            return media;
                        }).toList()
                        : List.of()
        );
        post.setLikeCount(0);
        post.setCommentCount(0);
        post.setStatus("DRAFT");
        return post;
    }

    public PostResponseDto mapToPostResponse(Post post) {
        PostResponseDto dto = new PostResponseDto();
        dto.setId(post.getId());
        dto.setUserId(post.getUserId());
        dto.setCaption(post.getCaption());
        dto.setTags(post.getTags());
        dto.setMedia(
                post.getMedia() != null
                        ? post.getMedia().stream().map(media -> {
                            MediaDto m = new MediaDto();
                            m.setId(media.getId());
                            m.setUrl(media.getUrl());
                            m.setType(media.getType());
                            return m;
                        }).toList()
                        : List.of()
        );
        dto.setLikeCount(post.getLikeCount());
        dto.setCommentCount(post.getCommentCount());
        dto.setCreatedAt(post.getCreatedAt());
        return dto;
    }

    // ─────────────────────────── CREATE POST (AI Pipeline) ─────────────────────

    /**
     * Full AI-gated post creation flow:
     *   DRAFT → PENDING_AI_REVIEW → [moderate] → [tag] → [embed] → PUBLISHED
     *
     * @param requestDto  Post content from React
     * @param userId      Keycloak user ID of the author
     * @return Published PostResponseDto
     * @throws ContentBlockedException if AI moderation blocks the content
     */
    public PostResponseDto createPost(PostRequestDto requestDto, String userId) {
        log.info("[PostService] createPost | userId={} caption={}", userId,
                requestDto.getCaption() != null ? requestDto.getCaption().substring(0, Math.min(50, requestDto.getCaption().length())) : "");

        // ── 1. Save post immediately as PENDING ─────────────────────────────
        Post post = mapToPost(requestDto, userId);
        post.setStatus("PENDING_AI_REVIEW");
        Post saved = postRepo.save(post);
        log.info("[PostService] Post saved as PENDING | postId={}", saved.getId());

        // ── 2. Moderate text caption ─────────────────────────────────────────
        ModerationResult textResult = aiServiceClient
                .moderateText(userId, "POST_CAPTION", requestDto.getCaption() != null ? requestDto.getCaption() : "")
                .block();

        if (textResult == null) textResult = ModerationResult.fallbackSafe();

        if (textResult.isBlocked()) {
            saved.setStatus("BLOCKED");
            postRepo.save(saved);
            log.warn("[PostService] Text BLOCKED | postId={} reason={}", saved.getId(), textResult.reason());
            throw new ContentBlockedException("Your post was blocked: " + textResult.reason());
        }

        if (textResult.needsReview()) {
            saved.setStatus("NEEDS_REVIEW");
            postRepo.save(saved);
            log.info("[PostService] Text flagged for REVIEW | postId={}", saved.getId());
            saveAiMetadata(saved.getId(), userId, null, textResult, null, null, null);
            return mapToPostResponse(saved);
        }

        // ── 3. Moderate image (if post has media) ────────────────────────────
        ModerationResult imageResult = null;
        byte[]           imageBytes  = null;
        String           imageFilename = null;

        if (requestDto.getMediaDto() != null && !requestDto.getMediaDto().isEmpty()) {
            MediaDto firstMedia = requestDto.getMediaDto().get(0);
            if ("IMAGE".equalsIgnoreCase(firstMedia.getType()) && firstMedia.getUrl() != null) {
                // Download image bytes from the URL (URL is from Media Service)
                imageBytes    = fetchImageBytes(firstMedia.getUrl());
                imageFilename = extractFilename(firstMedia.getUrl());

                if (imageBytes != null) {
                    imageResult = aiServiceClient
                            .moderateImage(userId, imageBytes, imageFilename)
                            .block();

                    if (imageResult == null) imageResult = ModerationResult.fallbackSafe();

                    if (imageResult.isBlocked()) {
                        saved.setStatus("BLOCKED");
                        postRepo.save(saved);
                        log.warn("[PostService] Image BLOCKED | postId={} reason={}", saved.getId(), imageResult.reason());
                        throw new ContentBlockedException("Your image was blocked: " + imageResult.reason());
                    }

                    if (imageResult.needsReview()) {
                        saved.setStatus("NEEDS_REVIEW");
                        postRepo.save(saved);
                        log.info("[PostService] Image flagged for REVIEW | postId={}", saved.getId());
                        saveAiMetadata(saved.getId(), userId, null, textResult, imageResult, null, null);
                        return mapToPostResponse(saved);
                    }
                }
            }
        }

        // ── 4. Tag content ───────────────────────────────────────────────────
        String mediaType = (imageBytes != null) ? "IMAGE" : "TEXT";
        TaggingResult tagging = null;
        try {
            tagging = aiServiceClient
                    .tagContent(saved.getId(), requestDto.getCaption(), mediaType, imageBytes, imageFilename)
                    .block();
        } catch (Exception e) {
            log.warn("[PostService] Tagging failed (non-fatal) | postId={} error={}", saved.getId(), e.getMessage());
        }

        if (tagging == null) {
            // Tagging is non-fatal — publish with whatever tags the user provided
            tagging = new TaggingResult(
                    requestDto.getTags() != null ? requestDto.getTags() : List.of(),
                    List.of(), List.of(), List.of(), 0.0
            );
        }

        // ── 5. Update post tags from AI tagging ──────────────────────────────
        List<String> mergedTags = new ArrayList<>(tagging.tags());
        if (requestDto.getTags() != null) mergedTags.addAll(requestDto.getTags());
        mergedTags = mergedTags.stream().distinct().toList();
        saved.setTags(mergedTags);

        // ── 6. Create embedding in ChromaDB ──────────────────────────────────
        String embeddingText = (requestDto.getCaption() != null ? requestDto.getCaption() : "")
                + " " + String.join(" ", tagging.tags())
                + " " + String.join(" ", tagging.genres());

        Map<String, Object> embeddingMetadata = new HashMap<>();
        embeddingMetadata.put("userId",    userId);
        embeddingMetadata.put("genres",    tagging.genres());
        embeddingMetadata.put("tags",      tagging.tags());
        embeddingMetadata.put("createdAt", saved.getCreatedAt() != null ? saved.getCreatedAt().toString() : "");
        embeddingMetadata.put("likes",     0);
        embeddingMetadata.put("comments",  0);
        embeddingMetadata.put("saves",     0);

        EmbeddingResult embedding = null;
        try {
            embedding = aiServiceClient
                    .createPostEmbedding(saved.getId(), embeddingText.trim(), embeddingMetadata)
                    .block();
        } catch (Exception e) {
            log.warn("[PostService] Embedding failed (non-fatal) | postId={} error={}", saved.getId(), e.getMessage());
        }

        // ── 7. Save AI metadata to MongoDB ───────────────────────────────────
        String vectorId = (embedding != null) ? embedding.vectorId() : null;
        saveAiMetadata(saved.getId(), userId, tagging, textResult, imageResult, vectorId,
                embedding != null && embedding.embeddingStored());

        // ── 8. Publish post ──────────────────────────────────────────────────
        saved.setStatus("PUBLISHED");
        Post published = postRepo.save(saved);
        log.info("[PostService] Post PUBLISHED | postId={} vectorId={}", published.getId(), vectorId);

        // ── 9. Emit Kafka event to search-service ────────────────────────────
        try {
            Media firstMedia = (published.getMedia() != null && !published.getMedia().isEmpty())
                    ? published.getMedia().get(0) : null;
            PostPublishedEvent event = new PostPublishedEvent(
                    published.getId(),
                    published.getUserId(),
                    published.getCaption(),
                    published.getTags(),
                    firstMedia != null ? firstMedia.getUrl() : null,
                    firstMedia != null ? firstMedia.getType() : null,
                    published.getLikeCount(),
                    published.getCommentCount(),
                    published.getCreatedAt()
            );
            streamBridge.send("postPublished-out-0", event);
            log.info("[PostService] Kafka event sent for postId={}", published.getId());
        } catch (Exception e) {
            log.warn("[PostService] Failed to send Kafka event for postId={}: {}", published.getId(), e.getMessage());
        }

        return mapToPostResponse(published);
    }

    // ─────────────────────────── QUERIES ───────────────────────────────────────

    public PostResponseDto getPostById(String postId) {
        return mapToPostResponse(postRepo.findById(postId).orElseThrow());
    }

    public List<PostResponseDto> getPostByUserId(String userId) {
        return postRepo.findByUserIdOrderByCreatedAtDesc(userId)
                .orElse(List.of())
                .stream()
                .filter(p -> "PUBLISHED".equals(p.getStatus()))
                .map(this::mapToPostResponse)
                .toList();
    }

    public List<PostResponseDto> getPostsByTag(String tag) {
        if (tag == null || tag.isBlank()) return List.of();
        // Case-insensitive partial match — "digital" finds "digital art", "Digital", etc.
        return postRepo.findByTagsContainingIgnoreCaseAndPublished(tag)
                .stream()
                .sorted(Comparator.comparing(Post::getCreatedAt).reversed())
                .map(this::mapToPostResponse)
                .toList();
    }

    /**
     * AI-powered personalized feed. Falls back to latest 10 posts if AI returns nothing
     * (e.g., ChromaDB is empty on a fresh install).
     */
    public List<PostResponseDto> getPostsForFeed(String userId) {
        RecommendationResponse recs = aiServiceClient
                .getRecommendations(userId, List.of(), List.of(), List.of(), List.of(), List.of(), 20)
                .block();

        if (recs == null || recs.recommendations() == null || recs.recommendations().isEmpty()) {
            log.info("[PostService] Feed: no AI recommendations, falling back to latest posts");
            return postRepo.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 20))
                    .orElse(List.of())
                    .stream()
                    .filter(p -> "PUBLISHED".equals(p.getStatus()))
                    .map(this::mapToPostResponse)
                    .toList();
        }

        // Extract post IDs in ranked order
        List<String> rankedIds = recs.recommendations().stream()
                .map(RecommendationResponse.RecommendationItem::targetId)
                .toList();

        // Fetch post objects, then re-sort to preserve AI rank order
        Map<String, Post> postMap = postRepo.findAllById(rankedIds)
                .stream()
                .collect(Collectors.toMap(Post::getId, p -> p));

        return rankedIds.stream()
                .map(postMap::get)
                .filter(Objects::nonNull)
                .filter(p -> "PUBLISHED".equals(p.getStatus()))
                .map(this::mapToPostResponse)
                .toList();
    }

    /** Legacy fallback for the feed (no userId). */
    public List<PostResponseDto> getPostsForFeed() {
        return postRepo.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 20))
                .orElse(List.of())
                .stream()
                .filter(p -> "PUBLISHED".equals(p.getStatus()))
                .map(this::mapToPostResponse)
                .toList();
    }

    // ─────────────────────────── PRIVATE HELPERS ───────────────────────────────

    private void saveAiMetadata(
            String postId, String userId,
            TaggingResult tagging,
            ModerationResult textResult,
            ModerationResult imageResult,
            String vectorId,
            Boolean embeddingStored
    ) {
        PostAiMetadata meta = PostAiMetadata.builder()
                .postId(postId)
                .userId(userId)
                .tags(tagging != null ? tagging.tags() : List.of())
                .genres(tagging != null ? tagging.genres() : List.of())
                .mood(tagging != null ? tagging.mood() : List.of())
                .artistCategories(tagging != null ? tagging.artistCategories() : List.of())
                .taggingConfidence(tagging != null ? tagging.confidence() : null)
                .textModerationScores(textResult != null ? textResult.scores() : null)
                .textModerationAction(textResult != null ? textResult.action() : null)
                .imageModerationScores(imageResult != null ? imageResult.scores() : null)
                .imageModerationAction(imageResult != null ? imageResult.action() : null)
                .vectorId(vectorId)
                .embeddingStored(embeddingStored)
                .build();

        aiMetadataRepo.save(meta);
        log.debug("[PostService] Saved AI metadata | postId={}", postId);
    }

    /**
     * Fetch raw image bytes from a URL (e.g., from the Media Service).
     * Returns null if the URL is blank or the fetch fails.
     */
    private byte[] fetchImageBytes(String url) {
        if (url == null || url.isBlank()) return null;
        try {
            return new java.net.URI(url).toURL().openStream().readAllBytes();
        } catch (Exception e) {
            log.warn("[PostService] Failed to fetch image bytes from URL={} error={}", url, e.getMessage());
            return null;
        }
    }

    private String extractFilename(String url) {
        if (url == null) return "image.jpg";
        String[] parts = url.split("/");
        return parts[parts.length - 1];
    }
}
