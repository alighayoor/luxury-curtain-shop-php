import { ApiError } from "./api-error";
import type {
  SaleCampaign,
  SaleCampaignDiscountType,
  SaleCampaignInput,
  SaleCampaignPrice,
  SaleCampaignScope,
  SaleCampaignStatus,
} from "../types/campaign";

const campaignStorageKey = "sale-campaigns:v1";

function storage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isIsoDate(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

function isDiscountType(value: unknown): value is SaleCampaignDiscountType {
  return value === "percentage" || value === "fixed";
}

function isScope(value: unknown): value is SaleCampaignScope {
  return value === "all" || value === "products";
}

function parseCampaign(value: unknown): SaleCampaign | null {
  if (!isRecord(value)) return null;
  const productIds = Array.isArray(value.product_ids)
    ? value.product_ids.filter((id): id is string => typeof id === "string")
    : [];
  if (
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.description !== "string" ||
    typeof value.badge_text !== "string" ||
    !isDiscountType(value.discount_type) ||
    typeof value.discount_value !== "number" ||
    !isScope(value.applies_to) ||
    typeof value.starts_at !== "string" ||
    typeof value.ends_at !== "string" ||
    !isIsoDate(value.starts_at) ||
    !isIsoDate(value.ends_at)
  ) {
    return null;
  }
  return {
    id: value.id,
    title: value.title,
    description: value.description,
    badge_text: value.badge_text,
    discount_type: value.discount_type,
    discount_value: value.discount_value,
    applies_to: value.applies_to,
    product_ids: productIds,
    starts_at: value.starts_at,
    ends_at: value.ends_at,
    enabled: typeof value.enabled === "boolean" ? value.enabled : true,
    created_at:
      typeof value.created_at === "string" && isIsoDate(value.created_at)
        ? value.created_at
        : new Date().toISOString(),
    updated_at:
      typeof value.updated_at === "string" && isIsoDate(value.updated_at)
        ? value.updated_at
        : new Date().toISOString(),
  };
}

function parseCampaigns(value: unknown): SaleCampaign[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(parseCampaign)
    .filter((campaign): campaign is SaleCampaign => campaign !== null);
}

export function defaultSaleCampaignInput(): SaleCampaignInput {
  const now = new Date();
  const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    title: "جشنواره تخفیف پرده",
    description: "فرصت محدود برای خرید پرده‌های منتخب با قیمت ویژه.",
    badge_text: "فروش ویژه",
    discount_type: "percentage",
    discount_value: 15,
    applies_to: "products",
    product_ids: ["curtain_punch"],
    starts_at: now.toISOString(),
    ends_at: end.toISOString(),
    enabled: true,
  };
}

export function validateSaleCampaignInput(input: SaleCampaignInput): string[] {
  const errors: string[] = [];
  if (input.title.trim().length < 3) errors.push("title");
  if (input.badge_text.trim().length < 2) errors.push("badge_text");
  if (input.description.trim().length > 500) errors.push("description");
  if (
    !Number.isInteger(input.discount_value) ||
    input.discount_value <= 0 ||
    (input.discount_type === "percentage" && input.discount_value > 90) ||
    (input.discount_type === "fixed" && input.discount_value > 400_000_000)
  ) {
    errors.push("discount_value");
  }
  if (!isDiscountType(input.discount_type)) errors.push("discount_type");
  if (!isScope(input.applies_to)) errors.push("applies_to");
  if (
    input.applies_to === "products" &&
    (input.product_ids.length === 0 || new Set(input.product_ids).size !== input.product_ids.length)
  ) {
    errors.push("product_ids");
  }
  if (!isIsoDate(input.starts_at)) errors.push("starts_at");
  if (!isIsoDate(input.ends_at)) errors.push("ends_at");
  if (
    isIsoDate(input.starts_at) &&
    isIsoDate(input.ends_at) &&
    new Date(input.ends_at).getTime() <= new Date(input.starts_at).getTime()
  ) {
    errors.push("ends_at");
  }
  return [...new Set(errors)];
}

export function getSaleCampaigns(): SaleCampaign[] {
  try {
    const raw = storage()?.getItem(campaignStorageKey);
    return raw ? parseCampaigns(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

function writeCampaigns(campaigns: SaleCampaign[]): SaleCampaign[] {
  storage()?.setItem(campaignStorageKey, JSON.stringify(campaigns));
  return campaigns;
}

function createId(): string {
  const random =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `campaign_${random}`;
}

export function saveSaleCampaign(
  input: SaleCampaignInput,
  id?: string,
): SaleCampaign {
  const errors = validateSaleCampaignInput(input);
  if (errors.length > 0) {
    throw new ApiError("اطلاعات جشنواره تخفیف معتبر نیست.", {
      code: "INVALID_SALE_CAMPAIGN",
      status: 422,
      fields: errors,
    });
  }
  const now = new Date().toISOString();
  const campaigns = getSaleCampaigns();
  const existingIndex = id
    ? campaigns.findIndex((campaign) => campaign.id === id)
    : -1;
  const existing = existingIndex >= 0 ? campaigns[existingIndex] : undefined;
  const campaign: SaleCampaign = {
    id: existing?.id ?? createId(),
    ...input,
    title: input.title.trim(),
    description: input.description.trim(),
    badge_text: input.badge_text.trim(),
    product_ids:
      input.applies_to === "all" ? [] : [...new Set(input.product_ids)],
    created_at: existing?.created_at ?? now,
    updated_at: now,
  };
  if (existingIndex >= 0) campaigns[existingIndex] = campaign;
  else campaigns.push(campaign);
  writeCampaigns(campaigns);
  return campaign;
}

export function removeSaleCampaign(id: string): void {
  writeCampaigns(getSaleCampaigns().filter((campaign) => campaign.id !== id));
}

export function getSaleCampaignStatus(
  campaign: SaleCampaign,
  now = new Date(),
): SaleCampaignStatus {
  if (!campaign.enabled) return "disabled";
  const timestamp = now.getTime();
  if (timestamp < new Date(campaign.starts_at).getTime()) return "upcoming";
  if (timestamp >= new Date(campaign.ends_at).getTime()) return "expired";
  return "active";
}

export function listActiveSaleCampaigns(now = new Date()): SaleCampaign[] {
  return getSaleCampaigns().filter(
    (campaign) => getSaleCampaignStatus(campaign, now) === "active",
  );
}

export function calculateSalePrice(
  originalPriceToman: number,
  campaign: SaleCampaign,
): { discountedPriceToman: number; discountAmountToman: number } {
  const discountAmountToman =
    campaign.discount_type === "percentage"
      ? Math.floor((originalPriceToman * campaign.discount_value) / 100)
      : Math.min(originalPriceToman, campaign.discount_value);
  return {
    discountedPriceToman: Math.max(0, originalPriceToman - discountAmountToman),
    discountAmountToman,
  };
}

export function getSaleCampaignPrice(
  originalPriceToman: number,
  productId: string,
  campaigns: SaleCampaign[] = listActiveSaleCampaigns(),
  now = new Date(),
): SaleCampaignPrice {
  const applicable = campaigns.filter(
    (campaign) =>
      getSaleCampaignStatus(campaign, now) === "active" &&
      (campaign.applies_to === "all" || campaign.product_ids.includes(productId)),
  );
  const priced = applicable.map((campaign) => ({
    campaign,
    ...calculateSalePrice(originalPriceToman, campaign),
  }));
  const best = priced.sort(
    (left, right) =>
      left.discountedPriceToman - right.discountedPriceToman ||
      right.discountAmountToman - left.discountAmountToman,
  )[0];
  if (!best) {
    return {
      campaign: null,
      original_price_toman: originalPriceToman,
      discounted_price_toman: originalPriceToman,
      discount_amount_toman: 0,
    };
  }
  return {
    campaign: best.campaign,
    original_price_toman: originalPriceToman,
    discounted_price_toman: best.discountedPriceToman,
    discount_amount_toman: best.discountAmountToman,
  };
}

export function resetSaleCampaignStorage(): void {
  storage()?.removeItem(campaignStorageKey);
}
