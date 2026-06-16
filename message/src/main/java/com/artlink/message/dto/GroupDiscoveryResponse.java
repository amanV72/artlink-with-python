package com.artlink.message.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class GroupDiscoveryResponse {
    private Long conversationId;
    private String groupName;
    private int memberCount;
    private boolean isMember;
}
