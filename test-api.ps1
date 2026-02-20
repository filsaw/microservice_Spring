$base = "http://localhost:8080"
$results = @()

function Test-Endpoint {
    param([string]$Method, [string]$Url, [string]$Body, [hashtable]$Headers, [string]$Label)
    try {
        $params = @{ Uri = "$base$Url"; Method = $Method; ContentType = "application/json" }
        if ($Body) { $params.Body = $Body }
        if ($Headers) { $params.Headers = $Headers }
        $resp = Invoke-RestMethod @params
        Write-Host "[OK] $Label" -ForegroundColor Green
        return $resp
    } catch {
        $status = $_.Exception.Response.StatusCode.value__
        try { $sr = [System.IO.StreamReader]::new($_.Exception.Response.GetResponseStream()); $errBody = $sr.ReadToEnd() } catch { $errBody = $_.Exception.Message }
        Write-Host "[FAIL $status] $Label : $errBody" -ForegroundColor Red
        return $null
    }
}

Write-Host "`n========== 1. AUTH TESTS ==========" -ForegroundColor Cyan

# Login
$login = Test-Endpoint -Method POST -Url "/api/auth/login" -Body '{"email":"jean@test.com","motDePasse":"password123"}' -Label "POST /api/auth/login"
$token = $login.token
$authH = @{ Authorization = "Bearer $token" }
Write-Host "  Token obtained: $($token.Substring(0,20))..."

# Get profile
$profile = Test-Endpoint -Method GET -Url "/api/users/1" -Headers $authH -Label "GET /api/users/1"
Write-Host "  User: $($profile.prenom) $($profile.nom) ($($profile.email))"

Write-Host "`n========== 2. PRODUCT TESTS ==========" -ForegroundColor Cyan

# List products (public)
$products = Test-Endpoint -Method GET -Url "/api/products" -Label "GET /api/products (public)"
Write-Host "  Products count: $(@($products).Count)"

# List categories (public)
$cats = Test-Endpoint -Method GET -Url "/api/categories" -Label "GET /api/categories (public)"
Write-Host "  Categories: $(@($cats).Count)"

# Create product (auth required)
$prodBody = '{"nom":"iPhone 15","description":"Smartphone Apple derniere generation","prix":999.99,"stock":50,"categorieId":1}'
$prod = Test-Endpoint -Method POST -Url "/api/products" -Body $prodBody -Headers $authH -Label "POST /api/products (create iPhone)"
if ($prod) { Write-Host "  Product created: ID=$($prod.id), Name=$($prod.nom), Price=$($prod.prix)" }

# Create 2nd product
$prodBody2 = '{"nom":"MacBook Pro","description":"Laptop Apple M3","prix":2499.99,"stock":20,"categorieId":1}'
$prod2 = Test-Endpoint -Method POST -Url "/api/products" -Body $prodBody2 -Headers $authH -Label "POST /api/products (create MacBook)"
if ($prod2) { Write-Host "  Product created: ID=$($prod2.id), Name=$($prod2.nom)" }

# Get single product
if ($prod) {
    $p = Test-Endpoint -Method GET -Url "/api/products/$($prod.id)" -Label "GET /api/products/$($prod.id)"
    if ($p) { Write-Host "  Retrieved: $($p.nom) - $($p.prix) EUR" }
}

# Search by name 
$search = Test-Endpoint -Method GET -Url "/api/products/search?nom=iPhone" -Headers $authH -Label "GET /api/products/search?nom=iPhone"
if ($search) { Write-Host "  Search results: $(@($search).Count)" }

Write-Host "`n========== 3. ORDER TESTS ==========" -ForegroundColor Cyan

# Create order
$orderBody = '{"userId":1,"items":[{"productId":1,"productNom":"iPhone 15","quantite":2,"prixUnitaire":999.99},{"productId":2,"productNom":"MacBook Pro","quantite":1,"prixUnitaire":2499.99}]}'
$order = Test-Endpoint -Method POST -Url "/api/orders" -Body $orderBody -Headers $authH -Label "POST /api/orders (create order)"
if ($order) { Write-Host "  Order created: ID=$($order.id), Status=$($order.statut), Total=$($order.montantTotal)" }

# Get order
if ($order) {
    $o = Test-Endpoint -Method GET -Url "/api/orders/$($order.id)" -Headers $authH -Label "GET /api/orders/$($order.id)"
    if ($o) { Write-Host "  Order status: $($o.statut), Items: $(@($o.items).Count)" }
}

# Get user's orders
$userOrders = Test-Endpoint -Method GET -Url "/api/orders/user/1" -Headers $authH -Label "GET /api/orders/user/1"
if ($userOrders) { Write-Host "  User orders count: $(@($userOrders).Count)" }

Write-Host "`n========== 4. RABBITMQ CHECK ==========" -ForegroundColor Cyan
Start-Sleep -Seconds 3

# Check order status
if ($order) {
    $o2 = Test-Endpoint -Method GET -Url "/api/orders/$($order.id)" -Headers $authH -Label "GET /api/orders/$($order.id) (check status)"
    if ($o2) { Write-Host "  Order status: $($o2.statut)" }
}

Write-Host "`n========== SUMMARY ==========" -ForegroundColor Yellow
Write-Host "All tests completed!" -ForegroundColor Green
