package com.ecommerce.product.messaging;

import com.ecommerce.product.dto.StockUpdateEvent;
import com.ecommerce.product.service.ProductService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

/**
 * Consommateur RabbitMQ pour les événements de mise à jour du stock.
 * Écoute la queue "stock.update.queue" et décrémente le stock
 * des produits commandés.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class StockUpdateConsumer {

    private final ProductService productService;

    /**
     * Traite l'événement de mise à jour du stock après une commande.
     * Pour chaque article de la commande, décrémente le stock.
     */
    @RabbitListener(queues = "${rabbitmq.queue.stock-update}")
    public void handleStockUpdate(StockUpdateEvent event) {
        log.info("Réception de l'événement de mise à jour du stock pour la commande ID: {}",
                event.getOrderId());

        for (StockUpdateEvent.OrderItem item : event.getItems()) {
            try {
                productService.decrementStock(item.getProductId(), item.getQuantite());
                log.info("Stock décrémenté - Produit ID: {}, Quantité: -{}",
                        item.getProductId(), item.getQuantite());
            } catch (Exception e) {
                log.error("Erreur lors de la mise à jour du stock pour le produit ID: {} - {}",
                        item.getProductId(), e.getMessage());
                // En production, on publierait un événement de compensation
            }
        }
    }
}
