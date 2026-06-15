package com.artlink.post.repo;

import com.artlink.post.models.PostAiMetadata;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PostAiMetadataRepo extends MongoRepository<PostAiMetadata, String> {

    Optional<PostAiMetadata> findByPostId(String postId);

    List<PostAiMetadata> findByPostIdIn(List<String> postIds);
}
