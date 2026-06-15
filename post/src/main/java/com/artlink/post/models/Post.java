package com.artlink.post.models;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Document(collection = "posts")
@AllArgsConstructor
@NoArgsConstructor
public class Post {

    @Id
    private String id;

    @Indexed
    private String userId;

    private String caption;

    private List<String> tags;

    private List<Media> media;

    private long likeCount;

    private long commentCount;

    /**
     * AI pipeline lifecycle status.
     * Values: DRAFT | PENDING_AI_REVIEW | PUBLISHED | NEEDS_REVIEW | BLOCKED | DELETED
     */
    private String status = "DRAFT";

    @CreatedDate
    @Indexed
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

}
