package com.artlink.search.models;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.elasticsearch.annotations.*;

import java.util.List;

@Document(indexName = "users")
@Setting(settingPath = "elasticsearch/user-settings.json")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserDocument {

    @Id
    private String id;   // Keycloak UUID — used as ES document _id

    @MultiField(
        mainField = @Field(type = FieldType.Text, analyzer = "standard"),
        otherFields = {
            @InnerField(suffix = "autocomplete", type = FieldType.Text,
                        analyzer = "autocomplete", searchAnalyzer = "standard"),
            @InnerField(suffix = "keyword", type = FieldType.Keyword)
        }
    )
    private String username;

    @MultiField(
        mainField = @Field(type = FieldType.Text, analyzer = "standard"),
        otherFields = {
            @InnerField(suffix = "autocomplete", type = FieldType.Text,
                        analyzer = "autocomplete", searchAnalyzer = "standard")
        }
    )
    private String fullName;

    @Field(type = FieldType.Text, analyzer = "standard")
    private String bio;

    @Field(type = FieldType.Keyword, index = false)
    private String profilePicture;

    @Field(type = FieldType.Text)
    private String artCategory;

    @Field(type = FieldType.Text)
    private List<String> skills;

    @Field(type = FieldType.Boolean)
    private Boolean isVerified;

    @Field(type = FieldType.Integer)
    private Integer followersCount;

    @Field(type = FieldType.Integer)
    private Integer postsCount;
}
