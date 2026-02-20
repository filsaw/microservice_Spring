package com.ecommerce.order.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Configuration RabbitMQ pour le Order Service.
 * Définit l'exchange, la queue et le binding pour la mise à jour du stock.
 */
@Configuration
public class RabbitMQConfig {

    @Value("${rabbitmq.exchange.order}")
    private String orderExchange;

    @Value("${rabbitmq.queue.stock-update}")
    private String stockUpdateQueue;

    @Value("${rabbitmq.routing-key.stock-update}")
    private String stockUpdateRoutingKey;

    // ====== Exchange ======
    @Bean
    public TopicExchange orderExchange() {
        return new TopicExchange(orderExchange);
    }

    // ====== Queues ======
    @Bean
    public Queue stockUpdateQueue() {
        return QueueBuilder.durable(stockUpdateQueue).build();
    }

    // ====== Bindings ======
    @Bean
    public Binding stockUpdateBinding() {
        return BindingBuilder.bind(stockUpdateQueue())
                .to(orderExchange())
                .with(stockUpdateRoutingKey);
    }

    /** Convertisseur JSON pour les messages RabbitMQ */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new Jackson2JsonMessageConverter();
    }
}
