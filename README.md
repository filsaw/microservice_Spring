# 🛒 Plateforme E-Commerce Microservices

Plateforme de commerce électronique modulaire, scalable et sécurisée basée sur une architecture microservices.

## 🏗️ Architecture

```
                         ┌─────────────┐
                         │   Client    │
                         └──────┬──────┘
                                │
                         ┌──────▼──────┐
                         │ API Gateway │ :8080
                         │  (JWT Auth) │
                         └──────┬──────┘
                                │
              ┌─────────────────┼─────────────────┐
              │                 │                   │
     ┌────────▼──────┐ ┌───────▼───────┐ ┌────────▼──────┐
     │ User Service  │ │Product Service│ │ Order Service  │
     │    :8081      │ │    :8082      │ │    :8083       │
     │   user_db     │ │  product_db   │ │   order_db     │
     └───────────────┘ └───────────────┘ └────────────────┘

     ┌──────────────┐     ┌──────────────┐
     │Eureka Server │     │   RabbitMQ   │
     │    :8761     │     │  :5672/15672 │
     └──────────────┘     └──────────────┘
```

## 🛠️ Technologies

| Technologie | Utilisation |
|---|---|
| **Spring Boot 3.2** | Framework principal |
| **Spring Cloud** | Gateway, Eureka |
| **Spring Security + JWT** | Authentification & autorisation |
| **Spring Data JPA** | Accès aux données |
| **MySQL 8.0** | Bases de données (1 par service) |
| **RabbitMQ** | Communication asynchrone |
| **Spring AOP** | Logging transversal |
| **Spring Batch** | Rapport chiffre d'affaires |
| **Docker Compose** | Orchestration |

## 📦 Microservices

### 1. Eureka Server (`:8761`)
Service Discovery - Enregistrement et découverte dynamique des services.

### 2. API Gateway (`:8080`)
Point d'entrée unique avec validation JWT et routage vers les microservices.

### 3. User Service (`:8081`)
- Inscription et authentification (JWT)
- Gestion des profils
- Rôles : `ADMIN`, `CLIENT`

### 4. Product Service (`:8082`)
- CRUD produits et catégories
- Gestion du stock
- Filtres multi-critères

### 5. Order Service (`:8083`)
- Création et suivi des commandes
- Statuts : `EN_ATTENTE` → `EN_COURS` → `LIVREE` | `ANNULEE`
- Spring Batch pour rapports CA

## 🔄 Flux de Communication

```
1. Client crée une commande via API Gateway
2. Order Service sauvegarde la commande (statut: EN_ATTENTE)
3. Order Service publie "OrderCreated" via RabbitMQ
4. Product Service consomme l'événement → décrémente le stock
```

## 🚀 Démarrage

### Prérequis
- Java 17+
- Maven 3.8+
- Docker & Docker Compose

### Lancer l'infrastructure
```bash
docker-compose up -d mysql-user mysql-product mysql-order rabbitmq
```

### Compiler le projet
```bash
mvn clean package -DskipTests
```

### Lancer les services (dans l'ordre)
```bash
# 1. Eureka Server
cd eureka-server && mvn spring-boot:run

# 2. API Gateway
cd api-gateway && mvn spring-boot:run

# 3. Services métier (dans des terminaux séparés)
cd user-service && mvn spring-boot:run
cd product-service && mvn spring-boot:run
cd order-service && mvn spring-boot:run
```

### Ou tout lancer avec Docker Compose
```bash
docker-compose up --build
```

## 📡 API Endpoints

### 🔓 Authentification (public)
| Méthode | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Inscription |
| `POST` | `/api/auth/login` | Connexion |

### 👤 Utilisateurs (authentifié)
| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/users/{id}` | Voir un profil |
| `PUT` | `/api/users/{id}` | Modifier un profil |
| `GET` | `/api/users` | Lister tous (ADMIN) |

### 📦 Produits (GET public, POST/PUT/DELETE admin)
| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/products` | Lister les produits |
| `GET` | `/api/products/{id}` | Détail d'un produit |
| `GET` | `/api/products/search?nom=xxx` | Rechercher |
| `GET` | `/api/products/filter?categorieId=&prixMin=&prixMax=&disponible=` | Filtrer |
| `POST` | `/api/products` | Créer (ADMIN) |
| `PUT` | `/api/products/{id}` | Modifier (ADMIN) |
| `DELETE` | `/api/products/{id}` | Supprimer (ADMIN) |

### 📋 Commandes (authentifié)
| Méthode | Endpoint | Description |
|---|---|---|
| `POST` | `/api/orders` | Créer une commande |
| `GET` | `/api/orders/{id}` | Détail |
| `GET` | `/api/orders/user/{userId}` | Historique client |
| `PUT` | `/api/orders/{id}/status?statut=EN_COURS` | Changer statut |
| `PUT` | `/api/orders/{id}/cancel` | Annuler |
| `POST` | `/api/orders/report/revenue` | Rapport CA (ADMIN) |

## 📋 Exemple de requêtes

### Inscription
```json
POST /api/auth/register
{
    "nom": "Dupont",
    "prenom": "Jean",
    "email": "jean.dupont@email.com",
    "motDePasse": "password123",
    "adresse": "123 Rue de Paris",
    "telephone": "0612345678"
}
```

### Connexion
```json
POST /api/auth/login
{
    "email": "jean.dupont@email.com",
    "motDePasse": "password123"
}

// Réponse :
{
    "token": "eyJhbGciOiJIUzI1NiJ9...",
    "type": "Bearer",
    "userId": 1,
    "email": "jean.dupont@email.com",
    "role": "CLIENT"
}
```

### Créer un produit (ADMIN)
```json
POST /api/products
Authorization: Bearer <token_admin>
{
    "nom": "MacBook Pro 14",
    "description": "Laptop Apple M3 Pro",
    "prix": 2499.99,
    "quantiteStock": 50,
    "categorieId": 1,
    "imageUrl": "https://example.com/macbook.jpg"
}
```

### Créer une commande
```json
POST /api/orders
Authorization: Bearer <token>
{
    "userId": 1,
    "adresseLivraison": "123 Rue de Paris, 75001 Paris",
    "items": [
        {
            "productId": 1,
            "productNom": "MacBook Pro 14",
            "quantite": 1,
            "prixUnitaire": 2499.99
        }
    ]
}
```

## 📜 Licence

Ce projet est à des fins éducatives.
