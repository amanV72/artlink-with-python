package com.artlink.post.dtos;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class LikeStatusResponse {
    private boolean liked;
    private long likeCount;
    private String message;
}
