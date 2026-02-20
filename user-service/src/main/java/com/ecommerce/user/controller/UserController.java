package com.ecommerce.user.controller;

import com.ecommerce.user.dto.UserProfileUpdateRequest;
import com.ecommerce.user.dto.UserResponse;
import com.ecommerce.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Contrôleur REST pour la gestion des utilisateurs.
 * Routes protégées nécessitant un token JWT.
 *
 * Endpoints :
 *   GET    /api/users/{id}     - Consulter un profil
 *   PUT    /api/users/{id}     - Mettre à jour un profil
 *   GET    /api/users          - Lister tous les utilisateurs (ADMIN)
 */
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    /**
     * Récupérer le profil d'un utilisateur par son ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUserProfile(@PathVariable Long id) {
        UserResponse user = userService.getUserProfile(id);
        return ResponseEntity.ok(user);
    }

    /**
     * Mettre à jour le profil d'un utilisateur.
     */
    @PutMapping("/{id}")
    public ResponseEntity<UserResponse> updateProfile(
            @PathVariable Long id,
            @RequestBody UserProfileUpdateRequest request) {
        UserResponse updated = userService.updateProfile(id, request);
        return ResponseEntity.ok(updated);
    }

    /**
     * Lister tous les utilisateurs (accès ADMIN uniquement).
     */
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        List<UserResponse> users = userService.getAllUsers();
        return ResponseEntity.ok(users);
    }
}
