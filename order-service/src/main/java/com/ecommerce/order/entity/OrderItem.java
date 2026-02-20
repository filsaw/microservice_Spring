package com.ecommerce.order.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

/**
 * Entité JPA représentant une ligne de commande (un produit dans une commande).
 */
@Entity
@Table(name = "order_items")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Référence vers la commande parente */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    /** ID du produit commandé */
    @Column(name = "product_id", nullable = false)
    private Long productId;

    /** Nom du produit (snapshot au moment de la commande) */
    @Column(name = "product_nom", nullable = false)
    private String productNom;

    /** Quantité commandée */
    @Column(nullable = false)
    private Integer quantite;

    /** Prix unitaire au moment de la commande */
    @Column(name = "prix_unitaire", nullable = false, precision = 10, scale = 2)
    private BigDecimal prixUnitaire;

    /** Sous-total pour cette ligne (quantité × prix unitaire) */
    @Column(name = "sous_total", nullable = false, precision = 10, scale = 2)
    private BigDecimal sousTotal;
}
