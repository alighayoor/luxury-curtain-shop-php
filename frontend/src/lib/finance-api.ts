import { ApiError } from "./api-error";
import { apiUrl, useDemoApi } from "./runtime-config";
import {
  createInstallmentPlan,
  getFinanceSnapshot,
  getFinanceState,
  parseFinanceState,
  recordFinancePayment,
  recordReminderLog,
  saveFinanceReminderConfig as saveLocalFinanceReminderConfig,
} from "./finance-storage";
import { strings } from "../strings";
import type {
  FinancePayment,
  FinancePaymentInput,
  FinanceReminderConfig,
  FinanceReminderInput,
  FinanceState,
  InstallmentPlan,
  InstallmentPlanInput,
} from "../types/finance";


function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function adminHeaders(): Headers {
  const headers = new Headers({ Accept: "application/json" });
  const token = import.meta.env.VITE_ADMIN_API_TOKEN;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

async function requestJson<T>(
  path: string,
  init: RequestInit,
  validator: (value: unknown) => value is T,
): Promise<T> {
  const headers = adminHeaders();
  if (init.body) headers.set("Content-Type", "application/json");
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
            : "FINANCE_REQUEST_FAILED",
        status: response.status,
      },
    );
  }
  if (!validator(payload)) {
    throw new ApiError(strings.adminConfigInvalid, {
      code: "FINANCE_INVALID_RESPONSE",
      status: 500,
    });
  }
  return payload;
}

function isFinanceState(value: unknown): value is FinanceState {
  return (
    isRecord(value) &&
    Array.isArray(value.payments) &&
    Array.isArray(value.installment_plans) &&
    isRecord(value.reminder_config) &&
    Array.isArray(value.reminder_logs)
  );
}

function isInstallmentPlan(value: unknown): value is InstallmentPlan {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    Array.isArray(value.installments)
  );
}

function isFinancePayment(value: unknown): value is FinancePayment {
  return isRecord(value) && typeof value.id === "string" && typeof value.amount_toman === "number";
}

function isReminderConfig(value: unknown): value is FinanceReminderConfig {
  return (
    isRecord(value) &&
    typeof value.body_id === "number" &&
    typeof value.template_text === "string"
  );
}

export async function loadFinanceState(): Promise<FinanceState> {
  if (useDemoApi) return getFinanceSnapshot();
  const state = await requestJson(
    "/api/admin/finance",
    { method: "GET" },
    isFinanceState,
  );
  const parsed = parseFinanceState(state);
  const local = getFinanceSnapshot();
  const localPurchaseIds = new Set(
    parsed.payments.map((payment) => payment.purchase_id),
  );
  return {
    ...parsed,
    payments: [
      ...parsed.payments,
      ...local.payments.filter(
        (payment) =>
          payment.purchase_id &&
          !localPurchaseIds.has(payment.purchase_id),
      ),
    ],
  };
}

export async function createFinancePlan(
  input: InstallmentPlanInput,
): Promise<InstallmentPlan> {
  if (useDemoApi) {
    return createInstallmentPlan(input);
  }
  return requestJson(
    "/api/admin/finance/plans",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    isInstallmentPlan,
  );
}

export async function createFinancePayment(
  input: FinancePaymentInput,
): Promise<FinancePayment> {
  if (useDemoApi) {
    return recordFinancePayment(input);
  }
  return requestJson(
    "/api/admin/finance/payments",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    isFinancePayment,
  );
}

export async function saveFinanceReminderConfig(
  config: FinanceReminderConfig,
): Promise<FinanceReminderConfig> {
  if (useDemoApi) {
    return saveLocalFinanceReminderConfig(config);
  }
  return requestJson(
    "/api/admin/finance/reminder-config",
    {
      method: "PUT",
      body: JSON.stringify(config),
    },
    isReminderConfig,
  );
}

export async function sendFinanceReminder(
  installmentId: string,
  input: FinanceReminderInput,
): Promise<{ message_id: string; sent_at: string }> {
  if (useDemoApi) {
    const config = getFinanceState().reminder_config;
    if (!config.enabled || config.body_id <= 0) {
      throw new ApiError(
        "برای ارسال یادآوری، الگوی پیامک را فعال و bodyId را وارد کنید.",
        { code: "FINANCE_REMINDER_NOT_CONFIGURED", status: 409 },
      );
    }
    const messageId = `demo_${Date.now()}`;
    const log = recordReminderLog(installmentId, input.phone, messageId, "demo");
    return { message_id: log.message_id, sent_at: log.sent_at };
  }
  const result = await requestJson(
    `/api/admin/finance/installments/${encodeURIComponent(installmentId)}/reminders`,
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    (value): value is { message_id: string; sent_at: string } =>
      isRecord(value) &&
      typeof value.message_id === "string" &&
      typeof value.sent_at === "string",
  );
  recordReminderLog(installmentId, input.phone, result.message_id, "sent");
  return result;
}
