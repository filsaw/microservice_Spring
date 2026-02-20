package com.ecommerce.user.dto;

import lombok.Data;

/**
 * DTO pour la mise à jour du profil utilisateur.
 */
@Data
public class UserProfileUpdateRequest {
    private String nom;
    private String prenom;
    private String adresse;
    private String telephone;
    private String moyenPaiement;
}
