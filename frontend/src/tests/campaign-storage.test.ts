// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  calculateSalePrice,
  defaultSaleCampaignInput,
  getSaleCampaignPrice,
  getSaleCampaigns,
  getSaleCampaignStatus,
  removeSaleCampaign,
  resetSaleCampaignStorage,
  saveSaleCampaign,
  validateSaleCampaignInput,
} from "../lib/campaign-storage";

describe("sale campaign storage", () => {
  beforeEach(() => {
    resetSaleCampaignStorage();
  });

  it("stores campaigns and applies the best active discount", () => {
    const now = new Date();
    const start = new Date(now.getTime() - 60_000).toISOString();
    const end = new Date(now.getTime() + 86_400_000).toISOString();
    const base = {
      ...defaultSaleCampaignInput(),
      starts_at: start,
      ends_at: end,
    };
    const first = saveSaleCampaign({
      ...base,
      title: "تخفیف پانزده درصدی",
      badge_text: "فروش ویژه",
      discount_type: "percentage",
      discount_value: 15,
      applies_to: "products",
      product_ids: ["curtain_punch"],
    });
    saveSaleCampaign({
      ...base,
      title: "تخفیف بیست درصدی",
      badge_text: "تخفیف طلایی",
      discount_type: "percentage",
      discount_value: 20,
      applies_to: "products",
      product_ids: ["curtain_punch"],
    });

    expect(getSaleCampaigns()).toHaveLength(2);
    expect(getSaleCampaignStatus(first, now)).toBe("active");
    const price = getSaleCampaignPrice(1_000_000, "curtain_punch");
    expect(price.discounted_price_toman).toBe(800_000);
    expect(price.discount_amount_toman).toBe(200_000);
  });

  it("calculates fixed discounts without exceeding the original price", () => {
    const now = new Date();
    const campaign = saveSaleCampaign({
      ...defaultSaleCampaignInput(),
      title: "تخفیف نقدی",
      badge_text: "پیشنهاد ویژه",
      discount_type: "fixed",
      discount_value: 300_000,
      applies_to: "all",
      product_ids: [],
      starts_at: new Date(now.getTime() - 60_000).toISOString(),
      ends_at: new Date(now.getTime() + 86_400_000).toISOString(),
    });
    expect(calculateSalePrice(200_000, campaign)).toEqual({
      discountedPriceToman: 0,
      discountAmountToman: 200_000,
    });
    expect(getSaleCampaignPrice(200_000, "curtain_zebra").discounted_price_toman).toBe(0);
  });

  it("rejects invalid schedules and product scopes", () => {
    const now = new Date();
    expect(
      validateSaleCampaignInput({
        ...defaultSaleCampaignInput(),
        starts_at: now.toISOString(),
        ends_at: now.toISOString(),
      }),
    ).toContain("ends_at");
    expect(
      validateSaleCampaignInput({
        ...defaultSaleCampaignInput(),
        applies_to: "products",
        product_ids: [],
      }),
    ).toContain("product_ids");
  });

  it("removes campaigns by id", () => {
    const campaign = saveSaleCampaign(defaultSaleCampaignInput());
    removeSaleCampaign(campaign.id);
    expect(getSaleCampaigns()).toHaveLength(0);
  });
});
