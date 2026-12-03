// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { resetCartStorage, useCartStore } from "../stores/cart-store";

const item = {
  curtain_id: "curtain_punch",
  color_id: "color_01" as const,
  pattern_id: "pattern_02" as const,
  fabric_id: "fabric_02" as const,
  quantity: 1,
};

describe("cart store persistence", () => {
  beforeEach(() => {
    resetCartStorage();
    useCartStore.setState({ items: [] });
  });

  it("merges the same variant and keeps separate variants separate", () => {
    useCartStore.getState().addItem(item);
    useCartStore.getState().addItem({ ...item, quantity: 2 });
    useCartStore.getState().addItem({ ...item, pattern_id: "pattern_01", quantity: 1 });
    expect(useCartStore.getState().items).toHaveLength(2);
    expect(useCartStore.getState().items[0]?.quantity).toBe(3);
  });

  it("persists only identifiers and quantity, never trusted prices", () => {
    useCartStore.getState().addItem(item);
    const raw = window.localStorage.getItem("cart:v1");
    expect(raw).toContain("curtain_punch");
    expect(raw).not.toContain("price");
  });

  it("updates quantity and removes a variant", () => {
    useCartStore.getState().addItem(item);
    useCartStore.getState().updateQuantity(item, 5);
    expect(useCartStore.getState().items[0]?.quantity).toBe(5);
    useCartStore.getState().removeItem(item);
    expect(useCartStore.getState().items).toHaveLength(0);
  });
});
