package com.artlink.message.dto;


import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ConversationResponse {
    private Long conversationId;
    private String userId;       // null for group
    private String username;     // other user's name (direct) OR group name
    private String profilePicture;
    private String type;         // "DIRECT" or "GROUP"
    private String groupName;    // only set for GROUP
}
