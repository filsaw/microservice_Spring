package com.ecommerce.product.service;

import com.ecommerce.product.entity.Category;
import com.ecommerce.product.entity.Product;
import com.ecommerce.product.repository.CategoryRepository;
import com.ecommerce.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Service métier pour la gestion des catégories de produits.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    @Transactional
    public Category createCategory(Category category) {
        if (categoryRepository.existsByNom(category.getNom())) {
            throw new RuntimeException("La catégorie '" + category.getNom() + "' existe déjà");
        }
        Category saved = categoryRepository.save(category);
        log.info("Catégorie créée : {} (ID: {})", saved.getNom(), saved.getId());
        return saved;
    }

    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    public Category getCategoryById(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Catégorie non trouvée : " + id));
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Catégorie non trouvée : " + id));

        // Détacher les produits de cette catégorie avant suppression
        List<Product> products = productRepository.findByCategorieId(id);
        for (Product product : products) {
            product.setCategorie(null);
            productRepository.save(product);
        }

        categoryRepository.delete(category);
        log.info("Catégorie supprimée : ID {} ({} produits détachés)", id, products.size());
    }
}
