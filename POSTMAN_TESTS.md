# 📬 Guide de Test Postman — Plateforme E-Commerce Microservices

> **Base URL** : `http://localhost:8080`  
> **Architecture** : API Gateway → Eureka → 3 Microservices  
> **Authentification** : JWT Bearer Token

---

## 📋 Table des matières

1. [Configuration Postman](#1--configuration-postman)
2. [Authentification (User Service)](#2--authentification---user-service)
3. [Gestion des Utilisateurs (User Service)](#3--gestion-des-utilisateurs---user-service)
4. [Catégories (Product Service)](#4--catégories---product-service)
5. [Produits (Product Service)](#5--produits---product-service)
6. [Commandes (Order Service)](#6--commandes---order-service)
7. [Spring Batch — Rapport de CA](#7--spring-batch---rapport-de-ca)
8. [Vérification RabbitMQ](#8--vérification-rabbitmq)
9. [Scénario de test complet (étape par étape)](#9--scénario-de-test-complet)
10. [Résumé de tous les endpoints](#10--résumé-de-tous-les-endpoints)

---

## Enums de référence

| Enum | Valeurs possibles |
|------|-------------------|
| `Role` | `ADMIN`, `CLIENT` |
| `OrderStatus` | `EN_ATTENTE`, `EN_COURS`, `LIVREE`, `ANNULEE` |

---

## 1. 🔧 Configuration Postman

### Créer une variable d'environnement

1. Dans Postman, aller dans **Environments** → **Create Environment**
2. Nommer : `E-Commerce Local`
3. Ajouter ces variables :

| Variable | Initial Value |
|----------|---------------|
| `base_url` | `http://localhost:8080` |
| `token` | *(vide — sera rempli automatiquement)* |
| `userId` | *(vide)* |

4. Pour chaque requête protégée, aller dans l'onglet **Authorization** :
   - Type : **Bearer Token**
   - Token : `{{token}}`

---

## 2. 🔐 Authentification — User Service

### 2.1 Inscription — `POST /api/auth/register`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `POST` |
| **URL** | `{{base_url}}/api/auth/register` |
| **Auth** | Aucune (public) |
| **Content-Type** | `application/json` |

**Body (raw JSON) :**

```json
{
    "nom": "Dupont",
    "prenom": "Jean",
    "email": "jean.dupont@test.com",
    "motDePasse": "password123",
    "adresse": "123 Rue de Paris, 75001 Paris",
    "telephone": "0612345678"
}
```

**Réponse attendue (201 Created) :**

```json
{
    "token": "eyJhbGciOiJIUzM4NCJ9...",
    "type": "Bearer",
    "userId": 1,
    "email": "jean.dupont@test.com",
    "role": "CLIENT",
    "nom": "Dupont",
    "prenom": "Jean"
}
```

> 💡 **Astuce Postman** : Dans l'onglet **Tests**, ajouter ce script pour sauvegarder le token automatiquement :
> ```javascript
> var jsonData = pm.response.json();
> pm.environment.set("token", jsonData.token);
> pm.environment.set("userId", jsonData.userId);
> ```

---

### 2.2 Connexion — `POST /api/auth/login`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `POST` |
| **URL** | `{{base_url}}/api/auth/login` |
| **Auth** | Aucune (public) |
| **Content-Type** | `application/json` |

**Body (raw JSON) :**

```json
{
    "email": "jean.dupont@test.com",
    "motDePasse": "password123"
}
```

**Réponse attendue (200 OK) :**

```json
{
    "token": "eyJhbGciOiJIUzM4NCJ9...",
    "type": "Bearer",
    "userId": 1,
    "email": "jean.dupont@test.com",
    "role": "CLIENT",
    "nom": "Dupont",
    "prenom": "Jean"
}
```

> 💡 Même script **Tests** que ci-dessus pour sauvegarder le token.

---

## 3. 👤 Gestion des Utilisateurs — User Service

### 3.1 Consulter un profil — `GET /api/users/{id}`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/users/{{userId}}` |
| **Auth** | Bearer Token : `{{token}}` |

**Réponse attendue (200 OK) :**

```json
{
    "id": 1,
    "nom": "Dupont",
    "prenom": "Jean",
    "email": "jean.dupont@test.com",
    "adresse": "123 Rue de Paris, 75001 Paris",
    "telephone": "0612345678",
    "moyenPaiement": null,
    "role": "CLIENT",
    "actif": true,
    "dateCreation": "2026-02-12T14:02:31.037602"
}
```

---

### 3.2 Mettre à jour un profil — `PUT /api/users/{id}`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `PUT` |
| **URL** | `{{base_url}}/api/users/{{userId}}` |
| **Auth** | Bearer Token : `{{token}}` |
| **Content-Type** | `application/json` |

**Body (raw JSON) — tous les champs sont optionnels :**

```json
{
    "nom": "Dupont-Martin",
    "adresse": "456 Avenue des Champs-Élysées, 75008 Paris",
    "telephone": "0699887766",
    "moyenPaiement": "VISA **** 4242"
}
```

**Réponse attendue (200 OK) :** `UserResponse` avec les champs mis à jour.

---

### 3.3 Lister tous les utilisateurs (ADMIN) — `GET /api/users`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/users` |
| **Auth** | Bearer Token : `{{token}}` (doit être un **ADMIN**) |

**Réponse attendue :**
- `200 OK` + `List<UserResponse>` si ADMIN
- `403 Forbidden` si CLIENT

---

## 4. 📁 Catégories — Product Service

### 4.1 Créer une catégorie — `POST /api/categories`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `POST` |
| **URL** | `{{base_url}}/api/categories` |
| **Auth** | Bearer Token : `{{token}}` |
| **Content-Type** | `application/json` |

**Body (raw JSON) :**

```json
{
    "nom": "Électronique",
    "description": "Smartphones, laptops et gadgets"
}
```

**Réponse attendue (201 Created) :**

```json
{
    "id": 1,
    "nom": "Électronique",
    "description": "Smartphones, laptops et gadgets"
}
```

---

### 4.2 Lister toutes les catégories — `GET /api/categories`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/categories` |
| **Auth** | Aucune (public) |

**Réponse attendue (200 OK) :** `List<Category>`

---

### 4.3 Consulter une catégorie — `GET /api/categories/{id}`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/categories/1` |
| **Auth** | Aucune (public) |

**Réponse attendue (200 OK) :** `Category`

---

### 4.4 Supprimer une catégorie — `DELETE /api/categories/{id}`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `DELETE` |
| **URL** | `{{base_url}}/api/categories/1` |
| **Auth** | Bearer Token : `{{token}}` |

**Réponse attendue :** `204 No Content`

---

## 5. 📦 Produits — Product Service

### 5.1 Créer un produit — `POST /api/products`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `POST` |
| **URL** | `{{base_url}}/api/products` |
| **Auth** | Bearer Token : `{{token}}` |
| **Content-Type** | `application/json` |

**Body (raw JSON) :**

```json
{
    "nom": "iPhone 15 Pro",
    "description": "Smartphone Apple dernière génération",
    "prix": 1299.99,
    "quantiteStock": 50,
    "categorieId": 1,
    "imageUrl": "https://example.com/iphone15.jpg"
}
```

**Réponse attendue (201 Created) :**

```json
{
    "id": 1,
    "nom": "iPhone 15 Pro",
    "description": "Smartphone Apple dernière génération",
    "prix": 1299.99,
    "quantiteStock": 50,
    "categorieNom": "Électronique",
    "categorieId": 1,
    "imageUrl": "https://example.com/iphone15.jpg",
    "disponible": true,
    "dateCreation": "2026-02-12T15:00:00"
}
```

---

### 5.2 Lister tous les produits — `GET /api/products`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/products` |
| **Auth** | Aucune (public) |

**Réponse attendue (200 OK) :** `List<ProductResponse>`

---

### 5.3 Consulter un produit — `GET /api/products/{id}`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/products/1` |
| **Auth** | Aucune (public) |

**Réponse attendue (200 OK) :** `ProductResponse`

---

### 5.4 Rechercher par nom — `GET /api/products/search`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/products/search?nom=iPhone` |
| **Auth** | Aucune (public) |

| Query Param | Type | Obligatoire | Exemple |
|-------------|------|-------------|---------|
| `nom` | String | **Oui** | `iPhone` |

**Réponse attendue (200 OK) :** `List<ProductResponse>`

---

### 5.5 Filtrer les produits — `GET /api/products/filter`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/products/filter?prixMin=100&prixMax=1500&disponible=true` |
| **Auth** | Aucune (public) |

| Query Param | Type | Obligatoire | Exemple |
|-------------|------|-------------|---------|
| `categorieId` | Long | Non | `1` |
| `prixMin` | BigDecimal | Non | `100` |
| `prixMax` | BigDecimal | Non | `1500` |
| `disponible` | Boolean | Non | `true` |

**Réponse attendue (200 OK) :** `List<ProductResponse>` filtrée

---

### 5.6 Modifier un produit — `PUT /api/products/{id}`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `PUT` |
| **URL** | `{{base_url}}/api/products/1` |
| **Auth** | Bearer Token : `{{token}}` |
| **Content-Type** | `application/json` |

**Body (raw JSON) :**

```json
{
    "nom": "iPhone 15 Pro - PROMO",
    "description": "Smartphone Apple en promotion",
    "prix": 1099.99,
    "quantiteStock": 45,
    "categorieId": 1
}
```

**Réponse attendue (200 OK) :** `ProductResponse` mis à jour

---

### 5.7 Supprimer un produit — `DELETE /api/products/{id}`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `DELETE` |
| **URL** | `{{base_url}}/api/products/1` |
| **Auth** | Bearer Token : `{{token}}` |

**Réponse attendue :** `204 No Content`

---

## 6. 🛒 Commandes — Order Service

### 6.1 Créer une commande — `POST /api/orders`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `POST` |
| **URL** | `{{base_url}}/api/orders` |
| **Auth** | Bearer Token : `{{token}}` |
| **Content-Type** | `application/json` |

**Body (raw JSON) :**

```json
{
    "userId": 1,
    "adresseLivraison": "123 Rue de la Livraison, 75001 Paris",
    "items": [
        {
            "productId": 1,
            "productNom": "iPhone 15 Pro",
            "quantite": 2,
            "prixUnitaire": 1299.99
        },
        {
            "productId": 2,
            "productNom": "MacBook Pro M3",
            "quantite": 1,
            "prixUnitaire": 2499.99
        }
    ]
}
```

**Réponse attendue (201 Created) :**

```json
{
    "id": 1,
    "userId": 1,
    "statut": "EN_ATTENTE",
    "montantTotal": 5099.97,
    "adresseLivraison": "123 Rue de la Livraison, 75001 Paris",
    "items": [
        {
            "id": 1,
            "productId": 1,
            "productNom": "iPhone 15 Pro",
            "quantite": 2,
            "prixUnitaire": 1299.99,
            "sousTotal": 2599.98
        },
        {
            "id": 2,
            "productId": 2,
            "productNom": "MacBook Pro M3",
            "quantite": 1,
            "prixUnitaire": 2499.99,
            "sousTotal": 2499.99
        }
    ],
    "dateCommande": "2026-02-12T15:30:00"
}
```

> ⚡ **RabbitMQ** : La création de commande déclenche automatiquement la mise à jour du stock via `stock.update.queue`.

---

### 6.2 Consulter une commande — `GET /api/orders/{id}`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/orders/1` |
| **Auth** | Bearer Token : `{{token}}` |

**Réponse attendue (200 OK) :** `OrderResponse`

---

### 6.3 Historique des commandes d'un utilisateur — `GET /api/orders/user/{userId}`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/orders/user/{{userId}}` |
| **Auth** | Bearer Token : `{{token}}` |

**Réponse attendue (200 OK) :** `List<OrderResponse>`

---

### 6.4 Modifier le statut d'une commande — `PUT /api/orders/{id}/status`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `PUT` |
| **URL** | `{{base_url}}/api/orders/1/status?statut=EN_COURS` |
| **Auth** | Bearer Token : `{{token}}` |

| Query Param | Type | Obligatoire | Valeurs possibles |
|-------------|------|-------------|-------------------|
| `statut` | OrderStatus | **Oui** | `EN_ATTENTE`, `EN_COURS`, `LIVREE`, `ANNULEE` |

**Réponse attendue (200 OK) :** `OrderResponse` avec le nouveau statut

---

### 6.5 Annuler une commande — `PUT /api/orders/{id}/cancel`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `PUT` |
| **URL** | `{{base_url}}/api/orders/1/cancel` |
| **Auth** | Bearer Token : `{{token}}` |

**Réponse attendue (200 OK) :** `OrderResponse` avec `statut: "ANNULEE"`

> ⚠️ Seules les commandes avec le statut `EN_ATTENTE` peuvent être annulées.

---

### 6.6 Lister toutes les commandes (ADMIN) — `GET /api/orders`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `{{base_url}}/api/orders` |
| **Auth** | Bearer Token : `{{token}}` |

**Réponse attendue (200 OK) :** `List<OrderResponse>`

---

## 7. 📊 Spring Batch — Rapport de CA

### 7.1 Générer un rapport de chiffre d'affaires — `POST /api/orders/report/revenue`

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `POST` |
| **URL** | `{{base_url}}/api/orders/report/revenue` |
| **Auth** | Bearer Token : `{{token}}` |

**Réponse attendue (200 OK) :**

```json
{
    "status": "SUCCESS",
    "message": "Rapport de chiffre d'affaires généré avec succès. Consultez les logs."
}
```

> Le rapport détaillé (CA journalier/mensuel) est affiché dans les logs du `order-service` :  
> `docker logs order-service`

---

## 8. 🐰 Vérification RabbitMQ

### 8.1 Interface de gestion RabbitMQ

| Paramètre | Valeur |
|-----------|--------|
| **URL** | `http://localhost:15672` |
| **Login** | `guest` |
| **Mot de passe** | `guest` |

### 8.2 Vérifier les queues via API

| Paramètre | Valeur |
|-----------|--------|
| **Method** | `GET` |
| **URL** | `http://localhost:15672/api/queues` |
| **Auth** | Basic Auth : `guest` / `guest` |

**Queues attendues :**

| Queue | Rôle |
|-------|------|
| `stock.update.queue` | Mise à jour du stock après commande |

---

## 9. 🚀 Scénario de test complet

Suivez ces étapes dans l'ordre pour tester le parcours complet :

### Étape 1 — Inscription
```
POST {{base_url}}/api/auth/register
```
→ Copier le `token` et le `userId`

### Étape 2 — Connexion
```
POST {{base_url}}/api/auth/login
```
→ Vérifier que le token est valide

### Étape 3 — Consulter le profil
```
GET {{base_url}}/api/users/1
```
→ Vérifier les informations retournées

### Étape 4 — Mettre à jour le profil
```
PUT {{base_url}}/api/users/1
```
→ Vérifier les modifications

### Étape 5 — Créer une catégorie
```
POST {{base_url}}/api/categories
Body : { "nom": "Électronique", "description": "Gadgets" }
```
→ Noter le `id` de la catégorie

### Étape 6 — Créer des produits
```
POST {{base_url}}/api/products
Body : { "nom": "iPhone 15", "prix": 999.99, "quantiteStock": 50, "categorieId": 1 }
```
```
POST {{base_url}}/api/products
Body : { "nom": "MacBook Pro", "prix": 2499.99, "quantiteStock": 20, "categorieId": 1 }
```
→ Noter les `id` des produits

### Étape 7 — Consulter les produits (sans token)
```
GET {{base_url}}/api/products
GET {{base_url}}/api/products/1
GET {{base_url}}/api/products/search?nom=iPhone
GET {{base_url}}/api/products/filter?prixMin=500&prixMax=2000
```

### Étape 8 — Créer une commande
```
POST {{base_url}}/api/orders
Body : {
    "userId": 1,
    "adresseLivraison": "123 Rue du Test",
    "items": [
        { "productId": 1, "productNom": "iPhone 15", "quantite": 2, "prixUnitaire": 999.99 },
        { "productId": 2, "productNom": "MacBook Pro", "quantite": 1, "prixUnitaire": 2499.99 }
    ]
}
```
→ Noter le `id` de la commande. **Statut initial = `EN_ATTENTE`**

### Étape 9 — Modifier le statut de la commande
```
PUT {{base_url}}/api/orders/1/status?statut=EN_COURS
```
→ Passer en cours de traitement

```
PUT {{base_url}}/api/orders/1/status?statut=LIVREE
```
→ Marquer comme livrée

### Étape 10 — Tester l'annulation (nouvelle commande)
```
POST {{base_url}}/api/orders       (nouvelle commande)
PUT  {{base_url}}/api/orders/2/cancel
```
→ Statut = `ANNULEE`

### Étape 11 — Rapport de chiffre d'affaires
```
POST {{base_url}}/api/orders/report/revenue
```
→ Vérifier `status: "SUCCESS"`

### Étape 12 — Vérifier RabbitMQ
Ouvrir `http://localhost:15672` → Queues  
→ La queue `stock.update.queue` doit avoir `consumers = 1` et `messages = 0`

---

## 10. 📋 Résumé de tous les endpoints

| # | Method | URL | Auth | Description |
|---|--------|-----|------|-------------|
| 1 | `POST` | `/api/auth/register` | ❌ Public | Inscription |
| 2 | `POST` | `/api/auth/login` | ❌ Public | Connexion |
| 3 | `GET` | `/api/users/{id}` | 🔒 JWT | Consulter profil |
| 4 | `PUT` | `/api/users/{id}` | 🔒 JWT | Modifier profil |
| 5 | `GET` | `/api/users` | 🔒 ADMIN | Lister tous les utilisateurs |
| 6 | `GET` | `/api/products` | ❌ Public | Lister produits |
| 7 | `GET` | `/api/products/{id}` | ❌ Public | Détail produit |
| 8 | `GET` | `/api/products/search?nom=` | ❌ Public | Rechercher par nom |
| 9 | `GET` | `/api/products/filter` | ❌ Public | Filtrer (prix, catégorie...) |
| 10 | `POST` | `/api/products` | 🔒 JWT | Créer produit |
| 11 | `PUT` | `/api/products/{id}` | 🔒 JWT | Modifier produit |
| 12 | `DELETE` | `/api/products/{id}` | 🔒 JWT | Supprimer produit |
| 13 | `GET` | `/api/categories` | ❌ Public | Lister catégories |
| 14 | `GET` | `/api/categories/{id}` | ❌ Public | Détail catégorie |
| 15 | `POST` | `/api/categories` | 🔒 JWT | Créer catégorie |
| 16 | `DELETE` | `/api/categories/{id}` | 🔒 JWT | Supprimer catégorie |
| 17 | `POST` | `/api/orders` | 🔒 JWT | Créer commande |
| 18 | `GET` | `/api/orders/{id}` | 🔒 JWT | Détail commande |
| 19 | `GET` | `/api/orders/user/{userId}` | 🔒 JWT | Historique commandes |
| 20 | `PUT` | `/api/orders/{id}/status?statut=` | 🔒 JWT | Modifier statut |
| 21 | `PUT` | `/api/orders/{id}/cancel` | 🔒 JWT | Annuler commande |
| 22 | `GET` | `/api/orders` | 🔒 JWT | Lister toutes (ADMIN) |
| 23 | `POST` | `/api/orders/report/revenue` | 🔒 JWT | Rapport CA (Batch) |
