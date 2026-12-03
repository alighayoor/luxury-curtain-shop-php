import { ApiError } from "./api-error";
import { apiUrl, useDemoApi } from "./runtime-config";
import {
  demoCreateOrder,
  demoGetCatalogOptions,
  demoGetCurtain,
  demoListCurtains,
  demoValidateCart,
} from "./demo-api";
import { strings } from "../strings";
import type {
  CartItemInput,
  CartValidation,
  CatalogOptions,
  CurtainDetail,
  CurtainSummary,
  OrderConfirmation,
  OrderInput,
} from "../types/product";

type Validator<T> = (value: unknown) => value is T;

const requestTimeoutMs = 8000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isCurtainSummary(value: unknown): value is CurtainSummary {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.slug) &&
    isString(value.type) &&
    isString(value.name_fa) &&
    isString(value.short_description_fa) &&
    isNumber(value.base_price_toman) &&
    isString(value.thumbnail_url) &&
    isString(value.model_file) &&
    isNumber(value.stock_quantity) &&
    isRecord(value.default_variant) &&
    isStringArray(value.compatible_color_ids) &&
    isStringArray(value.compatible_pattern_ids) &&
    isStringArray(value.compatible_fabric_ids) &&
    isRecord(value.animation_mapping) &&
    typeof value.active === "boolean"
  );
}

function isCurtainDetail(value: unknown): value is CurtainDetail {
  if (!isCurtainSummary(value)) return false;
  const detail = value as unknown as Record<string, unknown>;
  return (
    isString(detail.long_description_fa) &&
    isString(detail.mechanism_description_fa) &&
    isString(detail.style_description_fa) &&
    isString(detail.seo_title_fa) &&
    isString(detail.seo_description_fa) &&
    isStringArray(detail.adjustments)
  );
}

function isCatalogOptions(value: unknown): value is CatalogOptions {
  return (
    isRecord(value) &&
    Array.isArray(value.colors) &&
    Array.isArray(value.patterns) &&
    Array.isArray(value.fabrics)
  );
}

function isCartValidation(value: unknown): value is CartValidation {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    isNumber(value.subtotal_toman) &&
    isNumber(value.tax_toman) &&
    isNumber(value.total_toman) &&
    value.items.every(
      (item) =>
        isRecord(item) &&
        isString(item.curtain_id) &&
        isString(item.variant_id) &&
        isNumber(item.quantity) &&
        isNumber(item.unit_price_toman) &&
        isNumber(item.line_total_toman) &&
        typeof item.available === "boolean",
    )
  );
}

function normalizeCartValidation(value: CartValidation): CartValidation {
  const items = value.items.map((item) => ({
    ...item,
    original_unit_price_toman:
      item.original_unit_price_toman ?? item.unit_price_toman,
    original_line_total_toman:
      item.original_line_total_toman ?? item.line_total_toman,
    discount_toman: item.discount_toman ?? 0,
    sale_campaign_id: item.sale_campaign_id ?? null,
  }));
  const originalSubtotal =
    value.original_subtotal_toman ??
    items.reduce((total, item) => total + item.original_line_total_toman, 0);
  const subtotal = items.reduce((total, item) => total + item.line_total_toman, 0);
  return {
    ...value,
    items,
    original_subtotal_toman: originalSubtotal,
    discount_toman: value.discount_toman ?? Math.max(0, originalSubtotal - subtotal),
    subtotal_toman: subtotal,
    total_toman: subtotal + value.tax_toman,
  };
}

function isOrderConfirmation(value: unknown): value is OrderConfirmation {
  return (
    isRecord(value) &&
    isString(value.order_id) &&
    isString(value.tracking_code_display) &&
    value.status === "pending" &&
    isNumber(value.subtotal_toman) &&
    isNumber(value.tax_toman) &&
    isNumber(value.total_toman) &&
    isString(value.created_at)
  );
}

async function parseError(response: Response): Promise<ApiError> {
  try {
    const payload: unknown = await response.json();
    if (isRecord(payload) && isRecord(payload.detail)) {
      const detail = payload.detail;
      return new ApiError(
        isString(detail.message_fa) ? detail.message_fa : strings.unexpectedError,
        {
          code: isString(detail.code) ? detail.code : "REQUEST_FAILED",
          status: response.status,
          fields: isStringArray(detail.fields) ? detail.fields : [],
        },
      );
    }
  } catch {
    return new ApiError(strings.unexpectedError, { status: response.status });
  }
  return new ApiError(strings.unexpectedError, { status: response.status });
}

function createTimeoutSignal(
  signal: AbortSignal | undefined,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timeout = window.setTimeout(
    () => controller.abort(new DOMException("Timeout", "TimeoutError")),
    requestTimeoutMs,
  );
  const handleAbort = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", handleAbort, { once: true });
  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timeout);
      signal?.removeEventListener("abort", handleAbort);
    },
  };
}

async function requestJson<T>(
  path: string,
  validator: Validator<T>,
  init: RequestInit = {},
  retries = 0,
): Promise<T> {
  const timeout = createTimeoutSignal(init.signal ?? undefined);
  try {
    const response = await fetch(apiUrl(path), {
      ...init,
      signal: timeout.signal,
      headers: {
        Accept: "application/json",
        ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
        ...init.headers,
      },
    });
    if (!response.ok) throw await parseError(response);
    const payload: unknown = await response.json();
    if (!validator(payload)) {
      throw new ApiError(strings.unexpectedError, { code: "INVALID_RESPONSE" });
    }
    return payload;
  } catch (error) {
    if (
      retries > 0 &&
      init.method === undefined &&
      !(init.signal?.aborted ?? false)
    ) {
      return requestJson(path, validator, init, retries - 1);
    }
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(strings.catalogError, { cause: error });
  } finally {
    timeout.cleanup();
  }
}

export async function listCurtains(signal?: AbortSignal): Promise<CurtainSummary[]> {
  if (useDemoApi) return demoListCurtains(signal);
  return requestJson<CurtainSummary[]>(
    "/api/curtains",
    (value): value is CurtainSummary[] =>
      Array.isArray(value) && value.every(isCurtainSummary),
    { method: "GET", ...(signal === undefined ? {} : { signal }) },
    1,
  );
}

export async function getCurtain(
  id: string,
  signal?: AbortSignal,
): Promise<CurtainDetail> {
  if (useDemoApi) return demoGetCurtain(id, signal);
  return requestJson<CurtainDetail>(
    `/api/curtains/${encodeURIComponent(id)}`,
    isCurtainDetail,
    { method: "GET", ...(signal === undefined ? {} : { signal }) },
    1,
  );
}

export async function getCatalogOptions(
  signal?: AbortSignal,
): Promise<CatalogOptions> {
  if (useDemoApi) return demoGetCatalogOptions(signal);
  return requestJson<CatalogOptions>(
    "/api/catalog/options",
    isCatalogOptions,
    { method: "GET", ...(signal === undefined ? {} : { signal }) },
    1,
  );
}

export async function validateCart(
  items: CartItemInput[],
  signal?: AbortSignal,
): Promise<CartValidation> {
  if (useDemoApi) return demoValidateCart(items, signal);
  const validation = await requestJson<CartValidation>(
    "/api/cart/validate",
    isCartValidation,
    {
      method: "POST",
      body: JSON.stringify({ items }),
      ...(signal === undefined ? {} : { signal }),
    },
  );
  return normalizeCartValidation(validation);
}

export async function createOrder(
  input: OrderInput,
  idempotencyKey: string,
  signal?: AbortSignal,
): Promise<OrderConfirmation> {
  if (useDemoApi) return demoCreateOrder(input, idempotencyKey, signal);
  return requestJson<OrderConfirmation>(
    "/api/orders",
    isOrderConfirmation,
    {
      method: "POST",
      body: JSON.stringify(input),
      headers: { "Idempotency-Key": idempotencyKey },
      ...(signal === undefined ? {} : { signal }),
    },
  );
}

export { ApiError };
