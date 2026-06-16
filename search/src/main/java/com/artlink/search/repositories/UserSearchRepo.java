package com.artlink.search.repositories;

import com.artlink.search.models.UserDocument;
import org.springframework.data.elasticsearch.repository.ElasticsearchRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserSearchRepo extends ElasticsearchRepository<UserDocument, String> {
}
