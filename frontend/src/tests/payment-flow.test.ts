// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { initiatePayment, verifyPayment } from "../lib/payment-api";
import { ApiError } from "../lib/api-error";
import {
  defaultPaymentConfig,
  resetPaymentConfig,
  savePaymentConfig,
  validatePaymentConfig,
} from "../lib/payment-config";

const input = {
  order_id: "ord_test",
  invoice_id: "14040101-123456",
  amount_toman: 10000,
  customer: {
    name: "مشتری آزمایشی",
    phone: "09120000000",
    address: "تهران، خیابان آزمایش، پلاک ۱۲",
    note: "",
  },
};

describe("payment gateway flow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetPaymentConfig();
  });

  it("creates a sandbox transaction and verifies it exactly once", async () => {
    const initiation = await initiatePayment(input);
    expect(initiation.status).toBe("ready");
    expect(initiation.redirect_url).toContain("/payment/sandbox");

    const first = await verifyPayment({
      transaction_id: initiation.transaction_id,
      invoice_id: initiation.invoice_id,
      amount_toman: initiation.amount_toman,
      status: "1",
    });
    expect(first.status).toBe("paid");

    const second = await verifyPayment({
      transaction_id: initiation.transaction_id,
      invoice_id: initiation.invoice_id,
      amount_toman: initiation.amount_toman,
      status: "1",
    });
    expect(second.status).toBe("already_paid");
  });

  it("rejects amounts outside the gateway limits", async () => {
    await expect(
      initiatePayment({ ...input, amount_toman: 999 }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("validates admin parameters before saving them", () => {
    const invalid = { ...defaultPaymentConfig, pin: "", max_amount_toman: 500 };
    expect(validatePaymentConfig(invalid)).toEqual(
      expect.arrayContaining(["pin", "max_amount_toman"]),
    );
    savePaymentConfig({ ...defaultPaymentConfig, callback_method: "POST" });
    expect(validatePaymentConfig({ ...defaultPaymentConfig, callback_method: "POST" })).toEqual([]);
  });
});
