package com.artlink.post.services;

import com.artlink.post.dtos.LikeStatusResponse;
import com.artlink.post.models.Like;
import com.artlink.post.models.Post;
import com.artlink.post.repo.LikeRepo;
import com.artlink.post.repo.PostRepo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class LikeService {

    private final LikeRepo likeRepo;
    private final PostRepo postRepo;

    /**
     * Toggle like on a post.
     * Returns current state after the toggle.
     */
    public LikeStatusResponse toggleLike(String postId, String userId) {
        Post post = postRepo.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found: " + postId));

        if (likeRepo.existsByPostIdAndUserId(postId, userId)) {
            // Already liked — unlike it
            likeRepo.findByPostIdAndUserId(postId, userId)
                    .ifPresent(likeRepo::delete);

            long newCount = Math.max(0, post.getLikeCount() - 1);
            post.setLikeCount(newCount);
            postRepo.save(post);

            log.info("User {} unliked post {}", userId, postId);
            return new LikeStatusResponse(false, newCount, "Post unliked.");
        } else {
            // Not liked — like it
            Like like = new Like();
            like.setPostId(postId);
            like.setUserId(userId);
            likeRepo.save(like);

            long newCount = post.getLikeCount() + 1;
            post.setLikeCount(newCount);
            postRepo.save(post);

            log.info("User {} liked post {}", userId, postId);
            return new LikeStatusResponse(true, newCount, "Post liked.");
        }
    }

    /**
     * Check whether the given user has liked a specific post.
     */
    public LikeStatusResponse getLikeStatus(String postId, String userId) {
        boolean liked = likeRepo.existsByPostIdAndUserId(postId, userId);
        long count = likeRepo.countByPostId(postId);
        return new LikeStatusResponse(liked, count, liked ? "Liked" : "Not liked");
    }
}
