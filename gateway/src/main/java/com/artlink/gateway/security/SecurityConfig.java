package com.artlink.gateway.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverter;
import org.springframework.security.web.server.SecurityWebFilterChain;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Map;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    public SecurityWebFilterChain securityFilterChain(ServerHttpSecurity http){
        return http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .authorizeExchange(authorizeExchangeSpec -> authorizeExchangeSpec
                        .pathMatchers(org.springframework.http.HttpMethod.POST, "/api/users").permitAll()
                        .pathMatchers("/api/categories/**").hasRole("USER")
                        .pathMatchers("/api/admin/categories/**").hasRole("USER")
                        .pathMatchers("/api/posts/**").hasRole("USER")
                        .pathMatchers("/api/media/**").hasRole("USER")
                        .pathMatchers("/api/search/**").hasRole("USER")
                        .pathMatchers("/api/users/**").hasRole("USER")
                        .pathMatchers("/api/message/**").hasRole("USER")
                        .anyExchange().authenticated())
                .oauth2ResourceServer(oauth-> oauth.jwt(jwt->jwt.jwtAuthenticationConverter(grantedAuthoritiesExtractor())))
                .build();
    }

    @Bean
    public org.springframework.web.cors.reactive.CorsConfigurationSource corsConfigurationSource() {
        org.springframework.web.cors.CorsConfiguration configuration = new org.springframework.web.cors.CorsConfiguration();
        configuration.setAllowedOrigins(List.of("http://localhost:5173")); // Allow React frontend
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Cache-Control", "Content-Type", "X-User-ID"));
        configuration.setAllowCredentials(true);
        
        org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource source = new org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }


    private Converter<Jwt, Mono<AbstractAuthenticationToken>> grantedAuthoritiesExtractor(){
        ReactiveJwtAuthenticationConverter jwtAuthenticationConverter= new ReactiveJwtAuthenticationConverter();
        jwtAuthenticationConverter.setJwtGrantedAuthoritiesConverter(jwt->{
            List<String> roles= jwt.getClaimAsMap("resource_access")
                    .entrySet().stream()
                    .filter(entry->entry.getKey().equals("oauth2-artlink-pkce"))
                    .flatMap(entry->((Map<String,List<String>>) entry.getValue())
                            .get("roles").stream())
                    .toList();
            System.out.println("Extracted roles: "+roles);

            return Flux.fromIterable(roles)
                    .map(role->new SimpleGrantedAuthority("ROLE_"+role));
        });
        return jwtAuthenticationConverter;
    }
}
