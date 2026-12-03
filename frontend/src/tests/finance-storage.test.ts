// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { AccountError, resetAccountStorage } from "../lib/account-storage";
import {
  createInstallmentPlan,
  defaultFinanceReminderConfig,
  getFinanceState,
  recordFinancePayment,
  recordReminderLog,
  resetFinanceStorage,
  saveFinanceReminderConfig,
  validateInstallmentPlanInput,
} from "../lib/finance-storage";
import {
  calculateFinanceMetrics,
  calculateMonthlyFinance,
  effectiveInstallmentStatus,
} from "../lib/finance-metrics";
import type {
  FinancePaymentInput,
  InstallmentPlanInput,
} from "../types/finance";

const planInput: InstallmentPlanInput = {
  order_id: "order-finance-1",
  title: "فروش اقساطی پرده پذیرایی",
  customer: {
    name: "سارا محمدی",
    phone: "۰۹۱۲۱۱۱۱۱۱۱",
  },
  total_toman: 1_200_000,
  down_payment_toman: 200_000,
  installment_count: 4,
  frequency: "monthly",
  start_date: "2026-12-15",
  note: "قرارداد آزمایشی",
};

function paymentInput(
  installmentId: string,
  amountToman: number,
  overrides: Partial<FinancePaymentInput> = {},
): FinancePaymentInput {
  return {
    amount_toman: amountToman,
    method: "cash",
    status: "paid",
    transaction_id: `txn-${amountToman}`,
    reference_code: "",
    bank: "",
    card_last_digits: "",
    paid_at: "2026-12-20T10:00",
    description: "پرداخت قسط",
    user_id: null,
    purchase_id: null,
    installment_id: installmentId,
    ...overrides,
  };
}

describe("finance installment storage", () => {
  beforeEach(() => {
    resetAccountStorage();
    resetFinanceStorage();
  });

  it("creates an accurate monthly installment schedule", () => {
    expect(validateInstallmentPlanInput(planInput)).toEqual([]);
    const plan = createInstallmentPlan(planInput);
    expect(plan.customer.phone).toBe("09121111111");
    expect(plan.financed_toman).toBe(1_000_000);
    expect(plan.installments.map((installment) => installment.amount_toman)).toEqual([
      250_000,
      250_000,
      250_000,
      250_000,
    ]);
    expect(plan.installments.map((installment) => installment.due_date)).toEqual([
      "2026-12-15",
      "2027-01-15",
      "2027-02-15",
      "2027-03-15",
    ]);
  });

  it("supports partial payments, settlement and finance metrics", () => {
    const plan = createInstallmentPlan(planInput);
    const first = plan.installments[0]!;
    recordFinancePayment(paymentInput(first.id, 100_000));
    let state = getFinanceState();
    expect(state.installment_plans[0]?.installments[0]?.status).toBe("partial");
    expect(
      effectiveInstallmentStatus(state.installment_plans[0]!.installments[0]!),
    ).toBe("partial");

    recordFinancePayment(paymentInput(first.id, 150_000));
    recordFinancePayment(paymentInput(plan.installments[1]!.id, 250_000));
    state = getFinanceState();
    expect(state.installment_plans[0]?.installments[0]?.status).toBe("paid");
    expect(state.payments).toHaveLength(3);

    const metrics = calculateFinanceMetrics(state, new Date("2026-12-20T12:00:00Z"));
    expect(metrics.down_payments_toman).toBe(200_000);
    expect(metrics.total_collected_toman).toBe(700_000);
    expect(metrics.receivable_toman).toBe(500_000);
    expect(metrics.paid_installments).toBe(2);
    expect(calculateMonthlyFinance(state, new Date("2026-12-20T12:00:00Z")).at(-1)?.value_toman).toBe(700_000);
  });

  it("rejects overpayment and invalid reminder templates", () => {
    const plan = createInstallmentPlan(planInput);
    const first = plan.installments[0]!;
    expect(() =>
      recordFinancePayment(paymentInput(first.id, 250_001)),
    ).toThrow(AccountError);
    expect(() =>
      saveFinanceReminderConfig({
        ...defaultFinanceReminderConfig,
        enabled: true,
        body_id: 0,
      }),
    ).toThrow(AccountError);

    const config = saveFinanceReminderConfig({
      ...defaultFinanceReminderConfig,
      body_id: 987654,
      days_before_due: 5,
    });
    expect(config.body_id).toBe(987654);
    const log = recordReminderLog(first.id, "09121111111", "123456789");
    expect(log.status).toBe("demo");
    expect(getFinanceState().installment_plans[0]?.installments[0]?.reminder_count).toBe(1);
  });

  it("validates phone and installment boundaries", () => {
    expect(
      validateInstallmentPlanInput({
        ...planInput,
        customer: { name: "مشتری", phone: "123" },
        installment_count: 0,
      }),
    ).toEqual(
      expect.arrayContaining(["customer_phone", "installment_count"]),
    );
  });
});
