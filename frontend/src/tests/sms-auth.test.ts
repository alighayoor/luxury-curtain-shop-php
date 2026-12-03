// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  consumeSmsVerification,
  requestSmsOtp,
  resetSmsAuthStorage,
  verifySmsOtp,
} from "../lib/sms-auth";

describe("demo SMS OTP", () => {
  beforeEach(() => {
    resetSmsAuthStorage();
  });

  it("normalizes the phone and verifies a one-time challenge", async () => {
    const requested = await requestSmsOtp("۰۹۱۲۰۰۰۰۰۰۰", "registration");
    expect(requested.status).toBe("sent");
    expect(requested.demo_code).toMatch(/^\d{6}$/);

    await expect(verifySmsOtp("09120000000", "000000", "registration")).rejects.toMatchObject({
      code: "OTP_CODE_MISMATCH",
    });
    const verified = await verifySmsOtp("09120000000", requested.demo_code ?? "", "registration");
    expect(verified.phone).toBe("09120000000");

    await expect(
      consumeSmsVerification(verified.verification_token, "09121111111", "registration"),
    ).rejects.toMatchObject({ code: "OTP_VERIFICATION_TOKEN_MISMATCH" });
    const consumed = await consumeSmsVerification(verified.verification_token);
    expect(consumed.status).toBe("consumed");
    await expect(consumeSmsVerification(verified.verification_token)).rejects.toMatchObject({
      code: "OTP_VERIFICATION_TOKEN_INVALID",
    });
  });

  it("rejects malformed Iranian phone numbers before sending", async () => {
    await expect(requestSmsOtp("12345", "registration")).rejects.toMatchObject({
      code: "OTP_PHONE_INVALID",
    });
  });
});
