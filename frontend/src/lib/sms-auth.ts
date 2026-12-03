import { ApiError } from "./api-error";
import { apiUrl, useDemoApi } from "./runtime-config";
import { normalizePersianDigits, isValidIranianPhone } from "./validation";
import { strings } from "../strings";
import type {
  SmsOtpConsumeResult,
  SmsOtpPurpose,
  SmsOtpRequestResult,
  SmsOtpVerifyResult,
} from "../types/sms";

const challengeStorageKey = "demo-sms-otp:v1";
const verificationStorageKey = "demo-sms-verification:v1";

interface DemoChallenge {
  phone: string;
  purpose: SmsOtpPurpose;
  code: string;
  expires_at: number;
  sent_at: number;
}

interface DemoVerification {
  token: string;
  phone: string;
  purpose: SmsOtpPurpose;
  expires_at: number;
}

function storage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizePhone(value: string): string {
  return normalizePersianDigits(value).replace(/[\s-]/g, "");
}

function assertPhone(value: string): string {
  const phone = normalizePhone(value);
  if (!isValidIranianPhone(phone)) {
    throw new ApiError(strings.validationPhone, { code: "OTP_PHONE_INVALID", status: 422 });
  }
  return phone;
}

function readDemoChallenge(): DemoChallenge | null {
  try {
    const value: unknown = JSON.parse(storage()?.getItem(challengeStorageKey) ?? "null");
    return isRecord(value) &&
      typeof value.phone === "string" &&
      typeof value.code === "string" &&
      typeof value.expires_at === "number"
      ? (value as unknown as DemoChallenge)
      : null;
  } catch {
    return null;
  }
}

function writeDemoChallenge(challenge: DemoChallenge | null): void {
  if (challenge) storage()?.setItem(challengeStorageKey, JSON.stringify(challenge));
  else storage()?.removeItem(challengeStorageKey);
}

function readDemoVerification(token: string): DemoVerification | null {
  try {
    const value: unknown = JSON.parse(storage()?.getItem(verificationStorageKey) ?? "null");
    return isRecord(value) &&
      value.token === token &&
      typeof value.phone === "string" &&
      typeof value.expires_at === "number"
      ? (value as unknown as DemoVerification)
      : null;
  } catch {
    return null;
  }
}

function writeDemoVerification(verification: DemoVerification | null): void {
  if (verification) storage()?.setItem(verificationStorageKey, JSON.stringify(verification));
  else storage()?.removeItem(verificationStorageKey);
}

function validateRequestResult(value: unknown): value is SmsOtpRequestResult {
  return (
    isRecord(value) &&
    value.status === "sent" &&
    value.provider === "melipayamak" &&
    typeof value.expires_in_seconds === "number" &&
    typeof value.resend_after_seconds === "number"
  );
}

function validateVerifyResult(value: unknown): value is SmsOtpVerifyResult {
  return (
    isRecord(value) &&
    value.status === "verified" &&
    typeof value.phone === "string" &&
    typeof value.verification_token === "string" &&
    typeof value.expires_in_seconds === "number"
  );
}

async function requestJson<T>(
  path: string,
  body: unknown,
  validator: (value: unknown) => value is T,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(apiUrl(path), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    ...(signal === undefined ? {} : { signal }),
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = isRecord(payload) && isRecord(payload.detail) ? payload.detail : null;
    throw new ApiError(
      detail && typeof detail.message_fa === "string" ? detail.message_fa : strings.unexpectedError,
      {
        code: detail && typeof detail.code === "string" ? detail.code : "OTP_REQUEST_FAILED",
        status: response.status,
      },
    );
  }
  if (!validator(payload)) {
    throw new ApiError(strings.unexpectedError, { code: "OTP_INVALID_RESPONSE", status: 500 });
  }
  return payload;
}

export async function requestSmsOtp(
  phone: string,
  purpose: SmsOtpPurpose = "registration",
  signal?: AbortSignal,
): Promise<SmsOtpRequestResult> {
  const normalizedPhone = assertPhone(phone);
  if (useDemoApi) {
    const now = Date.now();
    const current = readDemoChallenge();
    if (current && current.phone === normalizedPhone && current.purpose === purpose && now - current.sent_at < 60_000) {
      throw new ApiError("برای ارسال دوباره کد کمی صبر کنید.", {
        code: "OTP_RESEND_COOLDOWN",
        status: 429,
      });
    }
    const code = String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0");
    writeDemoChallenge({
      phone: normalizedPhone,
      purpose,
      code,
      expires_at: now + 180_000,
      sent_at: now,
    });
    return {
      status: "sent",
      provider: "melipayamak",
      expires_in_seconds: 180,
      resend_after_seconds: 60,
      demo_code: code,
    };
  }
  return requestJson(
    "/api/auth/otp/request",
    { phone: normalizedPhone, purpose },
    validateRequestResult,
    signal,
  );
}

export async function verifySmsOtp(
  phone: string,
  code: string,
  purpose: SmsOtpPurpose = "registration",
): Promise<SmsOtpVerifyResult> {
  const normalizedPhone = assertPhone(phone);
  const normalizedCode = normalizePersianDigits(code).replace(/\s/g, "");
  if (useDemoApi) {
    const challenge = readDemoChallenge();
    if (!challenge || challenge.phone !== normalizedPhone || challenge.purpose !== purpose || Date.now() > challenge.expires_at) {
      writeDemoChallenge(null);
      throw new ApiError("کد تأیید منقضی شده است. کد جدید درخواست کنید.", { code: "OTP_EXPIRED", status: 404 });
    }
    if (challenge.code !== normalizedCode) {
      throw new ApiError("کد تأیید درست نیست.", { code: "OTP_CODE_MISMATCH", status: 401 });
    }
    writeDemoChallenge(null);
    const token = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    writeDemoVerification({
      token,
      phone: normalizedPhone,
      purpose,
      expires_at: Date.now() + 600_000,
    });
    return { status: "verified", phone: normalizedPhone, verification_token: token, expires_in_seconds: 600 };
  }
  return requestJson(
    "/api/auth/otp/verify",
    { phone: normalizedPhone, code: normalizedCode, purpose },
    validateVerifyResult,
  );
}

export async function consumeSmsVerification(
  token: string,
  expectedPhone?: string,
  expectedPurpose: SmsOtpPurpose = "registration",
): Promise<SmsOtpConsumeResult> {
  if (useDemoApi) {
    const verification = readDemoVerification(token);
    if (!verification || Date.now() > verification.expires_at) {
      writeDemoVerification(null);
      throw new ApiError("نشان تأیید پیامک معتبر نیست.", { code: "OTP_VERIFICATION_TOKEN_INVALID", status: 401 });
    }
    if (
      (expectedPhone !== undefined && verification.phone !== assertPhone(expectedPhone)) ||
      verification.purpose !== expectedPurpose
    ) {
      throw new ApiError("نشان تأیید پیامک برای این شماره یا کاربرد نیست.", {
        code: "OTP_VERIFICATION_TOKEN_MISMATCH",
        status: 401,
      });
    }
    writeDemoVerification(null);
    return { status: "consumed", phone: verification.phone, purpose: verification.purpose };
  }
  return requestJson(
    "/api/auth/otp/consume",
    {
      verification_token: token,
      expected_phone: expectedPhone === undefined ? null : assertPhone(expectedPhone),
      expected_purpose: expectedPurpose,
    },
    (value): value is SmsOtpConsumeResult =>
      isRecord(value) &&
      value.status === "consumed" &&
      typeof value.phone === "string" &&
      (value.purpose === "registration" || value.purpose === "login"),
  );
}

export function resetSmsAuthStorage(): void {
  writeDemoChallenge(null);
  writeDemoVerification(null);
}
