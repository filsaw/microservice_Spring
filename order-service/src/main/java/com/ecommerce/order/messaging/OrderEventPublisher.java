package com.ecommerce.order.messaging;

import com.ecommerce.order.dto.OrderCreatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Publie les événements de commande vers RabbitMQ.
 * Après la création d'une commande, un événement est publié
 * vers le Product Service pour la mise à jour du stock.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class OrderEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    @Value("${rabbitmq.exchange.order}")
    private String orderExchange;

    @Value("${rabbitmq.routing-key.stock-update}")
    private String stockUpdateRoutingKey;

    /**
     * Publie l'événement de création de commande.
     * Envoyé vers le Product Service pour la mise à jour du stock.
     */
    public void publishOrderCreated(OrderCreatedEvent event) {
        rabbitTemplate.convertAndSend(orderExchange, stockUpdateRoutingKey, event);
        log.info("Événement stock.update publié pour commande ID: {}", event.getOrderId());
    }
}
