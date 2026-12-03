import type { CustomerInput } from "./product";

export type PaymentMode = "sandbox" | "production";
export type PaymentCallbackMethod = "GET" | "POST";

export interface PaymentGatewayConfig {
  pin: string;
  callback_url: string;
  callback_method: PaymentCallbackMethod;
  mode: PaymentMode;
  enabled: boolean;
  description: string;
  min_amount_toman: number;
  max_amount_toman: number;
}

export interface PaymentInitiationInput {
  order_id: string;
  invoice_id: string;
  amount_toman: number;
  customer: CustomerInput;
}

export interface PaymentInitiation {
  status: "ready";
  provider: "aqaye_pardakht";
  transaction_id: string;
  redirect_url: string;
  mode: PaymentMode;
  invoice_id: string;
  amount_toman: number;
}

export interface PaymentVerificationInput {
  transaction_id: string;
  invoice_id: string;
  amount_toman?: number;
  status: string;
  tracking_number?: string;
  bank?: string;
  cardnumber?: string;
}

export interface PaymentVerification {
  status: "paid" | "failed" | "already_paid";
  code: string;
  message_fa: string;
  transaction_id: string;
  invoice_id: string;
  amount_toman: number;
  tracking_number?: string;
  bank?: string;
  cardnumber?: string;
}
