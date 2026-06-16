package com.artlink.user.controllers;

import com.artlink.user.dto.FollowStatusResponse;
import com.artlink.user.dto.UserResponse;
import com.artlink.user.models.User;
import com.artlink.user.repositories.UserRepo;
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
    private final UserRepo userRepo;

    /**
     * Resolve the numeric DB user id from the Keycloak UUID sent in X-User-ID header.
     * The axios interceptor always sends keycloakId (UUID string) as X-User-ID.
     */
    private Long resolveCallerId(String keycloakId) {
        if (keycloakId == null || keycloakId.isBlank()) {
            throw new IllegalArgumentException("X-User-ID header is missing or empty.");
        }
        // Try parsing as numeric first (for direct API calls with numeric id)
        try {
            return Long.parseLong(keycloakId);
        } catch (NumberFormatException ignored) {
            // It's a Keycloak UUID — look up the DB user
        }
        return userRepo.findByKeycloakId(keycloakId)
                .map(User::getId)
                .orElseThrow(() -> new RuntimeException("User not found for keycloakId: " + keycloakId));
    }

    /**
     * Follow another user.
     * POST /api/users/{targetId}/follow
     * Header: X-User-ID = caller's keycloak UUID (resolved to DB id internally)
     */
    @PostMapping("/{targetId}/follow")
    public ResponseEntity<FollowStatusResponse> follow(
            @RequestHeader("X-User-ID") String callerKeycloakId,
            @PathVariable Long targetId) {
        Long callerId = resolveCallerId(callerKeycloakId);
        log.info("[FollowController] follow | caller={} target={}", callerId, targetId);
        followService.follow(callerId, targetId);
        return ResponseEntity.ok(new FollowStatusResponse(true, "Followed successfully."));
    }

    /**
     * Unfollow a user.
     * DELETE /api/users/{targetId}/follow
     */
    @DeleteMapping("/{targetId}/follow")
    public ResponseEntity<FollowStatusResponse> unfollow(
            @RequestHeader("X-User-ID") String callerKeycloakId,
            @PathVariable Long targetId) {
        Long callerId = resolveCallerId(callerKeycloakId);
        log.info("[FollowController] unfollow | caller={} target={}", callerId, targetId);
        followService.unfollow(callerId, targetId);
        return ResponseEntity.ok(new FollowStatusResponse(false, "Unfollowed successfully."));
    }

    /**
     * Check whether the caller is following a specific user.
     * GET /api/users/{targetId}/follow/status
     */
    @GetMapping("/{targetId}/follow/status")
    public ResponseEntity<FollowStatusResponse> followStatus(
            @RequestHeader("X-User-ID") String callerKeycloakId,
            @PathVariable Long targetId) {
        Long callerId = resolveCallerId(callerKeycloakId);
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
