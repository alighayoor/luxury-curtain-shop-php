// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  AccountError,
  getCurrentUser,
  listAddresses,
  listPurchases,
  listSavedSelections,
  loginUser,
  registerUser,
  resetAccountStorage,
  saveAddress,
  savePurchase,
  saveSelection,
  updateAddress,
  updateProfile,
  updatePurchaseStatus,
} from "../lib/account-storage";
import { requestSmsOtp, resetSmsAuthStorage, verifySmsOtp } from "../lib/sms-auth";
import type { CustomerAddress, PurchaseRecord } from "../types/account";

const registration = {
  full_name: "مشتری آزمایشی",
  phone: "۰۹۱۲۰۰۰۰۰۰۰",
  email: "customer@example.com",
  password: "password123",
};

function addressInput(
  overrides: Partial<Omit<CustomerAddress, "id" | "user_id" | "created_at">> = {},
): Omit<CustomerAddress, "id" | "user_id" | "created_at"> {
  return {
    label: "خانه",
    recipient_name: "مشتری آزمایشی",
    phone: "09120000000",
    province: "تهران",
    city: "تهران",
    address_line: "خیابان آزمایش، پلاک ۱۲",
    postal_code: "۱۲۳۴۵۶۷۸۹۰",
    building_number: "۱۲",
    unit: "۲",
    shipping_method: "post",
    is_default: true,
    ...overrides,
  };
}

function purchaseInput(address: CustomerAddress | null = null): Omit<PurchaseRecord, "id" | "user_id" | "created_at"> {
  return {
    order_id: "order-1",
    tracking_code: "14040101-123456",
    status: "pending_payment",
    items: [
      {
        curtain_id: "curtain_punch",
        color_id: "color_01",
        pattern_id: "pattern_01",
        fabric_id: "fabric_01",
        quantity: 1,
      },
    ],
    subtotal_toman: 100000,
    tax_toman: 10000,
    total_toman: 110000,
    shipping_method: "post",
    address,
  };
}

describe("account storage", () => {
  beforeEach(() => {
    resetAccountStorage();
    resetSmsAuthStorage();
  });

  it("registers, logs in and normalizes Persian contact data", async () => {
    const user = await registerUser(registration);
    expect(user.phone).toBe("09120000000");
    expect(getCurrentUser()?.id).toBe(user.id);

    const loggedIn = await loginUser({
      identifier: "customer@example.com",
      password: registration.password,
    });
    expect(loggedIn.id).toBe(user.id);
  });

  it("requires and consumes SMS verification for mobile registration", async () => {
    const requested = await requestSmsOtp(registration.phone, "registration");
    const verified = await verifySmsOtp(registration.phone, requested.demo_code ?? "", "registration");
    const user = await registerUser({
      ...registration,
      registration_method: "sms",
      verification_token: verified.verification_token,
    });
    expect(user.phone).toBe("09120000000");
    await expect(registerUser({
      ...registration,
      phone: "09121111111",
      email: "",
      registration_method: "sms",
      verification_token: verified.verification_token,
    })).rejects.toMatchObject({ code: "OTP_VERIFICATION_TOKEN_INVALID" });
  });

  it("rejects duplicate accounts and keeps one default address", async () => {
    const user = await registerUser(registration);
    await expect(registerUser({ ...registration, email: "" })).rejects.toBeInstanceOf(AccountError);

    const first = saveAddress(user.id, addressInput());
    const second = saveAddress(user.id, addressInput({ label: "محل کار", is_default: true }));
    expect(listAddresses(user.id).find((address) => address.id === first.id)?.is_default).toBe(false);
    expect(listAddresses(user.id).find((address) => address.id === second.id)?.is_default).toBe(true);
    expect(listAddresses(user.id)).toHaveLength(2);

    updateAddress(first.id, { is_default: true });
    const addresses = listAddresses(user.id);
    expect(addresses.find((address) => address.id === first.id)?.is_default).toBe(true);
    expect(addresses.find((address) => address.id === second.id)?.is_default).toBe(false);
  });

  it("persists saved selections and purchase history", async () => {
    const user = await registerUser(registration);
    saveSelection(user.id, {
      name: "پرده پانچ",
      curtain_id: "curtain_punch",
      color_id: "color_01",
      pattern_id: "pattern_01",
      fabric_id: "fabric_01",
      quantity: 2,
    });
    const address = saveAddress(user.id, addressInput());
    const purchase = savePurchase(user.id, purchaseInput(address));
    expect(listSavedSelections(user.id)).toHaveLength(1);
    expect(listPurchases(user.id)).toHaveLength(1);
    expect(updatePurchaseStatus(purchase.tracking_code, "paid")?.status).toBe("paid");
    expect(listPurchases(user.id)[0]?.status).toBe("paid");
  });

  it("validates profile, address and purchase boundaries", async () => {
    const user = await registerUser(registration);
    expect(() => updateProfile(user.id, { phone: "123" })).toThrow(AccountError);
    expect(() => saveAddress(user.id, addressInput({ postal_code: "123" }))).toThrow(AccountError);
    expect(() => saveSelection(user.id, {
      name: "پرده",
      curtain_id: "curtain_punch",
      color_id: "color_01",
      pattern_id: "pattern_01",
      fabric_id: "fabric_01",
      quantity: 0,
    })).toThrow(AccountError);
    expect(() => savePurchase(user.id, {
      ...purchaseInput(null),
      total_toman: 999,
    })).toThrow(AccountError);
  });
});
