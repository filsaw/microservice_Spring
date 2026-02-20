package com.ecommerce.product.service;

import com.ecommerce.product.dto.ProductRequest;
import com.ecommerce.product.dto.ProductResponse;
import com.ecommerce.product.entity.Category;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.repository.CategoryRepository;
import com.ecommerce.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service métier pour la gestion des produits et du stock.
 * Fournit le CRUD complet et les filtres de recherche.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    /**
     * Créer un nouveau produit.
     */
    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        Product product = Product.builder()
                .nom(request.getNom())
                .description(request.getDescription())
                .prix(request.getPrix())
                .quantiteStock(request.getQuantiteStock())
                .imageUrl(request.getImageUrl())
                .build();

        // Associer la catégorie si fournie
        if (request.getCategorieId() != null) {
            Category category = categoryRepository.findById(request.getCategorieId())
                    .orElseThrow(() -> new RuntimeException(
                            "Catégorie non trouvée avec l'ID : " + request.getCategorieId()));
            product.setCategorie(category);
        }

        Product saved = productRepository.save(product);
        log.info("Produit créé : {} (ID: {})", saved.getNom(), saved.getId());
        return mapToResponse(saved);
    }

    /**
     * Récupérer un produit par son ID.
     */
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Produit non trouvé avec l'ID : " + id));
        return mapToResponse(product);
    }

    /**
     * Lister tous les produits.
     */
    public List<ProductResponse> getAllProducts() {
        return productRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Mettre à jour un produit existant.
     */
    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Produit non trouvé avec l'ID : " + id));

        product.setNom(request.getNom());
        product.setDescription(request.getDescription());
        product.setPrix(request.getPrix());
        product.setQuantiteStock(request.getQuantiteStock());
        product.setImageUrl(request.getImageUrl());

        if (request.getCategorieId() != null) {
            Category category = categoryRepository.findById(request.getCategorieId())
                    .orElseThrow(() -> new RuntimeException(
                            "Catégorie non trouvée avec l'ID : " + request.getCategorieId()));
            product.setCategorie(category);
        }

        Product updated = productRepository.save(product);
        log.info("Produit mis à jour : {} (ID: {})", updated.getNom(), updated.getId());
        return mapToResponse(updated);
    }

    /**
     * Supprimer un produit.
     */
    @Transactional
    public void deleteProduct(Long id) {
        if (!productRepository.existsById(id)) {
            throw new RuntimeException("Produit non trouvé avec l'ID : " + id);
        }
        productRepository.deleteById(id);
        log.info("Produit supprimé : ID {}", id);
    }

    /**
     * Filtrer les produits selon des critères multiples.
     */
    public List<ProductResponse> filterProducts(Long categorieId, BigDecimal prixMin,
                                                 BigDecimal prixMax, Boolean disponible) {
        return productRepository.findWithFilters(categorieId, prixMin, prixMax, disponible)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Rechercher des produits par nom.
     */
    public List<ProductResponse> searchByName(String nom) {
        return productRepository.findByNomContainingIgnoreCase(nom)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Décrémenter le stock d'un produit (appelé après une commande via RabbitMQ).
     */
    @Transactional
    public void decrementStock(Long productId, int quantity) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Produit non trouvé : " + productId));

        if (product.getQuantiteStock() < quantity) {
            throw new RuntimeException("Stock insuffisant pour le produit : " + product.getNom());
        }

        product.setQuantiteStock(product.getQuantiteStock() - quantity);
        productRepository.save(product);
        log.info("Stock mis à jour pour {} : -{} (reste: {})",
                product.getNom(), quantity, product.getQuantiteStock());
    }

    /** Convertit l'entité Product en DTO ProductResponse */
    private ProductResponse mapToResponse(Product product) {
        return ProductResponse.builder()
                .id(product.getId())
                .nom(product.getNom())
                .description(product.getDescription())
                .prix(product.getPrix())
                .quantiteStock(product.getQuantiteStock())
                .categorieNom(product.getCategorie() != null ? product.getCategorie().getNom() : null)
                .categorieId(product.getCategorie() != null ? product.getCategorie().getId() : null)
                .imageUrl(product.getImageUrl())
                .disponible(product.isDisponible())
                .dateCreation(product.getDateCreation())
                .build();
    }
}
