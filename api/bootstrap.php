<?php
declare(strict_types=1);

$config = require dirname(__DIR__) . '/config/config.php';

header('Access-Control-Allow-Origin: ' . ($config['site_url'] ?? '*'));
header('Access-Control-Allow-Headers: Content-Type, Authorization, Idempotency-Key');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Content-Type: application/json; charset=utf-8');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    $pdo = new PDO(
        sprintf('mysql:host=%s;dbname=%s;charset=%s', $config['db_host'], $config['db_name'], $config['db_charset']),
        $config['db_user'],
        $config['db_password'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
} catch (Throwable $error) {
    http_response_code(503);
    echo json_encode(['detail' => ['code' => 'DATABASE_UNAVAILABLE', 'message_fa' => 'پایگاه داده در دسترس نیست.']], JSON_UNESCAPED_UNICODE);
    exit;
}

function request_path(): string
{
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    return '/' . trim(str_starts_with($path, '/api/') ? substr($path, 5) : $path, '/');
}

function request_method(): string
{
    return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}

function body(): array
{
    $raw = file_get_contents('php://input') ?: '';
    if ($raw === '') return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function json_value(array $data, string $key, mixed $default = null): mixed
{
    return array_key_exists($key, $data) ? $data[$key] : $default;
}

function nested_value(array $data, string $path, mixed $default = null): mixed
{
    $value = $data;
    foreach (explode('.', $path) as $part) {
        if (!is_array($value) || !array_key_exists($part, $value)) return $default;
        $value = $value[$part];
    }
    return $value;
}

function respond(mixed $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $code, string $message, int $status = 422, array $fields = []): never
{
    $detail = ['code' => $code, 'message_fa' => $message];
    if ($fields) $detail['fields'] = $fields;
    respond(['detail' => $detail], $status);
}

function admin_required(array $config): void
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    $expected = 'Bearer ' . $config['admin_token'];
    if (!hash_equals($expected, $header)) fail('UNAUTHORIZED', 'دسترسی مدیریت مجاز نیست.', 401);
}

function normalize_digits(string $value): string
{
    $persian = '۰۱۲۳۴۵۶۷۸۹';
    $arabic = '٠١٢٣٤٥٦٧٨٩';
    $result = '';
    foreach (str_split($value) as $char) {
        $position = strpos($persian, $char);
        if ($position !== false) $result .= (string) $position;
        else {
            $position = strpos($arabic, $char);
            $result .= $position !== false ? (string) $position : $char;
        }
    }
    return str_replace([' ', '-'], '', $result);
}

function normalize_phone(string $value): string
{
    $phone = normalize_digits($value);
    if (!preg_match('/^09[0-9]{9}$/', $phone)) fail('PHONE_INVALID', 'شماره موبایل معتبر نیست.', 422, ['phone']);
    return $phone;
}

function money(mixed $value, string $field): int
{
    if (!is_int($value) || $value < 0 || $value > 400000000) fail('AMOUNT_INVALID', 'مبلغ واردشده معتبر نیست.', 422, [$field]);
    return $value;
}

function now_sql(): string
{
    return gmdate('Y-m-d H:i:s');
}

function aqaye_request(string $url, array $payload): array
{
    $context = stream_context_create([
        'http' => [
            'method' => 'POST', 'timeout' => 15, 'ignore_errors' => true,
            'header' => "Content-Type: application/json\r\nAccept: application/json\r\n",
            'content' => json_encode($payload, JSON_UNESCAPED_UNICODE),
        ],
    ]);
    $raw = @file_get_contents($url, false, $context);
    $decoded = is_string($raw) ? json_decode($raw, true) : null;
    return is_array($decoded) ? $decoded : [];
}

function uuid(string $prefix): string
{
    return $prefix . '_' . bin2hex(random_bytes(12));
}

function decode_json(string $value, mixed $fallback = []): mixed
{
    $decoded = json_decode($value, true);
    return is_array($decoded) ? $decoded : $fallback;
}

function setting(PDO $pdo, string $key, array $fallback = []): array
{
    $statement = $pdo->prepare('SELECT setting_value FROM app_settings WHERE setting_key = ?');
    $statement->execute([$key]);
    $value = $statement->fetchColumn();
    return $value ? (array) decode_json((string) $value, $fallback) : $fallback;
}

function save_setting(PDO $pdo, string $key, array $value): void
{
    $statement = $pdo->prepare('INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)');
    $statement->execute([$key, json_encode($value, JSON_UNESCAPED_UNICODE)]);
}

function sms_settings(PDO $pdo, array $config): array
{
    return array_merge([
        'enabled' => $config['sms_enabled'], 'username' => $config['sms_username'],
        'api_key' => $config['sms_api_key'], 'body_id' => $config['sms_body_id'],
        'otp_length' => 6, 'otp_ttl_seconds' => $config['otp_ttl_seconds'],
        'resend_after_seconds' => $config['otp_resend_cooldown_seconds'],
        'max_attempts' => $config['otp_max_attempts'], 'variable_separator' => ';',
    ], setting($pdo, 'sms_config'));
}

function send_pattern_sms(array $settings, string $phone, int $bodyId, array $variables): array
{
    if (!$settings['enabled'] || !$settings['username'] || !$settings['api_key'] || $bodyId <= 0) {
        return ['demo_code' => str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT)];
    }
    $query = http_build_query([
        'username' => $settings['username'], 'password' => $settings['api_key'],
        'text' => implode($settings['variable_separator'] ?? ';', $variables), 'to' => $phone, 'bodyId' => $bodyId,
    ]);
    $context = stream_context_create(['http' => ['timeout' => 15, 'ignore_errors' => true]]);
    $raw = @file_get_contents('https://api.payamak-panel.com/post/Send.asmx/SendByBaseNumber2?' . $query, false, $context);
    $recId = '';
    if (is_string($raw) && preg_match('/-?\d+/', strip_tags($raw), $match)) $recId = $match[0];
    if ($recId === '' || strlen($recId) <= 15 && !ctype_digit($recId)) fail('MELIPAYAMAK_ERROR', 'ارسال پیامک ملی پیامک ناموفق بود.', 502);
    return ['rec_id' => $recId];
}

function product_row(array $row): array
{
    return [
        'id' => $row['id'],
        'slug' => $row['slug'],
        'type' => $row['type'],
        'name_fa' => $row['name_fa'],
        'short_description_fa' => $row['short_description_fa'],
        'base_price_toman' => (int) $row['base_price_toman'],
        'thumbnail_url' => $row['thumbnail_url'],
        'model_file' => $row['model_file'],
        'stock_quantity' => (int) $row['stock_quantity'],
        'default_variant' => [
            'color_id' => $row['default_color_id'],
            'pattern_id' => $row['default_pattern_id'],
            'fabric_id' => $row['default_fabric_id'],
        ],
        'compatible_color_ids' => decode_json($row['compatible_color_ids']),
        'compatible_pattern_ids' => decode_json($row['compatible_pattern_ids']),
        'compatible_fabric_ids' => decode_json($row['compatible_fabric_ids']),
        'animation_mapping' => decode_json($row['animation_mapping']),
        'active' => (bool) $row['active'],
    ];
}

function product_detail(array $row): array
{
    return array_merge(product_row($row), [
        'long_description_fa' => $row['long_description_fa'],
        'mechanism_description_fa' => $row['mechanism_description_fa'],
        'style_description_fa' => $row['style_description_fa'],
        'seo_title_fa' => $row['seo_title_fa'],
        'seo_description_fa' => $row['seo_description_fa'],
        'adjustments' => decode_json($row['adjustments_json']),
    ]);
}
