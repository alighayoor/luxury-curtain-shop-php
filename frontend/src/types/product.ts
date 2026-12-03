import type { ShippingMethod } from "./account";
import type {
  ColorId,
  CurtainAdjustmentId,
  CurtainAnimationMapping,
  CurtainType,
  FabricId,
  PatternId,
} from "./curtain";

export interface CurtainOption {
  id: string;
  name_fa: string;
  hex_value?: string;
  description_fa?: string;
  modifier_toman: number;
  active: boolean;
}

export interface CatalogOptions {
  colors: CurtainOption[];
  patterns: CurtainOption[];
  fabrics: CurtainOption[];
}

export interface CurtainSelection {
  curtain_id: string;
  color_id: ColorId;
  pattern_id: PatternId;
  fabric_id: FabricId;
}

export interface CartItemInput extends CurtainSelection {
  quantity: number;
}

export interface StoredCartItem extends CurtainSelection {
  quantity: number;
}

export interface CurtainSummary {
  id: string;
  slug: string;
  type: CurtainType;
  name_fa: string;
  short_description_fa: string;
  base_price_toman: number;
  thumbnail_url: string;
  model_file: string;
  stock_quantity: number;
  default_variant: Omit<CurtainSelection, "curtain_id">;
  compatible_color_ids: ColorId[];
  compatible_pattern_ids: PatternId[];
  compatible_fabric_ids: FabricId[];
  animation_mapping: CurtainAnimationMapping;
  active: boolean;
}

export interface CurtainDetail extends CurtainSummary {
  long_description_fa: string;
  mechanism_description_fa: string;
  style_description_fa: string;
  seo_title_fa: string;
  seo_description_fa: string;
  adjustments: CurtainAdjustmentId[];
}

export interface ValidatedCartLine {
  curtain_id: string;
  variant_id: string;
  color_id: ColorId;
  pattern_id: PatternId;
  fabric_id: FabricId;
  quantity: number;
  original_unit_price_toman: number;
  unit_price_toman: number;
  original_line_total_toman: number;
  line_total_toman: number;
  discount_toman: number;
  sale_campaign_id: string | null;
  available: boolean;
  stock_quantity: number;
}

export interface CartValidation {
  items: ValidatedCartLine[];
  original_subtotal_toman: number;
  discount_toman: number;
  subtotal_toman: number;
  tax_toman: number;
  total_toman: number;
}

export interface CustomerInput {
  name: string;
  phone: string;
  address: string;
  note: string;
  province?: string;
  city?: string;
  postal_code?: string;
  building_number?: string;
  unit?: string;
  shipping_method?: ShippingMethod;
}

export interface OrderInput {
  items: CartItemInput[];
  customer: CustomerInput;
}

export interface OrderConfirmation {
  order_id: string;
  tracking_code_display: string;
  status: "pending";
  subtotal_toman: number;
  tax_toman: number;
  total_toman: number;
  created_at: string;
}

export type ProductOptionKind = "color" | "pattern" | "fabric";
