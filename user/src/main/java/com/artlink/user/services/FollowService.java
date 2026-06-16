package com.artlink.user.services;

import com.artlink.user.dto.UserResponse;
import com.artlink.user.models.Follow;
import com.artlink.user.models.User;
import com.artlink.user.repositories.FollowRepo;
import com.artlink.user.repositories.UserRepo;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FollowService {

    private final FollowRepo followRepo;
    private final UserRepo userRepo;
    private final UserService userService;

    /**
     * Follow a user.
     *
     * @param followerId  the Keycloak-derived user ID (Long) of the actor
     * @param followingId the user ID to follow
     */
    @Transactional
    public void follow(Long followerId, Long followingId) {
        if (followerId.equals(followingId)) {
            return; // silently ignore self-follow
        }

        // Idempotent — skip if already following
        if (followRepo.existsByFollowerIdAndFollowingId(followerId, followingId)) {
            return;
        }

        User followerUser = userRepo.findById(followerId)
                .orElseThrow(() -> new RuntimeException("Follower user not found"));
        User followingUser = userRepo.findById(followingId)
                .orElseThrow(() -> new RuntimeException("Following user not found"));

        Follow follow = new Follow();
        follow.setFollowerId(followerId);
        follow.setFollowingId(followingId);
        followRepo.save(follow);

        // Update counters
        followerUser.setFollowingCount(followerUser.getFollowingCount() + 1);
        followingUser.setFollowersCount(followingUser.getFollowersCount() + 1);
        userRepo.save(followerUser);
        userRepo.save(followingUser);
    }

    /**
     * Unfollow a user.
     *
     * @param followerId  the actor's user ID
     * @param followingId the user ID to unfollow
     */
    @Transactional
    public void unfollow(Long followerId, Long followingId) {
        // Idempotent — silently succeed if not following
        followRepo.findByFollowerIdAndFollowingId(followerId, followingId)
                .ifPresent(follow -> {
                    followRepo.delete(follow);

                    userRepo.findById(followerId).ifPresent(followerUser -> {
                        followerUser.setFollowingCount(Math.max(0, followerUser.getFollowingCount() - 1));
                        userRepo.save(followerUser);
                    });
                    userRepo.findById(followingId).ifPresent(followingUser -> {
                        followingUser.setFollowersCount(Math.max(0, followingUser.getFollowersCount() - 1));
                        userRepo.save(followingUser);
                    });
                });
    }

    /**
     * Check whether followerId is following followingId.
     */
    public boolean isFollowing(Long followerId, Long followingId) {
        return followRepo.existsByFollowerIdAndFollowingId(followerId, followingId);
    }

    /**
     * Get the list of users that a given user follows.
     */
    public List<UserResponse> getFollowing(Long userId) {
        List<Long> ids = followRepo.findByFollowerId(userId)
                .stream()
                .map(Follow::getFollowingId)
                .toList();

        return userRepo.findAllById(ids)
                .stream()
                .map(userService::mapToUserResponsePublic)
                .toList();
    }

    /**
     * Get the list of users that follow a given user.
     */
    public List<UserResponse> getFollowers(Long userId) {
        List<Long> ids = followRepo.findByFollowingId(userId)
                .stream()
                .map(Follow::getFollowerId)
                .toList();

        return userRepo.findAllById(ids)
                .stream()
                .map(userService::mapToUserResponsePublic)
                .toList();
    }
}
