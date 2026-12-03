# سند اصلی پروژه فروشگاه سه‌بعدی پرده

> نسخه: `1.0`  
> وضعیت: سند مرجع و معتبر برای اجرای پروژه  
> زبان رابط کاربری: فارسی، راست‌به‌چپ  
> واحد پول: تومان

این سند جایگزین نسخه اولیه `PROJECT-PROMPTS.md` است. در صورت تعارض بین این سند و هر خروجی دیگر، این سند ملاک است. هر تغییر معماری باید ابتدا در یک `design doc` کوتاه ثبت و سپس اجرا شود.

## مجموعه اسناد تخصصی

برای تقسیم مسئولیت و اجرای استاندارد پروژه، اسناد تکمیلی زیر در پوشه `docs/` نگهداری می‌شوند:

- `docs/README.md` — فهرست و ترتیب اجرای اسناد
- `docs/implementation-plan.md` — گام‌های اجرایی و وضعیت تحویل
- `docs/product-catalog.md` — شش محصول، گزینه‌ها، variantها و محتوای فروشگاهی
- `docs/frontend-experience.md` — تجربه موبایل/دسکتاپ، RTL و دسترس‌پذیری
- `docs/glisse-design-system.md` — سیستم Glisse/Liquid Glass
- `docs/react-architecture.md` — ساختار React، TypeScript و state
- `docs/video-and-3d-experience.md` — ویدیو، اسکرول، handoff و Three.js
- `docs/storyboard.md` — storyboard فنی ویدیو و چیدمان فروشگاه
- `docs/blender-modeling.md` — استاندارد مدل‌سازی، rig و export
- `docs/backend.md` — معماری FastAPI و business ruleها
- `docs/database-and-api.md` — دیتابیس، migration، seed و API
- `docs/melipayamak-sms.md` — ثبت‌نام پیامکی با خط خدماتی اشتراکی و الگوی ملی پیامک
- `docs/testing-and-quality.md` — تست‌های frontend، backend، سه‌بعدی و E2E
- `docs/performance-seo-deployment.md` — کارایی، SEO، Docker و استقرار
- `docs/perf.md` — گزارش اندازه‌گیری‌های performance

هر سند تخصصی باید با تصمیم‌های قفل‌شده همین فایل سازگار بماند. در صورت تعارض، `PROJECT-PROMPTS.md` مرجع نهایی است.

## ۰. تصمیم‌های قفل‌شده

1. **واحد پول فقط تومان است.** همه مقادیر پول به‌صورت عدد صحیح `تومان` ذخیره و ردوبدل می‌شوند. استفاده از `IRR`، ریال، `float` یا `Decimal` در API ممنوع است.
2. **دیوار فروشگاه ماژولار و متغیر است.** طول پیش‌فرض هر دیوار جانبی `12.0m` است. با افزودن هر پرده، طول دیوار به‌صورت خودکار افزایش می‌یابد. پرده‌ها هم در سمت چپ و هم در سمت راست قرار می‌گیرند.
3. **مدل سه‌بعدی استاندارد است.** هر پرده باید از قرارداد ابعاد، origin، محورها، متریال‌ها، انیمیشن‌ها و متادیتای مشخص پیروی کند تا در آینده بدون تغییر کد اضافه شود.
4. **قالب تولید نهایی `GLB` است.** فایل `GLB` با فشرده‌سازی `Meshopt` و بافت‌های `KTX2` تولید می‌شود. خروجی `.gltf + .bin` فقط برای دیباگ مجاز است و فایل اجرایی نیست.
5. **بک‌اند باید کامل و مرجع قیمت باشد.** قیمت، ترکیب معتبر، موجودی و مبلغ سفارش فقط توسط سرور محاسبه می‌شود.
6. **پرداخت آنلاین از طریق آقای پرداخت انجام می‌شود.** پس از ثبت سفارش، مشتری به درگاه منتقل می‌شود و backend پس از verify تراکنش، سفارش را نهایی می‌کند. پارامترهای درگاه در پنل مدیریت قابل تنظیم است؛ مستندات کامل در `docs/payment.md` است.
7. **ساختار اصلی UI از سیستم Glisse/Liquid Glass استفاده کند.** کنترل‌ها و panelهای شیشه‌ای باید از کامپوننت‌های `glisse` و skill آن استفاده کنند؛ glass دستی فقط fallback است.
8. **هیچ متن قابل‌مشاهده انگلیسی نباید به کاربر نمایش داده شود.** نام‌های کد، فایل، route و field می‌تواند انگلیسی باشد؛ متن، دکمه، خطا، aria-label و کد پیگیری قابل‌مشاهده باید فارسی باشند.
9. **محصول باید دو نسخه حرفه‌ای و کامل داشته باشد:** نسخه موبایل و نسخه دسکتاپ. هر دو نسخه از نظر بصری، تعاملی، کارایی و کیفیت اجرایی درجه یک هستند و فقط responsive ساده یا crop ویدیو محسوب نمی‌شوند.
10. **کاتالوگ اولیه دقیقاً شش خانواده پرده است:** پانچ، زبرا، رومن، شید رول، دبل شید و حریر مینیمال. هر محصول باید صفحه اختصاصی، رنگ‌ها و طرح‌های سازگار، پارچه مناسب و کنترل باز/بسته داشته باشد.
11. **ثبت‌نام پیامکی با ملی پیامک انجام می‌شود.** ارسال از خط خدماتی اشتراکی و با الگوی تأییدشده و `bodyId` عددی انجام می‌شود؛ credential و کد OTP فقط سمت backend نگهداری می‌شوند.

## ۱. چشم‌انداز محصول

کاربر وارد صفحه‌ای می‌شود که نمای بیرونی یک فروشگاه پرده را نشان می‌دهد. با اسکرول، دوربین به‌صورت سینمایی از بیرون، از در وارد مغازه می‌شود. در پایان ویدیو، صحنه تعاملی Three.js دقیقاً از همان زاویه ادامه پیدا می‌کند.

داخل فروشگاه، پرده‌ها روی دیوارهای چپ و راست چیده شده‌اند. کاربر می‌تواند:

- با کلیک یا لمس هر پرده، انیمیشن باز شدن آن را اجرا کند.
- رنگ، الگو و جنس پارچه را تغییر دهد و نتیجه را بلافاصله روی مدل سه‌بعدی ببیند.
- پرده را به سبد خرید اضافه کند.
- سبد خرید را ویرایش و سفارش را ثبت کند.
- کد پیگیری فارسی دریافت کند.

## ۲. معماری و پشته فنی

### ۲.۱ فرانت‌اند

- `React 19`
- `Vite`
- `TypeScript` در حالت `strict`
- `Tailwind CSS`
- `@react-three/fiber`
- `@react-three/drei`
- `GSAP` و `ScrollTrigger`
- `Framer Motion`
- `Zustand` برای state سبد خرید و سفارشی‌سازی
- `Vazirmatn` به‌صورت self-hosted
- `Glisse` برای کامپوننت‌ها و متریال Liquid Glass

### ۲.۲ بک‌اند

- `Python 3.11+`
- `FastAPI`
- `Pydantic v2`
- `SQLAlchemy 2.x`
- `SQLite` برای توسعه و `PostgreSQL` برای production
- `Alembic` برای migration
- `pytest`، `pytest-cov` و `httpx`
- `Docker` و `docker-compose`

### ۲.۳ دارایی‌های سه‌بعدی

- Blender برای مدل‌سازی
- خروجی `GLB`
- `Meshopt` برای فشرده‌سازی geometry
- `KTX2` برای texture
- `drei/useGLTF` برای بارگذاری
- `AnimationMixer` یا `drei/useAnimations` برای انیمیشن

## ۳. قراردادهای سراسری

### ۳.۱ زبان و RTL

- `html` باید `dir="rtl" lang="fa"` باشد.
- تمام labelها، دکمه‌ها، toastها، خطاها، aria-labelها، titleها و meta descriptionها فارسی باشند.
- commentهای کد انگلیسی باشند.
- هیچ Persian string مستقیمی در componentها hardcode نشود؛ همه رشته‌ها از `src/strings.ts` خوانده شوند.
- اعداد قابل‌مشاهده با `Intl.NumberFormat("fa-IR")` یا کامپوننت `PersianNumber` نمایش داده شوند.
- هر تاریخ قابل‌مشاهده با تقویم شمسی نمایش داده شود؛ تاریخ داخل کد پیگیری نیز Jalali است.
- رنگ‌ها، فونت‌ها، فاصله‌ها و breakpoints نباید در component hardcode شوند؛ همه از Tailwind theme token و CSS variable خوانده شوند.
- اگر translation key وجود نداشت، در development در console گزارش و به‌جای آن placeholder فارسی نمایش داده شود.

### ۳.۲ واحد پول و قیمت

- نام فیلد پولی: `price_toman`، `unit_price_toman`، `subtotal_toman`، `tax_toman`، `total_toman`.
- نوع همه فیلدهای پولی: `int`.
- فرمت نمایش: عدد فارسی + پسوند «تومان».
- قیمت نهایی هر variant از این فرمول محاسبه می‌شود:

  `unit_price_toman = base_price_toman + color_modifier_toman + pattern_modifier_toman + fabric_modifier_toman`

- `line_total_toman = unit_price_toman * quantity`
- نرخ مالیات با `tax_rate_bp` به‌صورت basis point تنظیم می‌شود؛ مقدار پیش‌فرض `0` است و در صورت فعال بودن:

  `tax_toman = (subtotal_toman * tax_rate_bp + 5000) // 10000`

- `total_toman = subtotal_toman + tax_toman`
- frontend هرگز قیمت را محاسبه یا به سرور ارسال نمی‌کند؛ فقط شناسه‌ها و تعداد را می‌فرستد.

### ۳.۳ مختصات صحنه

- origin: مرکز کف ورودی مغازه `(0, 0, 0)`
- واحد: متر
- محورها: `+X` به راست، `+Y` به بالا، `+Z` به داخل مغازه
- ارتفاع دوربین: `1.6m`
- نزدیک‌ترین نقطه ورودی: `z = 0`
- فضای داخلی: `z > 0`
- هیچ دوربین یا mesh نباید از دیوارها عبور کند.

### ۳.۴ چیدمان ماژولار دیوار و پرده

چیدمان فروشگاه نباید در کد hardcode شود. یک `StoreLayout` باید محل هر پرده را محاسبه کند.

| مقدار | مقدار پیش‌فرض | توضیح |
|---|---:|---|
| `side_wall_length_m` | `12.0` | طول هر دیوار چپ یا راست |
| `store_width_m` | `8.0` | فاصله دو دیوار جانبی |
| `wall_thickness_m` | `0.2` | ضخامت دیوار |
| `slot_pitch_m` | `2.4` | فاصله مرکز تا مرکز هر جایگاه |
| `side_margin_m` | `1.2` | فاصله ابتدا و انتهای دیوار |
| `curtain_width_m` | `1.2` | عرض استاندارد پرده |
| `curtain_height_m` | `2.4` | ارتفاع استاندارد پرده |
| `curtain_thickness_m` | `0.02` | ضخامت استاندارد پرده |

فرمول حداقل طول دیوار:

`side_wall_length_m >= (2 * side_margin_m) + (slot_count * slot_pitch_m)`

با طول پیش‌فرض `12m`، هر دیوار ظرفیت چهار جایگاه دارد. در حالت اولیه فقط سه محصول در هر سمت چپ و راست قرار می‌گیرد؛ یعنی مجموعاً شش پرده فعال و یک جایگاه رزروشده برای توسعه در هر سمت. افزودن محصول هفتم و بعدی از همین ظرفیت یا افزایش خودکار طول دیوار استفاده می‌کند.

قرارداد placement:

```text
side: left | right | back
slot_index: عدد صحیح از 0
wall_key: A | B | C | D
model_id: شناسه محصول
variant_id: شناسه ترکیب انتخاب‌شده
position: مختصات حاصل از StoreLayout
rotation_y: زاویه نصب پرده
```

پرده‌های سمت چپ باید روی `wall A` و پرده‌های سمت راست روی `wall B` نصب شوند. دیوار پشتی و ورودی نیز می‌توانند در آینده اضافه شوند.

### ۳.۵ قرارداد مدل سه‌بعدی

هر مدل پرده باید این مشخصات را داشته باشد:

- واحد: متر
- محور: Y-up در خروجی glTF
- origin: مرکز کف پرده
- ابعاد استاندارد: `1.2 × 2.4 × 0.02m`
- UV: مناسب texture تکرارشونده پارچه
- collision box: حداقل به اندازه bounding box مدل
- lighting: بدون baked lighting؛ همه نور از Three.js
- `MAT_Curtain_Main`: پارچه اصلی
- `MAT_Curtain_Lining`: آستر
- `MAT_Wall_Main`: رنگ دیوار
- `MAT_Floor_Main`: کف
- انیمیشن‌های پایه:
  - `OpenRollUp`: باز شدن به سمت بالا برای رومن، شید رول و لایه‌های بالارو
  - `OpenSlide`: باز شدن جانبی برای پانچ و حریر مینیمال
  - `AdjustZebra`: تنظیم هم‌پوشانی نوارهای مات و شفاف زبرا
  - `AdjustDoubleFront`: حرکت لایه جلویی دبل شید
  - `AdjustDoubleBack`: حرکت لایه پشتی دبل شید
  - `Idle`: حالت اختیاری ساکن

رابط کاربری برای همه انواع فقط دو فرمان معنایی `open()` و `close()` نشان می‌دهد؛ لایه animation نوع‌محور در code mapping انتخاب می‌شود. برای actionهای باز شدن، بستن با reverse همان action انجام می‌شود. actionهای `Adjust*` برای کنترل نور و لایه‌ها هستند و نباید جایگزین وضعیت باز/بسته شوند.

### ۳.۶ Asset Manifest

هر مدل باید در `public/assets/manifest.json` یا `src/data/asset-manifest.ts` ثبت شود:

```json
{
  "id": "curtain_001",
  "type": "punch",
  "file": "/assets/curtain_punch_01.glb",
  "wall_key": "A",
  "side": "left",
  "slot_index": 0,
  "dimensions_m": { "width": 1.2, "height": 2.4, "thickness": 0.02 },
  "animation_mapping": {
    "open": "OpenSlide",
    "close_strategy": "reverse",
    "adjust": []
  },
  "materials": {
    "main": "MAT_Curtain_Main",
    "lining": "MAT_Curtain_Lining"
  },
  "compatible_color_ids": ["color_01", "color_03", "color_05"],
  "compatible_pattern_ids": ["pattern_01", "pattern_02", "pattern_03"],
  "compatible_fabric_ids": ["fabric_01", "fabric_02", "fabric_03"],
  "default_variant_id": "variant_001"
}
```

فایل نام‌ها:

- `curtain_{punch|zebra|roman|roller|double|sheer}_{NN}.glb`
- `wall_{A|B|C|D}.glb`
- `shop_exterior.glb`
- `shop_door.glb`
- `prop_{name}.glb`
- `public/video/scene-{NN}.mobile.mp4`
- `public/video/scene-{NN}.desktop.mp4`
- `public/video/scene-{NN}.mobile.json`
- `public/video/scene-{NN}.desktop.json`
- `public/video/poster_scene-{NN}.mobile.webp`
- `public/video/poster_scene-{NN}.desktop.webp`
- `public/assets/fallback_{asset_id}.webp`
- `public/assets/thumb_{product_id}.webp`

شناسه‌های انتخاب:

- رنگ: `color_{NN}`
- الگو: `pattern_{NN}`
- پارچه: `fabric_{NN}`
- variant: `variant_{NNNN}`

### ۳.۷ دو تجربه مستقل موبایل و دسکتاپ

سایت باید دو composition اصلی داشته باشد. featureها، routeها، APIها و state هر دو نسخه یکسان است؛ اما چیدمان، ویدیو، کنترل‌ها و رفتار صحنه سه‌بعدی برای هر قالب اختصاصی طراحی می‌شود.

#### نسخه موبایل

- بازه هدف: `≤ 767px` و tabletهای عمودی
- نسبت تصویر hero: `9:16`
- ویدیوی اختصاصی عمودی با هدف `1080×1920`
- hero تمام‌صفحه با رعایت `safe-area` و ارتفاع `100dvh`
- کنترل‌های touch با حداقل مساحت لمس `44×44px`
- بدون تعامل hover
- سفارشی‌سازی محصول در bottom sheet یا صفحه‌ای تک‌ستونه
- صحنه سه‌بعدی با gestureهای لمسی: drag، pinch zoom و tap
- محتوای اصلی نباید پشت header یا ناوبری موبایل پنهان شود
- در `375px` هیچ اسکرول افقی مجاز نیست.

#### نسخه دسکتاپ

- بازه هدف: `≥ 1024px`
- نسبت تصویر hero: `16:9`
- ویدیوی اختصاصی افقی با هدف `1920×1080`
- hero سینمایی تمام‌عرض با فضای کنترل‌شده برای overlay
- ناوبری، سبد خرید و اطلاعات محصول در layout چندستونه
- کنترل صحنه با mouse، wheel و keyboard
- pan/zoom محدودشده با جلوگیری از خروج دوربین از فضای فروشگاه
- hover فقط به‌عنوان enhancement اضافه باشد و هیچ feature پشت hover پنهان نماند.

#### رفتار tablet

- عرض `768–1023px` در حالت عمودی از نسخه موبایل استفاده می‌کند.
- عرض `768–1023px` در حالت افقی می‌تواند از نسخه دسکتاپ استفاده کند.
- breakpoint باید با عرض viewport و orientation محاسبه شود، نه user-agent sniffing.

#### قواعد مشترک

- componentهای `MobileHero`، `DesktopHero`، `MobileStore` و `DesktopStore` مجزا باشند.
- componentهای مشترک محصول، قیمت، سبد و فرم سفارش باید reusable بمانند.
- ویدیوی موبایل نباید برای دسکتاپ 단순 crop شود؛ نسخه دسکتاپ باید ویدیوی افقی اختصاصی داشته باشد.
- هر نسخه metadata، poster و JSON pose اختصاصی دارد.
- هر دو نسخه باید تست بصری، تعاملی، Lighthouse و دستگاه واقعی را جداگانه پاس کنند.

#### وضعیت دارایی ویدیوی موبایل

- فایل source دریافت‌شده: `assets/video/scene-01-mobile-source.mp4`
- مشخصات source: `720×1280`، `24fps`، `7.93s`، H.264 و دارای صدا
- فایل production: `public/video/scene-01-mobile.mp4`
- مشخصات production: `1080×1920`، `24fps`، `7.96s`، H.264، بدون صدا و کمتر از `15MB`
- poster: `public/video/poster_scene-01-mobile.webp`
- چون source موبایل `720p` است، خروجی `1080p` به‌صورت upscale تولید شده است. اگر بازبینی روی موبایل واقعی artifact محسوس نشان دهد، باید نسخه native `1080×1920` بازتولید شود.
- نسخه دسکتاپ به‌صورت اختصاصی `16:9` از source افقی تولید شده است؛ مشخصات production: `1920×1080`، `24fps`، `8.0s`، H.264، بدون صدا و `5.25MB`. ساخت آن با crop از ویدیوی عمودی انجام نشده است.
- source دسکتاپ دریافتی `640×360` بوده و خروجی `1920×1080` با upscale تولید شده است؛ برای کیفیت native در صورت مشاهده artifact باید source با رزولوشن بالاتر ارسال شود.

## ۴. تجربه ویدیو به سه‌بعدی

### ۴.۱ قرارداد `scene-01.mobile.json` و `scene-01.desktop.json`

```json
{
  "schema_version": "scene-01.v1",
  "scene_id": "scene-01",
  "target": "mobile",
  "fps": 24,
  "frame_count": 144,
  "start_time_seconds": 0,
  "end_time_seconds": 6,
  "last_frame_index": 143,
  "scroll": {
    "start_progress": 0,
    "end_progress": 1
  },
  "camera_pose": {
    "position": [0, 1.6, 0],
    "quaternion": [0, 0, 0, 1],
    "fov_degrees": 50,
    "aspect": 1.777777778,
    "projection": "perspective"
  },
  "renderer": {
    "tone_mapping": "ACESFilmic",
    "exposure": 1
  }
}
```

قوانین:

- `quaternion` همیشه به ترتیب `[x, y, z, w]` است.
- مختصات و FOV با حداقل شش رقم اعشار ثبت می‌شوند.
- آخرین frame ویدیو باید همان pose و همان aspect را داشته باشد.
- transition باید روی frame ثابت و بدون motion blur باشد.
- رویداد `enter-store` فقط یک بار و وقتی `scrollProgress >= 0.999` ارسال می‌شود.
- payload رویداد شامل `sceneId`، `cameraPose` و `schemaVersion` است.

### ۴.۲ رفتار اسکرول و بازگشت

- ویدیو `muted`، `playsInline` و بدون autoplay صوتی است.
- اسکرول رو به جلو `video.currentTime` را جلو می‌برد؛ اسکرول معکوس آن را به عقب می‌برد.
- نرخ منبع ویدیو `24fps` است؛ منظور از اجرای `60fps`، به‌روزرسانی روان رابط روی نمایشگر ۶۰ هرتز است، نه تولید ۶۰ فریم محتوای ویدیو.
- در iOS Safari باید `playsinline`، `muted`، preload مناسب و throttle کردن seek رعایت شود.
- دکمه «بازگشت» باید صحنه سه‌بعدی را مخفی و hero را در همان نقطه handoff نمایش دهد، سپس اسکرول را به‌صورت نرم به ابتدای ویدیو برگرداند. هیچ jump بصری مجاز نیست.

## ۵. فرانت‌اند کامل

### ۵.۱ کاتالوگ شش پرده پیش‌فرض

شش محصول زیر باید در seed اولیه، صحنه فروشگاه، مسیر `/store/curtain/:id` و فهرست محصولات وجود داشته باشند. انتخاب هر محصول باید صفحه اختصاصی آن را باز کند و در همان صفحه امکان تغییر رنگ، طرح و پارچه سازگار و نیز باز و بسته کردن مدل وجود داشته باشد.

#### گزینه‌های استاندارد رنگ

| ID | نام فارسی | Hex |
|---|---|---|
| `color_01` | سفید شیری | `#F4EFE7` |
| `color_02` | سفید یخی | `#F7F8F6` |
| `color_03` | بژ طبیعی | `#D9C8B2` |
| `color_04` | شنی | `#CBB898` |
| `color_05` | طوسی روشن | `#B9B8B4` |
| `color_06` | طوسی گرم | `#8E8982` |
| `color_07` | کرم | `#E7D7BD` |
| `color_08` | نقره‌ای | `#C8CDD0` |
| `color_09` | سبز سیج | `#A8B5A2` |
| `color_10` | یاسی | `#C7B7D3` |
| `color_11` | صورتی خاکی | `#CFA5A2` |
| `color_12` | ذغالی گرم | `#4B4743` |

#### گزینه‌های استاندارد طرح

| ID | نام فارسی | کاربرد |
|---|---|---|
| `pattern_01` | ساده و یکدست | همه انواع مینیمال |
| `pattern_02` | بافت لینن | پانچ، رومن و حریر |
| `pattern_03` | بافت مخمل | پانچ و پارچه‌های رسمی |
| `pattern_04` | هندسی مینیمال | رومن، شید رول و دبل شید |
| `pattern_05` | بنفشه و گل‌دار | زبرا، رومن و شید رول |
| `pattern_06` | راه‌راه ریز | زبرا و شید رول |
| `pattern_07` | منظره و طبیعت | زبرا و شید رول طرح‌دار |
| `pattern_08` | کلاسیک | رومن و پرده‌های رسمی |

#### گزینه‌های استاندارد پارچه

| ID | نام فارسی | نقش فنی |
|---|---|---|
| `fabric_01` | سبک و نورگذر | حریر، پلی‌استر شفاف یا لایه sunscreen |
| `fabric_02` | طبیعی و مات | لینن، کتان یا پنبه |
| `fabric_03` | متراکم و بلک‌اوت | مخمل، blackout یا لایه نیمه‌تاریک |

#### ۵.۱.۱ پرده پانچ

- `type`: `punch`
- **معرفی:** پرده‌ای یکدست و مینیمال با حلقه‌های فلزی پانچ که روی میله نصب می‌شود. نصب آسان و ظاهر منظم آن را برای فضای مسکونی و اداری مناسب کرده است.
- **ساختار و عملکرد:** پارچه با حلقه‌های فلزی از میله آویزان است و با کشیدن جانبی باز و بسته می‌شود. نیازی به ریل پیچیده ندارد و روی سقف یا دیوار نصب می‌شود.
- **سبک:** چین‌های منظم، بدون والان یا تزئین اضافی؛ مناسب سبک مدرن، مینیمال، مسکونی و اداری.
- **پارچه‌های سازگار:** `fabric_01` حریر، `fabric_02` کتان و `fabric_03` مخمل یا بلک‌اوت.
- **رنگ‌های پیشنهادی:** `color_01`، `color_03`، `color_05`، `color_06`، `color_07`.
- **طرح‌های پیشنهادی:** `pattern_01`، `pattern_02`، `pattern_03`.
- **انیمیشن:** `OpenSlide` برای باز شدن؛ بستن با reverse همان action.
- **کنترل اختصاصی:** دکمه «باز کردن پرده» و «بستن پرده».

#### ۵.۱.۲ پرده زبرا

- `type`: `zebra`
- **معرفی:** پرده دو لایه با نوارهای مات و شفاف که کنترل دقیق نور و ظاهری مدرن دارد.
- **ساختار و عملکرد:** دو لایه موازی با نوارهای مات و توری با حرکت زنجیر روی هم قرار می‌گیرند و میزان نور را پله‌ای تنظیم می‌کنند.
- **سبک:** طرح راه‌راه، خطی، ساده یا تصویری مانند گل و منظره.
- **پارچه‌های سازگار:** `fabric_01` برای لایه شفاف، `fabric_02` برای نسخه پلی‌استر/کتان و `fabric_03` برای لایه مات یا نسخه تاریک‌تر.
- **رنگ‌های پیشنهادی:** `color_01`، `color_05`، `color_07`، `color_08`، `color_10`، `color_11`.
- **طرح‌های پیشنهادی:** `pattern_01`، `pattern_05`، `pattern_06`، `pattern_07`.
- **انیمیشن:** `OpenRollUp` برای باز و بسته کردن کامل و `AdjustZebra` برای تنظیم نور.
- **کنترل اختصاصی:** دکمه باز/بسته و slider فارسی «میزان نور».

#### ۵.۱.۳ پرده رومن

- `type`: `roman`
- **معرفی:** ترکیب زیبایی پارچه با عملکرد یک کرکره؛ هنگام جمع شدن به‌صورت لایه‌های افقی منظم تا می‌شود.
- **ساختار و عملکرد:** پارچه از بالا به پایین حرکت می‌کند و در حالت جمع‌شده چین‌های افقی یکنواخت می‌سازد. فضای کمی اشغال می‌کند و نور را خوب مدیریت می‌کند.
- **سبک:** مینیمال تک‌رنگ، هندسی مدرن، بالونی یا کلاسیک رسمی.
- **پارچه‌های سازگار:** `fabric_02` لینن و کتان، `fabric_01` پارچه سبک با ریزش مناسب و `fabric_03` پارچه متراکم برای نسخه رسمی.
- **رنگ‌های پیشنهادی:** `color_02`، `color_03`، `color_04`، `color_05`، `color_09`.
- **طرح‌های پیشنهادی:** `pattern_01`، `pattern_02`، `pattern_04`، `pattern_08`.
- **انیمیشن:** `OpenRollUp` با deformation یا rig تاخوردگی افقی.
- **کنترل اختصاصی:** دکمه باز/بسته و کنترل ارتفاع جمع‌شدن.

#### ۵.۱.۴ پرده شید رول

- `type`: `roller`
- **معرفی:** ساده‌ترین مکانیزم بالارو با پارچه‌ای صاف که دور لوله بالای پنجره پیچیده می‌شود و برای فضای مدرن ایده‌آل است.
- **ساختار و عملکرد:** یک تکه پارچه با زنجیر به‌صورت یکنواخت بالا یا پایین می‌رود. نگهداری آسان و ظاهر کاملاً صاف دارد.
- **سبک:** تک‌رنگ مینیمال یا طرح‌دار برای ایجاد تنوع بصری.
- **پارچه‌های سازگار:** `fabric_01` سان‌اسکرین، `fabric_02` کتان یا پنبه و `fabric_03` بلک‌اوت.
- **رنگ‌های پیشنهادی:** `color_01`، `color_05`، `color_07`، `color_08`.
- **طرح‌های پیشنهادی:** `pattern_01`، `pattern_04`، `pattern_05`، `pattern_07`.
- **انیمیشن:** `OpenRollUp`.
- **کنترل اختصاصی:** دکمه باز/بسته و slider ارتفاع پرده.

#### ۵.۱.۵ پرده دبل شید

- `type`: `double`
- **معرفی:** پرده دو لایه مدرن برای تنظیم تدریجی نور از روشنایی کامل تا تاریکی نسبی.
- **ساختار و عملکرد:** یک لایه نیمه‌شفاف و یک لایه نیمه‌تاریک نسبت به هم حرکت می‌کنند. با تغییر موقعیت لایه‌ها می‌توان نور را دقیق و پیوسته کنترل کرد.
- **سبک:** شیک، امروزی و مناسب خانه مدرن، محل کار و فضاهای حساس به نور.
- **پارچه‌های سازگار:** `fabric_01` برای لایه شفاف، `fabric_02` برای نسخه طبیعی و `fabric_03` برای لایه مات یا نیمه‌تاریک.
- **رنگ‌های پیشنهادی:** `color_01`، `color_03`، `color_05`، `color_06`، `color_07`.
- **طرح‌های پیشنهادی:** `pattern_01`، `pattern_04`، `pattern_06`.
- **انیمیشن:** `OpenRollUp` برای باز/بسته کردن، `AdjustDoubleFront` و `AdjustDoubleBack` برای لایه‌ها.
- **کنترل اختصاصی:** دکمه باز/بسته و دو slider فارسی «لایه جلو» و «لایه پشت».

#### ۵.۱.۶ پرده حریر و مینیمال

- `type`: `sheer`
- **معرفی:** پرده قدی بلند و لطیف که نور را نرم می‌کند و فضا را روشن‌تر و بزرگ‌تر نشان می‌دهد. نسخه «حریر سفید شیری قدی» محصول شاخص این دسته است.
- **ساختار و عملکرد:** پارچه بلند روی ریل سقفی مخفی نصب می‌شود و با کشیدن جانبی باز و بسته می‌شود. خط نصب تمیز و بدون دیده شدن میله باقی می‌ماند.
- **سبک:** چین‌های ملایم و منظم، بدون والان یا تزئین اضافی؛ مناسب سبک مینیمال، اسکاندیناوی و فضاهای روشن.
- **پارچه‌های سازگار:** `fabric_01` حریر مات و `fabric_02` لینن یا کتان سبک.
- **رنگ‌های پیشنهادی:** `color_01`، `color_02`، `color_03`، `color_05`.
- **طرح‌های پیشنهادی:** `pattern_01`، `pattern_02`.
- **انیمیشن:** `OpenSlide`.
- **کنترل اختصاصی:** دکمه باز/بسته و کنترل میزان جمع‌شدن جانبی.

#### قواعد سفارشی‌سازی مشترک

- گزینه‌های ناسازگار با هر محصول باید غیرفعال یا پنهان شوند و پیام فارسی «این گزینه برای این مدل در دسترس نیست.» نمایش داده شود.
- تغییر رنگ فقط material اصلی را تغییر می‌دهد؛ طرح و بافت نباید محو شوند.
- تغییر طرح باید UV و repeat texture را حفظ کند.
- تغییر پارچه باید roughness، opacity، transmission و lighting response مدل را نیز تغییر دهد.
- همه تغییرات باید بدون reload و در کمتر از `100ms` روی preview اعمال شوند.
- state انتخاب‌شده باید در URL یا store ذخیره شود تا refresh و اشتراک‌گذاری صفحه محصول حالت انتخاب را از دست ندهد.

### ۵.۲ مسیرها

| مسیر | رفتار |
|---|---|
| `/` | Hero ویدیویی، اسکرول و ورود به فروشگاه |
| `/store` | صحنه سه‌بعدی کامل با چیدمان پویا و pan/zoom محدودشده |
| `/store/curtain/:id` | جزئیات و سفارشی‌سازی یک پرده |
| `/cart` | سبد خرید RTL |
| `/checkout` | ثبت سفارش |
| `/order/confirmed` | نمایش کد پیگیری |
| `/admin/login` | ورود جداگانه ادمین |
| `/admin/accounting` | حسابداری، پرداخت‌ها، اقساط و یادآوری مالی |
| `/admin/campaigns` | مدیریت جشنواره‌های تخفیف و فروش ویژه |

رفتار `enter-store` باید history و scroll state را حفظ کند. refresh روی `/store` باید مستقیماً صحنه را باز کند و به ویدیو برنگردد.

### ۵.۳ صفحه جزئیات پرده

- مدل سه‌بعدی بزرگ با دکمه‌های فارسی «باز کردن پرده» و «بستن پرده»
- نمایش نوع مکانیزم و معرفی اختصاصی محصول
- انتخاب رنگ‌های سازگار با نام فارسی
- انتخاب طرح‌های سازگار
- انتخاب پارچه‌های سازگار
- کنترل‌های اختصاصی زبرا، رومن، شید رول و دبل شید
- preview زنده روی مدل
- قیمت واحد و قیمت نهایی به تومان
- نمایش جشنواره فعال به‌صورت کارت شیشه‌ای سه‌بعدی با قیمت قبل خط‌خورده، قیمت تخفیف‌خورده، کانتر معکوس و افکت‌های hover/focus
- تعداد
- دکمه «افزودن به سبد خرید»
- پیام خطای فارسی برای ترکیب نامعتبر یا ناموجود

### ۵.۴ سبد خرید و checkout

- localStorage با کلید نسخه‌دار `cart:v1`
- هر آیتم شامل `curtain_id`، `variant_id`، `quantity` و snapshot محدودی از انتخاب‌ها
- قبل از نمایش قیمت نهایی، سبد باید با `POST /api/cart/validate` راستی‌آزمایی شود.
- فرم checkout شامل نام، موبایل، آدرس و یادداشت اختیاری است.
- اعتبارسنجی نام، موبایل ایران، طول آدرس، تعداد و یکتایی آیتم‌ها سمت سرور انجام می‌شود.
- کد پیگیری فقط شامل رقم و خط تیره است و با ارقام فارسی نمایش داده می‌شود؛ مثلاً `۱۴۰۴۰۹۱۲-۴۸۳۹۲۰`.

### ۵.۵ کامپوننت‌های سراسری

- `Header`
- `Footer`
- `Toast`
- `PersianNumber`
- `Price`
- `LoadingFallback`
- `WebGLFallback`
- `CurtainCustomizer`
- `CurtainTypeSwitcher`
- `OpenCloseControl`
- `LightLevelControl`
- `SceneLoader`
- `FinanceCharts`
- `FinanceReminderBell`
- `SaleCampaignPanel`

همه دکمه‌ها باید `aria-label` فارسی داشته باشند. کنتراست متن و کنترل‌ها حداقل `4.5:1` باشد. عرض `375px` نباید اسکرول افقی ایجاد کند.

## ۶. بک‌اند کامل

### ۶.۱ ساختار پروژه

```text
backend/
  app/
    main.py
    config.py
    db.py
    models/
      curtain.py
      catalog.py
      order.py
    schemas/
      catalog.py
      cart.py
      order.py
      common.py
      finance.py
      campaign.py
    routers/
      curtains.py
      catalog.py
      cart.py
      orders.py
      finance.py
      campaigns.py
      health.py
    services/
      pricing.py
      validation.py
      inventory.py
      tracking.py
      rate_limit.py
      finance.py
      campaigns.py
    repositories/
      curtains.py
      orders.py
  migrations/
  scripts/
    seed.py
  tests/
    unit/
    integration/
    api/
  requirements.txt
  alembic.ini
  Dockerfile
```

### ۶.۲ مدل‌های داده

#### `Curtain`

`id`، `slug`، `type`، `name_fa`، `description_fa`، `mechanism`، `base_price_toman`، `default_color_id`، `default_pattern_id`، `default_fabric_id`، `animation_mapping`، `active`، `created_at`، `updated_at`. مقدار `type` فقط یکی از `punch`، `zebra`، `roman`، `roller`، `double` یا `sheer` است.

#### `Color`

`id` مثل `color_01`، `name_fa`، `hex_value`، `modifier_toman`، `active`.

#### `Pattern`

`id` مثل `pattern_01`، `name_fa`، `texture_url`، `modifier_toman`، `active`.

#### `Fabric`

`id` مثل `fabric_01`، `name_fa`، `description_fa`، `modifier_toman`، `active`.

#### `CurtainVariant`

`id`، `curtain_id`، `color_id`، `pattern_id`، `fabric_id`، `sku`، `stock_quantity`، `active`. روی ترکیب چهار شناسه unique constraint وجود دارد. جدول `CurtainOptionCompatibility` باید گزینه‌های مجاز هر نوع پرده را نگه دارد و ایجاد variant خارج از این ماتریس را رد کند.

#### `Order`

`id`، `tracking_code`، `customer_name`، `customer_phone`، `customer_address`، `customer_note`، `subtotal_toman`، `tax_toman`، `total_toman`، `status`، `created_at`.

#### `OrderItem`

`id`، `order_id`، `variant_id`، `quantity`، `unit_price_toman`، `line_total_toman` و snapshot از نام محصول و انتخاب‌ها.

#### `SaleCampaign`

`id`، `title`، `description`، `badge_text`، `discount_type`، `discount_value`، `applies_to`، `product_ids`، `starts_at`، `ends_at`، `enabled`، `created_at`، `updated_at`. تخفیف فقط `percentage` یا `fixed` و مبالغ آن integer تومان است. کمپین فقط در بازه نیمه‌باز `[starts_at, ends_at)` و وقتی `enabled=true` باشد فعال است.

### ۶.۳ API

همه پاسخ‌های خطای عمومی باید این ساختار را داشته باشند:

```json
{
  "detail": {
    "code": "INVALID_COMBINATION",
    "message_fa": "ترکیب انتخابی معتبر نیست.",
    "fields": ["color_id", "pattern_id", "fabric_id"]
  }
}
```

- `GET /api/health` → وضعیت سرویس و دیتابیس.
- `GET /api/curtains` → فهرست محصولات، قیمت پایه، variantهای موجود و نام‌های فارسی.
- `GET /api/curtains/{id}` → جزئیات محصول، گزینه‌ها، قیمت‌ها و موجودی.
- `GET /api/catalog/options` → کاتالوگ `color_01..color_12`، `pattern_01..pattern_08` و `fabric_01..fabric_03`.
- `POST /api/cart/validate` → اعتبارسنجی items، محاسبه قیمت واحد، قیمت خط، subtotal، tax و total.
- `POST /api/orders` → ثبت سفارش با `Idempotency-Key`، بررسی موجودی و محاسبه دوباره قیمت سمت سرور.
- `GET /api/orders/{tracking_code}` → وضعیت سفارش بدون افشای اطلاعات حساس.
- `GET /api/admin/finance` → وضعیت پرداخت‌ها، اقساط، سررسیدها و تاریخچه یادآوری فقط برای ادمین.
- `POST /api/admin/finance/plans` → ساخت طرح اقساط هفتگی یا ماهانه با schedule کامل.
- `POST /api/admin/finance/payments` → ثبت پرداخت مستقل یا مرتبط با قسط و به‌روزرسانی مانده.
- `PUT /api/admin/finance/reminder-config` → ذخیره `bodyId`، متن پیش‌نمایش، فاصله هشدار و جداکننده متغیرها.
- `POST /api/admin/finance/installments/{id}/reminders` → ارسال یادآوری ملی پیامک و ثبت تاریخچه ارسال.
- `GET /api/sale-campaigns` → فقط کمپین‌های فعال و در بازه زمانی جاری.
- `GET /api/admin/campaigns` → فهرست کامل جشنواره‌ها برای ادمین.
- `POST /api/admin/campaigns` → ایجاد جشنواره درصدی یا مبلغ ثابت برای همه محصولات یا محصولات انتخابی.
- `PUT /api/admin/campaigns/{id}` → ویرایش کامل جشنواره.
- `DELETE /api/admin/campaigns/{id}` → حذف جشنواره.

درخواست `POST /api/orders`:

```json
{
  "items": [
    {
      "curtain_id": "curtain_001",
      "color_id": "color_01",
      "pattern_id": "pattern_01",
      "fabric_id": "fabric_01",
      "quantity": 2
    }
  ],
  "customer": {
    "name": "نام مشتری",
    "phone": "09120000000",
    "address": "نشانی کامل",
    "note": "یادداشت اختیاری"
  }
}
```

پاسخ `201`:

```json
{
  "order_id": "ord_01H...",
  "tracking_code_display": "۱۴۰۴۰۹۱۲-۴۸۳۹۲۰",
  "status": "pending",
  "subtotal_toman": 2500000,
  "tax_toman": 0,
  "total_toman": 2500000
}
```

`tracking_code` ذخیره‌شده در دیتابیس می‌تواند ASCII و رقمی باشد؛ چیزی که کاربر می‌بیند فقط `tracking_code_display` با ارقام فارسی است.

درخواست `POST /api/cart/validate`:

```json
{
  "items": [
    {
      "curtain_id": "curtain_001",
      "color_id": "color_01",
      "pattern_id": "pattern_01",
      "fabric_id": "fabric_01",
      "quantity": 2
    }
  ]
}
```

پاسخ:

```json
{
  "items": [
    {
      "curtain_id": "curtain_001",
      "variant_id": "variant_0001",
      "quantity": 2,
      "unit_price_toman": 1250000,
      "line_total_toman": 2500000,
      "available": true
    }
  ],
  "subtotal_toman": 2500000,
  "tax_toman": 0,
  "total_toman": 2500000
}
```

### ۶.۴ قواعد اعتبارسنجی و امنیت

- هر `quantity` باید بین `1` و `99` باشد.
- هیچ `float` یا مبلغ ورودی از client پذیرفته نمی‌شود.
- شناسه ناشناخته رنگ، الگو، پارچه یا پرده باید `400` و پیام «ترکیب انتخابی معتبر نیست.» برگرداند.
- تغییر قیمت، مالیات و تخفیف فقط در سرور انجام می‌شود.
- `POST /api/orders` حداکثر `5` درخواست در دقیقه به ازای هر IP دارد.
- در reverse proxy باید IP واقعی از header معتبر خوانده شود.
- `Idempotency-Key` از ثبت سفارش تکراری جلوگیری می‌کند.
- شماره موبایل باید با الگوی موبایل ایران اعتبارسنجی شود.
- آدرس و یادداشت باید طول محدود و حذف whitespace اضافی داشته باشند.
- لاگ کردن PII کامل ممنوع است.

### ۶.۵ migration، seed و محیط

متغیرهای محیطی:

```text
DATABASE_URL
CORS_ORIGINS
TAX_RATE_BP
ORDER_RATE_LIMIT_PER_MINUTE
APP_VERSION
FINANCE_CONFIG_PATH
CAMPAIGN_CONFIG_PATH
```

- `Alembic` باید migration اولیه و migrationهای بعدی را مدیریت کند.
- `scripts/seed.py` باید دقیقاً ۶ محصول پیش‌فرض، ۱۲ رنگ، ۸ الگو، ۳ پارچه و variantهای سازگار هر محصول را seed کند.
- seed باید idempotent باشد و با اجرای چندباره داده تکراری نسازد.
- مبالغ seed باید integer تومان باشند.

## ۷. storyboard فنی

`docs/storyboard.md` باید حداقل این بخش‌ها را داشته باشد:

1. سیستم مختصات و واحد اندازه‌گیری
2. scene list با duration، pose شروع و پایان، مسیر دوربین، FOV، نور و آنچه دیده می‌شود
3. نقطه transition ویدیو به Three.js
4. نقشه top-down چیدمان دیوارهای چپ و راست
5. پالت شش‌رنگی فروشگاه
6. متن دقیق همه overlayهای فارسی
7. asset checklist و `Asset Manifest`
8. قرارداد `scene-01.mobile.json` و `scene-01.desktop.json`
9. قوانین collision و محدوده دوربین

### ۷.۱ نقشه چیدمان پیش‌فرض

```text
                         WALL C / BACK
       +--------------------------------------------------+
       |                                                  |
       |  A1       A2       A3       A4                    |
 WALL  |                                                  | WALL
   A   |                                                  |   B
       |                                                  |
       |  B1       B2       B3       B4                    |
       +--------------------------------------------------+
                         ENTRANCE / z=0
```

- `A1..A4`: پرده‌های سمت چپ
- `B1..B4`: پرده‌های سمت راست
- با افزودن هر جایگاه، `slot_pitch_m = 2.4m` به طول دیوار اضافه می‌شود.
- مدل‌ها باید بر اساس `Asset Manifest` و `StoreLayout` رندر شوند.

### ۷.۲ transition

`docs/storyboard.md` باید مقدار عددی position، quaternion `[x, y, z, w]`، FOV عمودی، aspect ratio، exposure و tone mapping را برای آخرین frame ویدیو و اولین frame سه‌بعدی ثبت کند.

## ۸. متن‌های فارسی رابط

این رشته‌ها باید در `src/strings.ts` تعریف شوند:

- `برای ورود به فروشگاه اسکرول کنید`
- `در حال ورود به فروشگاه...`
- `در حال بارگذاری مدل‌ها...`
- `بازگشت`
- `افزودن به سبد خرید`
- `افزودن تعداد`
- `کاهش تعداد`
- `حذف از سبد خرید`
- `ادامه خرید`
- `تکمیل خرید`
- `قیمت نهایی`
- `کد پیگیری`
- `ترکیب انتخابی معتبر نیست.`
- `این ترکیب در حال حاضر موجود نیست.`
- `این گزینه برای این مدل در دسترس نیست.`
- `باز کردن پرده`
- `بستن پرده`
- `میزان نور`
- `لایه جلو`
- `لایه پشت`
- `ارتفاع پرده`
- `مرورگر شما از نمایش سه‌بعدی پشتیبانی نمی‌کند.`
- `اتصال به سرور برقرار نشد. دوباره تلاش کنید.`

## ۹. تست و معیارهای پذیرش

### ۹.۱ تست‌ها

- تست واحد سرویس قیمت‌گذاری با اعداد صحیح
- تست واحد validation برای شناسه نامعتبر و موجودی ناکافی
- تست API برای همه endpointها
- تست یکتایی `Idempotency-Key`
- تست rate limit
- تست migration و seed
- تست Playwright برای مسیر کامل خرید
- تست RTL در `375px`، `768px`، `1024px`، `1280px` و `1920px`
- تست E2E مستقل برای Mobile Experience و Desktop Experience
- تست WebGL fallback
- تست دستی یا ابزاری روی iOS Safari و Android واقعی
- پوشش `pytest` حداقل `80%`؛ هدف پروژه `90%`

### ۹.۲ پرفورمنس

- حجم JS bundle فشرده‌شده کمتر از `2MB` به‌جز GLB، texture و ویدیو
- LCP کمتر از `2.5s` در mobile
- CLS کمتر از `0.1`
- TBT کمتر از `200ms`
- Lighthouse Performance حداقل `80`
- Lighthouse Accessibility حداقل `90`
- Lighthouse SEO حداقل `90`
- Lighthouse Best Practices حداقل `90`
- صحنه اولیه تعاملی در اینترنت 4G هدف کمتر از `3s` دارد؛ ویدیو باید stream یا lazy load شود و نباید کل `15MB` قبل از اولین نمایش preload شود.

### ۹.۳ handoff سه‌بعدی

- آخرین frame ویدیو و اولین frame سه‌بعدی از نظر pose، FOV، aspect و exposure باید یکسان باشند.
- tolerance پیشنهادی: position `0.001m`، quaternion `0.0001`، FOV `0.01 degree`.
- رویداد `enter-store` فقط یک بار ارسال شود.
- console در مسیر کامل بدون error و warning باشد.
- context loss باید به پیام فارسی و fallback مناسب منجر شود.

## ۱۰. گام‌های اجرایی

### گام ۰ — storyboard فنی

#### Goal

قرارداد هماهنگ بین ویدیو، Blender و Three.js ساخته شود.

#### Deliverable

- `docs/storyboard.md`
- `public/assets/manifest.json`
- نسخه اول `public/video/scene-01.mobile.json` و `public/video/scene-01.desktop.json` با schema قطعی

#### Acceptance criteria

- مختصات، دیوارهای چپ/راست، تعداد جایگاه‌ها و طول متغیر دیوار مشخص است.
- نقطه handoff دقیق و بدون motion blur ثبت شده است.
- فهرست دارایی‌ها و نام‌گذاری‌ها کامل است.
- یک توسعه‌دهنده بدون سؤال می‌تواند مسیر دوربین را بازتولید کند.

### گام ۱ — ویدیوی نمونه و ScrollVideoHero

#### Goal

یک clip نمونه برای ورود به فروشگاه ساخته شود.

#### Deliverable

- `public/video/scene-01.mobile.mp4`
- `public/video/scene-01.desktop.mp4`
- `public/video/scene-01.mobile.json`
- `public/video/scene-01.desktop.json`
- `src/components/ScrollVideoHero.tsx`

#### Constraints

- نسخه موبایل: `1080×1920`، نسخه دسکتاپ: `1920×1080`
- هر دو ویدیو `5–8s`، `24fps`، `H.264`، بدون صدا و کمتر از `15MB`
- هر نسخه باید composition اختصاصی داشته باشد؛ crop یا mirror کردن نسخه دیگر ممنوع است.
- video muted و `playsInline`
- mapping اسکرول به `currentTime` رفت و برگشت داشته باشد
- overlay فارسی و RTL باشد
- در `progress >= 0.999` فقط یک بار `enter-store` ارسال شود

#### Acceptance criteria

- اسکرول جلو و عقب بدون crash و layout shift کار کند.
- آخرین frame هر نسخه با JSON همان نسخه از نظر pose و aspect هم‌سان باشد.
- رویداد handoff معتبر و فقط یک‌بار ارسال شود.
- iOS Safari رفتار seek درست داشته باشد.

### گام ۲ — مدل‌های سه‌بعدی استاندارد

#### Goal

یک پرده و یک دیوار نمونه با قرارداد قابل‌توسعه ساخته شود.

#### Deliverable

- `public/assets/curtain_punch_01.glb`
- `public/assets/wall_A.glb`
- `public/assets/manifest.json`
- `docs/blender-modeling.md`

#### Constraints

- ابعاد و origin مطابق قرارداد بخش ۳.۵
- انیمیشن `OpenSlide` برای نمونه پانچ وجود داشته باشد و ساختار آن امکان افزودن mapping بقیه انواع را بدهد.
- متریال‌ها با نام دقیق ثبت شوند.
- فشرده‌سازی Meshopt و texture KTX2 انجام شود.
- نور baked نشود.

#### Acceptance criteria

- مدل بدون warning در Three.js بارگذاری شود.
- هر دو انیمیشن با `AnimationMixer` اجرا شوند.
- رنگ `MAT_Curtain_Main` در runtime تغییر کند.
- اندازه، UV، origin و فایل‌ها با manifest هم‌خوان باشند.

### گام ۳ — integration ویدیو به سه‌بعدی

#### Goal

handoff بین ویدیو و صحنه تعاملی بدون پرش بصری انجام شود.

#### Deliverable

- `src/pages/PilotScene.tsx` با `React.Suspense` و loading فارسی
- layout ماژولار دیوارها و پرده‌ها
- رویداد `enter-store`
- دکمه «بازگشت»
- loading و WebGL fallback فارسی

#### Acceptance criteria

- سه محصول فعال در سمت چپ و سه محصول فعال در سمت راست قرار بگیرند؛ یک جایگاه رزروشده در هر سمت برای محصولات آینده باقی بماند.
- دوربین دقیقاً از pose خروجی ویدیو شروع شود.
- کلیک/لمس پرده انیمیشن را اجرا کند.
- تغییر رنگ، طرح یا پارچه سازگار فوراً روی مدل اعمال شود.
- دکمه‌های باز و بسته برای هر شش نوع محصول درست کار کنند.
- بازگشت بدون jump و glitch ویدیو را به عقب برگرداند.

### گام ۴ — فرانت‌اند تولیدی

#### Goal

همه مسیرها و قابلیت‌های فروشگاه پیاده‌سازی شوند.

#### Deliverable

- routeهای بخش ۵.۲
- `src/strings.ts`
- Zustand store
- `src/lib/api.ts`
- cart نسخه‌دار `cart:v1`
- fallback تصویری
- SEO و JSON-LD محصول

#### Acceptance criteria

- مسیر کامل «ورود → مشاهده → سفارشی‌سازی → سبد → ثبت سفارش» کار کند.
- هیچ متن انگلیسی قابل‌مشاهده وجود نداشته باشد.
- قیمت‌ها فقط به تومان و با ارقام فارسی نمایش داده شوند.
- در `375px` اسکرول افقی ایجاد نشود.
- accessibility و RTL acceptance criteria برقرار باشد.

### گام ۵ — بک‌اند کامل

#### Goal

API، دیتابیس، قیمت‌گذاری، موجودی و ثبت سفارش به‌صورت production-ready ساخته شوند.

#### Deliverable

- ساختار بخش ۶.۱
- migrationهای Alembic
- seed کامل و idempotent
- endpointهای بخش ۶.۳
- rate limit و idempotency
- تست‌های unit و integration

#### Acceptance criteria

- همه endpointها تست API داشته باشند.
- پوشش pytest حداقل `80%` باشد.
- مبالغ فقط integer تومان باشند.
- شناسه نامعتبر پیام فارسی «ترکیب انتخابی معتبر نیست.» برگرداند.
- سفارش تکراری با `Idempotency-Key` تکراری ایجاد نشود.
- seed چندباره داده تکراری تولید نکند.
- OpenAPI برای همه fieldها توضیح فارسی داشته باشد.

### گام ۶ — اتصال نهایی، بهینه‌سازی و استقرار

#### Goal

فرانت‌اند و بک‌اند متصل و برای استقرار آماده شوند.

#### Deliverable

- typed API client
- stateهای loading/error فارسی
- lazy-load و preload منطقی GLB
- KTX2 و Meshopt برای همه دارایی‌ها
- `sitemap.xml`، `robots.txt` و meta فارسی
- `docs/perf.md`
- تصاویر responsive با `srcset` و `sizes`
- poster برای همه ویدیوها
- Dockerfile فرانت‌اند و بک‌اند
- `docker-compose.yml`

#### Acceptance criteria

- جریان خرید روی مرورگر واقعی test شود.
- Lighthouse آستانه‌های بخش ۹.۲ را پاس کند.
- fallback برای WebGL بدون متن انگلیسی کار کند.
- mixed-language UI وجود نداشته باشد.
- هیچ قیمتی از client به سرور trust نشود.

## ۱۱. قرارداد نام‌گذاری و README مدل

`docs/blender-modeling.md` باید موارد زیر را توضیح دهد:

- چگونه مدل جدید پرده اضافه شود.
- نام استخوان‌ها و سلسله‌مراتب rig
- نام دقیق animationها
- نام دقیق material slotها
- origin و محورهای مدل
- روش تغییر texture در runtime
- روش ساخت `OpenSlide` با morph target
- روش reverse کردن action برای بستن پرده
- روش export با Meshopt و KTX2
- روش ثبت مدل در `Asset Manifest`

## ۱۲. چک‌لیست نهایی تحویل

### محصول و تجربه کاربری

- [ ] هر شش پرده پانچ، زبرا، رومن، شید رول، دبل شید و حریر مینیمال در فروشگاه وجود دارد.
- [ ] صفحه هر پرده رنگ، طرح و پارچه سازگار را تغییر می‌دهد.
- [ ] هر شش پرده از صفحه خود قابل باز و بسته شدن است.
- [ ] نسخه موبایل با ویدیو، layout و کنترل اختصاصی کامل است.
- [ ] نسخه دسکتاپ با ویدیو، layout و کنترل اختصاصی کامل است.
- [ ] ورود به فروشگاه با اسکرول بدون jump
- [ ] چیدمان پرده‌ها در چپ و راست
- [ ] افزودن پرده جدید بدون تغییر کد اصلی
- [ ] انیمیشن باز شدن هر پرده
- [ ] تغییر رنگ، الگو و پارچه به‌صورت زنده
- [ ] افزودن به سبد و به‌روزرسانی تعداد header
- [ ] حفظ سبد بعد از refresh
- [ ] ثبت سفارش و دریافت کد پیگیری
- [ ] بازگشت بدون glitch

### فارسی و RTL

- [ ] هیچ متن انگلیسی قابل‌مشاهده وجود ندارد.
- [ ] همه اعداد قابل‌مشاهده فارسی هستند.
- [ ] واحد پول فقط تومان است.
- [ ] Vazirmatn روی همه متن‌ها اعمال شده است.
- [ ] خطاها و پیام‌های موفقیت فارسی هستند.
- [ ] کد پیگیری فقط رقمی و فارسی نمایش داده می‌شود.

### حساب کاربری و مدیریت

- [ ] ثبت‌نام و ورود مشتری با شماره موبایل یا ایمیل فراهم است.
- [ ] مشخصات مشتری، نشانی‌های متعدد و نشانی پیش‌فرض ذخیره می‌شوند.
- [ ] استان، شهر، نشانی، کد پستی، پلاک، واحد و روش ارسال سفارش ثبت می‌شوند.
- [ ] روش‌های پست پیشتاز، تیپاکس، پیک شهری و تحویل حضوری پشتیبانی می‌شوند.
- [ ] انتخاب‌های رنگ، طرح، پارچه و تعداد برای خرید آینده ذخیره می‌شوند.
- [ ] خریدها و وضعیت پرداخت/ارسال در حساب مشتری نمایش داده می‌شوند.
- [ ] ورود ادمین صفحه جداگانه دارد و داشبورد آن سفارش، کاربر، محصول، ارسال و پرداخت را مدیریت می‌کند.
- [ ] حسابداری KPIهای نقدینگی و مطالبات را با نمودارهای جریان نقدینگی، ترکیب مطالبات و سن مطالبات نمایش می‌دهد.
- [ ] پرداخت‌ها با شناسه تراکنش، کد پیگیری، بانک، چهار رقم آخر کارت، شرح و وضعیت ثبت می‌شوند.
- [ ] طرح اقساط هفتگی/ماهانه، پیش‌پرداخت، پرداخت جزئی، تسویه و سررسیدها کامل مدیریت می‌شوند.
- [ ] برای هر قسط دکمه یادآوری پیامکی با الگوی قابل تنظیم ملی پیامک و دکمه تماس تلفنی وجود دارد.
- [ ] زنگ یادآوری مالی، اقساط معوق و نزدیک سررسید را در header پنل ادمین نمایش می‌دهد.
- [ ] جشنواره تخفیف از پنل ادمین ساخته، ویرایش، فعال/غیرفعال و حذف می‌شود.
- [ ] صفحه محصول قیمت قبل خط‌خورده، قیمت جدید، مبلغ/درصد تخفیف و کانتر معکوس را در کارت شیشه‌ای سه‌بعدی نمایش می‌دهد.
- [ ] در چند جشنواره هم‌زمان، پایین‌ترین قیمت نهایی انتخاب و مبلغ تخفیف با integer تومان محاسبه می‌شود.
- [ ] اطلاعات حساس ادمین و کد پین در production فقط سمت backend نگهداری می‌شود.

### فنی

- [ ] TypeScript strict فعال است.
- [ ] console بدون error و warning است.
- [ ] GLBها با Meshopt فشرده شده‌اند.
- [ ] textureها KTX2 هستند.
- [ ] WebGL fallback وجود دارد.
- [ ] pose handoff دقیق است.
- [ ] testهای frontend و backend اجرا شده‌اند.
- [ ] coverage pytest حداقل `80%` است.

### زیرساخت

- [ ] `.env` برای تنظیمات حساس
- [ ] Alembic migration
- [ ] seed کامل و idempotent
- [ ] Dockerfile برای frontend و backend
- [ ] `docker-compose.yml`
- [ ] rate limit سفارش
- [ ] مستند `docs/perf.md`

## ۱۳. قواعد اجرای agent

1. قبل از هر کار، این سند و `docs/storyboard.md` خوانده شود.
2. گام‌ها باید به‌ترتیب و یکی‌یکی اجرا شوند.
3. بعد از هر گام، acceptance criteria اجرا و گزارش شود.
4. اگر خروجی ناقص بود، prompt جدید ساخته نشود؛ فقط بخش شکست‌خورده با پیام زیر اصلاح شود:

   `Acceptance criteria not met. Specifically X is failing. Fix only X, do not touch the rest.`

5. `docs/storyboard.md`، `scene-01.mobile.json`، `scene-01.desktop.json`، `Asset Manifest` و README مدل باید شخصاً بازبینی شوند.
6. برای هر تغییر بزرگ معماری، ابتدا design doc کوتاه نوشته شود.
7. هیچ unit پولی غیر از تومان و هیچ مبلغ float وارد کد نشود.
8. هیچ مدل جدیدی بدون ثبت در manifest و رعایت قرارداد استاندارد پذیرفته نمی‌شود.
