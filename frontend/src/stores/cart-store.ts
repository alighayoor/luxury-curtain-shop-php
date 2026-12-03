import { create } from "zustand";
import type { CartItemInput, StoredCartItem } from "../types/product";

const cartStorageKey = "cart:v1";
const maxQuantity = 10;

interface PersistedCart {
  version: 1;
  items: StoredCartItem[];
}

function isStoredItem(value: unknown): value is StoredCartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<StoredCartItem>;
  return (
    typeof item.curtain_id === "string" &&
    typeof item.color_id === "string" &&
    typeof item.pattern_id === "string" &&
    typeof item.fabric_id === "string" &&
    typeof item.quantity === "number" &&
    Number.isInteger(item.quantity) &&
    item.quantity >= 1 &&
    item.quantity <= maxQuantity
  );
}

function loadItems(): StoredCartItem[] {
  try {
    const raw = window.localStorage.getItem(cartStorageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(isStoredItem).map((item) => ({ ...item }));
    }
    if (
      parsed &&
      typeof parsed === "object" &&
      (parsed as Partial<PersistedCart>).version === 1 &&
      Array.isArray((parsed as Partial<PersistedCart>).items)
    ) {
      return (parsed as PersistedCart).items.filter(isStoredItem).map((item) => ({ ...item }));
    }
    return [];
  } catch {
    return [];
  }
}

function persistItems(items: StoredCartItem[]): void {
  try {
    const payload: PersistedCart = { version: 1, items };
    window.localStorage.setItem(cartStorageKey, JSON.stringify(payload));
  } catch {
    return;
  }
}

function sameVariant(
  left: Pick<StoredCartItem, "curtain_id" | "color_id" | "pattern_id" | "fabric_id">,
  right: Pick<StoredCartItem, "curtain_id" | "color_id" | "pattern_id" | "fabric_id">,
): boolean {
  return (
    left.curtain_id === right.curtain_id &&
    left.color_id === right.color_id &&
    left.pattern_id === right.pattern_id &&
    left.fabric_id === right.fabric_id
  );
}

export interface CartState {
  items: StoredCartItem[];
  addItem: (item: CartItemInput) => void;
  updateQuantity: (
    variant: Pick<StoredCartItem, "curtain_id" | "color_id" | "pattern_id" | "fabric_id">,
    quantity: number,
  ) => void;
  removeItem: (
    variant: Pick<StoredCartItem, "curtain_id" | "color_id" | "pattern_id" | "fabric_id">,
  ) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()((set) => ({
  items: loadItems(),
  addItem: (item) =>
    set((state) => {
      const quantity = Math.min(maxQuantity, Math.max(1, item.quantity));
      const existing = state.items.find((candidate) => sameVariant(candidate, item));
      const items = existing
        ? state.items.map((candidate) =>
            sameVariant(candidate, item)
              ? {
                  ...candidate,
                  quantity: Math.min(maxQuantity, candidate.quantity + quantity),
                }
              : candidate,
          )
        : [
            ...state.items,
            {
              curtain_id: item.curtain_id,
              color_id: item.color_id,
              pattern_id: item.pattern_id,
              fabric_id: item.fabric_id,
              quantity,
            },
          ];
      persistItems(items);
      return { items };
    }),
  updateQuantity: (variant, quantity) =>
    set((state) => {
      const normalized = Math.min(maxQuantity, Math.max(1, Math.round(quantity)));
      const items = state.items.map((candidate) =>
        sameVariant(candidate, variant)
          ? { ...candidate, quantity: normalized }
          : candidate,
      );
      persistItems(items);
      return { items };
    }),
  removeItem: (variant) =>
    set((state) => {
      const items = state.items.filter((candidate) => !sameVariant(candidate, variant));
      persistItems(items);
      return { items };
    }),
  clear: () => {
    persistItems([]);
    set({ items: [] });
  },
}));

export function resetCartStorage(): void {
  try {
    window.localStorage.removeItem(cartStorageKey);
  } catch {
    return;
  }
}
