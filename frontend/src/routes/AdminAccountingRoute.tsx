import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Glass } from "glisse";
import { FinanceCharts } from "../components/finance/FinanceCharts";
import { Price } from "../components/common/Price";
import {
  createFinancePayment,
  createFinancePlan,
  loadFinanceState,
  saveFinanceReminderConfig,
  sendFinanceReminder,
} from "../lib/finance-api";
import { getFinanceSnapshot } from "../lib/finance-storage";
import {
  calculateFinanceMetrics,
  calculateMonthlyFinance,
  daysUntilDue,
  effectiveInstallmentStatus,
  listInstallments,
  type InstallmentWithPlan,
} from "../lib/finance-metrics";
import { formatPersianDateShort } from "../lib/persian-date";
import { strings } from "../strings";
import type {
  FinancePayment,
  FinancePaymentInput,
  FinanceReminderConfig,
  FinanceState,
  InstallmentPlanInput,
  InstallmentStatus,
} from "../types/finance";

interface AdminAccountingRouteProps {
  embedded?: boolean;
}

type AccountingTab = "overview" | "payments" | "installments" | "reminder";

const accountingTabs: Array<[AccountingTab, string]> = [
  ["overview", "نمای کلی مالی"],
  ["payments", "پرداخت‌ها"],
  ["installments", "اقساط و سررسیدها"],
  ["reminder", "الگوی یادآوری"],
];

const paymentMethodLabels: Record<FinancePayment["method"], string> = {
  online_gateway: "درگاه آقای پرداخت",
  card_to_card: "کارت به کارت",
  cash: "نقدی",
  bank_transfer: "حواله بانکی",
  other: "سایر",
};

const paymentStatusLabels: Record<FinancePayment["status"], string> = {
  paid: "پرداخت‌شده",
  pending: "در انتظار",
  failed: "ناموفق",
  refunded: "بازگشت‌داده‌شده",
};

const installmentStatusLabels: Record<
  InstallmentStatus | "overdue",
  string
> = {
  pending: "در انتظار",
  partial: "پرداخت جزئی",
  paid: "تسویه‌شده",
  waived: "بخشیده‌شده",
  overdue: "سررسید گذشته",
};

function todayInput(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowInput(): string {
  return new Date().toISOString().slice(0, 16);
}

function createEmptyPlanInput(): InstallmentPlanInput {
  return {
    order_id: "",
    title: "فروش اقساطی پرده",
    customer: { name: "", phone: "" },
    total_toman: 0,
    down_payment_toman: 0,
    installment_count: 6,
    frequency: "monthly",
    start_date: todayInput(),
    note: "",
  };
}

function createEmptyPaymentInput(): FinancePaymentInput {
  return {
    amount_toman: 0,
    method: "cash",
    status: "paid",
    transaction_id: "",
    reference_code: "",
    bank: "",
    card_last_digits: "",
    paid_at: nowInput(),
    description: "",
    user_id: null,
    purchase_id: null,
    installment_id: null,
  };
}

function installmentRemaining(installment: InstallmentWithPlan): number {
  return Math.max(0, installment.amount_toman - installment.paid_amount_toman);
}

function ReminderPreview({ config }: { config: FinanceReminderConfig }) {
  const preview = config.template_text
    .replaceAll("{0}", "سارا محمدی")
    .replaceAll("{1}", "۱٬۲۵۰٬۰۰۰")
    .replaceAll("{2}", "۱۵ دی ۱۴۰۴")
    .replaceAll("{3}", "۲")
    .replaceAll("{4}", "پرده پذیرایی");
  return (
    <div className="finance-reminder-preview">
      <span>پیش‌نمایش پیام</span>
      <p>{preview}</p>
      <small>
        ترتیب متغیرهای ارسالی: نام مشتری، مبلغ قسط، تاریخ سررسید، شماره قسط، عنوان طرح.
      </small>
    </div>
  );
}

function UpcomingInstallmentTable({
  installments,
  onReminder,
  onSettle,
}: {
  installments: InstallmentWithPlan[];
  onReminder: (installment: InstallmentWithPlan) => void;
  onSettle: (installment: InstallmentWithPlan) => void;
}) {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table finance-table">
        <thead>
          <tr>
            <th>مشتری</th>
            <th>قسط</th>
            <th>سررسید</th>
            <th>مانده</th>
            <th>وضعیت</th>
            <th>اقدام</th>
          </tr>
        </thead>
        <tbody>
          {installments.map((installment) => {
            const status = effectiveInstallmentStatus(installment);
            return (
              <tr key={installment.id}>
                <td>
                  <strong>{installment.customer_name}</strong>
                  <small>{installment.plan_title}</small>
                </td>
                <td>{installment.number.toLocaleString("fa-IR")}</td>
                <td>{formatPersianDateShort(installment.due_date)}</td>
                <td><Price value={installmentRemaining(installment)} /></td>
                <td>
                  <span className={`finance-status finance-status--${status}`}>
                    {installmentStatusLabels[status]}
                  </span>
                </td>
                <td>
                  <div className="finance-actions">
                    <button
                      type="button"
                      className="finance-action"
                      onClick={() => onReminder(installment)}
                      disabled={status === "paid" || status === "waived"}
                    >
                      پیامک
                    </button>
                    <a
                      className="finance-action"
                      href={`tel:${installment.customer_phone}`}
                      aria-label={`تماس با ${installment.customer_name}`}
                    >
                      تماس
                    </a>
                    <button
                      type="button"
                      className="finance-action finance-action--primary"
                      onClick={() => onSettle(installment)}
                      disabled={installmentRemaining(installment) === 0}
                    >
                      تسویه
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminAccountingRoute({
  embedded = false,
}: AdminAccountingRouteProps) {
  const [tab, setTab] = useState<AccountingTab>("overview");
  const [state, setState] = useState<FinanceState>(() => getFinanceSnapshot());
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [planInput, setPlanInput] = useState<InstallmentPlanInput>(() =>
    createEmptyPlanInput(),
  );
  const [paymentInput, setPaymentInput] = useState<FinancePaymentInput>(() =>
    createEmptyPaymentInput(),
  );
  const [reminderConfig, setReminderConfig] = useState<FinanceReminderConfig>(
    () => getFinanceSnapshot().reminder_config,
  );

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const nextState = await loadFinanceState();
      setState(nextState);
      setReminderConfig(nextState.reminder_config);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : strings.unexpectedError,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const metrics = useMemo(() => calculateFinanceMetrics(state), [state]);
  const monthly = useMemo(() => calculateMonthlyFinance(state), [state]);
  const allInstallments = useMemo(() => listInstallments(state), [state]);
  const upcomingInstallments = useMemo(
    () =>
      allInstallments
        .filter((installment) => {
          const status = effectiveInstallmentStatus(installment);
          return status !== "paid" && status !== "waived";
        })
        .sort((a, b) => a.due_date.localeCompare(b.due_date))
        .slice(0, 12),
    [allInstallments],
  );
  const filteredPayments = state.payments
    .slice()
    .sort((a, b) => b.paid_at.localeCompare(a.paid_at));

  const updatePlanInput = <K extends keyof InstallmentPlanInput>(
    key: K,
    value: InstallmentPlanInput[K],
  ) => {
    setPlanInput((current) => ({ ...current, [key]: value }));
  };

  const updatePaymentInput = <K extends keyof FinancePaymentInput>(
    key: K,
    value: FinancePaymentInput[K],
  ) => {
    setPaymentInput((current) => ({ ...current, [key]: value }));
  };

  const handlePlanSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setError(null);
    try {
      await createFinancePlan(planInput);
      setPlanInput(createEmptyPlanInput());
      setShowPlanForm(false);
      setMessage("طرح اقساط با موفقیت ثبت شد.");
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : strings.adminConfigInvalid);
    }
  };

  const handlePaymentSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setError(null);
    try {
      await createFinancePayment(paymentInput);
      setPaymentInput(createEmptyPaymentInput());
      setShowPaymentForm(false);
      setMessage("پرداخت در دفتر مالی ثبت شد.");
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : strings.adminConfigInvalid);
    }
  };

  const handleReminderConfigSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setError(null);
    try {
      const saved = await saveFinanceReminderConfig(reminderConfig);
      setReminderConfig(saved);
      setMessage("الگوی یادآوری مالی ذخیره شد.");
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : strings.adminConfigInvalid);
    }
  };

  const handleReminder = async (installment: InstallmentWithPlan) => {
    setMessage(null);
    setError(null);
    try {
      await sendFinanceReminder(installment.id, {
        customer_name: installment.customer_name,
        phone: installment.customer_phone,
        amount_toman: installment.amount_toman,
        due_date: installment.due_date,
        installment_number: installment.number,
        plan_title: installment.plan_title,
      });
      setMessage(`پیامک یادآوری برای ${installment.customer_name} ارسال شد.`);
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : strings.adminConfigInvalid);
    }
  };

  const handleSettle = async (installment: InstallmentWithPlan) => {
    setMessage(null);
    setError(null);
    try {
      await createFinancePayment({
        ...createEmptyPaymentInput(),
        amount_toman: installmentRemaining(installment),
        method: "cash",
        status: "paid",
        transaction_id: `settle_${Date.now()}`,
        description: `تسویه قسط ${installment.number} ${installment.plan_title}`,
        installment_id: installment.id,
      });
      setMessage(`قسط ${installment.number.toLocaleString("fa-IR")} تسویه شد.`);
      await refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : strings.adminConfigInvalid);
    }
  };

  return (
    <div className={embedded ? "admin-accounting-embed" : "commerce-page admin-page"}>
      {!embedded && (
        <header className="page-heading">
          <p className="eyebrow">مدیریت مالی</p>
          <h1>حسابداری و اقساط</h1>
          <p>کنترل نقدینگی، مطالبات، پرداخت‌ها و سررسید اقساط مشتریان.</p>
        </header>
      )}

      <div className="accounting-toolbar">
        <div className="accounting-tabs" role="tablist" aria-label="حسابداری">
          {accountingTabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? "is-active" : ""}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="accounting-toolbar__actions">
          <Button variant="glass" size="sm" onClick={() => setShowPlanForm((current) => !current)}>
            افزودن طرح اقساط
          </Button>
          <Button variant="filled" size="sm" onClick={() => setShowPaymentForm((current) => !current)}>
            ثبت پرداخت
          </Button>
        </div>
      </div>

      {message && <div className="notice notice--success" role="status">{message}</div>}
      {error && <div className="notice notice--error" role="alert">{error}</div>}

      {showPlanForm && (
        <Glass variant="regular" className="accounting-form-panel" style={{ borderRadius: 22, padding: 24 }}>
          <div className="account-section-head">
            <div>
              <p className="eyebrow">ساختار فروش اقساطی</p>
              <h2>طرح اقساط جدید</h2>
            </div>
            <Button variant="glass" size="sm" onClick={() => setShowPlanForm(false)}>بستن</Button>
          </div>
          <form className="admin-form" onSubmit={(event) => void handlePlanSubmit(event)}>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-plan-order">شماره سفارش</label>
                <input id="finance-plan-order" value={planInput.order_id} onChange={(event) => updatePlanInput("order_id", event.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="finance-plan-title">عنوان طرح</label>
                <input id="finance-plan-title" value={planInput.title} onChange={(event) => updatePlanInput("title", event.target.value)} required />
              </div>
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-plan-customer">نام مشتری</label>
                <input id="finance-plan-customer" value={planInput.customer.name} onChange={(event) => updatePlanInput("customer", { ...planInput.customer, name: event.target.value })} required />
              </div>
              <div className="form-field">
                <label htmlFor="finance-plan-phone">شماره موبایل</label>
                <input id="finance-plan-phone" inputMode="tel" dir="ltr" value={planInput.customer.phone} onChange={(event) => updatePlanInput("customer", { ...planInput.customer, phone: event.target.value })} required />
              </div>
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-plan-total">مبلغ کل قرارداد (تومان)</label>
                <input id="finance-plan-total" type="number" min="1" value={planInput.total_toman || ""} onChange={(event) => updatePlanInput("total_toman", Number(event.target.value))} required />
              </div>
              <div className="form-field">
                <label htmlFor="finance-plan-down-payment">پیش‌پرداخت (تومان)</label>
                <input id="finance-plan-down-payment" type="number" min="0" value={planInput.down_payment_toman || ""} onChange={(event) => updatePlanInput("down_payment_toman", Number(event.target.value))} required />
              </div>
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-plan-count">تعداد اقساط</label>
                <input id="finance-plan-count" type="number" min="1" max="60" value={planInput.installment_count} onChange={(event) => updatePlanInput("installment_count", Number(event.target.value))} required />
              </div>
              <div className="form-field">
                <label htmlFor="finance-plan-frequency">دوره سررسید</label>
                <select id="finance-plan-frequency" value={planInput.frequency} onChange={(event) => updatePlanInput("frequency", event.target.value as InstallmentPlanInput["frequency"])}>
                  <option value="monthly">ماهانه</option>
                  <option value="weekly">هفتگی</option>
                </select>
              </div>
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-plan-start">تاریخ اولین سررسید</label>
                <input id="finance-plan-start" type="date" value={planInput.start_date} onChange={(event) => updatePlanInput("start_date", event.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="finance-plan-note">توضیحات</label>
                <input id="finance-plan-note" value={planInput.note} onChange={(event) => updatePlanInput("note", event.target.value)} />
              </div>
            </div>
            <div className="admin-actions">
              <Button variant="filled" type="submit">ثبت طرح اقساط</Button>
            </div>
          </form>
        </Glass>
      )}

      {showPaymentForm && (
        <Glass variant="regular" className="accounting-form-panel" style={{ borderRadius: 22, padding: 24 }}>
          <div className="account-section-head">
            <div>
              <p className="eyebrow">دفتر دریافت‌ها</p>
              <h2>ثبت پرداخت جدید</h2>
            </div>
            <Button variant="glass" size="sm" onClick={() => setShowPaymentForm(false)}>بستن</Button>
          </div>
          <form className="admin-form" onSubmit={(event) => void handlePaymentSubmit(event)}>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-payment-amount">مبلغ (تومان)</label>
                <input id="finance-payment-amount" type="number" min="1" value={paymentInput.amount_toman || ""} onChange={(event) => updatePaymentInput("amount_toman", Number(event.target.value))} required />
              </div>
              <div className="form-field">
                <label htmlFor="finance-payment-method">روش پرداخت</label>
                <select id="finance-payment-method" value={paymentInput.method} onChange={(event) => updatePaymentInput("method", event.target.value as FinancePaymentInput["method"])}>
                  {Object.entries(paymentMethodLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-payment-transaction">شناسه تراکنش</label>
                <input id="finance-payment-transaction" dir="ltr" value={paymentInput.transaction_id} onChange={(event) => updatePaymentInput("transaction_id", event.target.value)} />
              </div>
              <div className="form-field">
                <label htmlFor="finance-payment-reference">کد پیگیری</label>
                <input id="finance-payment-reference" dir="ltr" value={paymentInput.reference_code} onChange={(event) => updatePaymentInput("reference_code", event.target.value)} />
              </div>
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-payment-bank">بانک</label>
                <input id="finance-payment-bank" value={paymentInput.bank} onChange={(event) => updatePaymentInput("bank", event.target.value)} />
              </div>
              <div className="form-field">
                <label htmlFor="finance-payment-card">۴ رقم آخر کارت</label>
                <input id="finance-payment-card" inputMode="numeric" maxLength={4} value={paymentInput.card_last_digits} onChange={(event) => updatePaymentInput("card_last_digits", event.target.value)} />
              </div>
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-payment-date">تاریخ و ساعت پرداخت</label>
                <input id="finance-payment-date" type="datetime-local" value={paymentInput.paid_at} onChange={(event) => updatePaymentInput("paid_at", event.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="finance-payment-installment">قسط مرتبط</label>
                <select id="finance-payment-installment" value={paymentInput.installment_id ?? ""} onChange={(event) => updatePaymentInput("installment_id", event.target.value || null)}>
                  <option value="">پرداخت مستقل</option>
                  {allInstallments.filter((installment) => installmentRemaining(installment) > 0).map((installment) => (
                    <option key={installment.id} value={installment.id}>
                      {installment.customer_name} — قسط {installment.number.toLocaleString("fa-IR")}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="finance-payment-description">شرح پرداخت</label>
              <textarea id="finance-payment-description" rows={3} value={paymentInput.description} onChange={(event) => updatePaymentInput("description", event.target.value)} />
            </div>
            <div className="admin-actions">
              <Button variant="filled" type="submit">ثبت در دفتر مالی</Button>
            </div>
          </form>
        </Glass>
      )}

      {tab === "overview" && (
        <div className="accounting-overview">
          <div className="accounting-kpis">
            {[
              ["کل دریافتی‌ها", metrics.total_collected_toman, "collected"],
              ["مانده مطالبات", metrics.receivable_toman, "receivable"],
              ["سررسید گذشته", metrics.overdue_toman, "overdue"],
              ["تا ۷ روز آینده", metrics.due_soon_toman, "soon"],
              ["طرح‌های فعال", metrics.active_plans, "plans"],
              ["نرخ وصول", metrics.collection_rate, "rate"],
            ].map(([label, value, tone]) => (
              <Glass key={String(label)} variant="regular" className={`accounting-kpi accounting-kpi--${tone}`} style={{ borderRadius: 20, padding: 20 }}>
                <span>{label}</span>
                {tone === "plans" ? <b>{Number(value).toLocaleString("fa-IR")}</b> : tone === "rate" ? <b>{Number(value).toLocaleString("fa-IR")}٪</b> : <Price value={Number(value)} />}
              </Glass>
            ))}
          </div>
          <FinanceCharts metrics={metrics} monthly={monthly} />
          <Glass variant="regular" className="accounting-section" style={{ borderRadius: 22, padding: 24 }}>
            <div className="account-section-head">
              <div>
                <p className="eyebrow">کنترل سررسید</p>
                <h2>اقساط نزدیک و معوق</h2>
              </div>
              <Button variant="glass" size="sm" onClick={() => setTab("installments")}>مشاهده همه</Button>
            </div>
            {upcomingInstallments.length === 0 ? (
              <p className="accounting-empty">فعلاً سررسید بازی وجود ندارد.</p>
            ) : (
              <UpcomingInstallmentTable installments={upcomingInstallments} onReminder={handleReminder} onSettle={handleSettle} />
            )}
          </Glass>
        </div>
      )}

      {tab === "payments" && (
        <Glass variant="regular" className="accounting-section" style={{ borderRadius: 22, padding: 24 }}>
          <div className="account-section-head">
            <div>
              <p className="eyebrow">دفتر حسابداری</p>
              <h2>سوابق پرداخت</h2>
            </div>
            <Button variant="filled" size="sm" onClick={() => setShowPaymentForm(true)}>ثبت پرداخت</Button>
          </div>
          {loading ? <p>در حال بارگذاری...</p> : filteredPayments.length === 0 ? (
            <p className="accounting-empty">هنوز پرداختی ثبت نشده است.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table finance-table">
                <thead>
                  <tr><th>تاریخ</th><th>مبلغ</th><th>روش</th><th>شناسه تراکنش</th><th>کد پیگیری / بانک</th><th>وضعیت</th><th>شرح</th></tr>
                </thead>
                <tbody>
                  {filteredPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td>{formatPersianDateShort(payment.paid_at)}</td>
                      <td><Price value={payment.amount_toman} /></td>
                      <td>{paymentMethodLabels[payment.method]}</td>
                      <td dir="ltr">{payment.transaction_id}</td>
                      <td>{payment.reference_code || "—"}{payment.bank ? ` · ${payment.bank}` : ""}{payment.card_last_digits ? ` · ****${payment.card_last_digits}` : ""}</td>
                      <td><span className={`finance-status finance-status--${payment.status}`}>{paymentStatusLabels[payment.status]}</span></td>
                      <td>{payment.description || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Glass>
      )}

      {tab === "installments" && (
        <div className="accounting-installments">
          <Glass variant="regular" className="accounting-section" style={{ borderRadius: 22, padding: 24 }}>
            <div className="account-section-head">
              <div>
                <p className="eyebrow">فروش اقساطی</p>
                <h2>طرح‌ها و سررسید مشتریان</h2>
              </div>
              <Button variant="filled" size="sm" onClick={() => setShowPlanForm(true)}>افزودن طرح</Button>
            </div>
            {state.installment_plans.length === 0 ? (
              <p className="accounting-empty">هنوز طرح اقساطی ثبت نشده است.</p>
            ) : (
              <div className="finance-plan-list">
                {state.installment_plans.map((plan) => {
                  const paid = plan.installments.reduce((sum, installment) => sum + installment.paid_amount_toman, 0);
                  const remaining = plan.financed_toman - paid;
                  return (
                    <details key={plan.id} className="finance-plan">
                      <summary>
                        <div>
                          <strong>{plan.title}</strong>
                          <small>{plan.customer.name} · {plan.customer.phone}</small>
                        </div>
                        <div>
                          <Price value={remaining} />
                          <small>{plan.installments.filter((installment) => installment.status === "paid").length.toLocaleString("fa-IR")} از {plan.installment_count.toLocaleString("fa-IR")} قسط</small>
                        </div>
                      </summary>
                      <div className="finance-plan__content">
                        <div className="finance-plan__meta">
                          <span>شماره سفارش: <b>{plan.order_id}</b></span>
                          <span>پیش‌پرداخت: <Price value={plan.down_payment_toman} /></span>
                          <span>مبلغ هر قسط: <Price value={plan.installment_amount_toman} /></span>
                          <span>دوره: {plan.frequency === "monthly" ? "ماهانه" : "هفتگی"}</span>
                        </div>
                        <div className="admin-table-wrap">
                          <table className="admin-table finance-table">
                            <thead><tr><th>شماره</th><th>سررسید</th><th>مبلغ قسط</th><th>پرداخت‌شده</th><th>وضعیت</th><th>یادآوری</th><th>اقدام</th></tr></thead>
                            <tbody>
                              {plan.installments.map((installment) => {
                                const withPlan = {
                                  ...installment,
                                  customer_name: plan.customer.name,
                                  customer_phone: plan.customer.phone,
                                  plan_title: plan.title,
                                  order_id: plan.order_id,
                                };
                                const status = effectiveInstallmentStatus(withPlan);
                                return (
                                  <tr key={installment.id}>
                                    <td>{installment.number.toLocaleString("fa-IR")}</td>
                                    <td>{formatPersianDateShort(installment.due_date)}</td>
                                    <td><Price value={installment.amount_toman} /></td>
                                    <td><Price value={installment.paid_amount_toman} /></td>
                                    <td><span className={`finance-status finance-status--${status}`}>{installmentStatusLabels[status]}</span></td>
                                    <td>{installment.reminder_count > 0 ? `${installment.reminder_count.toLocaleString("fa-IR")} بار` : "—"}</td>
                                    <td>
                                      <div className="finance-actions">
                                        <button type="button" className="finance-action" onClick={() => void handleReminder(withPlan)} disabled={status === "paid" || status === "waived"}>پیامک</button>
                                        <a className="finance-action" href={`tel:${plan.customer.phone}`}>تماس</a>
                                        <button type="button" className="finance-action finance-action--primary" onClick={() => void handleSettle(withPlan)} disabled={installmentRemaining(withPlan) === 0}>تسویه</button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </details>
                  );
                })}
              </div>
            )}
          </Glass>
        </div>
      )}

      {tab === "reminder" && (
        <Glass variant="regular" className="accounting-section" style={{ borderRadius: 22, padding: 24 }}>
          <div className="account-section-head">
            <div>
              <p className="eyebrow">ارتباط با مشتری</p>
              <h2>الگوی پیامک سررسید اقساط</h2>
            </div>
          </div>
          <form className="admin-form" onSubmit={(event) => void handleReminderConfigSubmit(event)}>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-reminder-body-id">کد عددی الگوی ملی پیامک (bodyId)</label>
                <input id="finance-reminder-body-id" type="number" min="0" value={reminderConfig.body_id || ""} onChange={(event) => setReminderConfig((current) => ({ ...current, body_id: Number(event.target.value) }))} />
              </div>
              <div className="form-field">
                <label htmlFor="finance-reminder-days">فاصله یادآوری قبل از سررسید (روز)</label>
                <input id="finance-reminder-days" type="number" min="0" max="30" value={reminderConfig.days_before_due} onChange={(event) => setReminderConfig((current) => ({ ...current, days_before_due: Number(event.target.value) }))} />
              </div>
            </div>
            <div className="form-field">
              <label htmlFor="finance-reminder-title">عنوان الگو</label>
              <input id="finance-reminder-title" value={reminderConfig.title} onChange={(event) => setReminderConfig((current) => ({ ...current, title: event.target.value }))} />
            </div>
            <div className="form-field">
              <label htmlFor="finance-reminder-text">متن الگو</label>
              <textarea id="finance-reminder-text" rows={5} value={reminderConfig.template_text} onChange={(event) => setReminderConfig((current) => ({ ...current, template_text: event.target.value }))} />
              <small>از متغیرهای {"{0}"} تا {"{4}"} به ترتیب نام مشتری، مبلغ قسط، تاریخ سررسید، شماره قسط و عنوان طرح استفاده کنید.</small>
            </div>
            <div className="admin-form__row">
              <div className="form-field">
                <label htmlFor="finance-reminder-separator">جداکننده متغیرها</label>
                <select id="finance-reminder-separator" value={reminderConfig.separator} onChange={(event) => setReminderConfig((current) => ({ ...current, separator: event.target.value as FinanceReminderConfig["separator"] }))}>
                  <option value=";">نقطه‌ویرگول (;)</option>
                  <option value=",">کاما (,)</option>
                </select>
              </div>
              <label className="admin-toggle">
                <input type="checkbox" checked={reminderConfig.enabled} onChange={(event) => setReminderConfig((current) => ({ ...current, enabled: event.target.checked }))} />
                <span>فعال‌سازی یادآوری مالی</span>
              </label>
            </div>
            <ReminderPreview config={reminderConfig} />
            <div className="admin-actions">
              <Button variant="filled" type="submit">ذخیره الگوی یادآوری</Button>
            </div>
          </form>
        </Glass>
      )}
    </div>
  );
}
