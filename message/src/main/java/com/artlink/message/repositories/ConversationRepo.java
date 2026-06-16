package com.artlink.message.repositories;

import com.artlink.message.models.Conversation;
import com.artlink.message.models.ConversationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConversationRepo extends JpaRepository<Conversation,Long> {
    Optional<Conversation> findByDirectKey(String directKey);
    List<Conversation> findByType(ConversationType type);
}
