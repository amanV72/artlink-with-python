package com.artlink.post.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CommentResponseDto {
    private String id;
    private String postId;
    private String userId;
    private String content;
    private String parentCommentId;
    private Instant createdAt;
    private Instant updatedAt;
}
