import { create } from "zustand";
import type {
  ColorId,
  CurtainAdjustmentId,
  FabricId,
  PatternId,
} from "../types/curtain";

export interface CustomizationStateValue {
  colorId: ColorId;
  patternId: PatternId;
  fabricId: FabricId;
  quantity: number;
  isOpen: boolean;
  adjustments: Record<CurtainAdjustmentId, number>;
}

interface CustomizationState {
  values: Record<string, CustomizationStateValue>;
  setValue: <K extends keyof CustomizationStateValue>(
    curtainId: string,
    key: K,
    value: CustomizationStateValue[K],
  ) => void;
  setAdjustment: (
    curtainId: string,
    controlId: CurtainAdjustmentId,
    value: number,
  ) => void;
  reset: (curtainId: string, value: CustomizationStateValue) => void;
}

export const useCustomizationStore = create<CustomizationState>()((set) => ({
  values: {},
  setValue: (curtainId, key, value) =>
    set((state) => {
      const current = state.values[curtainId];
      if (!current) return state;
      return {
        values: {
          ...state.values,
          [curtainId]: { ...current, [key]: value },
        },
      };
    }),
  setAdjustment: (curtainId, controlId, value) =>
    set((state) => {
      const current = state.values[curtainId];
      if (!current) return state;
      return {
        values: {
          ...state.values,
          [curtainId]: {
            ...current,
            adjustments: { ...current.adjustments, [controlId]: value },
          },
        },
      };
    }),
  reset: (curtainId, value) =>
    set((state) => ({
      values: { ...state.values, [curtainId]: value },
    })),
}));
