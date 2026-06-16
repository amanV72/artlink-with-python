package com.artlink.message.repositories;

import com.artlink.message.models.ConversationMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ConversationMemberRepo extends JpaRepository<ConversationMember,Long> {
    List<ConversationMember> findByUserIdOrderByJoinedAtDesc(String userId);
    boolean existsByConversationIdAndUserId(Long conversationId, String userId);
    List<ConversationMember> findByConversationIdIn(List<Long> conversationIds);
    List<ConversationMember> findByConversationId(Long conversationIds);
    long countByConversationId(Long conversationId);
}
