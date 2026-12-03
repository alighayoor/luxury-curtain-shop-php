import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Glass } from "glisse";
import { requestSmsOtp, verifySmsOtp } from "../lib/sms-auth";
import { useAccountStore } from "../stores/account-store";
import { useUiStore } from "../stores/ui-store";
import { strings } from "../strings";
import type { SmsRegistrationMethod } from "../types/sms";

export default function RegisterRoute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const register = useAccountStore((state) => state.register);
  const showToast = useUiStore((state) => state.showToast);
  const [method, setMethod] = useState<SmsRegistrationMethod>("email");
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", password: "", password_confirm: "" });
  const [sms, setSms] = useState({
    code: "",
    verified: false,
    verificationToken: "",
    sending: false,
    verifying: false,
    cooldown: 0,
    demoCode: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (sms.cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setSms((current) => ({ ...current, cooldown: Math.max(0, current.cooldown - 1) }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sms.cooldown > 0]);

  const update = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const selectMethod = (nextMethod: SmsRegistrationMethod) => {
    setMethod(nextMethod);
    setError(null);
  };

  const handleSendCode = async () => {
    setSms((current) => ({ ...current, sending: true }));
    setError(null);
    try {
      const result = await requestSmsOtp(form.phone, "registration");
      setSms((current) => ({
        ...current,
        sending: false,
        cooldown: result.resend_after_seconds,
        demoCode: result.demo_code ?? "",
      }));
      showToast(strings.verificationSent, "success");
    } catch (requestError) {
      setSms((current) => ({ ...current, sending: false }));
      setError(requestError instanceof Error ? requestError.message : strings.unexpectedError);
    }
  };

  const handleVerifyCode = async () => {
    setSms((current) => ({ ...current, verifying: true }));
    setError(null);
    try {
      const result = await verifySmsOtp(form.phone, sms.code, "registration");
      setSms((current) => ({
        ...current,
        verifying: false,
        verified: true,
        verificationToken: result.verification_token,
      }));
      showToast(strings.verificationVerified, "success");
    } catch (requestError) {
      setSms((current) => ({ ...current, verifying: false }));
      setError(requestError instanceof Error ? requestError.message : strings.unexpectedError);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.password !== form.password_confirm) {
      setError(strings.passwordConfirm);
      return;
    }
    if (method === "sms" && !sms.verified) {
      setError(strings.verificationRequired);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await register({
        full_name: form.full_name,
        phone: form.phone,
        email: form.email,
        password: form.password,
        registration_method: method,
        ...(method === "sms" ? { verification_token: sms.verificationToken } : {}),
      });
      showToast(strings.success, "success");
      navigate(searchParams.get("next") ?? "/account", { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : strings.unexpectedError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Glass variant="regular" className="auth-card" style={{ borderRadius: 28, padding: 32 }}>
        <p className="eyebrow">{strings.account}</p>
        <h1>{strings.registerTitle}</h1>
        <p>{strings.registerIntro}</p>
        <div className="auth-method-switch" role="tablist" aria-label={strings.registrationMethod}>
          <button
            type="button"
            role="tab"
            aria-selected={method === "email"}
            className={method === "email" ? "is-active" : ""}
            onClick={() => selectMethod("email")}
          >
            {strings.registrationEmail}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={method === "sms"}
            className={method === "sms" ? "is-active" : ""}
            onClick={() => selectMethod("sms")}
          >
            {strings.registrationSms}
          </button>
        </div>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="register-name">{strings.fullName}</label>
            <input id="register-name" value={form.full_name} onChange={(event) => update("full_name", event.target.value)} required />
          </div>
          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="register-phone">{strings.customerPhone}</label>
              <input id="register-phone" inputMode="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} required />
            </div>
            <div className="form-field">
              <label htmlFor="register-email">{strings.email}</label>
              <input id="register-email" type="email" value={form.email} onChange={(event) => update("email", event.target.value)} />
            </div>
          </div>

          {method === "sms" && (
            <div className="sms-verification-panel">
              <div className="admin-form__row">
                <div className="form-field">
                  <label htmlFor="register-code">{strings.verificationCode}</label>
                  <input
                    id="register-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={sms.code}
                    onChange={(event) => setSms((current) => ({ ...current, code: event.target.value, verified: false }))}
                    disabled={sms.verified}
                  />
                </div>
                <div className="sms-verification-actions">
                  <Button
                    type="button"
                    variant="glass"
                    loading={sms.sending}
                    disabled={sms.sending || sms.cooldown > 0}
                    onClick={() => void handleSendCode()}
                  >
                    {sms.cooldown > 0 ? `${strings.resendCode} (${sms.cooldown})` : strings.sendVerificationCode}
                  </Button>
                  <Button
                    type="button"
                    variant="filled"
                    loading={sms.verifying}
                    disabled={sms.verifying || sms.verified || sms.code.trim().length < 4}
                    onClick={() => void handleVerifyCode()}
                  >
                    {sms.verified ? strings.verificationVerified : strings.verifyPhone}
                  </Button>
                </div>
              </div>
              {sms.demoCode && (
                <div className="notice notice--info" data-testid="sms-demo-code">
                  {strings.smsDemoCode}: <b>{sms.demoCode}</b>
                </div>
              )}
              <small>{strings.smsRegistrationHint}</small>
            </div>
          )}

          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="register-password">{strings.password}</label>
              <input id="register-password" type="password" value={form.password} onChange={(event) => update("password", event.target.value)} autoComplete="new-password" required />
            </div>
            <div className="form-field">
              <label htmlFor="register-password-confirm">{strings.passwordConfirm}</label>
              <input id="register-password-confirm" type="password" value={form.password_confirm} onChange={(event) => update("password_confirm", event.target.value)} autoComplete="new-password" required />
            </div>
          </div>
          <small>{strings.passwordHint}</small>
          {error && <div className="notice notice--error" role="alert">{error}</div>}
          <Button variant="filled" size="lg" type="submit" loading={submitting} disabled={submitting || (method === "sms" && !sms.verified)}>
            {strings.register}
          </Button>
        </form>
        <div className="auth-links">
          <span>{strings.haveAccount}</span>
          <Link to={`/login?next=${encodeURIComponent(searchParams.get("next") ?? "/account")}`}>{strings.login}</Link>
        </div>
      </Glass>
    </div>
  );
}
