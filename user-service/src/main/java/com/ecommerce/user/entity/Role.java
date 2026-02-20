package com.ecommerce.user.entity;

/**
 * Rôles disponibles pour les utilisateurs de la plateforme.
 * ADMIN : accès complet (gestion produits, utilisateurs, commandes)
 * CLIENT : accès limité (achat, consultation, profil)
 */
public enum Role {
    ADMIN,
    CLIENT
}
