package com.ecommerce.product.repository;

import com.ecommerce.product.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

/**
 * Repository JPA pour l'entité Product.
 * Inclut des requêtes de filtrage par catégorie, prix et disponibilité.
 */
@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    /** Filtrer par catégorie */
    List<Product> findByCategorieId(Long categorieId);

    /** Filtrer par nom (recherche partielle insensible à la casse) */
    List<Product> findByNomContainingIgnoreCase(String nom);

    /** Filtrer par disponibilité */
    List<Product> findByDisponible(boolean disponible);

    /** Filtrer par fourchette de prix */
    @Query("SELECT p FROM Product p WHERE p.prix BETWEEN :prixMin AND :prixMax")
    List<Product> findByPrixBetween(@Param("prixMin") BigDecimal prixMin,
                                    @Param("prixMax") BigDecimal prixMax);

    /** Filtrer par catégorie et disponibilité */
    List<Product> findByCategorieIdAndDisponible(Long categorieId, boolean disponible);

    /** Filtrage multi-critères */
    @Query("SELECT p FROM Product p WHERE " +
            "(:categorieId IS NULL OR p.categorie.id = :categorieId) AND " +
            "(:prixMin IS NULL OR p.prix >= :prixMin) AND " +
            "(:prixMax IS NULL OR p.prix <= :prixMax) AND " +
            "(:disponible IS NULL OR p.disponible = :disponible)")
    List<Product> findWithFilters(@Param("categorieId") Long categorieId,
                                  @Param("prixMin") BigDecimal prixMin,
                                  @Param("prixMax") BigDecimal prixMax,
                                  @Param("disponible") Boolean disponible);
}
