import { curtainProducts, getCurtainProduct } from "./asset-manifest";
import {
  curtainColors,
  curtainFabrics,
  curtainPatterns,
} from "./curtain-options";
import type {
  CatalogOptions,
  CurtainDetail,
  CurtainOption,
  CurtainSummary,
} from "../types/product";
import type { CurtainAdjustmentId } from "../types/curtain";

const colorModifiers: Record<string, number> = {
  color_01: 0,
  color_02: 0,
  color_03: 40000,
  color_04: 40000,
  color_05: 0,
  color_06: 60000,
  color_07: 40000,
  color_08: 80000,
  color_09: 90000,
  color_10: 90000,
  color_11: 90000,
  color_12: 90000,
};

const patternModifiers: Record<string, number> = {
  pattern_01: 0,
  pattern_02: 80000,
  pattern_03: 160000,
  pattern_04: 140000,
  pattern_05: 190000,
  pattern_06: 90000,
  pattern_07: 210000,
  pattern_08: 180000,
};

const fabricModifiers: Record<string, number> = {
  fabric_01: 0,
  fabric_02: 180000,
  fabric_03: 360000,
};

const basePrices: Record<string, number> = {
  curtain_punch: 8900000,
  curtain_zebra: 11400000,
  curtain_roman: 13200000,
  curtain_roller: 9800000,
  curtain_double: 14600000,
  curtain_sheer: 7800000,
};

const stockQuantities: Record<string, number> = {
  curtain_punch: 12,
  curtain_zebra: 8,
  curtain_roman: 7,
  curtain_roller: 10,
  curtain_double: 6,
  curtain_sheer: 14,
};

const productCopy: Record<
  string,
  {
    short: string;
    long: string;
    mechanism: string;
    style: string;
  }
> = {
  curtain_punch: {
    short: "پرده‌ای یکدست با چین‌های منظم و نصب ساده برای فضاهای مدرن.",
    long: "پرده پانچ با حلقه‌های فلزی روی میله نصب می‌شود و حرکتی ساده، روان و منظم دارد. این مدل برای خانه، اتاق خواب و فضاهای اداری انتخابی پایدار و خوش‌پوش است.",
    mechanism: "پارچه با حلقه‌های پانچ از میله آویزان می‌شود و با کشیدن دست به کنار حرکت می‌کند. نصب آن روی سقف یا دیوار ممکن است.",
    style: "چین‌های یکدست و بدون والان اضافی، ظاهری مینیمال و آرام می‌سازد.",
  },
  curtain_zebra: {
    short: "کنترل دقیق نور با دو لایه موازی مات و شفاف.",
    long: "پرده زبرا با هم‌پوشانی نوارهای مات و شفاف، نور ورودی را به‌صورت پله‌ای تنظیم می‌کند و ظاهری مدرن به پنجره می‌دهد.",
    mechanism: "دو لایه پارچه با کشیدن زنجیر کناری روی هم حرکت می‌کنند و میزان دید و نور را تنظیم می‌کنند.",
    style: "طرح خطی و منظم برای اتاق کار، پذیرایی مدرن و فضاهایی که به کنترل نور نیاز دارند.",
  },
  curtain_roman: {
    short: "ترکیب لطافت پارچه با تاخوردگی‌های افقی منظم.",
    long: "پرده رومن هنگام جمع شدن به لایه‌های افقی زیبایی تا می‌خورد و فضای کمی اشغال می‌کند. نسخه مینیمال آن با پارچه لینن بسیار محبوب است.",
    mechanism: "پارچه به‌صورت عمودی حرکت می‌کند و با تنظیم ارتفاع، تاخوردگی‌های منظم بالای پنجره جمع می‌شوند.",
    style: "مناسب سبک اسکاندیناوی، مدرن و فضاهای رسمی با انتخاب پارچه مناسب.",
  },
  curtain_roller: {
    short: "پرده‌ای ساده، صاف و کاربردی برای کنترل سریع نور.",
    long: "شید رول از یک تکه پارچه صاف تشکیل شده که دور لوله بالای پنجره جمع می‌شود. نگهداری آسان و ظاهر تمیز آن را برای فضاهای مینیمال ایده‌آل می‌کند.",
    mechanism: "پارچه با زنجیر بالا یا پایین می‌رود و به‌صورت یکدست روی لوله جمع می‌شود.",
    style: "برای آشپزخانه، اتاق کار و پنجره‌هایی که به پوشش ساده و سبک نیاز دارند.",
  },
  curtain_double: {
    short: "دو لایه مستقل برای تنظیم تدریجی نور و حریم خصوصی.",
    long: "دبل شید با یک لایه نورگذر و یک لایه نیمه‌تاریک، امکان تنظیم دقیق فضا را از نور کامل تا تاریکی نسبی فراهم می‌کند.",
    mechanism: "لایه‌های جلو و پشت مستقل حرکت می‌کنند و نسبت هم‌پوشانی آن‌ها میزان نور را مشخص می‌کند.",
    style: "ظاهری شیک و فنی برای محل کار، اتاق خواب و پنجره‌های نورگیر.",
  },
  curtain_sheer: {
    short: "حریر قدی نورگذر که فضا را روشن‌تر و بزرگ‌تر نشان می‌دهد.",
    long: "پرده حریر مینیمال با ریزش نرم و چین‌های ملایم، نور طبیعی را فیلتر می‌کند و به پذیرایی حس آرامش می‌دهد.",
    mechanism: "پارچه بلند روی ریل سقفی مخفی نصب می‌شود و با حرکت جانبی باز و بسته می‌شود.",
    style: "بهترین انتخاب برای پذیرایی روشن، سبک مینیمال و ست کردن با مبلمان چوبی.",
  },
};

function toOption(
  option: { id: string; nameFa: string; hex?: string; descriptionFa?: string },
  modifier: number,
): CurtainOption {
  return {
    id: option.id,
    name_fa: option.nameFa,
    ...(option.hex === undefined ? {} : { hex_value: option.hex }),
    ...(option.descriptionFa === undefined
      ? {}
      : { description_fa: option.descriptionFa }),
    modifier_toman: modifier,
    active: true,
  };
}

export const demoCatalogOptions: CatalogOptions = {
  colors: curtainColors.map((option) =>
    toOption(option, colorModifiers[option.id] ?? 0),
  ),
  patterns: curtainPatterns.map((option) =>
    toOption(option, patternModifiers[option.id] ?? 0),
  ),
  fabrics: curtainFabrics.map((option) =>
    toOption(
      {
        id: option.id,
        nameFa: option.nameFa,
        descriptionFa: option.descriptionFa,
      },
      fabricModifiers[option.id] ?? 0,
    ),
  ),
};

function buildSummary(id: string): CurtainSummary {
  const manifestProduct = getCurtainProduct(id);
  const copy = productCopy[id];
  if (!copy) throw new Error(`Missing product copy: ${id}`);
  return {
    id: manifestProduct.id,
    slug: manifestProduct.id.replace("curtain_", ""),
    type: manifestProduct.type,
    name_fa: manifestProduct.name_fa,
    short_description_fa: copy.short,
    base_price_toman: basePrices[id] ?? 0,
    thumbnail_url: "/video/poster_scene-01-desktop.webp",
    model_file: manifestProduct.model_file,
    stock_quantity: stockQuantities[id] ?? 0,
    default_variant: {
      color_id: manifestProduct.default_variant.color_id,
      pattern_id: manifestProduct.default_variant.pattern_id,
      fabric_id: manifestProduct.default_variant.fabric_id,
    },
    compatible_color_ids: [...manifestProduct.compatible_color_ids],
    compatible_pattern_ids: [...manifestProduct.compatible_pattern_ids],
    compatible_fabric_ids: [...manifestProduct.compatible_fabric_ids],
    animation_mapping: {
      ...manifestProduct.animation_mapping,
      adjust: [...manifestProduct.animation_mapping.adjust],
    },
    active: manifestProduct.asset_status === "ready",
  };
}

function buildDetail(id: string): CurtainDetail {
  const summary = buildSummary(id);
  const copy = productCopy[id];
  if (!copy) throw new Error(`Missing product copy: ${id}`);
  return {
    ...summary,
    long_description_fa: copy.long,
    mechanism_description_fa: copy.mechanism,
    style_description_fa: copy.style,
    seo_title_fa: `${summary.name_fa} | پرده‌فروشی مجلل`,
    seo_description_fa: copy.short,
    adjustments: [...summary.animation_mapping.adjust],
  };
}

export const demoCurtainSummaries = curtainProducts.map((product) =>
  buildSummary(product.id),
);

export const demoCurtainDetails = Object.fromEntries(
  curtainProducts.map((product) => [product.id, buildDetail(product.id)]),
) as Record<string, CurtainDetail>;
