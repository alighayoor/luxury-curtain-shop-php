<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$path = request_path();
$method = request_method();
$input = body();

function installment_response(array $row): array
{
    return [
        'id' => $row['id'], 'plan_id' => $row['plan_id'], 'number' => (int) $row['number'],
        'due_date' => $row['due_date'], 'amount_toman' => (int) $row['amount_toman'],
        'paid_amount_toman' => (int) $row['paid_amount_toman'], 'status' => $row['status'],
        'paid_at' => $row['paid_at'], 'reminder_sent_at' => $row['reminder_sent_at'],
        'reminder_count' => (int) $row['reminder_count'], 'note' => $row['note'],
    ];
}

function finance_plan_response(PDO $pdo, array $row): array
{
    $statement = $pdo->prepare('SELECT * FROM finance_installments WHERE plan_id = ? ORDER BY number');
    $statement->execute([$row['id']]);
    return [
        'id' => $row['id'], 'order_id' => $row['order_id'], 'title' => $row['title'],
        'customer' => ['name' => $row['customer_name'], 'phone' => $row['customer_phone']],
        'total_toman' => (int) $row['total_toman'], 'down_payment_toman' => (int) $row['down_payment_toman'],
        'financed_toman' => (int) $row['financed_toman'], 'installment_count' => (int) $row['installment_count'],
        'installment_amount_toman' => (int) $row['installment_amount_toman'], 'frequency' => $row['frequency'],
        'start_date' => $row['start_date'], 'status' => $row['status'], 'note' => $row['note'],
        'created_at' => str_replace(' ', 'T', $row['created_at']) . 'Z',
        'installments' => array_map('installment_response', $statement->fetchAll()),
    ];
}

function payment_response(array $row): array
{
    return [
        'id' => $row['id'], 'user_id' => $row['user_id'], 'purchase_id' => $row['purchase_id'],
        'installment_id' => $row['installment_id'], 'amount_toman' => (int) $row['amount_toman'],
        'method' => $row['method'], 'status' => $row['status'], 'transaction_id' => $row['transaction_id'],
        'reference_code' => $row['reference_code'], 'bank' => $row['bank'],
        'card_last_digits' => $row['card_last_digits'], 'paid_at' => str_replace(' ', 'T', $row['paid_at']) . 'Z',
        'description' => $row['description'], 'created_at' => str_replace(' ', 'T', $row['created_at']) . 'Z',
    ];
}

function fetch_products(PDO $pdo): array
{
    return $pdo->query('SELECT * FROM curtains WHERE active = 1 ORDER BY id')->fetchAll();
}

function fetch_product(PDO $pdo, string $id): ?array
{
    $statement = $pdo->prepare('SELECT * FROM curtains WHERE id = ? AND active = 1');
    $statement->execute([$id]);
    $row = $statement->fetch();
    return $row ?: null;
}

function fetch_options(PDO $pdo): array
{
    $rows = $pdo->query('SELECT * FROM curtain_options WHERE active = 1 ORDER BY kind, id')->fetchAll();
    $grouped = ['colors' => [], 'patterns' => [], 'fabrics' => []];
    foreach ($rows as $row) {
        $target = $row['kind'] === 'color' ? 'colors' : ($row['kind'] === 'pattern' ? 'patterns' : 'fabrics');
        $grouped[$target][] = [
            'id' => $row['option_id'],
            'name_fa' => $row['name_fa'],
            'hex_value' => $row['hex_value'],
            'description_fa' => $row['description_fa'],
            'modifier_toman' => (int) $row['modifier_toman'],
            'active' => (bool) $row['active'],
        ];
    }
    return $grouped;
}

function active_campaigns(PDO $pdo): array
{
    $rows = $pdo->query('SELECT * FROM sale_campaigns WHERE enabled = 1 AND starts_at <= UTC_TIMESTAMP() AND ends_at > UTC_TIMESTAMP() ORDER BY discount_value DESC')->fetchAll();
    return array_map(static function (array $row): array {
        return [
            'id' => $row['id'],
            'title' => $row['title'],
            'description' => $row['description'],
            'badge_text' => $row['badge_text'],
            'discount_type' => $row['discount_type'],
            'discount_value' => (int) $row['discount_value'],
            'applies_to' => $row['applies_to'],
            'product_ids' => decode_json($row['product_ids_json']),
            'starts_at' => str_replace(' ', 'T', $row['starts_at']) . 'Z',
            'ends_at' => str_replace(' ', 'T', $row['ends_at']) . 'Z',
            'enabled' => (bool) $row['enabled'],
            'created_at' => str_replace(' ', 'T', $row['created_at']) . 'Z',
            'updated_at' => str_replace(' ', 'T', $row['updated_at']) . 'Z',
        ];
    }, $rows);
}

function campaign_discount(array $campaign, int $price): int
{
    return $campaign['discount_type'] === 'fixed'
        ? min($price, (int) $campaign['discount_value'])
        : (int) floor($price * (int) $campaign['discount_value'] / 100);
}

function validate_items(PDO $pdo, array $items, bool $reserve = false): array
{
    if (!is_array($items) || !$items) fail('EMPTY_CART', 'سبد خرید خالی است.', 422, ['items']);
    if (count($items) > 50) fail('CART_TOO_LARGE', 'تعداد اقلام سبد خرید بیش از حد مجاز است.', 422, ['items']);
    $options = fetch_options($pdo);
    $modifiers = [];
    foreach ($options as $group) foreach ($group as $option) $modifiers[$option['id']] = (int) $option['modifier_toman'];
    $campaigns = active_campaigns($pdo);
    $seen = [];
    $lines = [];
    foreach ($items as $index => $item) {
        $item = is_array($item) ? $item : [];
        $productId = (string) json_value($item, 'curtain_id', '');
        $colorId = (string) json_value($item, 'color_id', '');
        $patternId = (string) json_value($item, 'pattern_id', '');
        $fabricId = (string) json_value($item, 'fabric_id', '');
        $quantity = (int) json_value($item, 'quantity', 0);
        $key = implode(':', [$productId, $colorId, $patternId, $fabricId]);
        if (isset($seen[$key])) fail('DUPLICATE_ITEM', 'ترکیب انتخابی تکراری است.', 422, ['items']);
        $seen[$key] = true;
        if ($quantity < 1 || $quantity > 10) fail('QUANTITY_INVALID', 'تعداد محصول باید بین یک تا ده باشد.', 422, ["items.$index.quantity"]);
        $product = fetch_product($pdo, $productId);
        if (!$product) fail('PRODUCT_NOT_FOUND', 'محصول مورد نظر پیدا نشد.', 404, ["items.$index.curtain_id"]);
        $compatibleColors = decode_json($product['compatible_color_ids']);
        $compatiblePatterns = decode_json($product['compatible_pattern_ids']);
        $compatibleFabrics = decode_json($product['compatible_fabric_ids']);
        if (!in_array($colorId, $compatibleColors, true) || !in_array($patternId, $compatiblePatterns, true) || !in_array($fabricId, $compatibleFabrics, true)) {
            fail('INVALID_COMBINATION', 'ترکیب انتخابی معتبر نیست.', 422, ["items.$index"]);
        }
        if ($reserve && $quantity > (int) $product['stock_quantity']) fail('INSUFFICIENT_STOCK', 'موجودی این ترکیب کافی نیست.', 409, ["items.$index"]);
        $original = (int) $product['base_price_toman'] + ($modifiers[$colorId] ?? 0) + ($modifiers[$patternId] ?? 0) + ($modifiers[$fabricId] ?? 0);
        $discounted = $original;
        $campaignId = null;
        foreach ($campaigns as $campaign) {
            if ($campaign['applies_to'] === 'all' || in_array($productId, $campaign['product_ids'], true)) {
                $candidate = $original - campaign_discount($campaign, $original);
                if ($candidate < $discounted) {
                    $discounted = $candidate;
                    $campaignId = $campaign['id'];
                }
            }
        }
        $lineTotal = $discounted * $quantity;
        $lines[] = [
            'item' => $item,
            'product' => $product,
            'response' => [
                'curtain_id' => $productId,
                'variant_id' => 'variant_' . $productId . '_' . $colorId . '_' . $patternId . '_' . $fabricId,
                'color_id' => $colorId,
                'pattern_id' => $patternId,
                'fabric_id' => $fabricId,
                'quantity' => $quantity,
                'original_unit_price_toman' => $original,
                'unit_price_toman' => $discounted,
                'original_line_total_toman' => $original * $quantity,
                'line_total_toman' => $lineTotal,
                'discount_toman' => ($original - $discounted) * $quantity,
                'sale_campaign_id' => $campaignId,
                'available' => $quantity <= (int) $product['stock_quantity'],
                'stock_quantity' => (int) $product['stock_quantity'],
            ],
        ];
    }
    return $lines;
}

function cart_response(array $lines): array
{
    $items = array_column($lines, 'response');
    $original = array_sum(array_column($items, 'original_line_total_toman'));
    $subtotal = array_sum(array_column($items, 'line_total_toman'));
    return [
        'items' => $items,
        'original_subtotal_toman' => $original,
        'discount_toman' => $original - $subtotal,
        'subtotal_toman' => $subtotal,
        'tax_toman' => 0,
        'total_toman' => $subtotal,
    ];
}

function create_order(PDO $pdo, array $input, string $idempotencyKey): array
{
    if (!$idempotencyKey || strlen($idempotencyKey) > 120) fail('IDEMPOTENCY_KEY_INVALID', 'کد یکتای سفارش معتبر نیست.', 422);
    $requestHash = hash('sha256', json_encode($input, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    $existing = $pdo->prepare('SELECT * FROM orders WHERE idempotency_key = ?');
    $existing->execute([$idempotencyKey]);
    $order = $existing->fetch();
    if ($order) {
        if ($order['request_hash'] !== $requestHash) fail('IDEMPOTENCY_KEY_REUSED', 'این کد یکتای سفارش برای درخواست دیگری استفاده شده است.', 409);
        return order_response($order);
    }
    $items = json_value($input, 'items', []);
    $customer = is_array(json_value($input, 'customer', null)) ? $input['customer'] : [];
    $lines = validate_items($pdo, $items, true);
    $cart = cart_response($lines);
    $phone = normalize_phone((string) json_value($customer, 'phone', ''));
    $name = trim((string) json_value($customer, 'name', ''));
    $address = trim((string) json_value($customer, 'address', ''));
    if (strlen($name) < 3 || strlen($address) < 10) fail('CUSTOMER_INVALID', 'مشخصات و نشانی مشتری کامل نیست.', 422);
    $orderId = uuid('order');
    $tracking = gmdate('Ymd') . random_int(100000, 999999);
    $pdo->beginTransaction();
    try {
        $statement = $pdo->prepare('INSERT INTO orders (id,idempotency_key,request_hash,tracking_code_display,status,customer_name,customer_phone,address,note,province,city,postal_code,building_number,unit,shipping_method,subtotal_toman,discount_toman,tax_toman,total_toman,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
        $statement->execute([
            $orderId, $idempotencyKey, $requestHash, $tracking, 'pending', $name, $phone, $address,
            (string) json_value($customer, 'note', ''), (string) json_value($customer, 'province', ''),
            (string) json_value($customer, 'city', ''), normalize_digits((string) json_value($customer, 'postal_code', '')),
            (string) json_value($customer, 'building_number', ''), (string) json_value($customer, 'unit', ''),
            (string) json_value($customer, 'shipping_method', 'post'), $cart['subtotal_toman'], $cart['discount_toman'], 0, $cart['total_toman'], now_sql(),
        ]);
        $insertItem = $pdo->prepare('INSERT INTO order_items (order_id,curtain_id,variant_id,color_id,pattern_id,fabric_id,quantity,original_unit_price_toman,unit_price_toman,original_line_total_toman,line_total_toman,discount_toman,sale_campaign_id,stock_quantity) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
        $updateStock = $pdo->prepare('UPDATE curtains SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?');
        foreach ($lines as $line) {
            $r = $line['response'];
            $insertItem->execute([$orderId, $r['curtain_id'], $r['variant_id'], $r['color_id'], $r['pattern_id'], $r['fabric_id'], $r['quantity'], $r['original_unit_price_toman'], $r['unit_price_toman'], $r['original_line_total_toman'], $r['line_total_toman'], $r['discount_toman'], $r['sale_campaign_id'], $line['product']['stock_quantity']]);
            $updateStock->execute([$r['quantity'], $r['curtain_id'], $r['quantity']]);
            if ($updateStock->rowCount() !== 1) fail('INSUFFICIENT_STOCK', 'موجودی این ترکیب کافی نیست.', 409);
        }
        $pdo->commit();
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $error;
    }
    $statement = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
    $statement->execute([$orderId]);
    return order_response($statement->fetch());
}

function order_response(array $order): array
{
    return [
        'order_id' => $order['id'],
        'tracking_code_display' => $order['tracking_code_display'],
        'status' => 'pending',
        'subtotal_toman' => (int) $order['subtotal_toman'],
        'tax_toman' => (int) $order['tax_toman'],
        'total_toman' => (int) $order['total_toman'],
        'created_at' => str_replace(' ', 'T', $order['created_at']) . 'Z',
    ];
}

function require_order(PDO $pdo, string $orderId, string $invoiceId): array
{
    $statement = $pdo->prepare('SELECT * FROM orders WHERE id = ? AND tracking_code_display = ?');
    $statement->execute([$orderId, $invoiceId]);
    $order = $statement->fetch();
    if (!$order) fail('PAYMENT_INVOICE_MISMATCH', 'کد پیگیری پرداخت با سفارش هم‌خوانی ندارد.', 422);
    return $order;
}

function payment_config(array $config): array
{
    $stored = setting($GLOBALS['pdo'], 'payment_config', []);
    return array_merge([
        'pin' => $config['payment_pin'], 'callback_url' => $config['payment_callback_url'],
        'callback_method' => $config['payment_callback_method'], 'mode' => $config['payment_mode'],
        'enabled' => $config['payment_enabled'], 'description' => 'پرداخت سفارش پرده‌فروشی مجلل',
        'min_amount_toman' => 1000, 'max_amount_toman' => 400000000,
    ], $stored);
}

function payment_create(PDO $pdo, array $config, array $input): array
{
    $order = require_order($pdo, (string) json_value($input, 'order_id', ''), (string) json_value($input, 'invoice_id', ''));
    $gateway = payment_config($config);
    if (!$gateway['enabled']) fail('PAYMENT_DISABLED', 'پرداخت آنلاین فعال نیست.', 409);
    $amount = (int) $order['total_toman'];
    $transactionId = uuid('tx');
    if ($gateway['mode'] === 'production') {
        $created = aqaye_request('https://panel.aqayepardakht.ir/api/v2/create', [
            'pin' => $gateway['pin'], 'amount' => $amount, 'callback' => $gateway['callback_url'],
            'callback_method' => $gateway['callback_method'], 'invoice_id' => $order['tracking_code_display'],
            'description' => $gateway['description'],
        ]);
        if (($created['status'] ?? '') !== 'success' || empty($created['transid'])) fail('CREATE_FAILED', 'ایجاد تراکنش آقای پرداخت ناموفق بود.', 502);
        $transactionId = (string) $created['transid'];
    }
    $redirect = $gateway['mode'] === 'sandbox'
        ? '/payment/sandbox?transaction_id=' . rawurlencode($transactionId)
        : 'https://panel.aqayepardakht.ir/startpay/' . rawurlencode($transactionId);
    $pdo->prepare('INSERT INTO payment_transactions (id,order_id,transaction_id,invoice_id,amount_toman,status,created_at) VALUES (?,?,?,?,?,?,?)')->execute([uuid('payment'), $order['id'], $transactionId, $order['tracking_code_display'], $amount, 'pending', now_sql()]);
    return ['status' => 'ready', 'provider' => 'aqaye_pardakht', 'transaction_id' => $transactionId, 'redirect_url' => $redirect, 'mode' => $gateway['mode'], 'invoice_id' => $order['tracking_code_display'], 'amount_toman' => $amount];
}

function payment_verify(PDO $pdo, array $config, array $input): array
{
    $invoice = (string) json_value($input, 'invoice_id', '');
    $transaction = (string) json_value($input, 'transaction_id', '');
    $statement = $pdo->prepare('SELECT o.*, p.status AS payment_status FROM orders o LEFT JOIN payment_transactions p ON p.order_id=o.id AND p.transaction_id=? WHERE o.tracking_code_display=?');
    $statement->execute([$transaction, $invoice]);
    $order = $statement->fetch();
    if (!$order) fail('ORDER_NOT_FOUND', 'سفارش پیدا نشد.', 404);
    $paid = (string) json_value($input, 'status', '0') === '1';
    if (($config['payment_mode'] ?? 'sandbox') === 'production') {
        $verified = aqaye_request('https://panel.aqayepardakht.ir/api/v2/verify', ['pin' => $config['payment_pin'], 'amount' => (int) $order['total_toman'], 'transid' => $transaction]);
        $paid = in_array((string) ($verified['code'] ?? '0'), ['1', '2'], true);
    }
    $status = $paid ? 'paid' : 'failed';
    $pdo->prepare('UPDATE orders SET status=? WHERE id=?')->execute([$status, $order['id']]);
    $pdo->prepare('UPDATE payment_transactions SET status=?,tracking_number=?,bank=?,cardnumber=? WHERE order_id=? AND transaction_id=?')->execute([$status, json_value($input, 'tracking_number', null), json_value($input, 'bank', null), json_value($input, 'cardnumber', null), $order['id'], $transaction]);
    return [
        'status' => $status, 'code' => $paid ? '1' : '0',
        'message_fa' => $paid ? 'پرداخت با موفقیت انجام شد.' : 'پرداخت انجام نشد.',
        'transaction_id' => $transaction, 'invoice_id' => $invoice, 'amount_toman' => (int) $order['total_toman'],
    ];
}

function require_admin(array $config): void
{
    admin_required($config);
}

if ($path === '/health' && $method === 'GET') respond(['status' => 'ok', 'database' => 'ok']);
if ($path === '/curtains' && $method === 'GET') respond(array_map('product_row', fetch_products($pdo)));
if (preg_match('#^/curtains/([^/]+)$#', $path, $match) && $method === 'GET') {
    $row = fetch_product($pdo, $match[1]);
    if (!$row) fail('PRODUCT_NOT_FOUND', 'محصول مورد نظر پیدا نشد.', 404);
    respond(product_detail($row));
}
if ($path === '/catalog/options' && $method === 'GET') respond(fetch_options($pdo));
if ($path === '/cart/validate' && $method === 'POST') respond(cart_response(validate_items($pdo, json_value($input, 'items', []))));
if ($path === '/orders' && $method === 'POST') respond(create_order($pdo, $input, (string) ($_SERVER['HTTP_IDEMPOTENCY_KEY'] ?? '')), 201);
if ($path === '/sale-campaigns' && $method === 'GET') respond(active_campaigns($pdo));
if ($path === '/payments/create' && $method === 'POST') respond(payment_create($pdo, $config, $input), 201);
if ($path === '/payments/verify' && $method === 'POST') respond(payment_verify($pdo, $config, $input));

if ($path === '/auth/otp/request' && $method === 'POST') {
    $phone = normalize_phone((string) json_value($input, 'phone', ''));
    $purpose = json_value($input, 'purpose', 'registration') === 'login' ? 'login' : 'registration';
    $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $pdo->prepare('UPDATE otp_challenges SET consumed=1 WHERE phone=? AND purpose=? AND consumed=0')->execute([$phone, $purpose]);
    $sms = sms_settings($pdo, $config);
    $send = send_pattern_sms($sms, $phone, (int) $sms['body_id'], [$code]);
    $pdo->prepare('INSERT INTO otp_challenges (id,phone,purpose,code_hash,expires_at,sent_at) VALUES (?,?,?,?,?,?)')->execute([uuid('otp'), $phone, $purpose, hash('sha256', $code), gmdate('Y-m-d H:i:s', time() + (int) ($sms['otp_ttl_seconds'] ?? $config['otp_ttl_seconds'])), now_sql()]);
    $response = ['status' => 'sent', 'provider' => 'melipayamak', 'expires_in_seconds' => (int) ($sms['otp_ttl_seconds'] ?? $config['otp_ttl_seconds']), 'resend_after_seconds' => (int) ($sms['resend_after_seconds'] ?? $config['otp_resend_cooldown_seconds'])];
    if (isset($send['demo_code'])) $response['demo_code'] = $send['demo_code'];
    respond($response);
}
if ($path === '/auth/otp/verify' && $method === 'POST') {
    $phone = normalize_phone((string) json_value($input, 'phone', ''));
    $code = normalize_digits((string) json_value($input, 'code', ''));
    $purpose = json_value($input, 'purpose', 'registration') === 'login' ? 'login' : 'registration';
    $statement = $pdo->prepare('SELECT * FROM otp_challenges WHERE phone=? AND purpose=? AND consumed=0 ORDER BY sent_at DESC LIMIT 1');
    $statement->execute([$phone, $purpose]);
    $challenge = $statement->fetch();
    if (!$challenge || strtotime($challenge['expires_at'] . ' UTC') < time()) fail('OTP_EXPIRED', 'کد تأیید منقضی شده است.', 404);
    if (!hash_equals($challenge['code_hash'], hash('sha256', $code))) fail('OTP_CODE_MISMATCH', 'کد تأیید درست نیست.', 401);
    $token = bin2hex(random_bytes(24));
    $pdo->prepare('UPDATE otp_challenges SET consumed=1 WHERE id=?')->execute([$challenge['id']]);
    $pdo->prepare('INSERT INTO otp_verifications (token,phone,purpose,expires_at) VALUES (?,?,?,?)')->execute([$token, $phone, $purpose, gmdate('Y-m-d H:i:s', time() + 600)]);
    respond(['status' => 'verified', 'phone' => $phone, 'verification_token' => $token, 'expires_in_seconds' => 600]);
}
if ($path === '/auth/otp/consume' && $method === 'POST') {
    $token = (string) json_value($input, 'verification_token', '');
    $statement = $pdo->prepare('SELECT * FROM otp_verifications WHERE token=? AND consumed=0');
    $statement->execute([$token]);
    $verification = $statement->fetch();
    if (!$verification || strtotime($verification['expires_at'] . ' UTC') < time()) fail('OTP_VERIFICATION_TOKEN_INVALID', 'نشان تأیید پیامک معتبر نیست.', 401);
    $pdo->prepare('UPDATE otp_verifications SET consumed=1 WHERE token=?')->execute([$token]);
    respond(['status' => 'consumed', 'phone' => $verification['phone'], 'purpose' => $verification['purpose']]);
}

if (str_starts_with($path, '/admin/')) {
    require_admin($config);
    if ($path === '/admin/campaigns' && $method === 'GET') {
        $rows = $pdo->query('SELECT * FROM sale_campaigns ORDER BY created_at DESC')->fetchAll();
        respond(array_map(static fn(array $row): array => [
            'id' => $row['id'], 'title' => $row['title'], 'description' => $row['description'], 'badge_text' => $row['badge_text'],
            'discount_type' => $row['discount_type'], 'discount_value' => (int) $row['discount_value'], 'applies_to' => $row['applies_to'],
            'product_ids' => decode_json($row['product_ids_json']), 'starts_at' => str_replace(' ', 'T', $row['starts_at']) . 'Z', 'ends_at' => str_replace(' ', 'T', $row['ends_at']) . 'Z',
            'enabled' => (bool) $row['enabled'], 'created_at' => str_replace(' ', 'T', $row['created_at']) . 'Z', 'updated_at' => str_replace(' ', 'T', $row['updated_at']) . 'Z',
        ], $rows));
    }
    if ($path === '/admin/campaigns' && $method === 'POST') {
        $id = uuid('campaign');
        $pdo->prepare('INSERT INTO sale_campaigns (id,title,description,badge_text,discount_type,discount_value,applies_to,product_ids_json,starts_at,ends_at,enabled) VALUES (?,?,?,?,?,?,?,?,?,?,?)')->execute([$id, json_value($input, 'title', ''), json_value($input, 'description', ''), json_value($input, 'badge_text', ''), json_value($input, 'discount_type', 'percentage'), (int) json_value($input, 'discount_value', 0), json_value($input, 'applies_to', 'all'), json_encode(json_value($input, 'product_ids', []), JSON_UNESCAPED_UNICODE), gmdate('Y-m-d H:i:s', strtotime((string) json_value($input, 'starts_at', now_sql()))), gmdate('Y-m-d H:i:s', strtotime((string) json_value($input, 'ends_at', now_sql()))), (bool) json_value($input, 'enabled', true)]);
        $statement = $pdo->prepare('SELECT * FROM sale_campaigns WHERE id=?'); $statement->execute([$id]); respond($statement->fetch(), 201);
    }
    if (preg_match('#^/admin/campaigns/([^/]+)$#', $path, $match)) {
        $id = $match[1];
        if ($method === 'DELETE') { $pdo->prepare('DELETE FROM sale_campaigns WHERE id=?')->execute([$id]); respond(['status' => 'deleted']); }
        if ($method === 'PUT') {
            $pdo->prepare('UPDATE sale_campaigns SET title=?,description=?,badge_text=?,discount_type=?,discount_value=?,applies_to=?,product_ids_json=?,starts_at=?,ends_at=?,enabled=? WHERE id=?')->execute([json_value($input, 'title', ''), json_value($input, 'description', ''), json_value($input, 'badge_text', ''), json_value($input, 'discount_type', 'percentage'), (int) json_value($input, 'discount_value', 0), json_value($input, 'applies_to', 'all'), json_encode(json_value($input, 'product_ids', []), JSON_UNESCAPED_UNICODE), gmdate('Y-m-d H:i:s', strtotime((string) json_value($input, 'starts_at', now_sql()))), gmdate('Y-m-d H:i:s', strtotime((string) json_value($input, 'ends_at', now_sql()))), (bool) json_value($input, 'enabled', true), $id]);
            $statement = $pdo->prepare('SELECT * FROM sale_campaigns WHERE id=?'); $statement->execute([$id]); respond($statement->fetch());
        }
    }
    if ($path === '/admin/payment/config') {
        $key = 'payment_config';
        if ($method === 'GET') respond(payment_config($config));
        if ($method === 'PUT') { save_setting($pdo, $key, $input); respond(payment_config($config)); }
    }
    if ($path === '/admin/sms/config') {
        $key = 'sms_config';
        $default = ['enabled' => true, 'username' => '', 'api_key' => '', 'body_id' => 0, 'template_title' => 'کد تأیید ثبت‌نام', 'template_text' => 'کاربر گرامی، کد تأیید ثبت‌نام شما {0} است.', 'otp_length' => 6, 'otp_ttl_seconds' => 180, 'resend_after_seconds' => 60, 'max_attempts' => 5, 'variable_separator' => ';'];
        if ($method === 'GET') { $value = array_merge($default, setting($pdo, $key)); unset($value['api_key']); $value['username_configured'] = !empty($value['username']); $value['api_key_configured'] = !empty($config['sms_api_key']); respond($value); }
        if ($method === 'PUT') { save_setting($pdo, $key, $input); $value = array_merge($default, $input); unset($value['api_key']); $value['username_configured'] = !empty($value['username']); $value['api_key_configured'] = true; respond($value); }
    }
    if ($path === '/admin/trust/config') {
        $key = 'trust_config';
        $default = ['enamad_enabled' => false, 'enamad_link' => '', 'enamad_code' => '', 'payment_badge_enabled' => false, 'payment_verification_url' => ''];
        if ($method === 'GET') respond(array_merge($default, setting($pdo, $key)));
        if ($method === 'PUT') { save_setting($pdo, $key, $input); respond(array_merge($default, $input)); }
    }
    if ($path === '/admin/finance' && $method === 'GET') {
        $planRows = $pdo->query('SELECT * FROM finance_plans ORDER BY created_at DESC')->fetchAll();
        $payments = $pdo->query('SELECT * FROM finance_payments ORDER BY created_at DESC')->fetchAll();
        $logs = $pdo->query('SELECT * FROM finance_reminder_logs ORDER BY sent_at DESC')->fetchAll();
        respond([
            'payments' => array_map('payment_response', $payments),
            'installment_plans' => array_map(static fn(array $row): array => finance_plan_response($pdo, $row), $planRows),
            'reminder_config' => setting($pdo, 'finance_reminder_config', ['enabled' => false, 'body_id' => 0, 'title' => 'یادآوری سررسید قسط', 'template_text' => 'کاربر گرامی، قسط شما در تاریخ {0} سررسید دارد.', 'days_before_due' => 3, 'separator' => ';']),
            'reminder_logs' => array_map(static fn(array $row): array => ['id' => $row['id'], 'installment_id' => $row['installment_id'], 'phone' => $row['phone'], 'sent_at' => str_replace(' ', 'T', $row['sent_at']) . 'Z', 'message_id' => $row['message_id'], 'status' => $row['status']], $logs),
        ]);
    }
    if ($path === '/admin/finance/plans' && $method === 'POST') {
        $id = uuid('plan'); $count = max(1, (int) json_value($input, 'installment_count', 1)); $total = money(json_value($input, 'total_toman', 0), 'total_toman'); $down = money(json_value($input, 'down_payment_toman', 0), 'down_payment_toman'); $financed = max(0, $total - $down); $amount = intdiv($financed, $count); $start = (string) json_value($input, 'start_date', gmdate('Y-m-d'));
        $pdo->prepare('INSERT INTO finance_plans (id,order_id,title,customer_name,customer_phone,total_toman,down_payment_toman,financed_toman,installment_count,installment_amount_toman,frequency,start_date,note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute([$id, json_value($input, 'order_id', ''), json_value($input, 'title', ''), nested_value($input, 'customer.name', ''), normalize_phone((string) nested_value($input, 'customer.phone', '')), $total, $down, $financed, $count, $amount, json_value($input, 'frequency', 'monthly'), $start, json_value($input, 'note', '')]);
        for ($i = 1; $i <= $count; $i++) { $due = date('Y-m-d', strtotime($start . ' +' . (($i - 1) * (json_value($input, 'frequency', 'monthly') === 'weekly' ? 7 : 30)) . ' days')); $pdo->prepare('INSERT INTO finance_installments (id,plan_id,number,due_date,amount_toman) VALUES (?,?,?,?,?)')->execute([uuid('installment'), $id, $i, $due, $amount]); }
        $statement = $pdo->prepare('SELECT * FROM finance_plans WHERE id=?'); $statement->execute([$id]); respond(finance_plan_response($pdo, $statement->fetch()), 201);
    }
    if ($path === '/admin/finance/payments' && $method === 'POST') {
        $id = uuid('finance-payment'); $pdo->prepare('INSERT INTO finance_payments (id,user_id,purchase_id,installment_id,amount_toman,method,status,transaction_id,reference_code,bank,card_last_digits,paid_at,description) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute([$id, json_value($input, 'user_id', null), json_value($input, 'purchase_id', null), json_value($input, 'installment_id', null), money(json_value($input, 'amount_toman', 0), 'amount_toman'), json_value($input, 'method', 'online_gateway'), json_value($input, 'status', 'paid'), json_value($input, 'transaction_id', ''), json_value($input, 'reference_code', ''), json_value($input, 'bank', ''), json_value($input, 'card_last_digits', ''), gmdate('Y-m-d H:i:s', strtotime((string) json_value($input, 'paid_at', now_sql()))), json_value($input, 'description', '')]);
        if (json_value($input, 'installment_id')) { $pdo->prepare('UPDATE finance_installments SET paid_amount_toman=paid_amount_toman+?,status=CASE WHEN paid_amount_toman+? >= amount_toman THEN "paid" ELSE "partial" END,paid_at=COALESCE(paid_at,?) WHERE id=?')->execute([$amount = money(json_value($input, 'amount_toman', 0), 'amount_toman'), $amount, now_sql(), json_value($input, 'installment_id')]); }
        $statement = $pdo->prepare('SELECT * FROM finance_payments WHERE id=?'); $statement->execute([$id]); respond(payment_response($statement->fetch()), 201);
    }
    if ($path === '/admin/finance/reminder-config' && $method === 'PUT') { save_setting($pdo, 'finance_reminder_config', $input); respond($input); }
    if (preg_match('#^/admin/finance/installments/([^/]+)/reminders$#', $path, $match) && $method === 'POST') {
        $id = uuid('reminder'); $pdo->prepare('INSERT INTO finance_reminder_logs (id,installment_id,phone,sent_at,message_id,status) VALUES (?,?,?,?,?,?)')->execute([$id, $match[1], normalize_phone((string) json_value($input, 'phone', '')), now_sql(), 'demo-' . $id, 'demo']); $statement = $pdo->prepare('SELECT * FROM finance_reminder_logs WHERE id=?'); $statement->execute([$id]); respond($statement->fetch(), 201);
    }
    if ($path === '/admin/finance' && $method === 'GET') respond([]);
}

fail('NOT_FOUND', 'مسیر درخواست پیدا نشد.', 404);
