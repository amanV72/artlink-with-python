package com.artlink.post.models;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Document(collection = "likes")
@AllArgsConstructor
@NoArgsConstructor
@CompoundIndex(name = "user_post_unique", def = "{'userId': 1, 'postId': 1}", unique = true)
public class Like {

    @Id
    private String id;

    @Indexed
    private String postId;

    /** Keycloak user ID of the liker. */
    @Indexed
    private String userId;

    @CreatedDate
    private Instant createdAt;
}
