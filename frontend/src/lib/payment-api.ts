import { ApiError } from "./api-error";
import { apiUrl, useDemoApi } from "./runtime-config";
import { getPaymentConfig, validatePaymentConfig } from "./payment-config";
import { strings } from "../strings";
import type {
  PaymentInitiation,
  PaymentInitiationInput,
  PaymentVerification,
  PaymentVerificationInput,
} from "../types/payment";

export const AQAYE_CREATE_URL = "https://panel.aqayepardakht.ir/api/v2/create";
export const AQAYE_VERIFY_URL = "https://panel.aqayepardakht.ir/api/v2/verify";
export const AQAYE_START_PAY_URL = "https://panel.aqayepardakht.ir/startpay/";
export const AQAYE_START_PAY_SANDBOX_URL =
  "https://panel.aqayepardakht.ir/startpay/sandbox/";

const demoTransactionsStorageKey = "payment-transactions:v1";

interface DemoPaymentRecord {
  transaction_id: string;
  order_id: string;
  invoice_id: string;
  amount_toman: number;
  mode: "sandbox" | "production";
  status: "pending" | "paid" | "failed";
  created_at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isPaymentInitiation(value: unknown): value is PaymentInitiation {
  return (
    isRecord(value) &&
    value.status === "ready" &&
    value.provider === "aqaye_pardakht" &&
    isString(value.transaction_id) &&
    isString(value.redirect_url) &&
    isString(value.invoice_id) &&
    isNumber(value.amount_toman)
  );
}

function isPaymentVerification(value: unknown): value is PaymentVerification {
  return (
    isRecord(value) &&
    (value.status === "paid" || value.status === "failed" || value.status === "already_paid") &&
    isString(value.code) &&
    isString(value.message_fa) &&
    isString(value.transaction_id) &&
    isString(value.invoice_id) &&
    isNumber(value.amount_toman)
  );
}

function delay(milliseconds = 120): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function loadDemoTransactions(): DemoPaymentRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(demoTransactionsStorageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is DemoPaymentRecord => {
      return (
        isRecord(value) &&
        isString(value.transaction_id) &&
        isString(value.order_id) &&
        isString(value.invoice_id) &&
        isNumber(value.amount_toman) &&
        isString(value.created_at)
      );
    });
  } catch {
    return [];
  }
}

function saveDemoTransactions(records: DemoPaymentRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(demoTransactionsStorageKey, JSON.stringify(records));
}

function assertAmount(amountToman: number, min: number, max: number): void {
  if (
    !Number.isInteger(amountToman) ||
    amountToman < min ||
    amountToman > max
  ) {
    throw new ApiError(strings.paymentAmountError, {
      code: "PAYMENT_AMOUNT_INVALID",
      status: 422,
      fields: ["amount_toman"],
    });
  }
}

function demoInitiatePayment(
  input: PaymentInitiationInput,
): PaymentInitiation {
  const config = getPaymentConfig();
  if (!config.enabled) {
    throw new ApiError(strings.paymentDisabled, {
      code: "PAYMENT_DISABLED",
      status: 409,
    });
  }
  const configErrors = validatePaymentConfig(config);
  if (configErrors.length > 0) {
    throw new ApiError(strings.paymentConfigError, {
      code: "PAYMENT_CONFIG_INVALID",
      status: 422,
      fields: configErrors,
    });
  }
  assertAmount(input.amount_toman, config.min_amount_toman, config.max_amount_toman);
  const transactionId = `aq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const records = loadDemoTransactions();
  records.push({
    transaction_id: transactionId,
    order_id: input.order_id,
    invoice_id: input.invoice_id,
    amount_toman: input.amount_toman,
    mode: config.mode,
    status: "pending",
    created_at: new Date().toISOString(),
  });
  saveDemoTransactions(records);
  const params = new URLSearchParams({
    transid: transactionId,
    invoice_id: input.invoice_id,
    amount: String(input.amount_toman),
  });
  return {
    status: "ready",
    provider: "aqaye_pardakht",
    transaction_id: transactionId,
    redirect_url: `/payment/sandbox?${params.toString()}`,
    mode: config.mode,
    invoice_id: input.invoice_id,
    amount_toman: input.amount_toman,
  };
}

function demoVerifyPayment(
  input: PaymentVerificationInput,
): PaymentVerification {
  const record = loadDemoTransactions().find(
    (candidate) => candidate.transaction_id === input.transaction_id,
  );
  if (!record) {
    throw new ApiError(strings.paymentVerificationError, {
      code: "PAYMENT_TRANSACTION_NOT_FOUND",
      status: 404,
    });
  }
  if (record.invoice_id !== input.invoice_id || (input.amount_toman !== undefined && record.amount_toman !== input.amount_toman)) {
    throw new ApiError(strings.paymentVerificationError, {
      code: "PAYMENT_TRANSACTION_MISMATCH",
      status: 409,
    });
  }
  if (record.status === "paid") {
    return {
      status: "already_paid",
      code: "2",
      message_fa: strings.paymentAlreadyVerified,
      transaction_id: record.transaction_id,
      invoice_id: record.invoice_id,
      amount_toman: record.amount_toman,
    };
  }
  const paid = input.status === "1";
  const nextStatus: DemoPaymentRecord["status"] = paid ? "paid" : "failed";
  const records = loadDemoTransactions().map((candidate) =>
    candidate.transaction_id === record.transaction_id
      ? { ...candidate, status: nextStatus }
      : candidate,
  );
  saveDemoTransactions(records);
  return {
    status: paid ? "paid" : "failed",
    code: paid ? "1" : "0",
    message_fa: paid ? strings.paymentSuccess : strings.paymentFailed,
    transaction_id: record.transaction_id,
    invoice_id: record.invoice_id,
    amount_toman: record.amount_toman,
    ...(input.tracking_number === undefined ? {} : { tracking_number: input.tracking_number }),
    ...(input.bank === undefined ? {} : { bank: input.bank }),
    ...(input.cardnumber === undefined ? {} : { cardnumber: input.cardnumber }),
  };
}

async function requestPaymentJson<T>(
  path: string,
  body: unknown,
  validator: (value: unknown) => value is T,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(apiUrl(path), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    ...(signal === undefined ? {} : { signal }),
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = isRecord(payload) && isRecord(payload.detail) ? payload.detail : null;
    throw new ApiError(
      detail && isString(detail.message_fa) ? detail.message_fa : strings.paymentError,
      {
        code: detail && isString(detail.code) ? detail.code : "PAYMENT_REQUEST_FAILED",
        status: response.status,
      },
    );
  }
  if (!validator(payload)) {
    throw new ApiError(strings.paymentError, {
      code: "PAYMENT_INVALID_RESPONSE",
      status: 500,
    });
  }
  return payload;
}

export async function initiatePayment(
  input: PaymentInitiationInput,
  signal?: AbortSignal,
): Promise<PaymentInitiation> {
  if (useDemoApi) return demoInitiatePayment(input);
  const { amount_toman: _demoAmount, ...request } = input;
  return requestPaymentJson(
    "/api/payments/create",
    request,
    isPaymentInitiation,
    signal,
  );
}

export async function verifyPayment(
  input: PaymentVerificationInput,
  signal?: AbortSignal,
): Promise<PaymentVerification> {
  if (useDemoApi) {
    await delay();
    return demoVerifyPayment(input);
  }
  const { amount_toman: _demoAmount, ...request } = input;
  return requestPaymentJson(
    "/api/payments/verify",
    request,
    isPaymentVerification,
    signal,
  );
}
