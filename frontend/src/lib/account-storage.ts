import { normalizePersianDigits, isValidIranianPhone } from "./validation";
import { consumeSmsVerification } from "./sms-auth";
import type {
  AccountSnapshot,
  AuthSession,
  CustomerAddress,
  CustomerAddressUpdate,
  FinancePaymentMethod,
  FinancePaymentStatus,
  PaymentRecord,
  PurchaseRecord,
  SavedSelection,
  ShippingMethod,
  StoredUser,
  UserLoginInput,
  UserProfile,
  UserRegistrationInput,
} from "../types/account";

const usersKey = "users:v1";
const sessionKey = "auth-session:v1";
const addressesKey = "customer-addresses:v1";
const savedSelectionsKey = "saved-selections:v1";
const purchasesKey = "purchase-history:v1";
const shippingMethods: readonly ShippingMethod[] = ["post", "tipax", "courier", "pickup"];

export class AccountError extends Error {
  readonly code: string;

  constructor(message: string, code = "ACCOUNT_ERROR") {
    super(message);
    this.name = "AccountError";
    this.code = code;
  }
}

function storage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = storage()?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  storage()?.setItem(key, JSON.stringify(value));
}

function createId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}_${random}`;
}

const passwordIterations = 210_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(value: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(value.match(/.{2}/g)?.map((byte) => Number.parseInt(byte, 16)) ?? []);
}

async function derivePassword(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<string> {
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

async function hashPassword(password: string): Promise<string> {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePassword(password, salt, passwordIterations);
  return `pbkdf2-sha256$${passwordIterations}$${bytesToHex(salt)}$${hash}`;
}

async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [algorithm, iterations, salt, expectedHash] = storedHash.split("$");
  if (
    algorithm !== "pbkdf2-sha256" ||
    !iterations ||
    !salt ||
    !expectedHash ||
    !/^\d+$/.test(iterations) ||
    !/^[a-f\d]+$/.test(salt) ||
    !/^[a-f\d]+$/.test(expectedHash)
  ) {
    return false;
  }
  const actualHash = await derivePassword(password, hexToBytes(salt), Number(iterations));
  return actualHash === expectedHash;
}

function normalizePhone(value: string): string {
  return normalizePersianDigits(value).replace(/[\s-]/g, "");
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function normalizePostalCode(value: string): string {
  return normalizePersianDigits(value).replace(/[\s-]/g, "");
}

function assertValidProfile(
  userId: string | null,
  profile: Pick<UserProfile, "full_name" | "phone" | "email">,
): Pick<UserProfile, "full_name" | "phone" | "email"> {
  const full_name = profile.full_name.trim();
  const phone = normalizePhone(profile.phone);
  const email = normalizeEmail(profile.email);
  if (full_name.length < 3) throw new AccountError("نام و نام خانوادگی را کامل وارد کنید.", "INVALID_NAME");
  if (!isValidIranianPhone(phone)) throw new AccountError("شماره موبایل ایران را به‌درستی وارد کنید.", "INVALID_PHONE");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AccountError("نشانی ایمیل معتبر نیست.", "INVALID_EMAIL");
  const duplicate = loadUsers().some(
    (candidate) =>
      candidate.id !== userId &&
      (candidate.phone === phone || (email && candidate.email === email)),
  );
  if (duplicate) throw new AccountError("این شماره موبایل یا ایمیل قبلاً ثبت شده است.", "DUPLICATE_USER");
  return { full_name, phone, email };
}

function assertValidAddress(
  userId: string,
  address: Omit<CustomerAddress, "id" | "user_id" | "created_at">,
): void {
  if (!loadUsers().some((user) => user.id === userId)) {
    throw new AccountError("حساب کاربری پیدا نشد.", "USER_NOT_FOUND");
  }
  if (address.label.trim().length < 2) throw new AccountError("عنوان نشانی را وارد کنید.", "INVALID_ADDRESS");
  if (address.recipient_name.trim().length < 3) throw new AccountError("نام گیرنده را کامل وارد کنید.", "INVALID_ADDRESS");
  if (!isValidIranianPhone(address.phone)) throw new AccountError("شماره موبایل گیرنده را به‌درستی وارد کنید.", "INVALID_PHONE");
  if (address.province.trim().length < 2 || address.city.trim().length < 2) {
    throw new AccountError("استان و شهر را کامل وارد کنید.", "INVALID_ADDRESS");
  }
  if (address.address_line.trim().length < 10) throw new AccountError("نشانی کامل را وارد کنید.", "INVALID_ADDRESS");
  if (!/^\d{10}$/.test(normalizePostalCode(address.postal_code))) {
    throw new AccountError("کد پستی ۱۰ رقمی را به‌درستی وارد کنید.", "INVALID_POSTAL_CODE");
  }
  if (!shippingMethods.includes(address.shipping_method)) {
    throw new AccountError("روش ارسال معتبر نیست.", "INVALID_SHIPPING_METHOD");
  }
}

function loadUsers(): StoredUser[] {
  return read<StoredUser[]>(usersKey, []);
}

function loadAddresses(): CustomerAddress[] {
  return read<CustomerAddress[]>(addressesKey, []);
}

function loadSavedSelections(): SavedSelection[] {
  return read<SavedSelection[]>(savedSelectionsKey, []);
}

function loadPurchases(): PurchaseRecord[] {
  return read<PurchaseRecord[]>(purchasesKey, []);
}

function publicUser(user: StoredUser): UserProfile {
  return {
    id: user.id,
    full_name: user.full_name,
    phone: user.phone,
    email: user.email,
    created_at: user.created_at,
  };
}

export async function registerUser(input: UserRegistrationInput): Promise<UserProfile> {
  const profile = assertValidProfile(null, {
    full_name: input.full_name,
    phone: input.phone,
    email: input.email,
  });
  if (input.password.length < 8 || input.password.length > 128) {
    throw new AccountError("رمز عبور باید بین ۸ تا ۱۲۸ حرف باشد.", "INVALID_PASSWORD");
  }
  if (input.registration_method === "sms") {
    if (!input.verification_token) {
      throw new AccountError("ابتدا شماره موبایل را با کد پیامک تأیید کنید.", "OTP_VERIFICATION_REQUIRED");
    }
    await consumeSmsVerification(input.verification_token, profile.phone, "registration");
  }
  const users = loadUsers();
  const user: StoredUser = {
    id: createId("user"),
    ...profile,
    created_at: new Date().toISOString(),
    password_hash: await hashPassword(input.password),
  };
  users.push(user);
  write(usersKey, users);
  const session: AuthSession = { user_id: user.id, created_at: new Date().toISOString() };
  write(sessionKey, session);
  return publicUser(user);
}

export async function loginUser(input: UserLoginInput): Promise<UserProfile> {
  const identifier = input.identifier.trim();
  const normalizedIdentifier = identifier.includes("@") ? normalizeEmail(identifier) : normalizePhone(identifier);
  const user = loadUsers().find((candidate) =>
    candidate.phone === normalizedIdentifier || candidate.email === normalizedIdentifier,
  );
  if (!user || !(await verifyPassword(input.password, user.password_hash))) {
    throw new AccountError("شماره موبایل یا رمز عبور درست نیست.", "INVALID_CREDENTIALS");
  }
  write(sessionKey, { user_id: user.id, created_at: new Date().toISOString() } satisfies AuthSession);
  return publicUser(user);
}

export function logoutUser(): void {
  storage()?.removeItem(sessionKey);
}

export function getCurrentUser(): UserProfile | null {
  const session = read<AuthSession | null>(sessionKey, null);
  if (!session) return null;
  const user = loadUsers().find((candidate) => candidate.id === session.user_id);
  return user ? publicUser(user) : null;
}

export function updateProfile(userId: string, patch: Partial<Pick<UserProfile, "full_name" | "phone" | "email">>): UserProfile {
  const users = loadUsers();
  const index = users.findIndex((user) => user.id === userId);
  if (index < 0) throw new AccountError("حساب کاربری پیدا نشد.", "USER_NOT_FOUND");
  const current = users[index]!;
  const profile = assertValidProfile(userId, {
    full_name: patch.full_name ?? current.full_name,
    phone: patch.phone ?? current.phone,
    email: patch.email ?? current.email,
  });
  const next = { ...current, ...profile };
  users[index] = next;
  write(usersKey, users);
  return publicUser(next);
}

export function saveAddress(userId: string, input: Omit<CustomerAddress, "id" | "user_id" | "created_at">): CustomerAddress {
  const addresses = loadAddresses();
  const normalizedInput = {
    ...input,
    label: input.label.trim(),
    recipient_name: input.recipient_name.trim(),
    phone: normalizePhone(input.phone),
    province: input.province.trim(),
    city: input.city.trim(),
    address_line: input.address_line.trim(),
    postal_code: normalizePostalCode(input.postal_code),
    building_number: input.building_number.trim(),
    unit: input.unit.trim(),
  };
  assertValidAddress(userId, normalizedInput);
  const address: CustomerAddress = {
    ...normalizedInput,
    id: createId("address"),
    user_id: userId,
    created_at: new Date().toISOString(),
  };
  if (address.is_default) addresses.forEach((candidate) => {
    if (candidate.user_id === userId) candidate.is_default = false;
  });
  addresses.push(address);
  write(addressesKey, addresses);
  return address;
}

export function updateAddress(addressId: string, patch: CustomerAddressUpdate): CustomerAddress {
  const addresses = loadAddresses();
  const index = addresses.findIndex((address) => address.id === addressId);
  if (index < 0) throw new AccountError("نشانی پیدا نشد.", "ADDRESS_NOT_FOUND");
  const current = addresses[index]!;
  const next: CustomerAddress = {
    ...current,
    ...patch,
    phone: normalizePhone(patch.phone ?? current.phone),
    postal_code: normalizePostalCode(patch.postal_code ?? current.postal_code),
  };
  assertValidAddress(next.user_id, {
    label: next.label,
    recipient_name: next.recipient_name,
    phone: next.phone,
    province: next.province,
    city: next.city,
    address_line: next.address_line,
    postal_code: next.postal_code,
    building_number: next.building_number,
    unit: next.unit,
    shipping_method: next.shipping_method,
    is_default: next.is_default,
  });
  if (next.is_default) addresses.forEach((candidate) => {
    if (candidate.user_id === next.user_id && candidate.id !== next.id) candidate.is_default = false;
  });
  addresses[index] = next;
  write(addressesKey, addresses);
  return next;
}

export function removeAddress(addressId: string): void {
  write(addressesKey, loadAddresses().filter((address) => address.id !== addressId));
}

export function listAddresses(userId: string): CustomerAddress[] {
  return loadAddresses().filter((address) => address.user_id === userId);
}

export function saveSelection(userId: string, input: Omit<SavedSelection, "id" | "user_id" | "created_at">): SavedSelection {
  if (!loadUsers().some((user) => user.id === userId)) {
    throw new AccountError("حساب کاربری پیدا نشد.", "USER_NOT_FOUND");
  }
  if (!input.curtain_id || !input.color_id || !input.pattern_id || !input.fabric_id) {
    throw new AccountError("مشخصات پرده ناقص است.", "INVALID_SELECTION");
  }
  if (!Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 10) {
    throw new AccountError("تعداد باید بین ۱ تا ۱۰ باشد.", "INVALID_QUANTITY");
  }
  const selections = loadSavedSelections();
  const selection: SavedSelection = {
    ...input,
    id: createId("selection"),
    user_id: userId,
    created_at: new Date().toISOString(),
  };
  selections.push(selection);
  write(savedSelectionsKey, selections);
  return selection;
}

export function removeSavedSelection(selectionId: string): void {
  write(savedSelectionsKey, loadSavedSelections().filter((selection) => selection.id !== selectionId));
}

export function listSavedSelections(userId: string): SavedSelection[] {
  return loadSavedSelections().filter((selection) => selection.user_id === userId);
}

export function savePurchase(userId: string, input: Omit<PurchaseRecord, "id" | "user_id" | "created_at">): PurchaseRecord {
  if (!loadUsers().some((user) => user.id === userId)) {
    throw new AccountError("حساب کاربری پیدا نشد.", "USER_NOT_FOUND");
  }
  if (!input.order_id || !input.tracking_code || input.items.length === 0) {
    throw new AccountError("اطلاعات سفارش ناقص است.", "INVALID_PURCHASE");
  }
  if (
    !Number.isInteger(input.subtotal_toman) ||
    !Number.isInteger(input.tax_toman) ||
    !Number.isInteger(input.total_toman) ||
    input.subtotal_toman < 0 ||
    input.tax_toman < 0 ||
    input.total_toman !== input.subtotal_toman + input.tax_toman
  ) {
    throw new AccountError("مبالغ سفارش معتبر نیست.", "INVALID_PURCHASE_TOTAL");
  }
  if (input.address && input.address.user_id !== userId) {
    throw new AccountError("نشانی سفارش متعلق به این حساب نیست.", "INVALID_ADDRESS");
  }
  const purchases = loadPurchases();
  const purchase: PurchaseRecord = {
    ...input,
    id: createId("purchase"),
    user_id: userId,
    created_at: new Date().toISOString(),
  };
  purchases.push(purchase);
  write(purchasesKey, purchases);
  return purchase;
}

export function updatePurchaseStatus(orderId: string, status: PurchaseRecord["status"]): PurchaseRecord | null {
  const purchases = loadPurchases();
  let updated: PurchaseRecord | null = null;
  const nextPurchases = purchases.map((purchase) =>
    purchase.order_id === orderId || purchase.tracking_code === orderId
      ? (updated = { ...purchase, status })
      : purchase,
  );
  write(purchasesKey, nextPurchases);
  return updated;
}

export function recordPurchasePayment(
  orderId: string,
  input: {
    transaction_id: string;
    amount_toman: number;
    status: "paid" | "failed" | "already_paid";
    tracking_number?: string;
    bank?: string;
    cardnumber?: string;
  },
): PurchaseRecord | null {
  const purchases = loadPurchases();
  let updated: PurchaseRecord | null = null;
  const method: FinancePaymentMethod = "online_gateway";
  const status: FinancePaymentStatus =
    input.status === "failed" ? "failed" : "paid";
  const nextPurchases = purchases.map((purchase) => {
    if (purchase.order_id !== orderId && purchase.tracking_code !== orderId) {
      return purchase;
    }
    const digits = (input.cardnumber ?? "").replace(/\D/g, "");
    const payment: PaymentRecord = {
      transaction_id: input.transaction_id,
      amount_toman: input.amount_toman,
      method,
      status,
      reference_code: input.tracking_number ?? "",
      bank: input.bank ?? "",
      card_last_digits: digits.slice(-4),
      paid_at: new Date().toISOString(),
      description: "پرداخت اینترنتی آقای پرداخت",
    };
    updated = { ...purchase, payment, status: status === "paid" ? "paid" : "failed" };
    return updated;
  });
  write(purchasesKey, nextPurchases);
  return updated;
}

export function listPurchases(userId: string): PurchaseRecord[] {
  return loadPurchases().filter((purchase) => purchase.user_id === userId);
}

export function getAccountSnapshot(): AccountSnapshot {
  return {
    users: loadUsers().map(publicUser),
    addresses: loadAddresses(),
    saved_selections: loadSavedSelections(),
    purchases: loadPurchases(),
  };
}

export function resetAccountStorage(): void {
  [usersKey, sessionKey, addressesKey, savedSelectionsKey, purchasesKey].forEach((key) => storage()?.removeItem(key));
}

export function shippingMethodLabel(method: ShippingMethod): string {
  return {
    post: "پست پیشتاز",
    tipax: "تیپاکس",
    courier: "پیک شهری",
    pickup: "تحویل حضوری",
  }[method];
}
