package com.artlink.search.kafka;

import com.artlink.search.kafka.dto.PostPublishedEvent;
import com.artlink.search.kafka.dto.UserResponseEvent;
import com.artlink.search.service.SearchService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.stereotype.Component;

import java.util.function.Consumer;

@Slf4j
@Component
@RequiredArgsConstructor
public class KafkaConsumer {

    private final SearchService searchService;

    @Bean
    public Consumer<UserResponseEvent> userAdded() {
        return event -> searchService.addUser(event);
    }

    @Bean
    public Consumer<PostPublishedEvent> postPublished() {
        return event -> {
            log.info("[KafkaConsumer] Received postPublished event | postId={} tags={}", event.getId(), event.getTags());
            searchService.addPost(event);
        };
    }
}
