// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { ApiError, createOrder, validateCart } from "../lib/api";

const validItem = {
  curtain_id: "curtain_punch",
  color_id: "color_01" as const,
  pattern_id: "pattern_02" as const,
  fabric_id: "fabric_02" as const,
  quantity: 1,
};

const customer = {
  name: "مهمان آزمایشی",
  phone: "09120000000",
  address: "تهران، خیابان آزمایش، پلاک ۱۰",
  note: "",
};

describe("demo API boundary", () => {
  it("calculates prices only in the service layer", async () => {
    const result = await validateCart([validItem]);
    expect(result.items[0]?.unit_price_toman).toBe(9160000);
    expect(result.total_toman).toBe(9160000);
  });

  it("rejects incompatible combinations with a Persian error", async () => {
    await expect(
      validateCart([{ ...validItem, pattern_id: "pattern_08" }]),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("returns the same order for the same idempotency key", async () => {
    const input = { items: [validItem], customer };
    const first = await createOrder(input, "test-idempotency-key");
    const second = await createOrder(input, "test-idempotency-key");
    expect(second.order_id).toBe(first.order_id);
    expect(second.tracking_code_display).toBe(first.tracking_code_display);
  });
});
