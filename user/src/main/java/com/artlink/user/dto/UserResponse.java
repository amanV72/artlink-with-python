package com.artlink.user.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class UserResponse {

    private Long id;
    private String keycloakId;
    private String username;
    private String fullName;
    private String bio;
    private String category;
    private String profilePicture;
    private String portfolioUrl;
    private Integer followersCount;
    private Integer followingCount;
    private Integer postsCount;
    private List<String> skills;

}
