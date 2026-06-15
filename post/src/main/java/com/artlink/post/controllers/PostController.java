package com.artlink.post.controllers;

import com.artlink.post.dtos.*;
import com.artlink.post.services.CommentService;
import com.artlink.post.services.LikeService;
import com.artlink.post.services.PostService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService postService;
    private final LikeService likeService;
    private final CommentService commentService;

    // ─────────────────────────── Post CRUD ─────────────────────────────────────

    @PostMapping
    public ResponseEntity<PostResponseDto> uploadPost(
            @RequestHeader("X-User-ID") String userId,
            @RequestBody PostRequestDto requestDto) {
        PostResponseDto response = postService.createPost(requestDto, userId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping("/{postId}")
    public ResponseEntity<PostResponseDto> postById(@PathVariable String postId) {
        return ResponseEntity.ok(postService.getPostById(postId));
    }

    @GetMapping("/user")
    public ResponseEntity<List<PostResponseDto>> postsByUserId(
            @RequestHeader("X-User-ID") String userId) {
        return ResponseEntity.ok(postService.getPostByUserId(userId));
    }

    @GetMapping("/user/{targetUserId}")
    public ResponseEntity<List<PostResponseDto>> postsByTargetUserId(
            @PathVariable String targetUserId) {
        return ResponseEntity.ok(postService.getPostByUserId(targetUserId));
    }

    @GetMapping("/search")
    public ResponseEntity<List<PostResponseDto>> postsByTag(@RequestParam String tag) {
        return ResponseEntity.ok(postService.getPostsByTag(tag));
    }

    @GetMapping("/feed")
    public ResponseEntity<List<PostResponseDto>> postsForFeed(
            @RequestHeader(value = "X-User-ID", required = false) String userId) {
        if (userId != null && !userId.isBlank()) {
            return ResponseEntity.ok(postService.getPostsForFeed(userId));
        }
        return ResponseEntity.ok(postService.getPostsForFeed());
    }

    // ─────────────────────────── Likes ─────────────────────────────────────────

    /**
     * Toggle like on a post (like if not liked, unlike if already liked).
     * POST /api/posts/{postId}/like
     */
    @PostMapping("/{postId}/like")
    public ResponseEntity<LikeStatusResponse> toggleLike(
            @RequestHeader("X-User-ID") String userId,
            @PathVariable String postId) {
        return ResponseEntity.ok(likeService.toggleLike(postId, userId));
    }

    /**
     * Get whether the caller has liked a post and the total like count.
     * GET /api/posts/{postId}/like/status
     */
    @GetMapping("/{postId}/like/status")
    public ResponseEntity<LikeStatusResponse> likeStatus(
            @RequestHeader("X-User-ID") String userId,
            @PathVariable String postId) {
        return ResponseEntity.ok(likeService.getLikeStatus(postId, userId));
    }

    // ─────────────────────────── Comments ──────────────────────────────────────

    /**
     * Add a top-level comment or a reply to a post.
     * POST /api/posts/{postId}/comments
     * Body: { "content": "...", "parentCommentId": null | "<id>" }
     */
    @PostMapping("/{postId}/comments")
    public ResponseEntity<CommentResponseDto> addComment(
            @RequestHeader("X-User-ID") String userId,
            @PathVariable String postId,
            @RequestBody CommentRequestDto request) {
        return new ResponseEntity<>(commentService.addComment(postId, userId, request), HttpStatus.CREATED);
    }

    /**
     * Get paginated top-level comments for a post.
     * GET /api/posts/{postId}/comments?page=0&size=20
     */
    @GetMapping("/{postId}/comments")
    public ResponseEntity<Page<CommentResponseDto>> getComments(
            @PathVariable String postId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(commentService.getTopLevelComments(postId, page, size));
    }

    /**
     * Get paginated replies to a specific comment.
     * GET /api/posts/{postId}/comments/{commentId}/replies?page=0&size=10
     */
    @GetMapping("/{postId}/comments/{commentId}/replies")
    public ResponseEntity<Page<CommentResponseDto>> getReplies(
            @PathVariable String postId,
            @PathVariable String commentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(commentService.getReplies(commentId, page, size));
    }

    /**
     * Edit your own comment.
     * PATCH /api/posts/{postId}/comments/{commentId}
     * Body: { "content": "updated text" }
     */
    @PatchMapping("/{postId}/comments/{commentId}")
    public ResponseEntity<CommentResponseDto> editComment(
            @RequestHeader("X-User-ID") String userId,
            @PathVariable String postId,
            @PathVariable String commentId,
            @RequestBody CommentRequestDto request) {
        return ResponseEntity.ok(commentService.editComment(commentId, userId, request.getContent()));
    }

    /**
     * Delete your own comment.
     * DELETE /api/posts/{postId}/comments/{commentId}
     */
    @DeleteMapping("/{postId}/comments/{commentId}")
    public ResponseEntity<Void> deleteComment(
            @RequestHeader("X-User-ID") String userId,
            @PathVariable String postId,
            @PathVariable String commentId) {
        commentService.deleteComment(commentId, userId);
        return ResponseEntity.noContent().build();
    }
}

