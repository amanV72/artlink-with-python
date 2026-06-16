package com.artlink.search.models;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.elasticsearch.annotations.*;

import java.time.Instant;
import java.util.List;

@Document(indexName = "posts")
@Setting(settingPath = "elasticsearch/post-settings.json")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PostDocument {

    @Id
    private String id;           // MongoDB post ID

    @Field(type = FieldType.Keyword, index = false)
    private String userId;       // Keycloak UUID of author

    @MultiField(
        mainField = @Field(type = FieldType.Text, analyzer = "standard"),
        otherFields = {
            @InnerField(suffix = "autocomplete", type = FieldType.Text,
                        analyzer = "autocomplete", searchAnalyzer = "standard")
        }
    )
    private String caption;

    @MultiField(
        mainField = @Field(type = FieldType.Text, analyzer = "standard"),
        otherFields = {
            @InnerField(suffix = "autocomplete", type = FieldType.Text,
                        analyzer = "autocomplete", searchAnalyzer = "standard"),
            @InnerField(suffix = "keyword", type = FieldType.Keyword)
        }
    )
    private List<String> tags;

    @Field(type = FieldType.Keyword, index = false)
    private String mediaUrl;

    @Field(type = FieldType.Keyword)
    private String mediaType;

    @Field(type = FieldType.Long)
    private long likeCount;

    @Field(type = FieldType.Long)
    private long commentCount;

    @Field(type = FieldType.Date)
    private Instant createdAt;
}
