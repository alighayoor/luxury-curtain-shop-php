import { describe, expect, it } from "vitest";
import {
  assetManifest,
  createDefaultAdjustments,
  createDefaultCurtainSelections,
  curtainProducts,
} from "../data/asset-manifest";
import {
  getCurtainControl,
  isCompatibleVariant,
} from "../data/curtain-options";
import {
  getCurtainTransform,
  getSlotPosition,
  storeDimensions,
} from "../three/StoreLayout";

describe("pilot scene contracts", () => {
  it("keeps six ready curtains balanced across both walls", () => {
    expect(curtainProducts).toHaveLength(6);
    expect(curtainProducts.every((product) => product.asset_status === "ready")).toBe(true);
    expect(curtainProducts.filter((product) => product.placement.side === "left")).toHaveLength(3);
    expect(curtainProducts.filter((product) => product.placement.side === "right")).toHaveLength(3);
  });

  it("derives wall length from slot capacity and preserves contract placement", () => {
    expect(storeDimensions.length).toBe(12);
    expect(getSlotPosition("left", 0)).toEqual([-4, 0, -2.4]);
    expect(getSlotPosition("right", 2)).toEqual([4, 0, -7.2]);
    expect(getCurtainTransform(curtainProducts[0]!)).toEqual({
      position: [-4, 0, -2.4],
      rotationY: Math.PI / 2,
    });
  });

  it("creates compatible defaults and adjustment state without reload data", () => {
    const selections = createDefaultCurtainSelections();
    for (const product of curtainProducts) {
      expect(isCompatibleVariant(product, selections[product.id]!)).toBe(true);
      const adjustments = createDefaultAdjustments(product);
      for (const controlId of product.animation_mapping.adjust) {
        expect(adjustments[controlId]).toBe(getCurtainControl(controlId).defaultValue);
      }
    }
  });

  it("keeps reserved slots available for future products", () => {
    expect(assetManifest.store_layout.reserved_slots).toEqual([
      { wall_key: "A", side: "left", slot_index: 3 },
      { wall_key: "B", side: "right", slot_index: 3 },
    ]);
    expect(getSlotPosition("left", 3)).toEqual([-4, 0, -9.6]);
    expect(getSlotPosition("right", 3)).toEqual([4, 0, -9.6]);
  });
});
