package com.ecommerce.product.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * DTO de réponse contenant les informations d'un produit.
 */
@Data
@Builder
public class ProductResponse {
    private Long id;
    private String nom;
    private String description;
    private BigDecimal prix;
    private Integer quantiteStock;
    private String categorieNom;
    private Long categorieId;
    private String imageUrl;
    private boolean disponible;
    private LocalDateTime dateCreation;
}
