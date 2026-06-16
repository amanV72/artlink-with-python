package com.artlink.search.config;

import com.artlink.search.models.PostDocument;
import com.artlink.search.models.UserDocument;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.elasticsearch.core.ElasticsearchOperations;
import org.springframework.data.elasticsearch.core.IndexOperations;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class ElasticSearchConfig {

    private final ElasticsearchOperations operations;

    @PostConstruct
    public void createIndices() {
        createIfAbsent(UserDocument.class, "users");
        createIfAbsent(PostDocument.class, "posts");
    }

    private void createIfAbsent(Class<?> docClass, String indexName) {
        IndexOperations indexOps = operations.indexOps(docClass);
        if (!indexOps.exists()) {
            log.info("[ElasticSearchConfig] Creating '{}' index...", indexName);
            indexOps.create();
            indexOps.putMapping(indexOps.createMapping());
            log.info("[ElasticSearchConfig] '{}' index created.", indexName);
        } else {
            log.info("[ElasticSearchConfig] '{}' index already exists — skipping.", indexName);
        }
    }
}
