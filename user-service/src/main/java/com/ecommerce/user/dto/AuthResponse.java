package com.ecommerce.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;

/**
 * DTO pour la réponse d'authentification contenant le token JWT.
 */
@Data
@Builder
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private String type = "Bearer";
    private Long userId;
    private String email;
    private String role;
    private String nom;
    private String prenom;

    public AuthResponse(String token, Long userId, String email, String role, String nom, String prenom) {
        this.token = token;
        this.type = "Bearer";
        this.userId = userId;
        this.email = email;
        this.role = role;
        this.nom = nom;
        this.prenom = prenom;
    }
}
