package com.artlink.post.ai.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/**
 * Maps the JSON response from:
 *   POST /ai/tag-content
 *
 * Example:
 * {
 *   "tags":             ["hip hop", "producer", "beat making"],
 *   "genres":           ["hip hop", "music production"],
 *   "mood":             ["focused", "creative"],
 *   "artistCategories": ["musician", "producer"],
 *   "confidence":       0.86
 * }
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record TaggingResult(
        List<String> tags,
        List<String> genres,
        List<String> mood,
        List<String> artistCategories,
        double       confidence
) {}
