// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { formatToman, toPersianDigits } from "../lib/currency";
import {
  isValidIranianPhone,
  normalizePersianDigits,
  validateCheckout,
} from "../lib/validation";

describe("Persian formatting and checkout validation", () => {
  it("formats integer Toman values with Persian digits", () => {
    expect(toPersianDigits(1250)).toBe("۱۲۵۰");
    expect(formatToman(1250000, false)).toBe("۱٬۲۵۰٬۰۰۰");
    expect(formatToman(1250000)).toContain("تومان");
  });

  it("normalizes Persian and Arabic phone digits", () => {
    expect(normalizePersianDigits("۰۹۱۲۰۰۰۰۰۰۰")).toBe("09120000000");
    expect(isValidIranianPhone("۰۹۱۲۰۰۰۰۰۰۰")).toBe(true);
    expect(isValidIranianPhone("0912000000")).toBe(false);
  });

  it("reports Persian checkout errors", () => {
    const errors = validateCheckout(
      { name: "ن", phone: "123", address: "کوتاه", note: "" },
      [],
    );
    expect(errors.name).toBeTruthy();
    expect(errors.phone).toBeTruthy();
    expect(errors.address).toBeTruthy();
    expect(errors.items).toBeTruthy();
  });
});
