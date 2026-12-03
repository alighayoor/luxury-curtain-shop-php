SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  full_name VARCHAR(160) NOT NULL,
  phone VARCHAR(24) NOT NULL UNIQUE,
  email VARCHAR(190) NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS addresses (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  province VARCHAR(120) NOT NULL,
  city VARCHAR(120) NOT NULL,
  address VARCHAR(1000) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  building_number VARCHAR(20) NOT NULL,
  unit VARCHAR(20) NOT NULL,
  shipping_method VARCHAR(20) NOT NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_addresses_user (user_id),
  CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS saved_selections (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  product_id VARCHAR(80) NOT NULL,
  color_id VARCHAR(40) NOT NULL,
  pattern_id VARCHAR(40) NOT NULL,
  fabric_id VARCHAR(40) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  adjustments_json LONGTEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_saved_user (user_id),
  CONSTRAINT fk_saved_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS curtain_options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kind VARCHAR(20) NOT NULL,
  option_id VARCHAR(40) NOT NULL,
  name_fa VARCHAR(120) NOT NULL,
  hex_value VARCHAR(20) NULL,
  description_fa VARCHAR(500) NULL,
  modifier_toman INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_option (kind, option_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS curtains (
  id VARCHAR(80) PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  type VARCHAR(20) NOT NULL,
  name_fa VARCHAR(120) NOT NULL,
  short_description_fa VARCHAR(500) NOT NULL,
  long_description_fa TEXT NOT NULL,
  mechanism_description_fa TEXT NOT NULL,
  style_description_fa TEXT NOT NULL,
  seo_title_fa VARCHAR(255) NOT NULL,
  seo_description_fa VARCHAR(500) NOT NULL,
  base_price_toman INT NOT NULL,
  thumbnail_url VARCHAR(500) NOT NULL,
  model_file VARCHAR(500) NOT NULL,
  stock_quantity INT NOT NULL DEFAULT 0,
  default_color_id VARCHAR(40) NOT NULL,
  default_pattern_id VARCHAR(40) NOT NULL,
  default_fabric_id VARCHAR(40) NOT NULL,
  compatible_color_ids LONGTEXT NOT NULL,
  compatible_pattern_ids LONGTEXT NOT NULL,
  compatible_fabric_ids LONGTEXT NOT NULL,
  animation_mapping LONGTEXT NOT NULL,
  adjustments_json LONGTEXT NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sale_campaigns (
  id VARCHAR(80) PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  badge_text VARCHAR(80) NOT NULL,
  discount_type VARCHAR(20) NOT NULL,
  discount_value INT NOT NULL,
  applies_to VARCHAR(20) NOT NULL,
  product_ids_json LONGTEXT NOT NULL,
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(80) PRIMARY KEY,
  idempotency_key VARCHAR(120) NOT NULL UNIQUE,
  request_hash CHAR(64) NOT NULL,
  tracking_code_display VARCHAR(32) NOT NULL UNIQUE,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(24) NOT NULL,
  address VARCHAR(1000) NOT NULL,
  note VARCHAR(1000) NOT NULL DEFAULT '',
  province VARCHAR(120) NOT NULL DEFAULT '',
  city VARCHAR(120) NOT NULL DEFAULT '',
  postal_code VARCHAR(20) NOT NULL DEFAULT '',
  building_number VARCHAR(20) NOT NULL DEFAULT '',
  unit VARCHAR(20) NOT NULL DEFAULT '',
  shipping_method VARCHAR(20) NOT NULL,
  subtotal_toman INT NOT NULL,
  discount_toman INT NOT NULL DEFAULT 0,
  tax_toman INT NOT NULL DEFAULT 0,
  total_toman INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(80) NOT NULL,
  curtain_id VARCHAR(80) NOT NULL,
  variant_id VARCHAR(180) NOT NULL,
  color_id VARCHAR(40) NOT NULL,
  pattern_id VARCHAR(40) NOT NULL,
  fabric_id VARCHAR(40) NOT NULL,
  quantity INT NOT NULL,
  original_unit_price_toman INT NOT NULL,
  unit_price_toman INT NOT NULL,
  original_line_total_toman INT NOT NULL,
  line_total_toman INT NOT NULL,
  discount_toman INT NOT NULL DEFAULT 0,
  sale_campaign_id VARCHAR(80) NULL,
  stock_quantity INT NOT NULL,
  INDEX idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_transactions (
  id VARCHAR(80) PRIMARY KEY,
  order_id VARCHAR(80) NOT NULL,
  transaction_id VARCHAR(120) NOT NULL,
  invoice_id VARCHAR(80) NOT NULL,
  amount_toman INT NOT NULL,
  status VARCHAR(30) NOT NULL,
  tracking_number VARCHAR(80) NULL,
  bank VARCHAR(80) NULL,
  cardnumber VARCHAR(32) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_transaction (transaction_id),
  INDEX idx_payment_order (order_id),
  CONSTRAINT fk_payment_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS otp_challenges (
  id VARCHAR(80) PRIMARY KEY,
  phone VARCHAR(24) NOT NULL,
  purpose VARCHAR(20) NOT NULL,
  code_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  sent_at DATETIME NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  consumed TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_otp_phone (phone, purpose)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS otp_verifications (
  token VARCHAR(100) PRIMARY KEY,
  phone VARCHAR(24) NOT NULL,
  purpose VARCHAR(20) NOT NULL,
  expires_at DATETIME NOT NULL,
  consumed TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  setting_value LONGTEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS finance_plans (
  id VARCHAR(80) PRIMARY KEY,
  order_id VARCHAR(80) NOT NULL,
  title VARCHAR(180) NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(24) NOT NULL,
  total_toman INT NOT NULL,
  down_payment_toman INT NOT NULL DEFAULT 0,
  financed_toman INT NOT NULL,
  installment_count INT NOT NULL,
  installment_amount_toman INT NOT NULL,
  frequency VARCHAR(20) NOT NULL,
  start_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  note VARCHAR(1000) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS finance_installments (
  id VARCHAR(80) PRIMARY KEY,
  plan_id VARCHAR(80) NOT NULL,
  number INT NOT NULL,
  due_date DATE NOT NULL,
  amount_toman INT NOT NULL,
  paid_amount_toman INT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  paid_at DATETIME NULL,
  reminder_sent_at DATETIME NULL,
  reminder_count INT NOT NULL DEFAULT 0,
  note VARCHAR(1000) NOT NULL DEFAULT '',
  INDEX idx_installments_plan (plan_id),
  CONSTRAINT fk_installments_plan FOREIGN KEY (plan_id) REFERENCES finance_plans(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS finance_payments (
  id VARCHAR(80) PRIMARY KEY,
  user_id VARCHAR(64) NULL,
  purchase_id VARCHAR(80) NULL,
  installment_id VARCHAR(80) NULL,
  amount_toman INT NOT NULL,
  method VARCHAR(30) NOT NULL,
  status VARCHAR(30) NOT NULL,
  transaction_id VARCHAR(120) NOT NULL,
  reference_code VARCHAR(120) NOT NULL,
  bank VARCHAR(80) NOT NULL,
  card_last_digits VARCHAR(4) NOT NULL,
  paid_at DATETIME NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS finance_reminder_logs (
  id VARCHAR(80) PRIMARY KEY,
  installment_id VARCHAR(80) NOT NULL,
  phone VARCHAR(24) NOT NULL,
  sent_at DATETIME NOT NULL,
  message_id VARCHAR(120) NOT NULL,
  status VARCHAR(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO curtain_options (kind, option_id, name_fa, hex_value, description_fa, modifier_toman) VALUES
('color','color_01','سفید شیری','#F4EFE7',NULL,0),
('color','color_02','سفید یخی','#F7F8F6',NULL,0),
('color','color_03','بژ طبیعی','#D9C8B2',NULL,40000),
('color','color_04','شنی','#CBB898',NULL,40000),
('color','color_05','طوسی روشن','#B9B8B4',NULL,0),
('color','color_06','طوسی گرم','#8E8982',NULL,60000),
('color','color_07','کرم','#E7D7BD',NULL,40000),
('color','color_08','نقره‌ای','#C8CDD0',NULL,80000),
('color','color_09','سبز سیج','#A8B5A2',NULL,90000),
('color','color_10','یاسی','#C7B7D3',NULL,90000),
('color','color_11','صورتی خاکی','#CFA5A2',NULL,90000),
('color','color_12','ذغالی گرم','#4B4743',NULL,90000),
('pattern','pattern_01','ساده و یکدست',NULL,NULL,0),
('pattern','pattern_02','بافت لینن',NULL,NULL,80000),
('pattern','pattern_03','بافت مخمل',NULL,NULL,160000),
('pattern','pattern_04','هندسی مینیمال',NULL,NULL,140000),
('pattern','pattern_05','بنفشه و گل‌دار',NULL,NULL,190000),
('pattern','pattern_06','راه‌راه ریز',NULL,NULL,90000),
('pattern','pattern_07','منظره و طبیعت',NULL,NULL,210000),
('pattern','pattern_08','کلاسیک',NULL,NULL,180000),
('fabric','fabric_01','سبک و نورگذر',NULL,'حریر، پلی‌استر شفاف یا sunscreen',0),
('fabric','fabric_02','طبیعی و مات',NULL,'لینن، کتان یا پنبه',180000),
('fabric','fabric_03','متراکم و بلک‌اوت',NULL,'مخمل، blackout یا لایه نیمه‌تاریک',360000)
ON DUPLICATE KEY UPDATE name_fa=VALUES(name_fa), hex_value=VALUES(hex_value), description_fa=VALUES(description_fa), modifier_toman=VALUES(modifier_toman), active=1;

INSERT INTO curtains (id,slug,type,name_fa,short_description_fa,long_description_fa,mechanism_description_fa,style_description_fa,seo_title_fa,seo_description_fa,base_price_toman,thumbnail_url,model_file,stock_quantity,default_color_id,default_pattern_id,default_fabric_id,compatible_color_ids,compatible_pattern_ids,compatible_fabric_ids,animation_mapping,adjustments_json) VALUES
('curtain_punch','punch','punch','پرده پانچ','پرده‌ای یکدست با چین‌های منظم و نصب ساده برای فضاهای مدرن.','پرده پانچ با حلقه‌های فلزی روی میله نصب می‌شود و حرکتی ساده، روان و منظم دارد.','پارچه با حلقه‌های پانچ از میله آویزان می‌شود و با کشیدن دست به کنار حرکت می‌کند.','چین‌های یکدست و بدون والان اضافی، ظاهری مینیمال و آرام می‌سازد.','پرده پانچ | پرده‌فروشی مجلل','پرده پانچ مدرن با انتخاب رنگ، طرح و پارچه.',8900000,'/video/poster_scene-01-desktop.webp','/assets/curtain_punch_01.glb',12,'color_01','pattern_02','fabric_02','[\"color_01\",\"color_03\",\"color_05\",\"color_06\",\"color_07\"]','[\"pattern_01\",\"pattern_02\",\"pattern_03\"]','[\"fabric_01\",\"fabric_02\",\"fabric_03\"]','{\"open\":\"OpenSlide\",\"close_strategy\":\"reverse\",\"adjust\":[]}','[]'),
('curtain_zebra','zebra','zebra','پرده زبرا','کنترل دقیق نور با دو لایه موازی مات و شفاف.','پرده زبرا با هم‌پوشانی نوارهای مات و شفاف، نور ورودی را به‌صورت پله‌ای تنظیم می‌کند.','دو لایه پارچه با کشیدن زنجیر کناری روی هم حرکت می‌کنند.','طرح خطی و منظم برای اتاق کار و پذیرایی مدرن.','پرده زبرا | پرده‌فروشی مجلل','پرده زبرا برای کنترل دقیق نور.',11400000,'/video/poster_scene-01-desktop.webp','/assets/curtain_zebra_01.glb',8,'color_05','pattern_06','fabric_01','[\"color_01\",\"color_05\",\"color_07\",\"color_08\",\"color_10\",\"color_11\"]','[\"pattern_01\",\"pattern_05\",\"pattern_06\",\"pattern_07\"]','[\"fabric_01\",\"fabric_02\",\"fabric_03\"]','{\"open\":\"OpenRollUp\",\"close_strategy\":\"reverse\",\"adjust\":[\"AdjustZebra\"]}','[\"AdjustZebra\"]'),
('curtain_roman','roman','roman','پرده رومن','ترکیب لطافت پارچه با تاخوردگی‌های افقی منظم.','پرده رومن هنگام جمع شدن به لایه‌های افقی زیبایی تا می‌خورد.','پارچه به‌صورت عمودی حرکت می‌کند و با تنظیم ارتفاع جمع می‌شود.','مناسب سبک اسکاندیناوی و فضاهای رسمی.','پرده رومن | پرده‌فروشی مجلل','پرده رومن مینیمال و شیک.',13200000,'/video/poster_scene-01-desktop.webp','/assets/curtain_roman_01.glb',7,'color_03','pattern_02','fabric_02','[\"color_02\",\"color_03\",\"color_04\",\"color_05\",\"color_09\"]','[\"pattern_01\",\"pattern_02\",\"pattern_04\",\"pattern_08\"]','[\"fabric_01\",\"fabric_02\",\"fabric_03\"]','{\"open\":\"OpenRollUp\",\"close_strategy\":\"reverse\",\"adjust\":[\"AdjustHeight\"]}','[\"AdjustHeight\"]'),
('curtain_roller','roller','roller','پرده شید رول','پرده‌ای ساده، صاف و کاربردی برای کنترل سریع نور.','شید رول از یک تکه پارچه صاف تشکیل شده که دور لوله بالای پنجره جمع می‌شود.','پارچه با زنجیر بالا یا پایین می‌رود.','برای آشپزخانه، اتاق کار و پنجره‌های مینیمال.','پرده شید رول | پرده‌فروشی مجلل','شید رول ساده و مدرن.',9800000,'/video/poster_scene-01-desktop.webp','/assets/curtain_roller_01.glb',10,'color_01','pattern_01','fabric_01','[\"color_01\",\"color_05\",\"color_07\",\"color_08\"]','[\"pattern_01\",\"pattern_04\",\"pattern_05\",\"pattern_07\"]','[\"fabric_01\",\"fabric_02\",\"fabric_03\"]','{\"open\":\"OpenRollUp\",\"close_strategy\":\"reverse\",\"adjust\":[\"AdjustHeight\"]}','[\"AdjustHeight\"]'),
('curtain_double','double','double','پرده دبل شید','دو لایه مستقل برای تنظیم تدریجی نور و حریم خصوصی.','دبل شید با یک لایه نورگذر و یک لایه نیمه‌تاریک، نور را دقیق تنظیم می‌کند.','لایه‌های جلو و پشت مستقل حرکت می‌کنند.','ظاهری شیک و فنی برای محل کار و اتاق خواب.','پرده دبل شید | پرده‌فروشی مجلل','دبل شید برای کنترل نور.',14600000,'/video/poster_scene-01-desktop.webp','/assets/curtain_double_01.glb',6,'color_05','pattern_01','fabric_03','[\"color_01\",\"color_03\",\"color_05\",\"color_06\",\"color_07\"]','[\"pattern_01\",\"pattern_04\",\"pattern_06\"]','[\"fabric_01\",\"fabric_02\",\"fabric_03\"]','{\"open\":\"OpenRollUp\",\"close_strategy\":\"reverse\",\"adjust\":[\"AdjustDoubleFront\",\"AdjustDoubleBack\"]}','[\"AdjustDoubleFront\",\"AdjustDoubleBack\"]'),
('curtain_sheer','sheer','sheer','پرده حریر و مینیمال','حریر قدی نورگذر که فضا را روشن‌تر و بزرگ‌تر نشان می‌دهد.','پرده حریر مینیمال با ریزش نرم و چین‌های ملایم، نور طبیعی را فیلتر می‌کند.','پارچه بلند روی ریل سقفی مخفی نصب می‌شود.','بهترین انتخاب برای پذیرایی روشن و سبک مینیمال.','پرده حریر و مینیمال | پرده‌فروشی مجلل','پرده حریر مینیمال و نورگذر.',7800000,'/video/poster_scene-01-desktop.webp','/assets/curtain_sheer_01.glb',14,'color_01','pattern_01','fabric_01','[\"color_01\",\"color_02\",\"color_03\",\"color_05\"]','[\"pattern_01\",\"pattern_02\"]','[\"fabric_01\",\"fabric_02\"]','{\"open\":\"OpenSlide\",\"close_strategy\":\"reverse\",\"adjust\":[\"AdjustGather\"]}','[\"AdjustGather\"]')
ON DUPLICATE KEY UPDATE stock_quantity=VALUES(stock_quantity), active=1;

INSERT INTO app_settings (setting_key, setting_value) VALUES
('payment_config','{}'),('sms_config','{}'),('trust_config','{}'),('finance_reminder_config','{}')
ON DUPLICATE KEY UPDATE setting_key=setting_key;

SET FOREIGN_KEY_CHECKS = 1;
