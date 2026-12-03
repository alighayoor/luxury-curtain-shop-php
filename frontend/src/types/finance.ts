import type {
  FinancePaymentMethod,
  FinancePaymentStatus,
  PaymentRecord,
} from "./account";

export type InstallmentFrequency = "weekly" | "monthly";
export type InstallmentStatus = "pending" | "partial" | "paid" | "waived";
export type InstallmentPlanStatus = "active" | "completed" | "cancelled";
export type SmsVariableSeparator = ";" | ",";

export interface FinanceCustomer {
  name: string;
  phone: string;
}

export interface InstallmentRecord {
  id: string;
  plan_id: string;
  number: number;
  due_date: string;
  amount_toman: number;
  paid_amount_toman: number;
  status: InstallmentStatus;
  paid_at: string | null;
  reminder_sent_at: string | null;
  reminder_count: number;
  note: string;
}

export interface InstallmentPlan {
  id: string;
  order_id: string;
  title: string;
  customer: FinanceCustomer;
  total_toman: number;
  down_payment_toman: number;
  financed_toman: number;
  installment_count: number;
  installment_amount_toman: number;
  frequency: InstallmentFrequency;
  start_date: string;
  status: InstallmentPlanStatus;
  note: string;
  created_at: string;
  installments: InstallmentRecord[];
}

export interface FinancePayment extends PaymentRecord {
  id: string;
  user_id: string | null;
  purchase_id: string | null;
  installment_id: string | null;
  created_at: string;
}

export interface FinanceReminderConfig {
  enabled: boolean;
  body_id: number;
  title: string;
  template_text: string;
  days_before_due: number;
  separator: SmsVariableSeparator;
}

export interface FinanceReminderLog {
  id: string;
  installment_id: string;
  phone: string;
  sent_at: string;
  message_id: string;
  status: "sent" | "demo";
}

export interface FinanceState {
  payments: FinancePayment[];
  installment_plans: InstallmentPlan[];
  reminder_config: FinanceReminderConfig;
  reminder_logs: FinanceReminderLog[];
}

export interface InstallmentPlanInput {
  order_id: string;
  title: string;
  customer: FinanceCustomer;
  total_toman: number;
  down_payment_toman: number;
  installment_count: number;
  frequency: InstallmentFrequency;
  start_date: string;
  note: string;
}

export interface FinancePaymentInput {
  amount_toman: number;
  method: FinancePaymentMethod;
  status: FinancePaymentStatus;
  transaction_id: string;
  reference_code: string;
  bank: string;
  card_last_digits: string;
  paid_at: string;
  description: string;
  user_id: string | null;
  purchase_id: string | null;
  installment_id: string | null;
}

export interface FinanceReminderInput {
  customer_name: string;
  phone: string;
  amount_toman: number;
  due_date: string;
  installment_number: number;
  plan_title: string;
}
