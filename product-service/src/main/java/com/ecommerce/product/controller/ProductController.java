package com.ecommerce.product.controller;

import com.ecommerce.product.dto.ProductRequest;
import com.ecommerce.product.dto.ProductResponse;
import com.ecommerce.product.service.ProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/**
 * Contrôleur REST pour la gestion des produits.
 *
 * Endpoints :
 *   GET    /api/products          - Lister tous les produits (public)
 *   GET    /api/products/{id}     - Détail d'un produit (public)
 *   GET    /api/products/search   - Rechercher par nom (public)
 *   GET    /api/products/filter   - Filtrer par critères (public)
 *   POST   /api/products          - Créer un produit (ADMIN)
 *   PUT    /api/products/{id}     - Modifier un produit (ADMIN)
 *   DELETE /api/products/{id}     - Supprimer un produit (ADMIN)
 */
@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    /** Lister tous les produits */
    @GetMapping
    public ResponseEntity<List<ProductResponse>> getAllProducts() {
        return ResponseEntity.ok(productService.getAllProducts());
    }

    /** Récupérer un produit par son ID */
    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getProductById(@PathVariable Long id) {
        return ResponseEntity.ok(productService.getProductById(id));
    }

    /** Rechercher des produits par nom */
    @GetMapping("/search")
    public ResponseEntity<List<ProductResponse>> searchProducts(@RequestParam String nom) {
        return ResponseEntity.ok(productService.searchByName(nom));
    }

    /**
     * Filtrer les produits par critères multiples.
     * Tous les paramètres sont optionnels.
     */
    @GetMapping("/filter")
    public ResponseEntity<List<ProductResponse>> filterProducts(
            @RequestParam(required = false) Long categorieId,
            @RequestParam(required = false) BigDecimal prixMin,
            @RequestParam(required = false) BigDecimal prixMax,
            @RequestParam(required = false) Boolean disponible) {
        return ResponseEntity.ok(
                productService.filterProducts(categorieId, prixMin, prixMax, disponible));
    }

    /** Créer un nouveau produit (nécessite le rôle ADMIN via Gateway) */
    @PostMapping
    public ResponseEntity<ProductResponse> createProduct(
            @Valid @RequestBody ProductRequest request) {
        ProductResponse created = productService.createProduct(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /** Modifier un produit existant */
    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.ok(productService.updateProduct(id, request));
    }

    /** Supprimer un produit */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }
}
