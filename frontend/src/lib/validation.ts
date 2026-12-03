import { strings } from "../strings";
import type { CartItemInput, CustomerInput } from "../types/product";

export function normalizePersianDigits(value: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const persianIndex = persian.indexOf(digit);
    if (persianIndex >= 0) return String(persianIndex);
    const arabicIndex = arabic.indexOf(digit);
    return arabicIndex >= 0 ? String(arabicIndex) : digit;
  });
}

export function isValidIranianPhone(value: string): boolean {
  const normalized = normalizePersianDigits(value).replace(/[\s-]/g, "");
  return /^09\d{9}$/.test(normalized);
}

export interface CheckoutValidationErrors {
  name?: string;
  phone?: string;
  address?: string;
  province?: string;
  city?: string;
  postal_code?: string;
  shipping_method?: string;
  items?: string;
}

export function validateCheckout(
  customer: CustomerInput,
  items: CartItemInput[],
): CheckoutValidationErrors {
  const errors: CheckoutValidationErrors = {};
  if (customer.name.trim().length < 3) errors.name = strings.validationName;
  if (!isValidIranianPhone(customer.phone)) errors.phone = strings.validationPhone;
  if (customer.address.trim().length < 10) errors.address = strings.validationAddress;
  if (customer.province !== undefined && customer.province.trim().length < 2) {
    errors.province = strings.validationProvince;
  }
  if (customer.city !== undefined && customer.city.trim().length < 2) {
    errors.city = strings.validationCity;
  }
  if (customer.postal_code !== undefined) {
    const postalCode = normalizePersianDigits(customer.postal_code).replace(/[\s-]/g, "");
    if (!/^\d{10}$/.test(postalCode)) errors.postal_code = strings.validationPostalCode;
  }
  if (customer.shipping_method !== undefined && !["post", "tipax", "courier", "pickup"].includes(customer.shipping_method)) {
    errors.shipping_method = strings.validationShippingMethod;
  }
  if (items.length === 0) errors.items = strings.validationItems;
  return errors;
}
