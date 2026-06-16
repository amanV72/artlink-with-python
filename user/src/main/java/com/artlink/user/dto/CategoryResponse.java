package com.artlink.user.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class CategoryResponse {

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class CategoryItem {
        private Long id;
        private String name;
    }

    private List<CategoryItem> category;
}
