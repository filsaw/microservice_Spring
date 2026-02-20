package com.ecommerce.order.dto;

import com.ecommerce.order.entity.OrderStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * DTO de réponse contenant les informations d'une commande.
 */
@Data
@Builder
public class OrderResponse {
    private Long id;
    private Long userId;
    private OrderStatus statut;
    private BigDecimal montantTotal;
    private String adresseLivraison;
    private List<OrderItemResponse> items;
    private LocalDateTime dateCommande;

    @Data
    @Builder
    public static class OrderItemResponse {
        private Long id;
        private Long productId;
        private String productNom;
        private Integer quantite;
        private BigDecimal prixUnitaire;
        private BigDecimal sousTotal;
    }
}
