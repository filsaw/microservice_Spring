package com.ecommerce.gateway.config;

import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuration des routes de l'API Gateway.
 * Chaque route redirige vers le microservice correspondant via Eureka (lb://).
 */
@Configuration
public class GatewayRoutesConfig {

    @Bean
    public RouteLocator customRouteLocator(RouteLocatorBuilder builder) {
        return builder.routes()

                // ====== User Service ======
                // Routes publiques (inscription, connexion)
                .route("user-service-public", r -> r
                        .path("/api/auth/**")
                        .uri("lb://user-service"))

                // Routes protégées (profil, historique)
                .route("user-service", r -> r
                        .path("/api/users/**")
                        .uri("lb://user-service"))

                // ====== Product Service ======
                .route("product-service", r -> r
                        .path("/api/products/**")
                        .uri("lb://product-service"))

                .route("category-service", r -> r
                        .path("/api/categories/**")
                        .uri("lb://product-service"))

                // ====== Order Service ======
                .route("order-service", r -> r
                        .path("/api/orders/**")
                        .uri("lb://order-service"))

                .build();
    }
}
