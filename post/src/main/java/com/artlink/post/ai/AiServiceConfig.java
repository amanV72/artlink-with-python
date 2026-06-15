package com.artlink.post.ai;

import io.netty.channel.ChannelOption;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.function.client.ExchangeStrategies;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.netty.http.client.HttpClient;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;

import java.time.Duration;

/**
 * Configures the WebClient used to call the Python AI service.
 *
 * Properties (in application.yaml or config-server):
 *   ai.service.base-url        → AI service base URL (default: http://localhost:8000)
 *   ai.service.timeout.connect-ms  → TCP connect timeout (default: 5000ms)
 *   ai.service.timeout.read-ms     → Response read timeout (default: 60000ms)
 *
 * Long read timeout is needed because CLIP model inference can take 5-10s on first call.
 */
@Configuration
public class AiServiceConfig {

    @Value("${ai.service.base-url:http://localhost:8000}")
    private String aiServiceBaseUrl;

    @Value("${ai.service.timeout.connect-ms:5000}")
    private int connectTimeoutMs;

    @Value("${ai.service.timeout.read-ms:60000}")
    private int readTimeoutMs;

    @Bean("aiServiceWebClient")
    public WebClient aiServiceWebClient() {
        // Increase buffer to 10MB — image responses can be large
        ExchangeStrategies strategies = ExchangeStrategies.builder()
                .codecs(config -> config.defaultCodecs().maxInMemorySize(10 * 1024 * 1024))
                .build();

        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, connectTimeoutMs)
                .responseTimeout(Duration.ofMillis(readTimeoutMs));

        return WebClient.builder()
                .baseUrl(aiServiceBaseUrl)
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .exchangeStrategies(strategies)
                .defaultHeader("Content-Type", "application/json")
                .build();
    }
}
