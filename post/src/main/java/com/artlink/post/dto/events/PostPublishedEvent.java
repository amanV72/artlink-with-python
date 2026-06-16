package com.artlink.post.dto.events;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class PostPublishedEvent {
    private String id;
    private String userId;
    private String caption;
    private List<String> tags;
    private String mediaUrl;   // first media URL (for preview thumbnail in search results)
    private String mediaType;  // IMAGE / VIDEO / AUDIO / null
    private long likeCount;
    private long commentCount;
    private Instant createdAt;
}
