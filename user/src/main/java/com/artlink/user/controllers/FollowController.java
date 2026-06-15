package com.artlink.user.controllers;

import com.artlink.user.dto.FollowStatusResponse;
import com.artlink.user.dto.UserResponse;
import com.artlink.user.services.FollowService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("api/users")
@RequiredArgsConstructor
public class FollowController {

    private final FollowService followService;

    /**
     * Follow another user.
     * POST /api/users/{targetId}/follow
     * Header: X-User-ID = caller's DB user ID
     */
    @PostMapping("/{targetId}/follow")
    public ResponseEntity<FollowStatusResponse> follow(
            @RequestHeader("X-User-ID") Long callerId,
            @PathVariable Long targetId) {
        followService.follow(callerId, targetId);
        return ResponseEntity.ok(new FollowStatusResponse(true, "Followed successfully."));
    }

    /**
     * Unfollow a user.
     * DELETE /api/users/{targetId}/follow
     */
    @DeleteMapping("/{targetId}/follow")
    public ResponseEntity<FollowStatusResponse> unfollow(
            @RequestHeader("X-User-ID") Long callerId,
            @PathVariable Long targetId) {
        followService.unfollow(callerId, targetId);
        return ResponseEntity.ok(new FollowStatusResponse(false, "Unfollowed successfully."));
    }

    /**
     * Check whether the caller is following a specific user.
     * GET /api/users/{targetId}/follow/status
     */
    @GetMapping("/{targetId}/follow/status")
    public ResponseEntity<FollowStatusResponse> followStatus(
            @RequestHeader("X-User-ID") Long callerId,
            @PathVariable Long targetId) {
        boolean following = followService.isFollowing(callerId, targetId);
        return ResponseEntity.ok(new FollowStatusResponse(following, following ? "Following" : "Not following"));
    }

    /**
     * Get everyone the given user follows.
     * GET /api/users/{userId}/following
     */
    @GetMapping("/{userId}/following")
    public ResponseEntity<List<UserResponse>> getFollowing(@PathVariable Long userId) {
        return ResponseEntity.ok(followService.getFollowing(userId));
    }

    /**
     * Get all followers of the given user.
     * GET /api/users/{userId}/followers
     */
    @GetMapping("/{userId}/followers")
    public ResponseEntity<List<UserResponse>> getFollowers(@PathVariable Long userId) {
        return ResponseEntity.ok(followService.getFollowers(userId));
    }
}
