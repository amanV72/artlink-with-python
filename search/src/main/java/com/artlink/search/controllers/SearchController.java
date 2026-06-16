package com.artlink.search.controllers;

import com.artlink.search.dto.PostResponseDto;
import com.artlink.search.dto.UserResponseDto;
import com.artlink.search.service.SearchService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;

    // ─────────────────────────── Users ─────────────────────────────────────────

    /** Autocomplete suggestions for users (username / fullName prefix). */
    @GetMapping("/suggestions")
    public ResponseEntity<List<UserResponseDto>> searchSuggestions(@RequestParam String q) {
        log.info("[SearchController] /suggestions q={}", q);
        return ResponseEntity.ok(searchService.suggestUser(q));
    }

    /** Full user search by username, bio, skills, artCategory. */
    @GetMapping("/users")
    public ResponseEntity<List<UserResponseDto>> perfectSearch(@RequestParam String q) {
        return ResponseEntity.ok(searchService.searchUser(q));
    }

    // ─────────────────────────── Posts ─────────────────────────────────────────

    /**
     * Tag autocomplete — returns matching tag strings (not post objects).
     * Used for live tag suggestions in the search bar.
     * GET /api/search/tags/suggestions?q=digi
     */
    @GetMapping("/tags/suggestions")
    public ResponseEntity<List<String>> tagSuggestions(@RequestParam String q) {
        log.info("[SearchController] /tags/suggestions q={}", q);
        return ResponseEntity.ok(searchService.suggestTags(q));
    }

    /**
     * Full post search by tag — returns matching PostDocuments.
     * Used by Explore page category pills and free-text tag search.
     * GET /api/search/posts?tag=digital
     */
    @GetMapping("/posts")
    public ResponseEntity<List<PostResponseDto>> searchPostsByTag(@RequestParam String tag) {
        log.info("[SearchController] /posts tag={}", tag);
        return ResponseEntity.ok(searchService.searchPostsByTag(tag));
    }
}
