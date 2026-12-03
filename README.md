# Luxury Curtain Shop — PHP/MySQL

نسخه قابل استقرار روی هاست‌های اشتراکی PHP/MySQL برای فروشگاه پرده‌فروشی مجلل.

این repository شامل این بخش‌هاست:

- `public_html/` — خروجی build شده React، ویدیو، مدل‌های GLB و روت SPA
- `api/` — API سازگار با قراردادهای frontend با PHP و PDO/MySQL
- `database/schema.sql` — schema، seed محصولات، گزینه‌ها و جدول‌های سفارش/پرداخت/اقساط
- `frontend/` — سورس قابل تغییر React/TypeScript
- `docs/SHARED-HOSTING.md` — راهنمای نصب روی هاست اشتراکی

## نصب سریع

1. یک دیتابیس MySQL بسازید.
2. فایل `database/schema.sql` را با phpMyAdmin وارد دیتابیس کنید.
3. `config/config.example.php` را به `config/config.local.php` کپی کنید و مقدار `db_*` و `admin_token` را تنظیم کنید.
4. محتویات `public_html/` را به ریشه وب‌سایت آپلود کنید.
5. مطمئن شوید `mod_rewrite` فعال است و `.htaccess` اجرا می‌شود.

## توسعه frontend

```bash
cd frontend
npm ci
VITE_USE_DEMO_API=false VITE_API_BASE_URL=/api VITE_ADMIN_API_TOKEN=YOUR_ADMIN_TOKEN npm run build
```

خروجی `frontend/dist/` را در `public_html/` قرار دهید.

## امنیت

- `config/config.local.php` هرگز commit نشود.
- `admin_token` را به مقدار طولانی و تصادفی تغییر دهید.
- در production حتماً HTTPS فعال باشد.
- مبلغ سفارش، قیمت، موجودی و تخفیف فقط در backend محاسبه می‌شود.
