package com.artlink.search.kafka.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

@Data
@NoArgsConstructor
public class PostPublishedEvent {
    private String id;
    private String userId;
    private String caption;
    private List<String> tags;
    private String mediaUrl;
    private String mediaType;
    private long likeCount;
    private long commentCount;
    private Instant createdAt;
}
