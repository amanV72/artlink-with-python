package com.artlink.message.dto;

import com.artlink.message.models.ConversationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class ConversationDetailsResponse {
    private Long id;
    private ConversationType type;
    private String name;
    private List<MemberInfo> members;

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class MemberInfo {
        private String keycloakId;
        private String fullName;
        private String profilePicture;
    }
}
