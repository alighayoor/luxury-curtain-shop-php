import { formatPersianMonth } from "./persian-date";
import type {
  FinanceState,
  InstallmentRecord,
  InstallmentStatus,
} from "../types/finance";

export interface FinanceMetrics {
  payment_volume_toman: number;
  failed_volume_toman: number;
  pending_volume_toman: number;
  down_payments_toman: number;
  total_collected_toman: number;
  receivable_toman: number;
  overdue_toman: number;
  due_soon_toman: number;
  current_toman: number;
  active_plans: number;
  paid_installments: number;
  overdue_installments: number;
  due_soon_installments: number;
  collection_rate: number;
}

export interface MonthlyFinancePoint {
  key: string;
  label: string;
  value_toman: number;
}

export interface AgingBucket {
  key: "overdue" | "due_soon" | "current";
  label: string;
  value_toman: number;
}

export interface InstallmentWithPlan extends InstallmentRecord {
  customer_name: string;
  customer_phone: string;
  plan_title: string;
  order_id: string;
}

function startOfDay(value = new Date()): Date {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function daysUntilDue(dueDate: string, now = new Date()): number {
  const due = startOfDay(new Date(`${dueDate}T00:00:00`));
  return Math.round((due.getTime() - startOfDay(now).getTime()) / 86_400_000);
}

export function effectiveInstallmentStatus(
  installment: InstallmentRecord,
  now = new Date(),
): InstallmentStatus | "overdue" {
  if (installment.status === "paid" || installment.status === "waived") {
    return installment.status;
  }
  if (installment.status === "partial") {
    return daysUntilDue(installment.due_date, now) < 0 ? "overdue" : "partial";
  }
  return daysUntilDue(installment.due_date, now) < 0 ? "overdue" : "pending";
}

export function listInstallments(state: FinanceState): InstallmentWithPlan[] {
  return state.installment_plans.flatMap((plan) =>
    plan.installments.map((installment) => ({
      ...installment,
      customer_name: plan.customer.name,
      customer_phone: plan.customer.phone,
      plan_title: plan.title,
      order_id: plan.order_id,
    })),
  );
}

export function calculateFinanceMetrics(
  state: FinanceState,
  now = new Date(),
): FinanceMetrics {
  const installments = listInstallments(state);
  const paymentVolume = state.payments
    .filter((payment) => payment.status === "paid")
    .reduce((total, payment) => total + payment.amount_toman, 0);
  const downPayments = state.installment_plans.reduce(
    (total, plan) => total + plan.down_payment_toman,
    0,
  );
  const totals = installments.reduce(
    (result, installment) => {
      const remaining = Math.max(
        0,
        installment.amount_toman - installment.paid_amount_toman,
      );
      const days = daysUntilDue(installment.due_date, now);
      const status = effectiveInstallmentStatus(installment, now);
      result.receivable += remaining;
      if (status === "overdue") result.overdue += remaining;
      else if (remaining > 0 && days >= 0 && days <= 7) result.dueSoon += remaining;
      else result.current += remaining;
      if (status === "paid" || status === "waived") result.paid += 1;
      if (status === "overdue") result.overdueCount += 1;
      if (remaining > 0 && days >= 0 && days <= 7) result.dueSoonCount += 1;
      return result;
    },
    {
      receivable: 0,
      overdue: 0,
      dueSoon: 0,
      current: 0,
      paid: 0,
      overdueCount: 0,
      dueSoonCount: 0,
    },
  );
  const contractValue = state.installment_plans.reduce(
    (total, plan) => total + plan.total_toman,
    0,
  );
  const collectedFromInstallments = installments.reduce(
    (total, installment) => total + installment.paid_amount_toman,
    0,
  );
  const collectionBase = downPayments + collectedFromInstallments;
  return {
    payment_volume_toman: paymentVolume,
    failed_volume_toman: state.payments
      .filter((payment) => payment.status === "failed")
      .reduce((total, payment) => total + payment.amount_toman, 0),
    pending_volume_toman: state.payments
      .filter((payment) => payment.status === "pending")
      .reduce((total, payment) => total + payment.amount_toman, 0),
    down_payments_toman: downPayments,
    total_collected_toman: collectionBase,
    receivable_toman: totals.receivable,
    overdue_toman: totals.overdue,
    due_soon_toman: totals.dueSoon,
    current_toman: totals.current,
    active_plans: state.installment_plans.filter((plan) => plan.status === "active")
      .length,
    paid_installments: totals.paid,
    overdue_installments: totals.overdueCount,
    due_soon_installments: totals.dueSoonCount,
    collection_rate:
      contractValue > 0
        ? Math.min(100, Math.round((collectionBase / contractValue) * 100))
        : 0,
  };
}

export function calculateMonthlyFinance(
  state: FinanceState,
  now = new Date(),
): MonthlyFinancePoint[] {
  const points: MonthlyFinancePoint[] = [];
  const values = new Map<string, number>();
  for (const payment of state.payments) {
    if (payment.status !== "paid") continue;
    const date = new Date(payment.paid_at);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    values.set(key, (values.get(key) ?? 0) + payment.amount_toman);
  }
  for (const plan of state.installment_plans) {
    const date = new Date(plan.created_at);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    values.set(key, (values.get(key) ?? 0) + plan.down_payment_toman);
  }
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    points.push({
      key,
      label: formatPersianMonth(date),
      value_toman: values.get(key) ?? 0,
    });
  }
  return points;
}

export function calculateAgingBuckets(
  metrics: FinanceMetrics,
): AgingBucket[] {
  return [
    { key: "overdue", label: "سررسید گذشته", value_toman: metrics.overdue_toman },
    { key: "due_soon", label: "تا ۷ روز آینده", value_toman: metrics.due_soon_toman },
    { key: "current", label: "جاری", value_toman: metrics.current_toman },
  ];
}
