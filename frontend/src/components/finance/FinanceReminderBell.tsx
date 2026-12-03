import { useEffect, useMemo, useState } from "react";
import { Button } from "glisse";
import { loadFinanceState } from "../../lib/finance-api";
import {
  daysUntilDue,
  effectiveInstallmentStatus,
  listInstallments,
} from "../../lib/finance-metrics";
import { formatPersianDateShort } from "../../lib/persian-date";
import { Price } from "../common/Price";
import { strings } from "../../strings";
import type { FinanceState } from "../../types/finance";

interface FinanceReminderBellProps {
  onOpenAccounting: () => void;
}

export function FinanceReminderBell({ onOpenAccounting }: FinanceReminderBellProps) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<FinanceState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    loadFinanceState()
      .then((nextState) => {
        if (active) setState(nextState);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : strings.unexpectedError,
          );
        }
      });
    return () => {
      active = false;
    };
  }, [open]);

  const reminders = useMemo(() => {
    if (!state) return [];
    const threshold = state.reminder_config.days_before_due;
    return listInstallments(state)
      .filter((installment) => {
        const status = effectiveInstallmentStatus(installment);
        const days = daysUntilDue(installment.due_date);
        return (
          status !== "paid" &&
          status !== "waived" &&
          (status === "overdue" || (days >= 0 && days <= threshold))
        );
      })
      .sort((a, b) => a.due_date.localeCompare(b.due_date))
      .slice(0, 6);
  }, [state]);

  return (
    <div className="finance-bell">
      <button
        type="button"
        className="finance-bell__button"
        aria-label={strings.financeReminders}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
        {reminders.length > 0 && <span>{reminders.length.toLocaleString("fa-IR")}</span>}
      </button>
      {open && (
        <div className="finance-bell__panel" role="dialog" aria-label={strings.financeReminders}>
          <div className="finance-bell__head">
            <div>
              <strong>{strings.financeReminders}</strong>
              <small>{strings.financeReminderHint}</small>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={strings.close}>
              ×
            </button>
          </div>
          {error ? (
            <p className="finance-bell__empty">{error}</p>
          ) : reminders.length === 0 ? (
            <p className="finance-bell__empty">{strings.financeNoReminders}</p>
          ) : (
            <div className="finance-bell__items">
              {reminders.map((installment) => {
                const overdue = effectiveInstallmentStatus(installment) === "overdue";
                return (
                  <div key={installment.id} className={overdue ? "is-overdue" : ""}>
                    <div>
                      <strong>{installment.customer_name}</strong>
                      <span>
                        قسط {installment.number.toLocaleString("fa-IR")} ·{" "}
                        {formatPersianDateShort(installment.due_date)}
                      </span>
                    </div>
                    <Price
                      value={installment.amount_toman - installment.paid_amount_toman}
                      includeSuffix={false}
                    />
                  </div>
                );
              })}
            </div>
          )}
          <Button
            variant="filled"
            size="sm"
            onClick={() => {
              setOpen(false);
              onOpenAccounting();
            }}
          >
            {strings.financeOpenAccounting}
          </Button>
        </div>
      )}
    </div>
  );
}
