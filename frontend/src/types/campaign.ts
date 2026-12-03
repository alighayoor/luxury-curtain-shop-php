export type SaleCampaignDiscountType = "percentage" | "fixed";
export type SaleCampaignScope = "all" | "products";
export type SaleCampaignStatus = "active" | "upcoming" | "expired" | "disabled";

export interface SaleCampaign {
  id: string;
  title: string;
  description: string;
  badge_text: string;
  discount_type: SaleCampaignDiscountType;
  discount_value: number;
  applies_to: SaleCampaignScope;
  product_ids: string[];
  starts_at: string;
  ends_at: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface SaleCampaignInput {
  title: string;
  description: string;
  badge_text: string;
  discount_type: SaleCampaignDiscountType;
  discount_value: number;
  applies_to: SaleCampaignScope;
  product_ids: string[];
  starts_at: string;
  ends_at: string;
  enabled: boolean;
}

export interface SaleCampaignPrice {
  campaign: SaleCampaign | null;
  original_price_toman: number;
  discounted_price_toman: number;
  discount_amount_toman: number;
}
