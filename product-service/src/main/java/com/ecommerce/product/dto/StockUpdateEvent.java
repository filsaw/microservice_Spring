package com.ecommerce.product.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.util.List;

/**
 * Événement reçu via RabbitMQ pour la mise à jour du stock
 * après la création d'une commande.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class StockUpdateEvent implements Serializable {

    private Long orderId;
    private List<OrderItem> items;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderItem implements Serializable {
        private Long productId;
        private Integer quantite;
    }
}
