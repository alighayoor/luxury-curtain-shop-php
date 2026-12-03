import type { SceneVideoMetadata } from "./scene";

export type CurtainType = "punch" | "zebra" | "roman" | "roller" | "double" | "sheer";
export type StoreSide = "left" | "right";
export type ColorId =
  | "color_01"
  | "color_02"
  | "color_03"
  | "color_04"
  | "color_05"
  | "color_06"
  | "color_07"
  | "color_08"
  | "color_09"
  | "color_10"
  | "color_11"
  | "color_12";
export type PatternId =
  | "pattern_01"
  | "pattern_02"
  | "pattern_03"
  | "pattern_04"
  | "pattern_05"
  | "pattern_06"
  | "pattern_07"
  | "pattern_08";
export type FabricId = "fabric_01" | "fabric_02" | "fabric_03";
export type CurtainAdjustmentId =
  | "AdjustZebra"
  | "AdjustHeight"
  | "AdjustDoubleFront"
  | "AdjustDoubleBack"
  | "AdjustGather";

export interface CurtainVariant {
  color_id: ColorId;
  pattern_id: PatternId;
  fabric_id: FabricId;
}

export interface CurtainAnimationMapping {
  open: string;
  close_strategy: "reverse";
  adjust: CurtainAdjustmentId[];
}

export interface CurtainMaterials {
  main: string;
  lining: string;
  hardware: string;
}

export interface CurtainPlacement {
  wall_key: string;
  side: StoreSide;
  slot_index: number;
  position: [number, number, number];
  rotation_y_degrees: number;
}

export interface CurtainDimensions {
  width: number;
  height: number;
  thickness: number;
}

export interface CurtainProduct {
  id: string;
  type: CurtainType;
  name_fa: string;
  model_file: string;
  asset_status: "ready" | "pending_asset";
  dimensions_m: CurtainDimensions;
  animation_mapping: CurtainAnimationMapping;
  materials: CurtainMaterials;
  placement: CurtainPlacement;
  compatible_color_ids: ColorId[];
  compatible_pattern_ids: PatternId[];
  compatible_fabric_ids: FabricId[];
  default_variant: CurtainVariant;
  asset_id: string;
  file: string;
  animations: string[];
}

export interface ReservedSlot {
  wall_key: string;
  side: StoreSide;
  slot_index: number;
}

export interface StoreLayoutContract {
  store_width_m: number;
  side_wall_length_m: number;
  wall_thickness_m: number;
  slot_pitch_m: number;
  side_margin_m: number;
  slot_capacity_per_side: number;
  active_placements_per_side: number;
  reserved_slots: ReservedSlot[];
  placement_rule: string;
}

export interface AssetManifest {
  schema_version: string;
  project: string;
  generated_at: string;
  coordinate_system: {
    origin: [number, number, number];
    units: string;
    axes: Record<string, string>;
    camera_height_m: number;
  };
  store_layout: StoreLayoutContract;
  products: CurtainProduct[];
}

export interface CurtainColorOption {
  id: ColorId;
  nameFa: string;
  hex: string;
}

export interface CurtainPatternOption {
  id: PatternId;
  nameFa: string;
  kind: "solid" | "linen" | "velvet" | "geometric" | "floral" | "stripe" | "landscape" | "classic";
  repeat: [number, number];
}

export interface CurtainFabricOption {
  id: FabricId;
  nameFa: string;
  descriptionFa: string;
  roughness: number;
  opacity: number;
  transparent: boolean;
  normalScale: number;
}

export interface CurtainControlOption {
  id: CurtainAdjustmentId;
  nameFa: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface CurtainHandle {
  open: () => void;
  close: () => void;
  setColor: (colorId: ColorId) => void;
  setPattern: (patternId: PatternId) => void;
  setFabric: (fabricId: FabricId) => void;
  adjust: (value: number, controlId: CurtainAdjustmentId) => void;
}

export interface PilotSceneProps {
  metadata: SceneVideoMetadata;
  isClosing?: boolean;
  onBack: () => void;
  onOpenProduct?: (productId: string) => void;
}
