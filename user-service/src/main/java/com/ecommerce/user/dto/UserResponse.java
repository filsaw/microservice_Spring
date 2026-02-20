package com.ecommerce.user.dto;

import com.ecommerce.user.entity.Role;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * DTO de réponse contenant les informations du profil utilisateur.
 * Ne contient jamais le mot de passe.
 */
@Data
@Builder
public class UserResponse {
    private Long id;
    private String nom;
    private String prenom;
    private String email;
    private String adresse;
    private String telephone;
    private String moyenPaiement;
    private Role role;
    private boolean actif;
    private LocalDateTime dateCreation;
}
