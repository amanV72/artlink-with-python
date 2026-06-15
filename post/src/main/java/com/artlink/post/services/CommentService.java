package com.artlink.post.services;

import com.artlink.post.dtos.CommentRequestDto;
import com.artlink.post.dtos.CommentResponseDto;
import com.artlink.post.models.Comment;
import com.artlink.post.models.Post;
import com.artlink.post.repo.CommentRepo;
import com.artlink.post.repo.PostRepo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class CommentService {

    private final CommentRepo commentRepo;
    private final PostRepo postRepo;

    // ─────────────────────────── CRUD ──────────────────────────────────────────

    /**
     * Add a top-level comment or reply to an existing comment.
     */
    public CommentResponseDto addComment(String postId, String userId, CommentRequestDto request) {
        Post post = postRepo.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found: " + postId));

        // Validate parent exists when replying
        if (request.getParentCommentId() != null) {
            commentRepo.findById(request.getParentCommentId())
                    .orElseThrow(() -> new RuntimeException("Parent comment not found: " + request.getParentCommentId()));
        }

        Comment comment = new Comment();
        comment.setPostId(postId);
        comment.setUserId(userId);
        comment.setContent(request.getContent());
        comment.setParentCommentId(request.getParentCommentId());

        Comment saved = commentRepo.save(comment);

        // Increment post comment counter
        post.setCommentCount(post.getCommentCount() + 1);
        postRepo.save(post);

        log.info("User {} commented on post {}", userId, postId);
        return toDto(saved);
    }

    /**
     * Get paginated top-level comments for a post.
     */
    public Page<CommentResponseDto> getTopLevelComments(String postId, int page, int size) {
        return commentRepo
                .findByPostIdAndParentCommentIdIsNullOrderByCreatedAtDesc(postId, PageRequest.of(page, size))
                .map(this::toDto);
    }

    /**
     * Get paginated replies to a specific comment.
     */
    public Page<CommentResponseDto> getReplies(String parentCommentId, int page, int size) {
        return commentRepo
                .findByParentCommentIdOrderByCreatedAtAsc(parentCommentId, PageRequest.of(page, size))
                .map(this::toDto);
    }

    /**
     * Edit a comment. Only the comment author may edit.
     */
    public CommentResponseDto editComment(String commentId, String userId, String newContent) {
        Comment comment = commentRepo.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found: " + commentId));

        if (!comment.getUserId().equals(userId)) {
            throw new IllegalStateException("You can only edit your own comments.");
        }

        comment.setContent(newContent);
        return toDto(commentRepo.save(comment));
    }

    /**
     * Delete a comment. Only the comment author may delete.
     */
    public void deleteComment(String commentId, String userId) {
        Comment comment = commentRepo.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found: " + commentId));

        if (!comment.getUserId().equals(userId)) {
            throw new IllegalStateException("You can only delete your own comments.");
        }

        commentRepo.delete(comment);

        // Decrement post comment counter
        postRepo.findById(comment.getPostId()).ifPresent(post -> {
            post.setCommentCount(Math.max(0, post.getCommentCount() - 1));
            postRepo.save(post);
        });

        log.info("User {} deleted comment {}", userId, commentId);
    }

    // ─────────────────────────── Mapper ────────────────────────────────────────

    private CommentResponseDto toDto(Comment comment) {
        return new CommentResponseDto(
                comment.getId(),
                comment.getPostId(),
                comment.getUserId(),
                comment.getContent(),
                comment.getParentCommentId(),
                comment.getCreatedAt(),
                comment.getUpdatedAt()
        );
    }
}
