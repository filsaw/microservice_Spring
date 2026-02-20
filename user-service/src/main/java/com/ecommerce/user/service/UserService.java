package com.ecommerce.user.service;

import com.ecommerce.user.dto.*;
import com.ecommerce.user.entity.Role;
import com.ecommerce.user.entity.User;
import com.ecommerce.user.exception.EmailAlreadyExistsException;
import com.ecommerce.user.exception.UserNotFoundException;
import com.ecommerce.user.repository.UserRepository;
import com.ecommerce.user.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service métier pour la gestion des utilisateurs.
 * Gère l'inscription, l'authentification, la mise à jour du profil.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;

    /**
     * Inscription d'un nouvel utilisateur.
     * Le mot de passe est hashé avec BCrypt avant stockage.
     */
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        // Vérifier l'unicité de l'email
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException(
                    "Un compte existe déjà avec l'email : " + request.getEmail());
        }

        // Créer l'utilisateur avec le mot de passe hashé
        User user = User.builder()
                .nom(request.getNom())
                .prenom(request.getPrenom())
                .email(request.getEmail())
                .motDePasse(passwordEncoder.encode(request.getMotDePasse()))
                .adresse(request.getAdresse())
                .telephone(request.getTelephone())
                .role(request.getRole() != null ? request.getRole() : Role.CLIENT)
                .actif(true)
                .build();

        User savedUser = userRepository.save(user);
        log.info("Nouvel utilisateur inscrit : {} (ID: {})", savedUser.getEmail(), savedUser.getId());

        // Générer le token JWT
        String token = jwtTokenProvider.generateToken(
                savedUser.getId(), savedUser.getEmail(), savedUser.getRole().name());

        return new AuthResponse(token, savedUser.getId(), savedUser.getEmail(),
                savedUser.getRole().name(), savedUser.getNom(), savedUser.getPrenom());
    }

    /**
     * Authentification d'un utilisateur existant.
     * Vérifie les credentials via Spring Security et retourne un token JWT.
     */
    public AuthResponse login(LoginRequest request) {
        // Authentification via Spring Security
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(), request.getMotDePasse()));

        // Charger l'utilisateur
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new UserNotFoundException("Utilisateur non trouvé"));

        // Générer le token
        String token = jwtTokenProvider.generateToken(
                user.getId(), user.getEmail(), user.getRole().name());

        log.info("Connexion réussie pour : {}", user.getEmail());

        return new AuthResponse(token, user.getId(), user.getEmail(),
                user.getRole().name(), user.getNom(), user.getPrenom());
    }

    /**
     * Récupère le profil d'un utilisateur par son ID.
     */
    public UserResponse getUserProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(
                        "Utilisateur non trouvé avec l'ID : " + userId));

        return mapToUserResponse(user);
    }

    /**
     * Met à jour le profil d'un utilisateur.
     */
    @Transactional
    public UserResponse updateProfile(Long userId, UserProfileUpdateRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(
                        "Utilisateur non trouvé avec l'ID : " + userId));

        if (request.getNom() != null) user.setNom(request.getNom());
        if (request.getPrenom() != null) user.setPrenom(request.getPrenom());
        if (request.getAdresse() != null) user.setAdresse(request.getAdresse());
        if (request.getTelephone() != null) user.setTelephone(request.getTelephone());
        if (request.getMoyenPaiement() != null) user.setMoyenPaiement(request.getMoyenPaiement());

        User updated = userRepository.save(user);
        log.info("Profil mis à jour pour l'utilisateur ID: {}", userId);

        return mapToUserResponse(updated);
    }

    /**
     * Liste tous les utilisateurs (ADMIN uniquement).
     */
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToUserResponse)
                .collect(Collectors.toList());
    }

    /** Convertit l'entité User en DTO UserResponse */
    private UserResponse mapToUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .nom(user.getNom())
                .prenom(user.getPrenom())
                .email(user.getEmail())
                .adresse(user.getAdresse())
                .telephone(user.getTelephone())
                .moyenPaiement(user.getMoyenPaiement())
                .role(user.getRole())
                .actif(user.isActif())
                .dateCreation(user.getDateCreation())
                .build();
    }
}
