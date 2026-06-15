package com.artlink.post.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CommentRequestDto {

    private String content;

    /** Null for a top-level comment; set to parent comment ID for a reply. */
    private String parentCommentId;
}
