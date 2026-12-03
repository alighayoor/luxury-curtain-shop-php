import { AccountError, getAccountSnapshot } from "./account-storage";
import { isValidIranianPhone, normalizePersianDigits } from "./validation";
import type {
  FinancePayment,
  FinancePaymentInput,
  FinanceReminderConfig,
  FinanceReminderLog,
  FinanceState,
  InstallmentFrequency,
  InstallmentPlan,
  InstallmentPlanInput,
  InstallmentRecord,
} from "../types/finance";

const financeStateKey = "finance-state:v1";

export const defaultFinanceReminderConfig: FinanceReminderConfig = {
  enabled: false,
  body_id: 0,
  title: "یادآوری سررسید قسط",
  template_text:
    "کاربر گرامی {0}، قسط شماره {1} به مبلغ {2} تومان در تاریخ {3} سررسید می‌شود. عنوان طرح: {4}",
  days_before_due: 3,
  separator: ";",
};

const paymentMethods = new Set([
  "online_gateway",
  "card_to_card",
  "cash",
  "bank_transfer",
  "other",
]);
const paymentStatuses = new Set(["paid", "pending", "failed", "refunded"]);
const frequencies = new Set<InstallmentFrequency>(["weekly", "monthly"]);

function storage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function createId(prefix: string): string {
  const random =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}_${random}`;
}

function normalizePhone(value: string): string {
  return normalizePersianDigits(value).replace(/[\s-]/g, "");
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

function parseReminderConfig(value: unknown): FinanceReminderConfig {
  if (!isRecord(value)) return { ...defaultFinanceReminderConfig };
  return {
    enabled:
      typeof value.enabled === "boolean"
        ? value.enabled
        : defaultFinanceReminderConfig.enabled,
    body_id:
      typeof value.body_id === "number" && Number.isInteger(value.body_id)
        ? value.body_id
        : defaultFinanceReminderConfig.body_id,
    title:
      typeof value.title === "string"
        ? value.title
        : defaultFinanceReminderConfig.title,
    template_text:
      typeof value.template_text === "string"
        ? value.template_text
        : defaultFinanceReminderConfig.template_text,
    days_before_due:
      typeof value.days_before_due === "number" &&
      Number.isInteger(value.days_before_due)
        ? value.days_before_due
        : defaultFinanceReminderConfig.days_before_due,
    separator: value.separator === "," ? "," : ";",
  };
}

function parsePayment(value: unknown): FinancePayment | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== "string" ||
    typeof value.transaction_id !== "string" ||
    typeof value.amount_toman !== "number" ||
    typeof value.method !== "string" ||
    !paymentMethods.has(value.method) ||
    typeof value.status !== "string" ||
    !paymentStatuses.has(value.status) ||
    typeof value.paid_at !== "string"
  ) {
    return null;
  }
  return {
    id: value.id,
    user_id: typeof value.user_id === "string" ? value.user_id : null,
    purchase_id:
      typeof value.purchase_id === "string" ? value.purchase_id : null,
    installment_id:
      typeof value.installment_id === "string" ? value.installment_id : null,
    transaction_id: value.transaction_id,
    amount_toman: value.amount_toman,
    method: value.method as FinancePayment["method"],
    status: value.status as FinancePayment["status"],
    reference_code:
      typeof value.reference_code === "string" ? value.reference_code : "",
    bank: typeof value.bank === "string" ? value.bank : "",
    card_last_digits:
      typeof value.card_last_digits === "string" ? value.card_last_digits : "",
    paid_at: value.paid_at,
    description:
      typeof value.description === "string" ? value.description : "",
    created_at:
      typeof value.created_at === "string"
        ? value.created_at
        : value.paid_at,
  };
}

function parseInstallment(value: unknown, planId: string): InstallmentRecord | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== "string" ||
    typeof value.number !== "number" ||
    typeof value.due_date !== "string" ||
    typeof value.amount_toman !== "number" ||
    typeof value.paid_amount_toman !== "number"
  ) {
    return null;
  }
  return {
    id: value.id,
    plan_id: planId,
    number: value.number,
    due_date: value.due_date,
    amount_toman: value.amount_toman,
    paid_amount_toman: value.paid_amount_toman,
    status:
      value.status === "paid" ||
      value.status === "partial" ||
      value.status === "waived"
        ? value.status
        : "pending",
    paid_at: typeof value.paid_at === "string" ? value.paid_at : null,
    reminder_sent_at:
      typeof value.reminder_sent_at === "string"
        ? value.reminder_sent_at
        : null,
    reminder_count:
      typeof value.reminder_count === "number" ? value.reminder_count : 0,
    note: typeof value.note === "string" ? value.note : "",
  };
}

function parsePlan(value: unknown): InstallmentPlan | null {
  if (!isRecord(value)) return null;
  const customer = value.customer;
  if (
    typeof value.id !== "string" ||
    typeof value.order_id !== "string" ||
    typeof value.title !== "string" ||
    !isRecord(customer) ||
    typeof customer.name !== "string" ||
    typeof customer.phone !== "string" ||
    typeof value.total_toman !== "number" ||
    typeof value.down_payment_toman !== "number" ||
    typeof value.installment_count !== "number" ||
    typeof value.installment_amount_toman !== "number" ||
    typeof value.frequency !== "string" ||
    !frequencies.has(value.frequency as InstallmentFrequency) ||
    typeof value.start_date !== "string" ||
    !Array.isArray(value.installments)
  ) {
    return null;
  }
  const planId = value.id;
  if (typeof planId !== "string") return null;
  const installments = value.installments
    .map((installment) => parseInstallment(installment, planId))
    .filter((installment): installment is InstallmentRecord => installment !== null);
  return {
    id: planId,
    order_id: value.order_id,
    title: value.title,
    customer: { name: customer.name, phone: customer.phone },
    total_toman: value.total_toman,
    down_payment_toman: value.down_payment_toman,
    financed_toman:
      typeof value.financed_toman === "number"
        ? value.financed_toman
        : value.total_toman - value.down_payment_toman,
    installment_count: value.installment_count,
    installment_amount_toman: value.installment_amount_toman,
    frequency: value.frequency as InstallmentFrequency,
    start_date: value.start_date,
    status:
      value.status === "completed" || value.status === "cancelled"
        ? value.status
        : "active",
    note: typeof value.note === "string" ? value.note : "",
    created_at:
      typeof value.created_at === "string"
        ? value.created_at
        : new Date().toISOString(),
    installments,
  };
}

function parseReminderLog(value: unknown): FinanceReminderLog | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.installment_id !== "string" ||
    typeof value.phone !== "string" ||
    typeof value.sent_at !== "string" ||
    typeof value.message_id !== "string"
  ) {
    return null;
  }
  return {
    id: value.id,
    installment_id: value.installment_id,
    phone: value.phone,
    sent_at: value.sent_at,
    message_id: value.message_id,
    status: value.status === "sent" ? "sent" : "demo",
  };
}

export function parseFinanceState(value: unknown): FinanceState {
  if (!isRecord(value)) {
    return {
      payments: [],
      installment_plans: [],
      reminder_config: { ...defaultFinanceReminderConfig },
      reminder_logs: [],
    };
  }
  return {
    payments: Array.isArray(value.payments)
      ? value.payments
          .map(parsePayment)
          .filter((payment): payment is FinancePayment => payment !== null)
      : [],
    installment_plans: Array.isArray(value.installment_plans)
      ? value.installment_plans
          .map(parsePlan)
          .filter((plan): plan is InstallmentPlan => plan !== null)
      : [],
    reminder_config: parseReminderConfig(value.reminder_config),
    reminder_logs: Array.isArray(value.reminder_logs)
      ? value.reminder_logs
          .map(parseReminderLog)
          .filter((log): log is FinanceReminderLog => log !== null)
      : [],
  };
}

export function getFinanceState(): FinanceState {
  try {
    const raw = storage()?.getItem(financeStateKey);
    return raw ? parseFinanceState(JSON.parse(raw)) : parseFinanceState(null);
  } catch {
    return parseFinanceState(null);
  }
}

function writeFinanceState(state: FinanceState): FinanceState {
  storage()?.setItem(financeStateKey, JSON.stringify(state));
  return state;
}

export function validateInstallmentPlanInput(input: InstallmentPlanInput): string[] {
  const errors: string[] = [];
  const phone = normalizePhone(input.customer.phone);
  if (!input.order_id.trim()) errors.push("order_id");
  if (input.title.trim().length < 3) errors.push("title");
  if (input.customer.name.trim().length < 3) errors.push("customer_name");
  if (!isValidIranianPhone(phone)) errors.push("customer_phone");
  if (!Number.isInteger(input.total_toman) || input.total_toman <= 0) {
    errors.push("total_toman");
  }
  if (
    !Number.isInteger(input.down_payment_toman) ||
    input.down_payment_toman < 0 ||
    input.down_payment_toman >= input.total_toman
  ) {
    errors.push("down_payment_toman");
  }
  if (
    !Number.isInteger(input.installment_count) ||
    input.installment_count < 1 ||
    input.installment_count > 60
  ) {
    errors.push("installment_count");
  }
  if (!frequencies.has(input.frequency)) errors.push("frequency");
  if (!isIsoDate(input.start_date)) errors.push("start_date");
  return [...new Set(errors)];
}

function installmentDate(
  startDate: string,
  frequency: InstallmentFrequency,
  index: number,
): string {
  const date = new Date(`${startDate}T00:00:00Z`);
  if (frequency === "weekly") {
    date.setUTCDate(date.getUTCDate() + index * 7);
  } else {
    date.setUTCMonth(date.getUTCMonth() + index);
  }
  return date.toISOString().slice(0, 10);
}

export function createInstallmentPlan(input: InstallmentPlanInput): InstallmentPlan {
  const errors = validateInstallmentPlanInput(input);
  if (errors.length > 0) {
    throw new AccountError("اطلاعات طرح اقساط معتبر نیست.", "INVALID_INSTALLMENT_PLAN");
  }
  const financed = input.total_toman - input.down_payment_toman;
  const baseAmount = Math.floor(financed / input.installment_count);
  const planId = createId("plan");
  const installments = Array.from(
    { length: input.installment_count },
    (_, index): InstallmentRecord => ({
      id: createId("installment"),
      plan_id: planId,
      number: index + 1,
      due_date: installmentDate(input.start_date, input.frequency, index),
      amount_toman:
        index === input.installment_count - 1
          ? financed - baseAmount * (input.installment_count - 1)
          : baseAmount,
      paid_amount_toman: 0,
      status: "pending",
      paid_at: null,
      reminder_sent_at: null,
      reminder_count: 0,
      note: "",
    }),
  );
  const plan: InstallmentPlan = {
    id: planId,
    order_id: input.order_id.trim(),
    title: input.title.trim(),
    customer: {
      name: input.customer.name.trim(),
      phone: normalizePhone(input.customer.phone),
    },
    total_toman: input.total_toman,
    down_payment_toman: input.down_payment_toman,
    financed_toman: financed,
    installment_count: input.installment_count,
    installment_amount_toman: baseAmount,
    frequency: input.frequency,
    start_date: input.start_date,
    status: "active",
    note: input.note.trim(),
    created_at: new Date().toISOString(),
    installments,
  };
  const state = getFinanceState();
  state.installment_plans.push(plan);
  return writeFinanceState(state).installment_plans.at(-1)!;
}

function applyPaymentToInstallment(
  plans: InstallmentPlan[],
  installmentId: string,
  input: FinancePaymentInput,
): void {
  if (input.status !== "paid") return;
  for (const plan of plans) {
    const installment = plan.installments.find(
      (candidate) => candidate.id === installmentId,
    );
    if (!installment) continue;
    const remaining = installment.amount_toman - installment.paid_amount_toman;
    if (input.amount_toman <= 0 || input.amount_toman > remaining) {
      throw new AccountError(
        "مبلغ پرداخت باید بین یک تومان و مانده قسط باشد.",
        "INVALID_INSTALLMENT_PAYMENT",
      );
    }
    installment.paid_amount_toman += input.amount_toman;
    installment.paid_at = input.paid_at;
    installment.status =
      installment.paid_amount_toman >= installment.amount_toman
        ? "paid"
        : "partial";
    if (plan.installments.every((candidate) => candidate.status === "paid" || candidate.status === "waived")) {
      plan.status = "completed";
    }
    return;
  }
  throw new AccountError("قسط انتخاب‌شده پیدا نشد.", "INSTALLMENT_NOT_FOUND");
}

export function recordFinancePayment(input: FinancePaymentInput): FinancePayment {
  if (
    !Number.isInteger(input.amount_toman) ||
    input.amount_toman <= 0 ||
    !paymentMethods.has(input.method) ||
    !paymentStatuses.has(input.status)
  ) {
    throw new AccountError("اطلاعات پرداخت معتبر نیست.", "INVALID_FINANCE_PAYMENT");
  }
  const state = getFinanceState();
  if (input.installment_id) {
    applyPaymentToInstallment(state.installment_plans, input.installment_id, input);
  }
  const payment: FinancePayment = {
    ...input,
    id: createId("payment"),
    transaction_id: input.transaction_id.trim() || createId("txn"),
    reference_code: input.reference_code.trim(),
    bank: input.bank.trim(),
    card_last_digits: input.card_last_digits.replace(/\D/g, "").slice(-4),
    description: input.description.trim(),
    created_at: new Date().toISOString(),
  };
  state.payments.push(payment);
  writeFinanceState(state);
  return payment;
}

export function saveFinanceReminderConfig(
  config: FinanceReminderConfig,
): FinanceReminderConfig {
  const next = parseReminderConfig(config);
  if (
    next.enabled &&
    (!Number.isInteger(next.body_id) ||
      next.body_id <= 0 ||
      !next.template_text.includes("{0}") ||
      !next.template_text.includes("{1}") ||
      !next.template_text.includes("{2}") ||
      next.days_before_due < 0 ||
      next.days_before_due > 30)
  ) {
    throw new AccountError(
      "الگوی یادآوری مالی معتبر نیست.",
      "INVALID_REMINDER_CONFIG",
    );
  }
  const state = getFinanceState();
  state.reminder_config = next;
  writeFinanceState(state);
  return next;
}

export function recordReminderLog(
  installmentId: string,
  phone: string,
  messageId: string,
  status: FinanceReminderLog["status"] = "demo",
): FinanceReminderLog {
  const state = getFinanceState();
  const log: FinanceReminderLog = {
    id: createId("reminder"),
    installment_id: installmentId,
    phone: normalizePhone(phone),
    sent_at: new Date().toISOString(),
    message_id: messageId,
    status,
  };
  for (const plan of state.installment_plans) {
    const installment = plan.installments.find(
      (candidate) => candidate.id === installmentId,
    );
    if (installment) {
      installment.reminder_sent_at = log.sent_at;
      installment.reminder_count += 1;
      break;
    }
  }
  state.reminder_logs.push(log);
  writeFinanceState(state);
  return log;
}

export function getFinanceSnapshot(): FinanceState {
  const state = getFinanceState();
  const existingPurchaseIds = new Set(
    state.payments.map((payment) => payment.purchase_id),
  );
  const purchasePayments = getAccountSnapshot()
    .purchases.filter(
      (purchase) =>
        purchase.payment && !existingPurchaseIds.has(purchase.id),
    )
    .map(
      (purchase): FinancePayment => ({
        ...purchase.payment!,
        id: `purchase_${purchase.id}`,
        user_id: purchase.user_id,
        purchase_id: purchase.id,
        installment_id: null,
        created_at: purchase.created_at,
      }),
    );
  return {
    ...state,
    payments: [...state.payments, ...purchasePayments],
  };
}

export function resetFinanceStorage(): void {
  storage()?.removeItem(financeStateKey);
}
