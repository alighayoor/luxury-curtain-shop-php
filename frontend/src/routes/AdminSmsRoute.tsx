import { useEffect, useState, type FormEvent } from "react";
import { Button, Glass } from "glisse";
import { isAdminAuthenticated } from "../lib/admin-auth";
import { getSmsConfig, loadSmsConfig, saveSmsConfig, validateSmsConfig } from "../lib/sms-config";
import { strings } from "../strings";
import type { SmsGatewayConfig, SmsVariableSeparator } from "../types/sms";

interface AdminSmsRouteProps {
  embedded?: boolean;
}

export default function AdminSmsRoute({ embedded = false }: AdminSmsRouteProps) {
  const [config, setConfig] = useState<SmsGatewayConfig>(() => getSmsConfig());
  const [clearCredentials, setClearCredentials] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadSmsConfig()
      .then((nextConfig) => {
        if (active) setConfig(nextConfig);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : strings.adminConfigInvalid);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!isAdminAuthenticated()) return null;

  const updateConfig = <K extends keyof SmsGatewayConfig>(key: K, value: SmsGatewayConfig[K]) => {
    setSaved(false);
    setConfig((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateSmsConfig(config);
    if (clearCredentials && config.enabled) nextErrors.push("username", "api_key");
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;
    setLoading(true);
    setLoadError(null);
    try {
      const nextConfig = await saveSmsConfig(config, { clearCredentials });
      setConfig(nextConfig);
      setClearCredentials(false);
      setSaved(true);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : strings.adminConfigInvalid);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={embedded ? "admin-sms-embed" : "commerce-page admin-page"}>
      {!embedded && (
        <header className="page-heading">
          <p className="eyebrow">{strings.adminSmsSettings}</p>
          <h1>{strings.adminSmsTitle}</h1>
          <p>{strings.adminSmsIntro}</p>
        </header>
      )}
      <Glass variant="regular" className="admin-panel" style={{ borderRadius: 24, padding: 28 }}>
        <form className="admin-form" onSubmit={(event) => void handleSubmit(event)}>
          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="sms-username">{strings.adminSmsUsername}</label>
              <input
                id="sms-username"
                value={config.username}
                onChange={(event) => updateConfig("username", event.target.value)}
                autoComplete="off"
                placeholder={config.username_configured ? "ذخیره‌شده" : ""}
              />
            </div>
            <div className="form-field">
              <label htmlFor="sms-api-key">{strings.adminSmsApiKey}</label>
              <input
                id="sms-api-key"
                type="password"
                value={config.api_key}
                onChange={(event) => updateConfig("api_key", event.target.value)}
                autoComplete="new-password"
                placeholder={config.api_key_configured ? "ذخیره‌شده" : ""}
              />
            </div>
          </div>
          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="sms-body-id">{strings.adminSmsBodyId}</label>
              <input
                id="sms-body-id"
                type="number"
                min={1}
                value={config.body_id || ""}
                onChange={(event) => updateConfig("body_id", Number(event.target.value))}
              />
            </div>
            <div className="form-field">
              <label htmlFor="sms-separator">{strings.adminSmsSeparator}</label>
              <select
                id="sms-separator"
                value={config.variable_separator}
                onChange={(event) => updateConfig("variable_separator", event.target.value as SmsVariableSeparator)}
              >
                <option value=";">نقطه‌ویرگول (;)</option>
                <option value=",">کاما (,)</option>
              </select>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="sms-template-title">{strings.adminSmsTemplateTitle}</label>
            <input
              id="sms-template-title"
              value={config.template_title}
              onChange={(event) => updateConfig("template_title", event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="sms-template-text">{strings.adminSmsTemplateText}</label>
            <textarea
              id="sms-template-text"
              rows={4}
              value={config.template_text}
              onChange={(event) => updateConfig("template_text", event.target.value)}
            />
            <small>{strings.adminSmsTemplateHint}</small>
          </div>
          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="sms-otp-length">{strings.adminSmsOtpLength}</label>
              <input
                id="sms-otp-length"
                type="number"
                min={4}
                max={10}
                value={config.otp_length}
                onChange={(event) => updateConfig("otp_length", Number(event.target.value))}
              />
            </div>
            <div className="form-field">
              <label htmlFor="sms-otp-ttl">{strings.adminSmsOtpTtl}</label>
              <input
                id="sms-otp-ttl"
                type="number"
                min={30}
                max={900}
                value={config.otp_ttl_seconds}
                onChange={(event) => updateConfig("otp_ttl_seconds", Number(event.target.value))}
              />
            </div>
          </div>
          <div className="admin-form__row">
            <div className="form-field">
              <label htmlFor="sms-resend">{strings.adminSmsResendCooldown}</label>
              <input
                id="sms-resend"
                type="number"
                min={10}
                max={900}
                value={config.resend_cooldown_seconds}
                onChange={(event) => updateConfig("resend_cooldown_seconds", Number(event.target.value))}
              />
            </div>
            <div className="form-field">
              <label htmlFor="sms-attempts">{strings.adminSmsMaxAttempts}</label>
              <input
                id="sms-attempts"
                type="number"
                min={1}
                max={20}
                value={config.max_attempts}
                onChange={(event) => updateConfig("max_attempts", Number(event.target.value))}
              />
            </div>
          </div>
          <label className="admin-toggle">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(event) => updateConfig("enabled", event.target.checked)}
            />
            <span>{strings.adminSmsEnabled}</span>
          </label>
          <label className="admin-toggle">
            <input
              type="checkbox"
              checked={clearCredentials}
              onChange={(event) => setClearCredentials(event.target.checked)}
            />
            <span>{strings.adminSmsClearCredentials}</span>
          </label>
          <small>{strings.adminSmsSecretHint}</small>
          <div className="admin-actions">
            <Button variant="filled" size="lg" type="submit" loading={loading}>
              {strings.adminSave}
            </Button>
          </div>
          <div className="admin-status" role="status" aria-live="polite">
            {errors.length > 0
              ? strings.adminConfigInvalid
              : loadError
                ? loadError
                : saved
                  ? strings.adminSmsSaved
                  : `${strings.adminSmsConnectionStatus}: ${
                      config.username_configured && config.api_key_configured && config.body_id > 0
                        ? strings.adminSmsConfigured
                        : strings.adminSmsNotConfigured
                    }`}
          </div>
        </form>
      </Glass>
    </div>
  );
}
