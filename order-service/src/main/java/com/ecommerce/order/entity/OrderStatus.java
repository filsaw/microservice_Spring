package com.ecommerce.order.entity;

/**
 * Statuts possibles d'une commande dans le cycle de vie.
 *
 * EN_ATTENTE  → Commande créée, en attente de traitement
 * PAYEE       → Commande payée
 * EN_COURS    → Commande en cours de traitement/livraison
 * LIVREE      → Commande livrée au client
 * ANNULEE     → Commande annulée
 */
public enum OrderStatus {
    EN_ATTENTE,
    PAYEE,
    EN_COURS,
    LIVREE,
    ANNULEE
}
