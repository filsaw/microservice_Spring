# Architecture du Projet Microservices E-Commerce

## Vue d'ensemble

Ce projet est une plateforme e-commerce construite en **architecture microservices**. Au lieu d'une seule application monolithique, le système est divisé en **5 services indépendants** qui communiquent entre eux via un API Gateway, un registre de services (Eureka), et un système de messagerie asynchrone (RabbitMQ).

```
┌──────────────────────────────────────────────────────────────────────────┐
│                          CLIENTS (Browser)                               │
│                     React Frontend (port 3000)                           │
└─────────────────────────────┬────────────────────────────────────────────┘
                              │ HTTP (toutes les requêtes passent par /api)
                              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                     API GATEWAY (port 8080)                               │
│  ┌─────────────┐  ┌──────────────────┐  ┌────────────────────────────┐   │
│  │ Routes Config│  │ JWT Auth Filter  │  │ CORS Configuration         │   │
│  │ (lb://...)   │  │ (GlobalFilter)   │  │ (localhost:3000)           │   │
│  └─────────────┘  └──────────────────┘  └────────────────────────────┘   │
└────────┬──────────────────┬───────────────────────┬──────────────────────┘
         │                  │                       │
         │ lb://user-service│ lb://product-service  │ lb://order-service
         │  (Eureka lookup) │  (Eureka lookup)      │  (Eureka lookup)
         ▼                  ▼                       ▼
┌──────────────┐   ┌──────────────┐        ┌──────────────┐
│ USER SERVICE │   │   PRODUCT    │        │    ORDER     │
│  (port 8081) │   │   SERVICE    │        │   SERVICE    │
│              │   │  (port 8082) │◄───────│  (port 8083) │
│  - Auth/JWT  │   │              │ Rabbit │              │
│  - Profils   │   │  - Produits  │  MQ    │  - Commandes │
│              │   │  - Catégories│        │  - Batch     │
├──────────────┤   ├──────────────┤        ├──────────────┤
│   MySQL      │   │   MySQL      │        │   MySQL      │
│  user_db     │   │ product_db   │        │  order_db    │
│  (port 3306) │   │ (port 3307)  │        │  (port 3308) │
└──────────────┘   └──────────────┘        └──────────────┘
                              ▲                     │
                              │    RabbitMQ         │
                              │  (port 5672)        │
                              └─────────────────────┘
                          ┌──────────────────┐
                          │  EUREKA SERVER   │
                          │   (port 8761)    │
                          │  Registre de     │
                          │  services        │
                          └──────────────────┘
```

---

## 1. Eureka Server — Le Registre de Services

### Problème résolu

Dans une architecture microservices, chaque service tourne sur son propre port (8081, 8082, 8083...). Si on hard-code les adresses dans chaque service, le système devient fragile : un service qui change de port ou d'adresse IP casse tout. C'est là qu'intervient **Eureka**.

### Comment ça marche

Eureka est un **service registry** (registre de services) de Netflix, intégré dans Spring Cloud. Il fonctionne comme un annuaire téléphonique pour les microservices.

**Étape 1 — Le serveur Eureka démarre** (port 8761) :

```java
@SpringBootApplication
@EnableEurekaServer    // <-- Active le serveur de registre
public class EurekaServerApplication {
    public static void main(String[] args) {
        SpringApplication.run(EurekaServerApplication.class, args);
    }
}
```

Configuration du serveur (il ne s'enregistre pas lui-même) :
```yaml
eureka:
  client:
    register-with-eureka: false   # Ne pas s'enregistrer soi-même
    fetch-registry: false         # Ne pas chercher d'autres registres
```

**Étape 2 — Chaque microservice s'enregistre** au démarrage. Chaque service a ceci dans son `application.yml` :

```yaml
spring:
  application:
    name: user-service    # Nom unique dans le registre

eureka:
  client:
    service-url:
      defaultZone: http://localhost:8761/eureka/   # Adresse du registre
  instance:
    prefer-ip-address: true   # Utiliser l'IP plutôt que le hostname
```

Quand `user-service` démarre, il envoie un message à Eureka : *"Je suis user-service, je tourne à l'adresse 192.168.1.2:8081"*. Eureka enregistre cette info et la maintient à jour via des **heartbeats** toutes les 30 secondes.

**Étape 3 — Un service veut appeler un autre service** : Au lieu de dire "appelle `localhost:8081`", il dit "appelle `user-service`". Eureka résout le nom en adresse réelle.

### Tableau des services enregistrés

| Nom dans Eureka    | Port | Base de données |
|--------------------|------|-----------------|
| `user-service`     | 8081 | user_db (3306)  |
| `product-service`  | 8082 | product_db (3307) |
| `order-service`    | 8083 | order_db (3308) |
| `api-gateway`      | 8080 | —               |

On peut visualiser tous les services enregistrés via le dashboard Eureka à `http://localhost:8761`.

---

## 2. API Gateway — Le Point d'Entrée Unique

### Problème résolu

Sans gateway, le frontend devrait connaître l'adresse de chaque service :
- `http://localhost:8081/api/users` pour les utilisateurs
- `http://localhost:8082/api/products` pour les produits
- `http://localhost:8083/api/orders` pour les commandes

C'est ingérable. L'API Gateway crée un **point d'entrée unique** : toutes les requêtes passent par `http://localhost:8080` et sont **redirigées** vers le bon service.

### Le routage — Comment les requêtes arrivent au bon service

```java
@Configuration
public class GatewayRoutesConfig {

    @Bean
    public RouteLocator customRouteLocator(RouteLocatorBuilder builder) {
        return builder.routes()

                // /api/auth/** → user-service (via Eureka)
                .route("user-service-public", r -> r
                        .path("/api/auth/**")
                        .uri("lb://user-service"))     // lb = load-balanced via Eureka

                // /api/users/** → user-service
                .route("user-service", r -> r
                        .path("/api/users/**")
                        .uri("lb://user-service"))

                // /api/products/** → product-service
                .route("product-service", r -> r
                        .path("/api/products/**")
                        .uri("lb://product-service"))

                // /api/categories/** → product-service
                .route("category-service", r -> r
                        .path("/api/categories/**")
                        .uri("lb://product-service"))

                // /api/orders/** → order-service
                .route("order-service", r -> r
                        .path("/api/orders/**")
                        .uri("lb://order-service"))

                .build();
    }
}
```

**Le `lb://` est la clé** : ça veut dire "**load-balanced**". Au lieu de hard-coder `http://localhost:8082`, on écrit `lb://product-service`. Spring Cloud va :
1. Demander à Eureka : "Où est `product-service` ?"
2. Eureka répond : "Il est à `192.168.1.2:8082`"
3. La requête est redirigée vers cette adresse

Si on avait 3 instances de `product-service`, Eureka les connaîtrait toutes et le load-balancer distribuerait les requêtes.

### Flux concret d'une requête

```
Frontend: GET http://localhost:8080/api/products/5
    │
    ▼
API Gateway reçoit la requête
    │
    ├── 1. Match la route: /api/products/** → lb://product-service
    ├── 2. JWT Filter vérifie le token (GET sur /products = public, laisse passer)
    ├── 3. Demande à Eureka: "Où est product-service ?"
    ├── 4. Eureka répond: "192.168.1.2:8082"
    ▼
    5. Forward vers: http://192.168.1.2:8082/api/products/5
    │
    ▼
Product Service traite la requête et renvoie le produit
```

### Le filtre JWT — Sécuriser les requêtes

L'API Gateway ne fait pas que router. Il **protège** aussi les endpoints via un filtre JWT global :

```java
@Component
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {

    // Routes ouvertes (pas besoin de token)
    private final List<String> openEndpoints = List.of(
            "/api/auth/register",
            "/api/auth/login"
    );

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path = request.getURI().getPath();

        // 1. OPTIONS (CORS preflight) → laisser passer
        if (request.getMethod() == HttpMethod.OPTIONS) {
            return chain.filter(exchange);
        }

        // 2. Routes publiques → laisser passer
        if (isOpenEndpoint(path)) {
            return chain.filter(exchange);
        }

        // 3. GET sur produits/catégories → public (consultation libre)
        if ((path.startsWith("/api/products") || path.startsWith("/api/categories"))
                && "GET".equals(request.getMethod().name())) {
            return chain.filter(exchange);
        }

        // 4. Sinon → exiger un token JWT valide
        String authHeader = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return unauthorized(exchange);  // 401
        }

        String token = authHeader.substring(7);
        try {
            // Valider le token
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            // 5. Propager les infos utilisateur vers le service en aval
            ServerHttpRequest modifiedRequest = request.mutate()
                    .header("X-User-Id", claims.getSubject())
                    .header("X-User-Role", claims.get("role", String.class))
                    .header("X-User-Email", claims.get("email", String.class))
                    .build();

            return chain.filter(exchange.mutate().request(modifiedRequest).build());
        } catch (Exception e) {
            return unauthorized(exchange);  // 401
        }
    }
}
```

**En résumé, le filtre fait ceci pour chaque requête :**

| Requête | Action |
|---------|--------|
| `OPTIONS *` | Laisse passer (CORS preflight) |
| `POST /api/auth/login` | Laisse passer (public) |
| `POST /api/auth/register` | Laisse passer (public) |
| `GET /api/products/**` | Laisse passer (consultation publique) |
| `GET /api/categories/**` | Laisse passer (consultation publique) |
| `POST /api/orders` | Vérifie le JWT, extrait userId/role/email, les envoie au service via headers |
| `PUT /api/users/5` | Vérifie le JWT, propage les infos |
| Toute autre requête sans token | **401 Unauthorized** |

### Propagation des infos utilisateur

Quand le JWT est valide, le gateway extrait les infos et les transmet via des **headers HTTP custom** :
- `X-User-Id` → l'ID de l'utilisateur
- `X-User-Role` → son rôle (ADMIN ou CLIENT)
- `X-User-Email` → son email

Les services en aval peuvent lire ces headers sans avoir à re-décoder le JWT eux-mêmes.

---

## 3. RabbitMQ — La Communication Asynchrone entre Services

### Problème résolu

Quand un client passe une commande, il faut **décrémenter le stock** des produits commandés. Le problème : `order-service` et `product-service` sont deux services indépendants avec des bases de données séparées.

Deux approches possibles :
1. **Synchrone** : order-service appelle product-service via HTTP → si product-service est down, la commande échoue
2. **Asynchrone** : order-service envoie un *message* dans une file d'attente → product-service le traite quand il peut

On a choisi **l'approche asynchrone avec RabbitMQ**.

### Architecture du messaging

```
                         RabbitMQ Broker
                    ┌─────────────────────────┐
                    │                         │
 order-service ────►│   order.exchange        │
   (publisher)      │   (Topic Exchange)      │
                    │         │                │
                    │         │ routing key:   │
                    │         │ order.stock    │
                    │         │ .update        │
                    │         ▼                │
                    │  ┌─────────────────┐     │
                    │  │ stock.update    │     │────► product-service
                    │  │ .queue          │     │      (consumer)
                    │  └─────────────────┘     │
                    │                         │
                    └─────────────────────────┘
```

### Les 3 concepts RabbitMQ utilisés

**1. Exchange** (bureau de tri postal) — reçoit les messages et les route vers la bonne queue :
```java
@Bean
public TopicExchange orderExchange() {
    return new TopicExchange("order.exchange");   // Type: Topic
}
```
Un `TopicExchange` route les messages selon un **routing key** (clé de routage) avec des patterns.

**2. Queue** (file d'attente) — stocke les messages jusqu'à ce qu'un consommateur les traite :
```java
@Bean
public Queue stockUpdateQueue() {
    return QueueBuilder.durable("stock.update.queue").build();  // Durable = survit aux redémarrages
}
```

**3. Binding** (liaison) — relie une queue à un exchange avec un routing key :
```java
@Bean
public Binding stockUpdateBinding() {
    return BindingBuilder
            .bind(stockUpdateQueue())            // Cette queue...
            .to(orderExchange())                 // ...est liée à cet exchange...
            .with("order.stock.update");         // ...pour ce routing key
}
```

### Le flux en détail

**Étape 1** — Un client passe commande. `order-service` crée la commande en base puis publie un événement :

```java
@Component
public class OrderEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    public void publishOrderCreated(OrderCreatedEvent event) {
        // Envoie le message à l'exchange avec le routing key
        rabbitTemplate.convertAndSend(
            "order.exchange",          // Exchange
            "order.stock.update",      // Routing key
            event                      // Le message (sérialisé en JSON)
        );
    }
}
```

Le message `OrderCreatedEvent` contient :
```json
{
  "orderId": 42,
  "items": [
    { "productId": 1, "quantite": 3 },
    { "productId": 5, "quantite": 1 }
  ]
}
```

**Étape 2** — RabbitMQ reçoit le message, regarde le routing key `order.stock.update`, et le place dans `stock.update.queue`.

**Étape 3** — `product-service` écoute cette queue et traite le message :

```java
@Component
public class StockUpdateConsumer {

    private final ProductService productService;

    @RabbitListener(queues = "${rabbitmq.queue.stock-update}")
    public void handleStockUpdate(StockUpdateEvent event) {

        for (StockUpdateEvent.OrderItem item : event.getItems()) {
            // Décrémente le stock de chaque produit commandé
            productService.decrementStock(item.getProductId(), item.getQuantite());
        }
    }
}
```

### Pourquoi c'est mieux que du HTTP direct ?

| Aspect | HTTP Synchrone | RabbitMQ Asynchrone |
|--------|----------------|---------------------|
| Si product-service est down | La commande échoue | Le message attend dans la queue, sera traité au redémarrage |
| Performance | Bloque order-service en attendant la réponse | order-service continue immédiatement |
| Couplage | Fort (order connaît product) | Faible (order connaît juste le message) |
| Scalabilité | Limitée | Plusieurs consumers peuvent traiter en parallèle |

### Sérialisation JSON

Les messages sont envoyés en **JSON** grâce au converter Jackson configuré dans les deux services :

```java
@Bean
public MessageConverter jsonMessageConverter() {
    return new Jackson2JsonMessageConverter();
}
```

Cela permet à `order-service` d'envoyer un objet Java `OrderCreatedEvent` qui sera automatiquement converti en JSON, puis reconverti en `StockUpdateEvent` côté `product-service`.

---

## 4. Spring AOP — Le Logging Transversal

### Problème résolu

On veut logger toutes les entrées/sorties des contrôleurs et mesurer le temps d'exécution des services, **sans modifier le code métier**. Spring AOP (Aspect-Oriented Programming) permet d'ajouter du comportement *autour* des méthodes existantes.

### Le LoggingAspect (présent dans chaque service)

```java
@Aspect
@Component
@Slf4j
public class LoggingAspect {

    // "Pointcut" = sur quelles méthodes l'aspect s'applique
    @Pointcut("within(com.ecommerce..controller..*)")
    public void controllerPointcut() {}

    @Pointcut("within(com.ecommerce..service..*)")
    public void servicePointcut() {}

    // Avant chaque appel REST
    @Before("controllerPointcut()")
    public void logBeforeController(JoinPoint joinPoint) {
        log.info("▶ REST [{}] - Méthode: {}() - Args: {}",
                joinPoint.getTarget().getClass().getSimpleName(),
                joinPoint.getSignature().getName(),
                Arrays.toString(joinPoint.getArgs()));
    }

    // Après chaque appel REST réussi
    @AfterReturning(pointcut = "controllerPointcut()", returning = "result")
    public void logAfterController(JoinPoint joinPoint, Object result) {
        log.info("◀ REST [{}] - Méthode: {}() - Résultat: {}",
                joinPoint.getTarget().getClass().getSimpleName(),
                joinPoint.getSignature().getName(),
                result != null ? result.getClass().getSimpleName() : "void");
    }

    // Autour de chaque méthode de service (mesure du temps)
    @Around("servicePointcut()")
    public Object logAroundService(ProceedingJoinPoint joinPoint) throws Throwable {
        long startTime = System.currentTimeMillis();
        try {
            Object result = joinPoint.proceed();      // Exécute la vraie méthode
            long duration = System.currentTimeMillis() - startTime;
            log.debug("✅ SERVICE [{}].{}() - Terminé en {} ms",
                    className, methodName, duration);
            return result;
        } catch (Exception e) {
            long duration = System.currentTimeMillis() - startTime;
            log.error("❌ SERVICE [{}].{}() - Erreur après {} ms : {}",
                    className, methodName, duration, e.getMessage());
            throw e;
        }
    }

    // Quand une exception est levée dans un contrôleur
    @AfterThrowing(pointcut = "controllerPointcut()", throwing = "exception")
    public void logException(JoinPoint joinPoint, Throwable exception) {
        log.error("🔥 EXCEPTION [{}].{}() : {} - {}",
                joinPoint.getTarget().getClass().getSimpleName(),
                joinPoint.getSignature().getName(),
                exception.getClass().getSimpleName(),
                exception.getMessage());
    }
}
```

### Ce que ça produit dans les logs

Quand quelqu'un appelle `GET /api/products/5` :

```
▶ REST [ProductController] - Méthode: getProductById() - Args: [5]
⏳ SERVICE [ProductService].getProductById() - Début d'exécution
✅ SERVICE [ProductService].getProductById() - Terminé en 12 ms
◀ REST [ProductController] - Méthode: getProductById() - Résultat: ResponseEntity
```

### 4 types d'advice AOP utilisés

| Advice | Quand il s'exécute | Usage |
|--------|--------------------|-------|
| `@Before` | Avant la méthode | Loguer l'entrée du contrôleur avec les arguments |
| `@AfterReturning` | Après un retour réussi | Loguer la sortie du contrôleur |
| `@Around` | Avant + après (enveloppe) | Mesurer le temps d'exécution des services |
| `@AfterThrowing` | Quand une exception est levée | Loguer les erreurs |

---

## 5. Spring Batch — La Génération de Rapports

### Problème résolu

On veut générer un **rapport de chiffre d'affaires** (journalier et mensuel) en traitant les données de commandes. Spring Batch est un framework conçu pour le **traitement par lots** de gros volumes de données.

### Configuration du Job

```java
@Configuration
public class RevenueReportBatchConfig {

    private final OrderRepository orderRepository;

    @Bean
    public Job revenueReportJob(JobRepository jobRepository, Step revenueReportStep) {
        return new JobBuilder("revenueReportJob", jobRepository)
                .incrementer(new RunIdIncrementer())   // Permet de relancer le job
                .start(revenueReportStep)              // Le job a une seule étape
                .build();
    }

    @Bean
    public Step revenueReportStep(...) {
        return new StepBuilder("revenueReportStep", jobRepository)
                .tasklet(revenueReportTasklet(), transactionManager)
                .build();
    }

    @Bean
    public Tasklet revenueReportTasklet() {
        return (contribution, chunkContext) -> {
            // Calcul du CA journalier
            BigDecimal caJournalier = orderRepository.calculateRevenueBetween(
                debutJour, finJour);

            // Calcul du CA mensuel
            BigDecimal caMensuel = orderRepository.calculateRevenueBetween(
                debutMois, finMois);

            // Affichage du rapport dans les logs
            log.info("╔══════════════════════════════════════╗");
            log.info("║   RAPPORT DE CHIFFRE D'AFFAIRES     ║");
            log.info("║ Journalier: {} €                    ║", caJournalier);
            log.info("║ Mensuel:    {} €                    ║", caMensuel);
            log.info("╚══════════════════════════════════════╝");

            return RepeatStatus.FINISHED;
        };
    }
}
```

### Concepts Spring Batch

```
Job (revenueReportJob)
  └── Step (revenueReportStep)
        └── Tasklet (logique de calcul)
```

- **Job** : L'unité de travail principale. Un job contient une ou plusieurs étapes.
- **Step** : Une étape du job. Ici on a un seul step.
- **Tasklet** : La logique métier à exécuter. Ici, elle calcule le CA et l'affiche.
- **RunIdIncrementer** : Génère un ID unique à chaque exécution pour pouvoir relancer le même job.
- **JobRepository** : Spring Batch stocke l'historique d'exécution des jobs dans la base de données (tables `BATCH_*` créées automatiquement grâce à `initialize-schema: always`).

### Déclenchement

Le job ne se lance **pas automatiquement** au démarrage (`job.enabled: false`). Il est déclenché manuellement via un endpoint REST :

```
POST /api/orders/report/revenue
```

Le contrôleur appelle `JobLauncher.run()` avec un paramètre `timestamp` pour rendre chaque exécution unique.

---

## 6. JWT — L'Authentification Partagée

### Le flux d'authentification complet

```
1. POST /api/auth/login  { email, motDePasse }
         │
         ▼
2. API Gateway → route vers user-service (route publique, pas de JWT requis)
         │
         ▼
3. user-service vérifie le mot de passe (BCrypt), génère un JWT avec :
   - subject: userId
   - claims: email, role (ADMIN/CLIENT), nom, prénom
   - expiration: 24 heures
   - signé avec: HMAC-SHA (clé secrète partagée)
         │
         ▼
4. Le frontend stocke le token dans localStorage
         │
         ▼
5. Pour chaque requête suivante, le frontend envoie :
   Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
         │
         ▼
6. API Gateway intercepte, valide le JWT, et propage :
   X-User-Id: 1
   X-User-Role: ADMIN
   X-User-Email: admin@test.com
         │
         ▼
7. Le microservice en aval reçoit les infos utilisateur via les headers
```

**La clé secrète JWT est identique** dans `api-gateway` et `user-service` :
```yaml
jwt:
  secret: MaSuperCleSecretePourJWTQuiDoitFaireAuMoins256BitsDeLog
```

---

## 7. Docker Compose — L'Orchestration

Docker Compose orchestre les **10 conteneurs** du projet sur un seul réseau bridge :

```yaml
services:
  # === INFRASTRUCTURE ===
  mysql-user:       # MySQL pour user-service       (port 3306)
  mysql-product:    # MySQL pour product-service     (port 3307)
  mysql-order:      # MySQL pour order-service       (port 3308)
  rabbitmq:         # RabbitMQ + UI management       (ports 5672, 15672)

  # === MICROSERVICES ===
  eureka-server:    # Registre de services           (port 8761)
  api-gateway:      # Point d'entrée unique          (port 8080)
  user-service:     # Gestion utilisateurs/auth      (port 8081)
  product-service:  # Gestion produits/catégories    (port 8082)
  order-service:    # Gestion commandes/batch        (port 8083)

  # === FRONTEND ===
  ecommerce-frontend:  # React app (nginx)           (port 3000)
```

### Réseau et DNS interne

Tous les conteneurs sont sur le réseau `ecommerce-network`. Docker fournit un **DNS interne** : chaque conteneur peut appeler les autres *par leur nom de service*.

En local, les services utilisent `localhost`. En Docker, les variables d'environnement surchargent les adresses :

```yaml
order-service:
  environment:
    # Remplace localhost:3308 par le nom DNS Docker
    SPRING_DATASOURCE_URL: jdbc:mysql://mysql-order:3306/order_db
    # Remplace localhost:8761 par le nom DNS Docker
    EUREKA_CLIENT_SERVICEURL_DEFAULTZONE: http://eureka-server:8761/eureka/
    # Remplace localhost pour RabbitMQ
    SPRING_RABBITMQ_HOST: rabbitmq
```

### Ordre de démarrage (`depends_on`)

```
mysql-user, mysql-product, mysql-order, rabbitmq    ← Démarre en premier
        │
        ▼
eureka-server                                        ← Démarre ensuite
        │
        ▼
api-gateway, user-service, product-service, order-service  ← Démarre après Eureka
        │
        ▼
ecommerce-frontend                                   ← Démarre après le gateway
```

### Base de données par service (Database-per-Service pattern)

Chaque microservice a sa **propre base MySQL** :

| Service | Base | Port externe |
|---------|------|-------------|
| user-service | `user_db` | 3306 |
| product-service | `product_db` | 3307 |
| order-service | `order_db` | 3308 |

C'est un pattern fondamental des microservices : **chaque service possède ses données**. Un service ne peut jamais accéder directement à la base d'un autre service. La communication passe par les APIs ou RabbitMQ.

---

## 8. Le Frontend React — La couche présentation

### Proxy et communication avec le backend

En développement, Vite proxy toutes les requêtes `/api` vers le gateway :
```js
// vite.config.js
server: {
  port: 3000,
  proxy: {
    '/api': {
      target: 'http://localhost:8080',  // API Gateway
    }
  }
}
```

En production (Docker), nginx fait le même travail :
```nginx
location /api/ {
    proxy_pass http://api-gateway:8080;   # DNS Docker
}
```

Le frontend n'a **aucune connaissance** des microservices individuels. Il parle uniquement au gateway.

---

## Résumé des Technologies

| Technologie | Rôle | Où |
|-------------|------|-----|
| **Spring Cloud Gateway** | Point d'entrée unique, routage, JWT, CORS | api-gateway |
| **Eureka (Netflix OSS)** | Registre et découverte de services | eureka-server + tous les services |
| **RabbitMQ** | Messaging asynchrone (mise à jour du stock) | order-service → product-service |
| **Spring Batch** | Traitement par lots (rapport de revenus) | order-service |
| **Spring AOP** | Logging transversal automatique | Tous les services |
| **JWT (HMAC-SHA)** | Authentification stateless partagée | api-gateway + user-service |
| **Docker Compose** | Orchestration de 10 conteneurs | Racine du projet |
| **MySQL 8.0** | Base de données par service | 3 instances isolées |
| **React + Vite** | Interface utilisateur SPA | ecommerce-frontend |
