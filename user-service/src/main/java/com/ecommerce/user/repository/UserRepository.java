package com.ecommerce.user.repository;

import com.ecommerce.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository JPA pour l'entité User.
 * Fournit les opérations CRUD et des requêtes personnalisées.
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    /** Rechercher un utilisateur par email (pour l'authentification) */
    Optional<User> findByEmail(String email);

    /** Vérifier si un email est déjà utilisé */
    boolean existsByEmail(String email);
}
