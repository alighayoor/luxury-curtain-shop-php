<?php
declare(strict_types=1);

$local = __DIR__ . '/config.local.php';
$overrides = is_file($local) ? (array) require $local : [];

return array_merge([
    'db_host' => getenv('DB_HOST') ?: 'localhost',
    'db_name' => getenv('DB_NAME') ?: 'luxury_curtain',
    'db_user' => getenv('DB_USER') ?: 'root',
    'db_password' => getenv('DB_PASSWORD') ?: '',
    'db_charset' => 'utf8mb4',
    'admin_token' => getenv('ADMIN_TOKEN') ?: 'php-admin-token',
    'site_url' => getenv('SITE_URL') ?: 'https://example.com',
    'payment_enabled' => (getenv('PAYMENT_ENABLED') ?: 'true') === 'true',
    'payment_mode' => getenv('PAYMENT_MODE') ?: 'sandbox',
    'payment_pin' => getenv('PAYMENT_PIN') ?: 'sandbox',
    'payment_callback_url' => getenv('PAYMENT_CALLBACK_URL') ?: '',
    'payment_callback_method' => getenv('PAYMENT_CALLBACK_METHOD') ?: 'GET',
    'sms_enabled' => (getenv('SMS_ENABLED') ?: 'true') === 'true',
    'sms_username' => getenv('SMS_USERNAME') ?: '',
    'sms_api_key' => getenv('SMS_API_KEY') ?: '',
    'sms_body_id' => (int) (getenv('SMS_BODY_ID') ?: 0),
    'sms_template_title' => 'کد تأیید ثبت‌نام',
    'sms_template_text' => 'کاربر گرامی، کد تأیید ثبت‌نام شما {0} است.',
    'otp_ttl_seconds' => 180,
    'otp_resend_cooldown_seconds' => 60,
    'otp_max_attempts' => 5,
], $overrides);
