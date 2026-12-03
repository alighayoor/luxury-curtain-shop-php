import { ApiError } from "./api-error";
import { apiUrl, useDemoApi } from "./runtime-config";
import {
  hasUnsafeEnamadMarkup,
  isPaymentVerificationUrl,
  isTrustedEnamadUrl,
  parseEnamadBadge,
} from "./enamad-badge";
import { strings } from "../strings";
import type { TrustBadgeConfig } from "../types/trust";

const trustConfigStorageKey = "trust-config:v1";

export const defaultTrustConfig: TrustBadgeConfig = {
  enamad_enabled: false,
  enamad_link: "",
  enamad_code: "",
  payment_badge_enabled: false,
  payment_verification_url: "",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseTrustConfig(value: unknown): TrustBadgeConfig {
  if (!isRecord(value)) return { ...defaultTrustConfig };
  return {
    enamad_enabled:
      typeof value.enamad_enabled === "boolean"
        ? value.enamad_enabled
        : defaultTrustConfig.enamad_enabled,
    enamad_link:
      typeof value.enamad_link === "string"
        ? value.enamad_link
        : defaultTrustConfig.enamad_link,
    enamad_code:
      typeof value.enamad_code === "string"
        ? value.enamad_code
        : defaultTrustConfig.enamad_code,
    payment_badge_enabled:
      typeof value.payment_badge_enabled === "boolean"
        ? value.payment_badge_enabled
        : defaultTrustConfig.payment_badge_enabled,
    payment_verification_url:
      typeof value.payment_verification_url === "string"
        ? value.payment_verification_url
        : defaultTrustConfig.payment_verification_url,
  };
}

function getAdminAuthorization(): string | null {
  const token = import.meta.env.VITE_ADMIN_API_TOKEN;
  return token ? `Bearer ${token}` : null;
}

function isTrustConfigResponse(value: unknown): value is TrustBadgeConfig {
  return (
    isRecord(value) &&
    typeof value.enamad_enabled === "boolean" &&
    typeof value.enamad_link === "string" &&
    typeof value.enamad_code === "string" &&
    typeof value.payment_badge_enabled === "boolean" &&
    typeof value.payment_verification_url === "string"
  );
}

async function requestJson<T>(
  path: string,
  init: RequestInit,
  validator: (value: unknown) => value is T,
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  const authorization = getAdminAuthorization();
  if (authorization) headers.set("Authorization", authorization);
  const response = await fetch(apiUrl(path), { ...init, headers });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = isRecord(payload) && isRecord(payload.detail) ? payload.detail : null;
    throw new ApiError(
      detail && typeof detail.message_fa === "string"
        ? detail.message_fa
        : strings.adminConfigInvalid,
      {
        code:
          detail && typeof detail.code === "string"
            ? detail.code
            : "TRUST_CONFIG_REQUEST_FAILED",
        status: response.status,
      },
    );
  }
  if (!validator(payload)) {
    throw new ApiError(strings.adminConfigInvalid, {
      code: "TRUST_CONFIG_INVALID_RESPONSE",
      status: 500,
    });
  }
  return payload;
}

export function getTrustConfig(): TrustBadgeConfig {
  if (typeof window === "undefined") return { ...defaultTrustConfig };
  try {
    const raw = window.localStorage.getItem(trustConfigStorageKey);
    return raw ? parseTrustConfig(JSON.parse(raw)) : { ...defaultTrustConfig };
  } catch {
    return { ...defaultTrustConfig };
  }
}

export async function loadTrustConfig(): Promise<TrustBadgeConfig> {
  if (useDemoApi) return getTrustConfig();
  const response = await requestJson(
    "/api/trust/config",
    { method: "GET" },
    isTrustConfigResponse,
  );
  return parseTrustConfig(response);
}

export function validateTrustConfig(config: TrustBadgeConfig): string[] {
  const errors: string[] = [];
  if (config.enamad_enabled) {
    if (!isTrustedEnamadUrl(config.enamad_link)) errors.push("enamad_link");
    if (!parseEnamadBadge(config.enamad_code, config.enamad_link)) {
      errors.push("enamad_code");
    }
  }
  if (
    config.payment_badge_enabled &&
    !isPaymentVerificationUrl(config.payment_verification_url)
  ) {
    errors.push("payment_verification_url");
  }
  return errors;
}

export async function saveTrustConfig(
  config: TrustBadgeConfig,
): Promise<TrustBadgeConfig> {
  const errors = validateTrustConfig(config);
  if (errors.length > 0) {
    throw new ApiError(strings.adminConfigInvalid, {
      code: "TRUST_CONFIG_INVALID",
      status: 422,
      fields: errors,
    });
  }
  if (config.enamad_enabled && hasUnsafeEnamadMarkup(config.enamad_code)) {
    throw new ApiError(strings.adminConfigInvalid, {
      code: "ENAMAD_CODE_UNSAFE",
      status: 422,
      fields: ["enamad_code"],
    });
  }
  if (useDemoApi) {
    const next = parseTrustConfig(config);
    window.localStorage.setItem(trustConfigStorageKey, JSON.stringify(next));
    return next;
  }
  return requestJson(
    "/api/admin/trust/config",
    {
      method: "PUT",
      body: JSON.stringify(config),
    },
    isTrustConfigResponse,
  ).then(parseTrustConfig);
}

export function resetTrustConfig(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(trustConfigStorageKey);
  }
}
