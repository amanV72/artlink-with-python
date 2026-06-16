package com.artlink.search.dto;

import lombok.Data;

import java.time.Instant;
import java.util.List;

@Data
public class PostResponseDto {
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
