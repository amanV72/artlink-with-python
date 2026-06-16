package com.artlink.message.services;

import com.artlink.message.client.UserServiceClient;
import com.artlink.message.dto.*;
import com.artlink.message.models.Conversation;
import com.artlink.message.models.ConversationMember;
import com.artlink.message.models.ConversationType;
import com.artlink.message.repositories.ConversationMemberRepo;
import com.artlink.message.repositories.ConversationRepo;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

import java.nio.file.AccessDeniedException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ConversationService {

    private final ConversationRepo conversationRepo;
    private final ConversationMemberRepo memberRepo;
    private final UserServiceClient userServiceClient;

    public List<ConversationResponse> getMyConversations(String userId) {
        List<ConversationMember> convMembers = memberRepo.findByUserIdOrderByJoinedAtDesc(userId);

        if (convMembers.isEmpty()) {
            return List.of();
        }

        List<Long> conversationIds =
                convMembers.stream()
                        .map(ConversationMember::getConversationId)
                        .toList();

        List<ConversationMember> allMembers =
                memberRepo.findByConversationIdIn(conversationIds);

        Map<Long, List<ConversationMember>> membersByConversation =
                allMembers.stream()
                        .collect(Collectors.groupingBy(ConversationMember::getConversationId));

        // Load conversation details for type/name
        List<Conversation> conversations = conversationRepo.findAllById(conversationIds);
        Map<Long, Conversation> convById = conversations.stream()
                .collect(Collectors.toMap(Conversation::getId, Function.identity()));

        // Collect other user ids (direct conversations only)
        List<String> otherUserIds =
                membersByConversation.values()
                        .stream()
                        .flatMap(List::stream)
                        .map(ConversationMember::getUserId)
                        .filter(id -> !id.equals(userId))
                        .distinct()
                        .toList();

        Map<String, BatchUserResponse> users = Map.of();
        if (!otherUserIds.isEmpty()) {
            BatchUserRequest request = BatchUserRequest.builder().userId(otherUserIds).build();
            List<BatchUserResponse> response = userServiceClient.getUserDetails(request);
            users = response.stream()
                    .collect(Collectors.toMap(BatchUserResponse::getId, Function.identity()));
        }

        final Map<String, BatchUserResponse> finalUsers = users;

        return convMembers.stream()
                .map(member -> {
                    Conversation conv = convById.get(member.getConversationId());
                    if (conv == null) return null;

                    boolean isGroup = conv.getType() == ConversationType.GROUP;

                    if (isGroup) {
                        // Group conversation — use conversation name
                        return ConversationResponse.builder()
                                .conversationId(member.getConversationId())
                                .type("GROUP")
                                .groupName(conv.getName())
                                .username(conv.getName())
                                .build();
                    }

                    // Direct conversation
                    ConversationMember otherMember =
                            membersByConversation
                                    .get(member.getConversationId())
                                    .stream()
                                    .filter(m -> !m.getUserId().equals(userId))
                                    .findFirst()
                                    .orElse(null);

                    if (otherMember == null) return null;

                    BatchUserResponse user = finalUsers.get(otherMember.getUserId());

                    return ConversationResponse.builder()
                            .conversationId(member.getConversationId())
                            .userId(otherMember.getUserId())
                            .type("DIRECT")
                            .username(user != null ? user.getFullName() : null)
                            .profilePicture(user != null ? user.getProfilePicture() : null)
                            .build();
                })
                .filter(Objects::nonNull)
                .toList();
    }

    /** Create a new GROUP conversation (community) */
    public ConversationResponse createGroup(String creatorId, CreateGroupRequest request) {
        Conversation conversation = new Conversation();
        conversation.setType(ConversationType.GROUP);
        conversation.setName(request.getName());
        conversation = conversationRepo.save(conversation);

        // Add creator
        List<ConversationMember> members = new ArrayList<>();
        ConversationMember creator = new ConversationMember();
        creator.setConversationId(conversation.getId());
        creator.setUserId(creatorId);
        members.add(creator);

        // Add invited members
        if (request.getMemberIds() != null) {
            for (String memberId : request.getMemberIds()) {
                ConversationMember m = new ConversationMember();
                m.setConversationId(conversation.getId());
                m.setUserId(memberId);
                members.add(m);
            }
        }
        memberRepo.saveAll(members);

        return ConversationResponse.builder()
                .conversationId(conversation.getId())
                .type("GROUP")
                .groupName(conversation.getName())
                .username(conversation.getName())
                .build();
    }


    public ConversationDetailsResponse getConversationDetails(String userId,Long convId) throws AccessDeniedException {
        Conversation conversation= conversationRepo.findById(convId).orElseThrow();
        boolean member =
                memberRepo
                        .existsByConversationIdAndUserId(
                                convId,
                                userId
                        );

        if(!member){
            throw new AccessDeniedException(
                    "Not a member"
            );
        }

        List<String> memberIds =
                memberRepo
                        .findByConversationId(convId)
                        .stream()
                        .map(ConversationMember::getUserId)
                        .toList();

        // Enrich with user details from user-service
        Map<String, BatchUserResponse> userMap = Map.of();
        if (!memberIds.isEmpty()) {
            BatchUserRequest req = BatchUserRequest.builder().userId(memberIds).build();
            List<BatchUserResponse> userDetails = userServiceClient.getUserDetails(req);
            userMap = userDetails.stream()
                    .collect(Collectors.toMap(BatchUserResponse::getId, Function.identity()));
        }

        final Map<String, BatchUserResponse> finalUserMap = userMap;
        List<ConversationDetailsResponse.MemberInfo> enrichedMembers = memberIds.stream()
                .map(id -> {
                    BatchUserResponse u = finalUserMap.get(id);
                    return ConversationDetailsResponse.MemberInfo.builder()
                            .keycloakId(id)
                            .fullName(u != null ? u.getFullName() : id)
                            .profilePicture(u != null ? u.getProfilePicture() : null)
                            .build();
                })
                .toList();

        return ConversationDetailsResponse
                .builder()
                .id(conversation.getId())
                .type(conversation.getType())
                .name(conversation.getName())
                .members(enrichedMembers)
                .build();

    }

    /** List ALL group conversations for discovery (includes member count + isMember flag) */
    public List<GroupDiscoveryResponse> getAllGroups(String userId) {
        List<Conversation> groups = conversationRepo.findByType(ConversationType.GROUP);

        return groups.stream().map(g -> {
            long memberCount = memberRepo.countByConversationId(g.getId());
            boolean isMember = memberRepo.existsByConversationIdAndUserId(g.getId(), userId);

            return GroupDiscoveryResponse.builder()
                    .conversationId(g.getId())
                    .groupName(g.getName())
                    .memberCount((int) memberCount)
                    .isMember(isMember)
                    .build();
        }).toList();
    }

    /** Join an existing group conversation */
    public void joinGroup(String userId, Long conversationId) {
        Conversation conversation = conversationRepo.findById(conversationId)
                .orElseThrow(() -> new RuntimeException("Community not found"));

        if (conversation.getType() != ConversationType.GROUP) {
            throw new RuntimeException("Not a group conversation");
        }

        // Idempotent — don't add duplicate
        if (memberRepo.existsByConversationIdAndUserId(conversationId, userId)) {
            return;
        }

        ConversationMember member = new ConversationMember();
        member.setConversationId(conversationId);
        member.setUserId(userId);
        memberRepo.save(member);
    }
}
