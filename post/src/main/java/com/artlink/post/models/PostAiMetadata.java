package com.artlink.post.models;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Stores AI pipeline results for a post in MongoDB.
 * Kept separate from the Post document so post listing queries stay lightweight.
 *
 * Collection: post_ai_metadata
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@Document(collection = "post_ai_metadata")
public class PostAiMetadata {

    @Id
    private String id;

    /** References Post._id */
    @Indexed(unique = true)
    private String postId;

    /** Keycloak user ID of the post author */
    private String userId;

    // ── Tagging results ──────────────────────────────────────────────────────

    private List<String> tags;
    private List<String> genres;
    private List<String> mood;
    private List<String> artistCategories;
    private Double       taggingConfidence;

    // ── Moderation results ───────────────────────────────────────────────────

    /** Text moderation scores: { toxicity, hate, harassment, spam, sexual, threat } */
    private Map<String, Double> textModerationScores;
    private String              textModerationAction;   // SAFE | REVIEW | BLOCK

    /** Image moderation scores: { explicit, violence, hate_symbol, weapon, graphic } */
    private Map<String, Double> imageModerationScores;
    private String              imageModerationAction;  // SAFE | REVIEW | BLOCK | null (text post)

    // ── Embedding results ────────────────────────────────────────────────────

    /** ChromaDB vector ID (format: "POST_{postId}"). Null until embedding is stored. */
    private String vectorId;
    private Boolean embeddingStored;

    @CreatedDate
    private Instant createdAt;
}
