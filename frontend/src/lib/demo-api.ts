import {
  demoCatalogOptions,
  demoCurtainDetails,
  demoCurtainSummaries,
} from "../data/demo-catalog";
import { ApiError } from "./api-error";
import { getSaleCampaignPrice } from "./campaign-storage";
import { normalizePersianDigits, validateCheckout } from "./validation";
import { strings } from "../strings";
import type {
  CartItemInput,
  CartValidation,
  CatalogOptions,
  CurtainDetail,
  CurtainSummary,
  CustomerInput,
  OrderConfirmation,
  OrderInput,
  ValidatedCartLine,
} from "../types/product";

const demoOrdersStorageKey = "demo-orders:v1";

interface DemoOrderRecord {
  idempotency_key: string;
  request_hash: string;
  order: OrderConfirmation;
}

function delay(milliseconds = 120): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function stableItems(items: CartItemInput[]): CartItemInput[] {
  return [...items]
    .map((item) => ({ ...item }))
    .sort((left, right) =>
      `${left.curtain_id}:${left.color_id}:${left.pattern_id}:${left.fabric_id}`.localeCompare(
        `${right.curtain_id}:${right.color_id}:${right.pattern_id}:${right.fabric_id}`,
      ),
    );
}

function requestHash(input: OrderInput): string {
  return JSON.stringify({
    items: stableItems(input.items),
    customer: input.customer,
  });
}

function loadOrders(): DemoOrderRecord[] {
  try {
    const raw = window.localStorage.getItem(demoOrdersStorageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((record): record is DemoOrderRecord => {
      if (!record || typeof record !== "object") return false;
      const candidate = record as Partial<DemoOrderRecord>;
      return (
        typeof candidate.idempotency_key === "string" &&
        typeof candidate.request_hash === "string" &&
        Boolean(candidate.order)
      );
    });
  } catch {
    return [];
  }
}

function saveOrder(record: DemoOrderRecord): void {
  try {
    const orders = loadOrders().filter(
      (candidate) => candidate.idempotency_key !== record.idempotency_key,
    );
    orders.push(record);
    window.localStorage.setItem(demoOrdersStorageKey, JSON.stringify(orders));
  } catch {
    return;
  }
}

function findOptionPrice(options: CatalogOptions, kind: keyof CatalogOptions, id: string): number {
  const option = options[kind].find((candidate) => candidate.id === id);
  return option?.modifier_toman ?? 0;
}

function assertItem(item: CartItemInput, index: number): void {
  const product = demoCurtainDetails[item.curtain_id];
  if (!product || !product.active) {
    throw new ApiError(strings.productNotFound, {
      code: "PRODUCT_NOT_FOUND",
      status: 404,
      fields: [`items.${index}.curtain_id`],
    });
  }
  if (
    !product.compatible_color_ids.includes(item.color_id) ||
    !product.compatible_pattern_ids.includes(item.pattern_id) ||
    !product.compatible_fabric_ids.includes(item.fabric_id)
  ) {
    throw new ApiError(strings.invalidCombination, {
      code: "INVALID_COMBINATION",
      status: 422,
      fields: [`items.${index}`],
    });
  }
  if (
    !Number.isInteger(item.quantity) ||
    item.quantity < 1 ||
    item.quantity > 10
  ) {
    throw new ApiError(strings.invalidCombination, {
      code: "INVALID_QUANTITY",
      status: 422,
      fields: [`items.${index}.quantity`],
    });
  }
}

function validateItems(items: CartItemInput[]): CartValidation {
  if (items.length === 0) {
    throw new ApiError(strings.validationItems, {
      code: "EMPTY_CART",
      status: 422,
      fields: ["items"],
    });
  }
  items.forEach(assertItem);
  const seen = new Set<string>();
  const lines: ValidatedCartLine[] = items.map((item) => {
    const key = `${item.curtain_id}:${item.color_id}:${item.pattern_id}:${item.fabric_id}`;
    if (seen.has(key)) {
      throw new ApiError(strings.invalidCombination, {
        code: "DUPLICATE_ITEM",
        status: 422,
        fields: ["items"],
      });
    }
    seen.add(key);
    const product = demoCurtainDetails[item.curtain_id];
    if (!product) throw new ApiError(strings.productNotFound, { status: 404 });
    const originalUnitPrice =
      product.base_price_toman +
      findOptionPrice(demoCatalogOptions, "colors", item.color_id) +
      findOptionPrice(demoCatalogOptions, "patterns", item.pattern_id) +
      findOptionPrice(demoCatalogOptions, "fabrics", item.fabric_id);
    const sale = getSaleCampaignPrice(originalUnitPrice, item.curtain_id);
    const available = item.quantity <= product.stock_quantity;
    return {
      curtain_id: item.curtain_id,
      variant_id: `variant_${item.curtain_id}_${item.color_id}_${item.pattern_id}_${item.fabric_id}`,
      color_id: item.color_id,
      pattern_id: item.pattern_id,
      fabric_id: item.fabric_id,
      quantity: item.quantity,
      original_unit_price_toman: originalUnitPrice,
      unit_price_toman: sale.discounted_price_toman,
      original_line_total_toman: originalUnitPrice * item.quantity,
      line_total_toman: sale.discounted_price_toman * item.quantity,
      discount_toman: sale.discount_amount_toman * item.quantity,
      sale_campaign_id: sale.campaign?.id ?? null,
      available,
      stock_quantity: product.stock_quantity,
    };
  });
  const originalSubtotal = lines.reduce(
    (total, line) => total + line.original_line_total_toman,
    0,
  );
  const subtotal = lines.reduce((total, line) => total + line.line_total_toman, 0);
  return {
    items: lines,
    original_subtotal_toman: originalSubtotal,
    discount_toman: originalSubtotal - subtotal,
    subtotal_toman: subtotal,
    tax_toman: 0,
    total_toman: subtotal,
  };
}

function createTrackingCode(): string {
  const formatted = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const dateDigits = normalizePersianDigits(formatted).replace(/\D/g, "");
  const random = Math.floor(100000 + Math.random() * 900000);
  return `${dateDigits}-${random}`;
}

export async function demoListCurtains(signal?: AbortSignal): Promise<CurtainSummary[]> {
  await delay();
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  return demoCurtainSummaries.map((product) => ({ ...product }));
}

export async function demoGetCurtain(
  id: string,
  signal?: AbortSignal,
): Promise<CurtainDetail> {
  await delay();
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const product = demoCurtainDetails[id];
  if (!product) {
    throw new ApiError(strings.productNotFound, {
      code: "PRODUCT_NOT_FOUND",
      status: 404,
    });
  }
  return { ...product };
}

export async function demoGetCatalogOptions(
  signal?: AbortSignal,
): Promise<CatalogOptions> {
  await delay(80);
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  return structuredClone(demoCatalogOptions);
}

export async function demoValidateCart(
  items: CartItemInput[],
  signal?: AbortSignal,
): Promise<CartValidation> {
  await delay();
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  return validateItems(items);
}

export async function demoCreateOrder(
  input: OrderInput,
  idempotencyKey: string,
  signal?: AbortSignal,
): Promise<OrderConfirmation> {
  await delay(220);
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const validationErrors = validateCheckout(input.customer, input.items);
  if (Object.keys(validationErrors).length > 0) {
    throw new ApiError(strings.invalidCombination, {
      code: "VALIDATION_ERROR",
      status: 422,
      fields: Object.keys(validationErrors),
    });
  }
  const validation = validateItems(input.items);
  if (validation.items.some((line) => !line.available)) {
    throw new ApiError(strings.outOfStock, {
      code: "INSUFFICIENT_STOCK",
      status: 409,
    });
  }
  const existing = loadOrders().find(
    (record) => record.idempotency_key === idempotencyKey,
  );
  const hash = requestHash(input);
  if (existing) {
    if (existing.request_hash !== hash) {
      throw new ApiError(strings.invalidCombination, {
        code: "IDEMPOTENCY_CONFLICT",
        status: 409,
      });
    }
    return { ...existing.order };
  }
  const order: OrderConfirmation = {
    order_id: `ord_${Date.now()}`,
    tracking_code_display: createTrackingCode(),
    status: "pending",
    subtotal_toman: validation.subtotal_toman,
    tax_toman: validation.tax_toman,
    total_toman: validation.total_toman,
    created_at: new Date().toISOString(),
  };
  saveOrder({ idempotency_key: idempotencyKey, request_hash: hash, order });
  return order;
}
