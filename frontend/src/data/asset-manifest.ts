import manifestJson from "./asset-manifest.json";
import type {
  AssetManifest,
  CurtainProduct,
  CurtainVariant,
} from "../types/curtain";

export const assetManifest = manifestJson as unknown as AssetManifest;
export const curtainProducts = assetManifest.products;

export function getCurtainProduct(productId: string): CurtainProduct {
  const product = curtainProducts.find((candidate) => candidate.id === productId);
  if (!product) {
    throw new Error(`Unknown curtain product: ${productId}`);
  }
  return product;
}

export function createDefaultCurtainSelections(): Record<string, CurtainVariant> {
  return Object.fromEntries(
    curtainProducts.map((product) => [product.id, { ...product.default_variant }]),
  );
}

export function createDefaultAdjustments(product: CurtainProduct): Record<string, number> {
  return Object.fromEntries(
    product.animation_mapping.adjust.map((controlId) => [controlId, 0.5]),
  );
}
