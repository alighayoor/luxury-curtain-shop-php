import type { OrderConfirmation } from "../types/product";

const orderStorageKey = "last-order:v1";

export function saveLastOrder(order: OrderConfirmation): void {
  try {
    window.sessionStorage.setItem(orderStorageKey, JSON.stringify(order));
  } catch {
    return;
  }
}

export function loadLastOrder(): OrderConfirmation | null {
  try {
    const raw = window.sessionStorage.getItem(orderStorageKey);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const order = value as Partial<OrderConfirmation>;
    if (
      typeof order.order_id !== "string" ||
      typeof order.tracking_code_display !== "string" ||
      typeof order.total_toman !== "number" ||
      typeof order.created_at !== "string"
    ) {
      return null;
    }
    return order as OrderConfirmation;
  } catch {
    return null;
  }
}
