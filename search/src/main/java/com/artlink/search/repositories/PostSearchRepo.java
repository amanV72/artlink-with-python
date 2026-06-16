package com.artlink.search.repositories;

import com.artlink.search.models.PostDocument;
import org.springframework.data.elasticsearch.repository.ElasticsearchRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PostSearchRepo extends ElasticsearchRepository<PostDocument, String> {
}
