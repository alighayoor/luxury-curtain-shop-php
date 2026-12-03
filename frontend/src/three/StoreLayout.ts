import { assetManifest } from "../data/asset-manifest";
import type { CurtainProduct, StoreSide } from "../types/curtain";

export const storeLayout = assetManifest.store_layout;

export interface StoreTransform {
  position: [number, number, number];
  rotationY: number;
}

export interface StoreDimensions {
  width: number;
  length: number;
  wallThickness: number;
  height: number;
  slotPitch: number;
  sideMargin: number;
}

export const storeDimensions: StoreDimensions = {
  width: storeLayout.store_width_m,
  length: Math.max(
    storeLayout.side_wall_length_m,
    storeLayout.side_margin_m * 2 +
      storeLayout.slot_capacity_per_side * storeLayout.slot_pitch_m,
  ),
  wallThickness: storeLayout.wall_thickness_m,
  height: 3.2,
  slotPitch: storeLayout.slot_pitch_m,
  sideMargin: storeLayout.side_margin_m,
};

export function getSideX(side: StoreSide): number {
  return side === "left" ? -storeDimensions.width / 2 : storeDimensions.width / 2;
}

export function getSlotPosition(side: StoreSide, slotIndex: number): [number, number, number] {
  const zContract =
    storeDimensions.sideMargin + (slotIndex + 0.5) * storeDimensions.slotPitch;
  return [getSideX(side), 0, -zContract];
}

export function getCurtainTransform(product: CurtainProduct): StoreTransform {
  return {
    position: [
      product.placement.position[0],
      product.placement.position[1],
      -product.placement.position[2],
    ],
    rotationY: (product.placement.rotation_y_degrees * Math.PI) / 180,
  };
}

export function getReservedSlotTransform(side: StoreSide, slotIndex: number): StoreTransform {
  return {
    position: getSlotPosition(side, slotIndex),
    rotationY: side === "left" ? Math.PI / 2 : -Math.PI / 2,
  };
}

export function getWallGeometry(side: StoreSide) {
  return {
    position: [
      getSideX(side) + (side === "left" ? -storeDimensions.wallThickness / 2 : storeDimensions.wallThickness / 2),
      storeDimensions.height / 2,
      -storeDimensions.length / 2,
    ] as [number, number, number],
    args: [
      storeDimensions.wallThickness,
      storeDimensions.height,
      storeDimensions.length,
    ] as [number, number, number],
  };
}

export function getCameraTarget(): [number, number, number] {
  return [0, assetManifest.coordinate_system.camera_height_m, -5];
}
