package com.artlink.search.service;

import com.artlink.search.dto.PostResponseDto;
import com.artlink.search.dto.UserResponseDto;
import com.artlink.search.kafka.dto.PostPublishedEvent;
import com.artlink.search.kafka.dto.UserResponseEvent;
import com.artlink.search.models.PostDocument;
import com.artlink.search.models.UserDocument;
import com.artlink.search.repositories.PostSearchRepo;
import com.artlink.search.repositories.UserSearchRepo;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.elasticsearch.client.elc.NativeQuery;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.SearchHits;
import org.springframework.data.elasticsearch.core.query.Query;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class SearchService {

    private final UserSearchRepo userSearchRepo;
    private final PostSearchRepo postSearchRepo;
    private final ElasticsearchOperations operations;

    // ─────────────────────────── USERS ─────────────────────────────────────────

    public void addUser(UserResponseEvent event) {
        UserDocument document = new UserDocument();
        document.setId(event.getId());
        document.setUsername(event.getUsername());
        document.setBio(event.getBio());
        document.setFullName(event.getFullName());
        document.setProfilePicture(event.getProfilePicture());
        document.setArtCategory(event.getArtCategory());
        document.setSkills(event.getSkills());
        document.setIsVerified(event.getIsVerified());
        document.setFollowersCount(event.getFollowersCount());
        document.setPostsCount(event.getPostsCount());
        userSearchRepo.save(document);
        log.info("[SearchService] User indexed | id={}", event.getId());
    }

    public List<UserResponseDto> suggestUser(String q) {
        Query query = NativeQuery.builder()
                .withQuery(x -> x.multiMatch(m -> m.query(q)
                        .fields("username.autocomplete", "fullName.autocomplete")
                )).build();
        log.info("[SearchService] suggestUser query={}", q);
        return operations.search(query, UserDocument.class)
                .stream()
                .map(docs -> {
                    UserResponseDto dto = new UserResponseDto();
                    dto.setId(docs.getContent().getId());
                    dto.setUsername(docs.getContent().getUsername());
                    dto.setFullName(docs.getContent().getFullName());
                    dto.setBio(docs.getContent().getBio());
                    dto.setProfilePicture(docs.getContent().getProfilePicture());
                    dto.setArtCategory(docs.getContent().getArtCategory());
                    dto.setSkills(docs.getContent().getSkills());
                    dto.setIsVerified(docs.getContent().getIsVerified());
                    dto.setFollowersCount(docs.getContent().getFollowersCount());
                    dto.setPostsCount(docs.getContent().getPostsCount());
                    return dto;
                }).toList();
    }

    public List<UserResponseDto> searchUser(String q) {
        Query query = NativeQuery.builder()
                .withQuery(x -> x.multiMatch(m -> m.query(q)
                        .fields("username", "fullName", "bio", "skills", "artCategory")
                )).build();
        return operations.search(query, UserDocument.class)
                .stream().map(docs -> {
                    UserResponseDto dto = new UserResponseDto();
                    dto.setId(docs.getContent().getId());
                    dto.setUsername(docs.getContent().getUsername());
                    dto.setFullName(docs.getContent().getFullName());
                    dto.setBio(docs.getContent().getBio());
                    dto.setProfilePicture(docs.getContent().getProfilePicture());
                    dto.setArtCategory(docs.getContent().getArtCategory());
                    dto.setSkills(docs.getContent().getSkills());
                    dto.setIsVerified(docs.getContent().getIsVerified());
                    dto.setFollowersCount(docs.getContent().getFollowersCount());
                    dto.setPostsCount(docs.getContent().getPostsCount());
                    return dto;
                }).toList();
    }

    // ─────────────────────────── POSTS ─────────────────────────────────────────

    /** Index or re-index a post document from a Kafka event. */
    public void addPost(PostPublishedEvent event) {
        PostDocument document = new PostDocument();
        document.setId(event.getId());
        document.setUserId(event.getUserId());
        document.setCaption(event.getCaption());
        document.setTags(event.getTags());
        document.setMediaUrl(event.getMediaUrl());
        document.setMediaType(event.getMediaType());
        document.setLikeCount(event.getLikeCount());
        document.setCommentCount(event.getCommentCount());
        document.setCreatedAt(event.getCreatedAt());
        postSearchRepo.save(document);
        log.info("[SearchService] Post indexed | id={} tags={}", event.getId(), event.getTags());
    }

    /**
     * Tag autocomplete suggestions — prefix match on tags.autocomplete.
     * Returns unique tag strings (not posts).
     */
    public List<String> suggestTags(String q) {
        Query query = NativeQuery.builder()
                .withQuery(x -> x.match(m -> m
                        .field("tags.autocomplete")
                        .query(q.toLowerCase())
                )).build();
        return operations.search(query, PostDocument.class)
                .stream()
                .flatMap(hit -> hit.getContent().getTags() == null
                        ? java.util.stream.Stream.empty()
                        : hit.getContent().getTags().stream())
                .filter(tag -> tag.toLowerCase().contains(q.toLowerCase()))
                .distinct()
                .limit(10)
                .toList();
    }

    /**
     * Full tag search — returns posts whose tags match the query.
     * Searches both the exact tags field and tags.autocomplete for partial prefix matches.
     */
    public List<PostResponseDto> searchPostsByTag(String tag) {
        Query query = NativeQuery.builder()
                .withQuery(x -> x.bool(b -> b
                        .should(s -> s.match(m -> m.field("tags").query(tag)))
                        .should(s -> s.match(m -> m.field("tags.autocomplete").query(tag.toLowerCase())))
                        .should(s -> s.match(m -> m.field("caption").query(tag)))
                ))
                .withSort(sort -> sort.field(f -> f.field("createdAt").order(
                        co.elastic.clients.elasticsearch._types.SortOrder.Desc)))
                .build();

        log.info("[SearchService] searchPostsByTag tag={}", tag);

        SearchHits<PostDocument> hits = operations.search(query, PostDocument.class);
        return hits.stream().map(hit -> {
            PostDocument doc = hit.getContent();
            PostResponseDto dto = new PostResponseDto();
            dto.setId(doc.getId());
            dto.setUserId(doc.getUserId());
            dto.setCaption(doc.getCaption());
            dto.setTags(doc.getTags());
            dto.setMediaUrl(doc.getMediaUrl());
            dto.setMediaType(doc.getMediaType());
            dto.setLikeCount(doc.getLikeCount());
            dto.setCommentCount(doc.getCommentCount());
            dto.setCreatedAt(doc.getCreatedAt());
            return dto;
        }).toList();
    }
}
