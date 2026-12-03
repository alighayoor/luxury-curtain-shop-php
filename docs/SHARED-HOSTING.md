# استقرار روی هاست PHP/MySQL

## مراحل

1. در کنترل‌پنل هاست یک دیتابیس MySQL بسازید و نام کاربری/گذرواژه آن را یادداشت کنید.
2. فایل `database/schema.sql` را در phpMyAdmin import کنید.
3. فایل `config/config.example.php` را به `config/config.local.php` کپی کنید.
4. مقادیر زیر را تنظیم کنید:
   - `db_host`, `db_name`, `db_user`, `db_password`
   - `admin_token`
   - `site_url`
   - `payment_*`
   - `sms_*`
5. محتویات `public_html/` را در `public_html/` یا `htdocs/` هاست آپلود کنید.
6. `mod_rewrite` و `AllowOverride` را فعال کنید تا routeهای React مانند `/store` و `/admin/login` کار کنند.

## تست از موبایل

کامپیوتر و گوشی باید به همان شبکه وصل باشند یا سایت روی دامنه عمومی باشد:

```text
https://your-domain.example/store
https://your-domain.example/admin/login
```

ورود پیش‌فرض پنل برای تست:

```text
admin
admin1234
```

این username/password مربوط به gate ظاهری frontend است. برای APIهای مدیریتی، هدر زیر لازم است:

```text
Authorization: Bearer <admin_token>
```

## محدودیت‌ها

- هاست باید PHP 8.1+، PDO MySQL و cURL داشته باشد.
- برای پرداخت production باید `PAYMENT_MODE=production` و `PAYMENT_PIN` واقعی تنظیم شود.
- برای ارسال واقعی پیامک باید credential ملی پیامک و `body_id` الگو تنظیم شود.
- نسخه ویدیوی موبایل این repository برای هاست اشتراکی فشرده شده است؛ اگر نسخه جدیدتری جایگزین کردید، محدودیت آپلود فایل هاست را بررسی کنید.
