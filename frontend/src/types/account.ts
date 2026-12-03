import type { StoredCartItem } from "./product";
import type { SmsRegistrationMethod } from "./sms";

export type ShippingMethod = "post" | "tipax" | "courier" | "pickup";

export interface UserProfile {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  created_at: string;
}

export interface UserRegistrationInput {
  full_name: string;
  phone: string;
  email: string;
  password: string;
  registration_method?: SmsRegistrationMethod;
  verification_token?: string;
}

export interface UserLoginInput {
  identifier: string;
  password: string;
}

export interface StoredUser extends UserProfile {
  password_hash: string;
}

export interface AuthSession {
  user_id: string;
  created_at: string;
}

export interface CustomerAddress {
  id: string;
  user_id: string;
  label: string;
  recipient_name: string;
  phone: string;
  province: string;
  city: string;
  address_line: string;
  postal_code: string;
  building_number: string;
  unit: string;
  shipping_method: ShippingMethod;
  is_default: boolean;
  created_at: string;
}

export type CustomerAddressUpdate = Partial<
  Omit<CustomerAddress, "id" | "user_id" | "created_at">
>;

export interface SavedSelection {
  id: string;
  user_id: string;
  name: string;
  curtain_id: string;
  color_id: string;
  pattern_id: string;
  fabric_id: string;
  quantity: number;
  created_at: string;
}

export type PurchaseStatus = "pending_payment" | "paid" | "failed" | "processing" | "shipped" | "delivered";

export type FinancePaymentMethod =
  | "online_gateway"
  | "card_to_card"
  | "cash"
  | "bank_transfer"
  | "other";

export type FinancePaymentStatus = "paid" | "pending" | "failed" | "refunded";

export interface PaymentRecord {
  transaction_id: string;
  amount_toman: number;
  method: FinancePaymentMethod;
  status: FinancePaymentStatus;
  reference_code: string;
  bank: string;
  card_last_digits: string;
  paid_at: string;
  description: string;
}

export interface PurchaseRecord {
  id: string;
  user_id: string;
  order_id: string;
  tracking_code: string;
  status: PurchaseStatus;
  items: StoredCartItem[];
  subtotal_toman: number;
  tax_toman: number;
  total_toman: number;
  shipping_method: ShippingMethod;
  address: CustomerAddress | null;
  created_at: string;
  payment?: PaymentRecord;
}

export interface AccountSnapshot {
  users: UserProfile[];
  addresses: CustomerAddress[];
  saved_selections: SavedSelection[];
  purchases: PurchaseRecord[];
}
