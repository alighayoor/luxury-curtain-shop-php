import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Button, Glass } from "glisse";
import {
  getPaymentConfig,
  savePaymentConfig,
  validatePaymentConfig,
} from "../lib/payment-config";
import { isAdminAuthenticated } from "../lib/admin-auth";
import { strings } from "../strings";
import type {
  PaymentCallbackMethod,
  PaymentGatewayConfig,
  PaymentMode,
} from "../types/payment";

interface AdminPaymentRouteProps {
  embedded?: boolean;
}

export default function AdminPaymentRoute({ embedded = false }: AdminPaymentRouteProps) {
  const navigate = useNavigate();
  const [config, setConfig] = useState<PaymentGatewayConfig>(() => getPaymentConfig());
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  if (!isAdminAuthenticated()) {
    return <Navigate to="/admin/login?next=/admin/payment" replace />;
  }

  const updateConfig = <K extends keyof PaymentGatewayConfig>(
    key: K,
    value: PaymentGatewayConfig[K],
  ) => {
    setSaved(false);
    setConfig((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validatePaymentConfig(config);
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;
    savePaymentConfig(config);
    setSaved(true);
  };

  return (
    <div className={embedded ? "admin-payment-embed" : "commerce-page admin-page"}>
      {!embedded && <header className="page-heading">
        <p className="eyebrow">{strings.adminPayment}</p>
        <h1>{strings.adminPaymentTitle}</h1>
        <p>{strings.adminPaymentIntro}</p>
      </header>}

      <Glass variant="regular" className="admin-panel" style={{ borderRadius: 24, padding: 28 }}>
        <form onSubmit={handleSubmit} className="admin-form">
          <div className="form-field">
            <label htmlFor="payment-pin">{strings.adminPin}</label>
            <input
              id="payment-pin"
              type="password"
              value={config.pin}
              onChange={(event) => updateConfig("pin", event.target.value)}
              autoComplete="off"
              required
            />
            <small>{strings.adminSecretHint}</small>
          </div>
          <div className="form-field">
            <label htmlFor="payment-callback">{strings.adminCallbackUrl}</label>
            <input
              id="payment-callback"
              type="text"
              inputMode="url"
              value={config.callback_url}
              onChange={(event) => updateConfig("callback_url", event.target.value)}
              placeholder="https://example.com/payment/callback"
              required
            />
          </div>
          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="payment-method">{strings.adminCallbackMethod}</label>
              <select
                id="payment-method"
                value={config.callback_method}
                onChange={(event) =>
                  updateConfig("callback_method", event.target.value as PaymentCallbackMethod)
                }
              >
                <option value="GET">دریافت با شناسه</option>
                <option value="POST">ارسال فرم</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="payment-mode">{strings.adminMode}</label>
              <select
                id="payment-mode"
                value={config.mode}
                onChange={(event) => updateConfig("mode", event.target.value as PaymentMode)}
              >
                <option value="sandbox">{strings.adminSandbox}</option>
                <option value="production">{strings.adminProduction}</option>
              </select>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="payment-description">{strings.adminDescription}</label>
            <input
              id="payment-description"
              type="text"
              value={config.description}
              onChange={(event) => updateConfig("description", event.target.value)}
            />
          </div>
          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="payment-min">{strings.adminMinAmount}</label>
              <input
                id="payment-min"
                type="number"
                min={1000}
                max={400000000}
                value={config.min_amount_toman}
                onChange={(event) => updateConfig("min_amount_toman", Number(event.target.value))}
              />
            </div>
            <div className="form-field">
              <label htmlFor="payment-max">{strings.adminMaxAmount}</label>
              <input
                id="payment-max"
                type="number"
                min={1000}
                max={400000000}
                value={config.max_amount_toman}
                onChange={(event) => updateConfig("max_amount_toman", Number(event.target.value))}
              />
            </div>
          </div>
          <label className="admin-toggle">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(event) => updateConfig("enabled", event.target.checked)}
            />
            <span>{strings.adminEnabled}</span>
          </label>
          <div className="admin-actions">
            <Button variant="filled" size="lg" type="submit">
              {strings.adminSave}
            </Button>
            <Button variant="glass" size="lg" onClick={() => navigate("/checkout")}>
              {strings.adminTestPayment}
            </Button>
            <Button onClick={() => navigate("/store")}>
              {strings.adminBackToStore}
            </Button>
          </div>
          <div className="admin-status" role="status" aria-live="polite">
            {errors.length > 0 ? strings.adminConfigInvalid : saved ? strings.adminSaved : strings.adminConfigStatus}
          </div>
        </form>
      </Glass>
    </div>
  );
}
