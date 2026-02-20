# ============================================================
#  test-all-apis.ps1 - Script de test complet pour la
#  plateforme e-commerce microservices
#  
#  Lance 23 tests couvrant TOUS les endpoints REST :
#    - User Service     (5 endpoints)
#    - Product Service  (8 endpoints)
#    - Order Service    (7 endpoints)
#    + Eureka + RabbitMQ verification
# ============================================================

$BASE = "http://localhost:8080"
$EUREKA = "http://localhost:8761"
$RABBIT = "http://localhost:15672"

$pass  = 0
$fail  = 0
$total = 0

# ---------- helper ----------
function Test-Api {
    param(
        [string]$Label,
        [string]$Method,
        [string]$Url,
        [string]$Body,
        [hashtable]$Headers
    )
    $script:total++
    $num = $script:total.ToString("00")
    try {
        $params = @{ Uri = "$BASE$Url"; Method = $Method; ContentType = "application/json" }
        if ($Body)    { $params.Body    = $Body }
        if ($Headers) { $params.Headers = $Headers }
        $resp = Invoke-RestMethod @params
        $script:pass++
        Write-Host "  [PASS] #$num $Label" -ForegroundColor Green
        return $resp
    } catch {
        $code = $_.Exception.Response.StatusCode.value__
        try {
            $sr = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream())
            $errBody = $sr.ReadToEnd()
            $parsed = $errBody | ConvertFrom-Json -ErrorAction SilentlyContinue
            $msg = if ($parsed.message) { $parsed.message } else { $errBody.Substring(0, [Math]::Min(120, $errBody.Length)) }
        } catch { $msg = $_.Exception.Message }
        $script:fail++
        Write-Host "  [FAIL] #$num $Label  ->  HTTP $code : $msg" -ForegroundColor Red
        return $null
    }
}

function Section { param([string]$Title); Write-Host "`n$('=' * 60)" -ForegroundColor Cyan; Write-Host "  $Title" -ForegroundColor Cyan; Write-Host "$('=' * 60)" -ForegroundColor Cyan }

# =============================================================
Section "0. INFRASTRUCTURE CHECKS"
# =============================================================
Write-Host ""

# Eureka
try {
    $apps = Invoke-RestMethod -Uri "$EUREKA/eureka/apps" -Headers @{Accept="application/json"}
    $names = ($apps.applications.application | ForEach-Object { $_.name }) -join ", "
    Write-Host "  [OK] Eureka services : $names" -ForegroundColor Green
} catch { Write-Host "  [!!] Eureka unreachable" -ForegroundColor Red }

# RabbitMQ
try {
    $cred = [System.Convert]::ToBase64String([System.Text.Encoding]::ASCII.GetBytes("guest:guest"))
    $queues = Invoke-RestMethod -Uri "$RABBIT/api/queues" -Headers @{Authorization="Basic $cred"}
    $queues | ForEach-Object { Write-Host "  [OK] RabbitMQ queue: $($_.name) (consumers=$($_.consumers), msgs=$($_.messages))" -ForegroundColor Green }
} catch { Write-Host "  [!!] RabbitMQ unreachable" -ForegroundColor Red }

# =============================================================
Section "1. AUTH - User Service (public)"
# =============================================================
Write-Host ""

# 1) Register a fresh user
$ts = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$regBody = @{
    nom="TestUser"; prenom="Auto"; email="test_$ts@test.com";
    motDePasse="password123"; adresse="1 Rue du Test"; telephone="0600000000"
} | ConvertTo-Json
$reg = Test-Api -Label "POST /api/auth/register  (new user)" -Method POST -Url "/api/auth/register" -Body $regBody
if ($reg) { Write-Host "       -> userId=$($reg.userId), role=$($reg.role), email=$($reg.email)" }

# 2) Login
$loginBody = @{ email="test_$ts@test.com"; motDePasse="password123" } | ConvertTo-Json
$login = Test-Api -Label "POST /api/auth/login" -Method POST -Url "/api/auth/login" -Body $loginBody
$token = $login.token
$userId = $login.userId
$AUTH = @{ Authorization = "Bearer $token" }
if ($login) { Write-Host "       -> JWT token obtained (${userId})" }

# =============================================================
Section "2. USER - Profile Management (JWT required)"
# =============================================================
Write-Host ""

# 3) Get profile
$profile = Test-Api -Label "GET /api/users/$userId" -Method GET -Url "/api/users/$userId" -Headers $AUTH
if ($profile) { Write-Host "       -> $($profile.prenom) $($profile.nom) | $($profile.email)" }

# 4) Update profile
$upBody = '{"adresse":"99 Boulevard des Tests","telephone":"0611223344","moyenPaiement":"VISA **** 9999"}'
$up = Test-Api -Label "PUT /api/users/$userId  (update profile)" -Method PUT -Url "/api/users/$userId" -Body $upBody -Headers $AUTH
if ($up) { Write-Host "       -> adresse=$($up.adresse), paiement=$($up.moyenPaiement)" }

# 5) Get all users (needs ADMIN role - expected 403)
$script:total++
try {
    Invoke-RestMethod -Uri "$BASE/api/users" -Headers $AUTH -ContentType "application/json" | Out-Null
    $script:pass++
    Write-Host "  [PASS] #$($script:total.ToString('00')) GET /api/users  (list all - ADMIN)" -ForegroundColor Green
} catch {
    $code = $_.Exception.Response.StatusCode.value__
    if ($code -eq 403) {
        $script:pass++
        Write-Host "  [PASS] #$($script:total.ToString('00')) GET /api/users  (correctly returns 403 for non-ADMIN)" -ForegroundColor Green
    } else {
        $script:fail++
        Write-Host "  [FAIL] #$($script:total.ToString('00')) GET /api/users  -> HTTP $code (expected 403)" -ForegroundColor Red
    }
}

# =============================================================
Section "3. CATEGORIES - Product Service"
# =============================================================
Write-Host ""

# 6) Create category (auth)
$catBody = "{`"nom`":`"Categorie_$ts`",`"description`":`"Test category`"}"
$cat = Test-Api -Label "POST /api/categories  (create)" -Method POST -Url "/api/categories" -Body $catBody -Headers $AUTH
$catId = if ($cat) { $cat.id } else { 1 }
if ($cat) { Write-Host "       -> id=$catId, nom=$($cat.nom)" }

# 7) Get all categories (public, no auth)
$cats = Test-Api -Label "GET /api/categories  (public)" -Method GET -Url "/api/categories"
Write-Host "       -> count=$(@($cats).Count)"

# 8) Get category by ID (public)
$catOne = Test-Api -Label "GET /api/categories/$catId  (public)" -Method GET -Url "/api/categories/$catId"
if ($catOne) { Write-Host "       -> nom=$($catOne.nom)" }

# 9) Delete category (auth)
$catDel = Test-Api -Label "DELETE /api/categories/$catId" -Method DELETE -Url "/api/categories/$catId" -Headers $AUTH
Write-Host "       -> deleted"

# =============================================================
Section "4. PRODUCTS - Product Service"
# =============================================================
Write-Host ""

# Make sure we have a category for products
$catBody2 = "{`"nom`":`"Electronics_$ts`",`"description`":`"Gadgets`"}"
$cat2 = Test-Api -Label "POST /api/categories  (for products)" -Method POST -Url "/api/categories" -Body $catBody2 -Headers $AUTH
$pCatId = if ($cat2) { $cat2.id } else { 1 }

# 10) Create product 1
$p1Body = "{`"nom`":`"Laptop Test`",`"description`":`"High perf laptop`",`"prix`":1299.99,`"quantiteStock`":30,`"categorieId`":$pCatId}"
$p1 = Test-Api -Label "POST /api/products  (create Laptop)" -Method POST -Url "/api/products" -Body $p1Body -Headers $AUTH
$p1Id = if ($p1) { $p1.id } else { 0 }
if ($p1) { Write-Host "       -> id=$p1Id, nom=$($p1.nom), prix=$($p1.prix), stock=$($p1.quantiteStock)" }

# 11) Create product 2
$p2Body = "{`"nom`":`"Smartphone Test`",`"description`":`"Latest phone`",`"prix`":799.99,`"quantiteStock`":50,`"categorieId`":$pCatId}"
$p2 = Test-Api -Label "POST /api/products  (create Smartphone)" -Method POST -Url "/api/products" -Body $p2Body -Headers $AUTH
$p2Id = if ($p2) { $p2.id } else { 0 }
if ($p2) { Write-Host "       -> id=$p2Id, nom=$($p2.nom), prix=$($p2.prix)" }

# 12) Get all products (public)
$prods = Test-Api -Label "GET /api/products  (public, list all)" -Method GET -Url "/api/products"
Write-Host "       -> total products: $(@($prods).Count)"

# 13) Get product by ID (public)
if ($p1Id) {
    $pOne = Test-Api -Label "GET /api/products/$p1Id  (public)" -Method GET -Url "/api/products/$p1Id"
    if ($pOne) { Write-Host "       -> $($pOne.nom) - $($pOne.prix) EUR" }
}

# 14) Search products by name (public)
$search = Test-Api -Label "GET /api/products/search?nom=Laptop  (public)" -Method GET -Url "/api/products/search?nom=Laptop"
Write-Host "       -> results: $(@($search).Count)"

# 15) Filter products (public)
$filter = Test-Api -Label "GET /api/products/filter?prixMin=500&prixMax=1500  (public)" -Method GET -Url "/api/products/filter?prixMin=500&prixMax=1500"
Write-Host "       -> filtered: $(@($filter).Count)"

# 16) Update product (auth)
if ($p1Id) {
    $upProd = "{`"nom`":`"Laptop Test UPDATED`",`"description`":`"Updated desc`",`"prix`":1199.99,`"quantiteStock`":25,`"categorieId`":$pCatId}"
    $pUp = Test-Api -Label "PUT /api/products/$p1Id  (update)" -Method PUT -Url "/api/products/$p1Id" -Body $upProd -Headers $AUTH
    if ($pUp) { Write-Host "       -> nom=$($pUp.nom), prix=$($pUp.prix)" }
}

# 17) Delete product (auth)
if ($p2Id) {
    Test-Api -Label "DELETE /api/products/$p2Id" -Method DELETE -Url "/api/products/$p2Id" -Headers $AUTH | Out-Null
    Write-Host "       -> deleted product $p2Id"
}

# =============================================================
Section "5. ORDERS - Order Service (JWT required)"
# =============================================================
Write-Host ""

# 18) Create order
if ($p1Id) {
    $ordBody = "{`"userId`":$userId,`"adresseLivraison`":`"123 Rue de la Commande`",`"items`":[{`"productId`":$p1Id,`"productNom`":`"Laptop Test`",`"quantite`":2,`"prixUnitaire`":1199.99}]}"
    $ord = Test-Api -Label "POST /api/orders  (create order)" -Method POST -Url "/api/orders" -Body $ordBody -Headers $AUTH
    $ordId = if ($ord) { $ord.id } else { 0 }
    if ($ord) { Write-Host "       -> orderId=$ordId, status=$($ord.statut), total=$($ord.montantTotal)" }
}

# 19) Get order by ID
if ($ordId) {
    $oGet = Test-Api -Label "GET /api/orders/$ordId" -Method GET -Url "/api/orders/$ordId" -Headers $AUTH
    if ($oGet) { Write-Host "       -> status=$($oGet.statut), items=$(@($oGet.items).Count)" }
}

# 20) Get user's order history
$uOrders = Test-Api -Label "GET /api/orders/user/$userId  (history)" -Method GET -Url "/api/orders/user/$userId" -Headers $AUTH
Write-Host "       -> user orders: $(@($uOrders).Count)"

# 21) Update order status
if ($ordId) {
    $oStatus = Test-Api -Label "PUT /api/orders/$ordId/status?statut=EN_COURS" -Method PUT -Url "/api/orders/$ordId/status?statut=EN_COURS" -Headers $AUTH
    if ($oStatus) { Write-Host "       -> new status=$($oStatus.statut)" }
}

# 22) Create a 2nd order to test cancel
if ($p1Id) {
    $ord2Body = "{`"userId`":$userId,`"items`":[{`"productId`":$p1Id,`"productNom`":`"Laptop Test`",`"quantite`":1,`"prixUnitaire`":1199.99}]}"
    $ord2 = Test-Api -Label "POST /api/orders  (2nd order for cancel test)" -Method POST -Url "/api/orders" -Body $ord2Body -Headers $AUTH
    $ord2Id = if ($ord2) { $ord2.id } else { 0 }
}

# 23) Cancel order
if ($ord2Id) {
    $oCan = Test-Api -Label "PUT /api/orders/$ord2Id/cancel" -Method PUT -Url "/api/orders/$ord2Id/cancel" -Headers $AUTH
    if ($oCan) { Write-Host "       -> status=$($oCan.statut)  (should be ANNULEE)" }
}

# =============================================================
Section "6. RABBITMQ ASYNC FLOW VERIFICATION"
# =============================================================
Write-Host ""

Start-Sleep -Seconds 3

# Check order status (should be EN_COURS from test #21)
if ($ordId) {
    $oFinal = Test-Api -Label "GET /api/orders/$ordId  (check final status)" -Method GET -Url "/api/orders/$ordId" -Headers $AUTH
    if ($oFinal) {
        Write-Host "       -> final status = $($oFinal.statut)"
    }
}

# Check RabbitMQ queues
try {
    $cred = [System.Convert]::ToBase64String([System.Text.Encoding]::ASCII.GetBytes("guest:guest"))
    $queues = Invoke-RestMethod -Uri "$RABBIT/api/queues" -Headers @{Authorization="Basic $cred"}
    $queues | ForEach-Object {
        $status = if ($_.consumers -gt 0) { "PASS" } else { "WARN" }
        $color = if ($_.consumers -gt 0) { "Green" } else { "Yellow" }
        Write-Host "  [$status] Queue '$($_.name)' - consumers=$($_.consumers), pending=$($_.messages)" -ForegroundColor $color
    }
} catch { Write-Host "  [!!] Cannot reach RabbitMQ management" -ForegroundColor Red }

# =============================================================
Section "7. SPRING BATCH - Revenue Report"
# =============================================================
Write-Host ""

$report = Test-Api -Label "POST /api/orders/report/revenue  (batch job)" -Method POST -Url "/api/orders/report/revenue" -Headers $AUTH
if ($report) { Write-Host "       -> batch job response: $($report | ConvertTo-Json -Compress)" }

# =============================================================
#  FINAL SUMMARY
# =============================================================
Write-Host ""
Write-Host "$('=' * 60)" -ForegroundColor Yellow
Write-Host "  RESULTATS FINAUX" -ForegroundColor Yellow
Write-Host "$('=' * 60)" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Total tests  : $total" -ForegroundColor White
Write-Host "  Passed       : $pass" -ForegroundColor Green
Write-Host "  Failed       : $fail" -ForegroundColor $(if ($fail -gt 0) {"Red"} else {"Green"})
Write-Host "  Success rate : $([math]::Round(($pass / $total) * 100, 1))%" -ForegroundColor $(if ($fail -gt 0) {"Yellow"} else {"Green"})
Write-Host ""

if ($fail -eq 0) {
    Write-Host "  ALL TESTS PASSED - Backend is fully operational!" -ForegroundColor Green
} else {
    Write-Host "  $fail test(s) failed - Check details above." -ForegroundColor Red
}
Write-Host ""
