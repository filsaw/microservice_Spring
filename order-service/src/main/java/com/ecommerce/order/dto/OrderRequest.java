package com.ecommerce.order.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * DTO pour la création d'une commande.
 */
@Data
public class OrderRequest {

    @NotNull(message = "L'ID utilisateur est obligatoire")
    private Long userId;

    private String adresseLivraison;

    @NotNull(message = "La commande doit contenir au moins un article")
    private List<OrderItemRequest> items;

    @Data
    public static class OrderItemRequest {
        @NotNull(message = "L'ID du produit est obligatoire")
        private Long productId;

        private String productNom;

        @NotNull(message = "La quantité est obligatoire")
        @Min(value = 1, message = "La quantité minimum est 1")
        private Integer quantite;

        @NotNull(message = "Le prix unitaire est obligatoire")
        private BigDecimal prixUnitaire;
    }
}
