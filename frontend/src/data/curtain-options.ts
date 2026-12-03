import type {
  ColorId,
  CurtainAdjustmentId,
  CurtainColorOption,
  CurtainControlOption,
  CurtainFabricOption,
  CurtainPatternOption,
  CurtainProduct,
  FabricId,
  PatternId,
} from "../types/curtain";

export const curtainColors: readonly CurtainColorOption[] = [
  { id: "color_01", nameFa: "سفید شیری", hex: "#F4EFE7" },
  { id: "color_02", nameFa: "سفید یخی", hex: "#F7F8F6" },
  { id: "color_03", nameFa: "بژ طبیعی", hex: "#D9C8B2" },
  { id: "color_04", nameFa: "شنی", hex: "#CBB898" },
  { id: "color_05", nameFa: "طوسی روشن", hex: "#B9B8B4" },
  { id: "color_06", nameFa: "طوسی گرم", hex: "#8E8982" },
  { id: "color_07", nameFa: "کرم", hex: "#E7D7BD" },
  { id: "color_08", nameFa: "نقره‌ای", hex: "#C8CDD0" },
  { id: "color_09", nameFa: "سبز سیج", hex: "#A8B5A2" },
  { id: "color_10", nameFa: "یاسی", hex: "#C7B7D3" },
  { id: "color_11", nameFa: "صورتی خاکی", hex: "#CFA5A2" },
  { id: "color_12", nameFa: "ذغالی گرم", hex: "#4B4743" },
];

export const curtainPatterns: readonly CurtainPatternOption[] = [
  { id: "pattern_01", nameFa: "ساده و یکدست", kind: "solid", repeat: [1, 1] },
  { id: "pattern_02", nameFa: "بافت لینن", kind: "linen", repeat: [3, 4] },
  { id: "pattern_03", nameFa: "بافت مخمل", kind: "velvet", repeat: [2, 3] },
  { id: "pattern_04", nameFa: "هندسی مینیمال", kind: "geometric", repeat: [2, 3] },
  { id: "pattern_05", nameFa: "بنفشه و گل‌دار", kind: "floral", repeat: [2, 3] },
  { id: "pattern_06", nameFa: "راه‌راه ریز", kind: "stripe", repeat: [3, 2] },
  { id: "pattern_07", nameFa: "منظره و طبیعت", kind: "landscape", repeat: [1, 1] },
  { id: "pattern_08", nameFa: "کلاسیک", kind: "classic", repeat: [2, 3] },
];

export const curtainFabrics: readonly CurtainFabricOption[] = [
  {
    id: "fabric_01",
    nameFa: "سبک و نورگذر",
    descriptionFa: "حریر، پلی‌استر شفاف یا sunscreen",
    roughness: 0.86,
    opacity: 0.62,
    transparent: true,
    normalScale: 0.25,
  },
  {
    id: "fabric_02",
    nameFa: "طبیعی و مات",
    descriptionFa: "لینن، کتان یا پنبه",
    roughness: 0.92,
    opacity: 1,
    transparent: false,
    normalScale: 0.7,
  },
  {
    id: "fabric_03",
    nameFa: "متراکم و بلک‌اوت",
    descriptionFa: "مخمل، blackout یا لایه نیمه‌تاریک",
    roughness: 0.7,
    opacity: 1,
    transparent: false,
    normalScale: 1,
  },
];

export const curtainControls: readonly CurtainControlOption[] = [
  {
    id: "AdjustZebra",
    nameFa: "هم‌پوشانی نوارها",
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.5,
  },
  {
    id: "AdjustHeight",
    nameFa: "ارتفاع پارچه",
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.5,
  },
  {
    id: "AdjustDoubleFront",
    nameFa: "لایه جلو",
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.5,
  },
  {
    id: "AdjustDoubleBack",
    nameFa: "لایه پشت",
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.5,
  },
  {
    id: "AdjustGather",
    nameFa: "میزان جمع‌شدن",
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.5,
  },
];

export function getCurtainColor(colorId: ColorId): CurtainColorOption {
  const option = curtainColors.find((candidate) => candidate.id === colorId);
  if (!option) throw new Error(`Unknown curtain color: ${colorId}`);
  return option;
}

export function getCurtainPattern(patternId: PatternId): CurtainPatternOption {
  const option = curtainPatterns.find((candidate) => candidate.id === patternId);
  if (!option) throw new Error(`Unknown curtain pattern: ${patternId}`);
  return option;
}

export function getCurtainFabric(fabricId: FabricId): CurtainFabricOption {
  const option = curtainFabrics.find((candidate) => candidate.id === fabricId);
  if (!option) throw new Error(`Unknown curtain fabric: ${fabricId}`);
  return option;
}

export function getCurtainControl(controlId: CurtainAdjustmentId): CurtainControlOption {
  const option = curtainControls.find((candidate) => candidate.id === controlId);
  if (!option) throw new Error(`Unknown curtain control: ${controlId}`);
  return option;
}

export function isCompatibleColor(product: CurtainProduct, colorId: ColorId): boolean {
  return product.compatible_color_ids.includes(colorId);
}

export function isCompatiblePattern(product: CurtainProduct, patternId: PatternId): boolean {
  return product.compatible_pattern_ids.includes(patternId);
}

export function isCompatibleFabric(product: CurtainProduct, fabricId: FabricId): boolean {
  return product.compatible_fabric_ids.includes(fabricId);
}

export function isCompatibleVariant(
  product: CurtainProduct,
  variant: { color_id: ColorId; pattern_id: PatternId; fabric_id: FabricId },
): boolean {
  return (
    isCompatibleColor(product, variant.color_id) &&
    isCompatiblePattern(product, variant.pattern_id) &&
    isCompatibleFabric(product, variant.fabric_id)
  );
}
