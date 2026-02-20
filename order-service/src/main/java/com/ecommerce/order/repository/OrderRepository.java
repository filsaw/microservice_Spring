package com.ecommerce.order.repository;

import com.ecommerce.order.entity.Order;
import com.ecommerce.order.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository JPA pour l'entité Order.
 */
@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {

    /** Trouver les commandes d'un utilisateur */
    List<Order> findByUserIdOrderByDateCommandeDesc(Long userId);

    /** Trouver les commandes par statut */
    List<Order> findByStatut(OrderStatus statut);

    /** Trouver les commandes d'un utilisateur avec un statut donné */
    List<Order> findByUserIdAndStatut(Long userId, OrderStatus statut);

    /** Calculer le chiffre d'affaires entre deux dates (commandes payées/livrées) */
    @Query("SELECT COALESCE(SUM(o.montantTotal), 0) FROM Order o " +
            "WHERE o.statut IN ('LIVREE', 'EN_COURS') " +
            "AND o.dateCommande BETWEEN :debut AND :fin")
    BigDecimal calculateRevenueBetween(@Param("debut") LocalDateTime debut,
                                        @Param("fin") LocalDateTime fin);

    /** Compter les commandes entre deux dates */
    @Query("SELECT COUNT(o) FROM Order o WHERE o.dateCommande BETWEEN :debut AND :fin")
    Long countOrdersBetween(@Param("debut") LocalDateTime debut,
                            @Param("fin") LocalDateTime fin);
}
