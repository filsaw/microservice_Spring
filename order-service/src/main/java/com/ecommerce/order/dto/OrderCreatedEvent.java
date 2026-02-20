package com.ecommerce.order.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.List;

/**
 * Événement publié via RabbitMQ lorsqu'une commande est créée.
 * Consommé par le Product Service (mise à jour stock)
 * et le Payment Service (initiation du paiement).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderCreatedEvent implements Serializable {

    private Long orderId;
    private Long userId;
    private BigDecimal montantTotal;
    private List<OrderItemEvent> items;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderItemEvent implements Serializable {
        private Long productId;
        private Integer quantite;
        private BigDecimal prixUnitaire;
    }
}
