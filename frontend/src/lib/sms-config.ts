import { ApiError } from "./api-error";
import { apiUrl, useDemoApi } from "./runtime-config";
import { strings } from "../strings";
import type { SmsGatewayConfig, SmsVariableSeparator } from "../types/sms";

const smsConfigStorageKey = "sms-config:v1";

export const defaultSmsConfig: SmsGatewayConfig = {
  enabled: true,
  username: "",
  api_key: "",
  body_id: 0,
  template_title: "کد تأیید ثبت‌نام",
  template_text: "کاربر گرامی، کد تأیید ثبت‌نام شما {0} است.",
  otp_length: 6,
  otp_ttl_seconds: 180,
  resend_cooldown_seconds: 60,
  max_attempts: 5,
  variable_separator: ";",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseSeparator(value: unknown): SmsVariableSeparator {
  return value === "," ? "," : ";";
}

function parseConfig(value: unknown): SmsGatewayConfig {
  if (!isRecord(value)) return { ...defaultSmsConfig };
  return {
    enabled: typeof value.enabled === "boolean" ? value.enabled : defaultSmsConfig.enabled,
    username: typeof value.username === "string" ? value.username : defaultSmsConfig.username,
    api_key: typeof value.api_key === "string" ? value.api_key : defaultSmsConfig.api_key,
    body_id: typeof value.body_id === "number" && Number.isInteger(value.body_id) ? value.body_id : defaultSmsConfig.body_id,
    template_title: typeof value.template_title === "string" ? value.template_title : defaultSmsConfig.template_title,
    template_text: typeof value.template_text === "string" ? value.template_text : defaultSmsConfig.template_text,
    otp_length: typeof value.otp_length === "number" ? value.otp_length : defaultSmsConfig.otp_length,
    otp_ttl_seconds: typeof value.otp_ttl_seconds === "number" ? value.otp_ttl_seconds : defaultSmsConfig.otp_ttl_seconds,
    resend_cooldown_seconds:
      typeof value.resend_cooldown_seconds === "number"
        ? value.resend_cooldown_seconds
        : defaultSmsConfig.resend_cooldown_seconds,
    max_attempts: typeof value.max_attempts === "number" ? value.max_attempts : defaultSmsConfig.max_attempts,
    variable_separator: parseSeparator(value.variable_separator),
    username_configured:
      typeof value.username_configured === "boolean"
        ? value.username_configured
        : Boolean(typeof value.username === "string" && value.username),
    api_key_configured:
      typeof value.api_key_configured === "boolean"
        ? value.api_key_configured
        : Boolean(typeof value.api_key === "string" && value.api_key),
  };
}

function getAdminAuthorization(): string | null {
  const token = import.meta.env.VITE_ADMIN_API_TOKEN;
  return token ? `Bearer ${token}` : null;
}

async function requestJson<T>(path: string, init: RequestInit, validator: (value: unknown) => value is T): Promise<T> {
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
      detail && typeof detail.message_fa === "string" ? detail.message_fa : strings.adminConfigInvalid,
      {
        code: detail && typeof detail.code === "string" ? detail.code : "SMS_CONFIG_REQUEST_FAILED",
        status: response.status,
      },
    );
  }
  if (!validator(payload)) {
    throw new ApiError(strings.adminConfigInvalid, { code: "SMS_CONFIG_INVALID_RESPONSE", status: 500 });
  }
  return payload;
}

function isSmsConfig(value: unknown): value is SmsGatewayConfig {
  return isRecord(value) && typeof value.body_id === "number" && typeof value.template_text === "string";
}

export function getSmsConfig(): SmsGatewayConfig {
  if (typeof window === "undefined") return { ...defaultSmsConfig };
  try {
    const raw = window.localStorage.getItem(smsConfigStorageKey);
    return raw ? parseConfig(JSON.parse(raw)) : { ...defaultSmsConfig };
  } catch {
    return { ...defaultSmsConfig };
  }
}

export async function loadSmsConfig(): Promise<SmsGatewayConfig> {
  if (useDemoApi) return getSmsConfig();
  const response = await requestJson(
    "/api/admin/sms/config",
    { method: "GET" },
    isSmsConfig,
  );
  return parseConfig(response);
}

export function validateSmsConfig(config: SmsGatewayConfig): string[] {
  const errors: string[] = [];
  if (!config.template_title.trim()) errors.push("template_title");
  if (!config.template_text.includes("{0}")) errors.push("template_text");
  if (config.otp_length < 4 || config.otp_length > 10) errors.push("otp_length");
  if (config.otp_ttl_seconds < 30 || config.otp_ttl_seconds > 900) errors.push("otp_ttl_seconds");
  if (config.resend_cooldown_seconds < 10 || config.resend_cooldown_seconds > 900) {
    errors.push("resend_cooldown_seconds");
  }
  if (config.max_attempts < 1 || config.max_attempts > 20) errors.push("max_attempts");
  if (config.enabled) {
    if (!config.username.trim() && !config.username_configured) errors.push("username");
    if (!config.api_key.trim() && !config.api_key_configured) errors.push("api_key");
    if (!Number.isInteger(config.body_id) || config.body_id <= 0) errors.push("body_id");
  }
  return errors;
}

export async function saveSmsConfig(
  config: SmsGatewayConfig,
  options: { clearCredentials?: boolean } = {},
): Promise<SmsGatewayConfig> {
  const errors = validateSmsConfig(config);
  if (errors.length > 0) {
    throw new ApiError(strings.adminConfigInvalid, {
      code: "SMS_CONFIG_INVALID",
      status: 422,
      fields: errors,
    });
  }
  if (useDemoApi) {
    const next = { ...config, username_configured: Boolean(config.username), api_key_configured: Boolean(config.api_key) };
    window.localStorage.setItem(smsConfigStorageKey, JSON.stringify(next));
    return next;
  }
  return requestJson(
    "/api/admin/sms/config",
    {
      method: "PUT",
      body: JSON.stringify({
        ...config,
        username: config.username || null,
        api_key: config.api_key || null,
        clear_credentials: Boolean(options.clearCredentials),
      }),
    },
    isSmsConfig,
  ).then(parseConfig);
}

export function resetSmsConfig(): void {
  if (typeof window !== "undefined") window.localStorage.removeItem(smsConfigStorageKey);
}
