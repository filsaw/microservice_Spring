package com.ecommerce.order.service;

import com.ecommerce.order.dto.OrderCreatedEvent;
import com.ecommerce.order.dto.OrderRequest;
import com.ecommerce.order.dto.OrderResponse;
import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderItem;
import com.ecommerce.order.entity.OrderStatus;
import com.ecommerce.order.messaging.OrderEventPublisher;
import com.ecommerce.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service métier pour la gestion des commandes.
 * Gère la création, le suivi et la mise à jour des commandes.
 * Publie des événements RabbitMQ après chaque commande.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final OrderEventPublisher eventPublisher;

    /**
     * Créer une nouvelle commande.
     * Publie un événement pour la mise à jour du stock.
     */
    @Transactional
    public OrderResponse createOrder(OrderRequest request) {
        // Construire la commande
        Order order = Order.builder()
                .userId(request.getUserId())
                .statut(OrderStatus.EN_ATTENTE)
                .adresseLivraison(request.getAdresseLivraison())
                .montantTotal(BigDecimal.ZERO)
                .build();

        // Ajouter les items
        BigDecimal total = BigDecimal.ZERO;
        for (OrderRequest.OrderItemRequest itemReq : request.getItems()) {
            BigDecimal sousTotal = itemReq.getPrixUnitaire()
                    .multiply(BigDecimal.valueOf(itemReq.getQuantite()));

            OrderItem item = OrderItem.builder()
                    .productId(itemReq.getProductId())
                    .productNom(itemReq.getProductNom())
                    .quantite(itemReq.getQuantite())
                    .prixUnitaire(itemReq.getPrixUnitaire())
                    .sousTotal(sousTotal)
                    .build();

            order.addItem(item);
            total = total.add(sousTotal);
        }
        order.setMontantTotal(total);

        // Sauvegarder la commande
        Order savedOrder = orderRepository.save(order);
        log.info("Commande créée - ID: {}, Montant: {}, User: {}",
                savedOrder.getId(), savedOrder.getMontantTotal(), savedOrder.getUserId());

        // Publier l'événement "commande créée" via RabbitMQ
        publishOrderCreatedEvent(savedOrder);

        return mapToResponse(savedOrder);
    }

    /**
     * Récupérer une commande par son ID.
     */
    public OrderResponse getOrderById(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Commande non trouvée : " + orderId));
        return mapToResponse(order);
    }

    /**
     * Récupérer l'historique des commandes d'un utilisateur.
     */
    public List<OrderResponse> getUserOrders(Long userId) {
        return orderRepository.findByUserIdOrderByDateCommandeDesc(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Mettre à jour le statut d'une commande.
     */
    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, OrderStatus newStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Commande non trouvée : " + orderId));

        OrderStatus oldStatus = order.getStatut();
        order.setStatut(newStatus);
        Order updated = orderRepository.save(order);

        log.info("Statut commande {} mis à jour : {} → {}",
                orderId, oldStatus, newStatus);

        return mapToResponse(updated);
    }

    /**
     * Annuler une commande (uniquement si EN_ATTENTE).
     */
    @Transactional
    public OrderResponse cancelOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Commande non trouvée : " + orderId));

        if (order.getStatut() != OrderStatus.EN_ATTENTE) {
            throw new RuntimeException(
                    "Impossible d'annuler une commande avec le statut : " + order.getStatut());
        }

        order.setStatut(OrderStatus.ANNULEE);
        Order cancelled = orderRepository.save(order);
        log.info("Commande annulée - ID: {}", orderId);

        return mapToResponse(cancelled);
    }

    /**
     * Lister toutes les commandes (ADMIN).
     */
    public List<OrderResponse> getAllOrders() {
        return orderRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Publie l'événement de commande créée vers RabbitMQ.
     * Consommé par le Product Service pour la mise à jour du stock.
     */
    private void publishOrderCreatedEvent(Order order) {
        List<OrderCreatedEvent.OrderItemEvent> itemEvents = order.getItems().stream()
                .map(item -> new OrderCreatedEvent.OrderItemEvent(
                        item.getProductId(),
                        item.getQuantite(),
                        item.getPrixUnitaire()))
                .collect(Collectors.toList());

        OrderCreatedEvent event = new OrderCreatedEvent(
                order.getId(),
                order.getUserId(),
                order.getMontantTotal(),
                itemEvents);

        eventPublisher.publishOrderCreated(event);
        log.info("Événement OrderCreated publié pour la commande ID: {}", order.getId());
    }

    /** Convertit l'entité Order en DTO OrderResponse */
    private OrderResponse mapToResponse(Order order) {
        List<OrderResponse.OrderItemResponse> itemResponses = order.getItems().stream()
                .map(item -> OrderResponse.OrderItemResponse.builder()
                        .id(item.getId())
                        .productId(item.getProductId())
                        .productNom(item.getProductNom())
                        .quantite(item.getQuantite())
                        .prixUnitaire(item.getPrixUnitaire())
                        .sousTotal(item.getSousTotal())
                        .build())
                .collect(Collectors.toList());

        return OrderResponse.builder()
                .id(order.getId())
                .userId(order.getUserId())
                .statut(order.getStatut())
                .montantTotal(order.getMontantTotal())
                .adresseLivraison(order.getAdresseLivraison())
                .items(itemResponses)
                .dateCommande(order.getDateCommande())
                .build();
    }
}
