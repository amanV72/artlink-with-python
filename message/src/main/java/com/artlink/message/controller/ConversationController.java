package com.artlink.message.controller;

import com.artlink.message.dto.ConversationDetailsResponse;
import com.artlink.message.dto.ConversationResponse;
import com.artlink.message.dto.CreateGroupRequest;
import com.artlink.message.dto.GroupDiscoveryResponse;
import com.artlink.message.services.ConversationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.file.AccessDeniedException;
import java.util.List;

@RestController
@RequestMapping("/api/conversation")
@RequiredArgsConstructor
public class ConversationController {

    private final ConversationService conversationService;

    @GetMapping
    public ResponseEntity<List<ConversationResponse>> getConversions(@RequestHeader("X-User-ID") String userId) {
        return ResponseEntity.ok(conversationService.getMyConversations(userId));
    }

    @PostMapping("/group")
    public ResponseEntity<ConversationResponse> createGroup(
            @RequestHeader("X-User-ID") String userId,
            @RequestBody CreateGroupRequest request) {
        return ResponseEntity.ok(conversationService.createGroup(userId, request));
    }

    @GetMapping("/all-groups")
    public ResponseEntity<List<GroupDiscoveryResponse>> getAllGroups(
            @RequestHeader("X-User-ID") String userId) {
        return ResponseEntity.ok(conversationService.getAllGroups(userId));
    }

    @PostMapping("/join/{id}")
    public ResponseEntity<Void> joinGroup(
            @RequestHeader("X-User-ID") String userId,
            @PathVariable Long id) {
        conversationService.joinGroup(userId, id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}")
    public ResponseEntity<ConversationDetailsResponse> getConversationDetails(
            @RequestHeader("X-User-ID") String userId,
            @PathVariable Long id) throws AccessDeniedException {
        return ResponseEntity.ok(conversationService.getConversationDetails(userId, id));
    }
}
