package com.ecommerce.product.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuration RabbitMQ pour le Product Service.
 * Définit la queue et le binding pour la réception des événements
 * de mise à jour du stock.
 */
@Configuration
public class RabbitMQConfig {

    @Value("${rabbitmq.queue.stock-update}")
    private String stockUpdateQueue;

    @Value("${rabbitmq.exchange.order}")
    private String orderExchange;

    @Value("${rabbitmq.routing-key.stock-update}")
    private String stockUpdateRoutingKey;

    @Bean
    public Queue stockUpdateQueue() {
        return QueueBuilder.durable(stockUpdateQueue).build();
    }

    @Bean
    public TopicExchange orderExchange() {
        return new TopicExchange(orderExchange);
    }

    @Bean
    public Binding stockUpdateBinding(Queue stockUpdateQueue, TopicExchange orderExchange) {
        return BindingBuilder
                .bind(stockUpdateQueue)
                .to(orderExchange)
                .with(stockUpdateRoutingKey);
    }

    /** Convertisseur JSON pour les messages RabbitMQ */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
