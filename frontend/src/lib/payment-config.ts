import type {
  PaymentCallbackMethod,
  PaymentGatewayConfig,
  PaymentMode,
} from "../types/payment";

const paymentConfigStorageKey = "payment-config:v1";

export const defaultPaymentConfig: PaymentGatewayConfig = {
  pin: "sandbox",
  callback_url: "/payment/callback",
  callback_method: "GET",
  mode: "sandbox",
  enabled: true,
  description: "پرداخت سفارش پرده‌فروشی مجلل",
  min_amount_toman: 1000,
  max_amount_toman: 400000000,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseMode(value: unknown): PaymentMode {
  return value === "production" ? "production" : "sandbox";
}

function parseCallbackMethod(value: unknown): PaymentCallbackMethod {
  return value === "POST" ? "POST" : "GET";
}

export function getPaymentConfig(): PaymentGatewayConfig {
  if (typeof window === "undefined") return { ...defaultPaymentConfig };
  try {
    const raw = window.localStorage.getItem(paymentConfigStorageKey);
    if (!raw) return { ...defaultPaymentConfig };
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value)) return { ...defaultPaymentConfig };
    return {
      pin: typeof value.pin === "string" ? value.pin : defaultPaymentConfig.pin,
      callback_url:
        typeof value.callback_url === "string"
          ? value.callback_url
          : defaultPaymentConfig.callback_url,
      callback_method: parseCallbackMethod(value.callback_method),
      mode: parseMode(value.mode),
      enabled: typeof value.enabled === "boolean" ? value.enabled : defaultPaymentConfig.enabled,
      description:
        typeof value.description === "string"
          ? value.description
          : defaultPaymentConfig.description,
      min_amount_toman:
        typeof value.min_amount_toman === "number"
          ? value.min_amount_toman
          : defaultPaymentConfig.min_amount_toman,
      max_amount_toman:
        typeof value.max_amount_toman === "number"
          ? value.max_amount_toman
          : defaultPaymentConfig.max_amount_toman,
    };
  } catch {
    return { ...defaultPaymentConfig };
  }
}

export function validatePaymentConfig(config: PaymentGatewayConfig): string[] {
  const errors: string[] = [];
  if (!config.pin.trim()) errors.push("pin");
  if (!config.callback_url.trim()) errors.push("callback_url");
  if (config.min_amount_toman < 1000) errors.push("min_amount_toman");
  if (config.max_amount_toman < config.min_amount_toman) errors.push("max_amount_toman");
  if (config.max_amount_toman > 400000000) errors.push("max_amount_toman");
  return errors;
}

export function savePaymentConfig(config: PaymentGatewayConfig): PaymentGatewayConfig {
  const next = { ...config };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(paymentConfigStorageKey, JSON.stringify(next));
  }
  return next;
}

export function resetPaymentConfig(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(paymentConfigStorageKey);
  }
}
