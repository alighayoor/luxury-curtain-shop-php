import { useEffect, useState, type FormEvent } from "react";
import { Button, Glass } from "glisse";
import { parseEnamadBadge } from "../lib/enamad-badge";
import { isAdminAuthenticated } from "../lib/admin-auth";
import {
  defaultTrustConfig,
  getTrustConfig,
  loadTrustConfig,
  saveTrustConfig,
  validateTrustConfig,
} from "../lib/trust-config";
import { TrustBadges } from "../components/layout/TrustBadges";
import { strings } from "../strings";
import type { TrustBadgeConfig } from "../types/trust";

interface AdminTrustRouteProps {
  embedded?: boolean;
}

export default function AdminTrustRoute({ embedded = false }: AdminTrustRouteProps) {
  const [config, setConfig] = useState<TrustBadgeConfig>(() => getTrustConfig());
  const [errors, setErrors] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadTrustConfig()
      .then((nextConfig) => {
        if (active) setConfig(nextConfig);
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : strings.adminConfigInvalid,
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!isAdminAuthenticated()) return null;

  const updateConfig = <K extends keyof TrustBadgeConfig>(
    key: K,
    value: TrustBadgeConfig[K],
  ) => {
    setSaved(false);
    setConfig((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validateTrustConfig(config);
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;
    setLoading(true);
    setLoadError(null);
    try {
      setConfig(await saveTrustConfig(config));
      setSaved(true);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : strings.adminConfigInvalid,
      );
    } finally {
      setLoading(false);
    }
  };

  const enamadPreview = config.enamad_enabled
    ? parseEnamadBadge(config.enamad_code, config.enamad_link)
    : null;

  return (
    <div className={embedded ? "admin-trust-embed" : "commerce-page admin-page"}>
      {!embedded && (
        <header className="page-heading">
          <p className="eyebrow">{strings.adminTrustSettings}</p>
          <h1>{strings.adminTrustTitle}</h1>
          <p>{strings.adminTrustIntro}</p>
        </header>
      )}
      <Glass variant="regular" className="admin-panel" style={{ borderRadius: 24, padding: 28 }}>
        <form className="admin-form" onSubmit={(event) => void handleSubmit(event)}>
          <label className="admin-toggle">
            <input
              type="checkbox"
              checked={config.enamad_enabled}
              onChange={(event) => updateConfig("enamad_enabled", event.target.checked)}
            />
            <span>{strings.adminEnamadEnabled}</span>
          </label>
          <div className="form-field">
            <label htmlFor="trust-enamad-link">{strings.adminEnamadLink}</label>
            <input
              id="trust-enamad-link"
              type="url"
              dir="ltr"
              value={config.enamad_link}
              onChange={(event) => updateConfig("enamad_link", event.target.value)}
              placeholder="https://trustseal.enamad.ir/u?id=...&Code=..."
            />
            <small>{strings.adminEnamadLinkHint}</small>
          </div>
          <div className="form-field">
            <label htmlFor="trust-enamad-code">{strings.adminEnamadCode}</label>
            <textarea
              id="trust-enamad-code"
              rows={7}
              dir="ltr"
              value={config.enamad_code}
              onChange={(event) => updateConfig("enamad_code", event.target.value)}
              placeholder='<a referrerpolicy="origin" target="_blank" href="..."><img referrerpolicy="origin" src="..." alt="" /></a>'
            />
            <small>{strings.adminEnamadCodeHint}</small>
          </div>
          <label className="admin-toggle">
            <input
              type="checkbox"
              checked={config.payment_badge_enabled}
              onChange={(event) =>
                updateConfig("payment_badge_enabled", event.target.checked)
              }
            />
            <span>{strings.adminPaymentBadgeEnabled}</span>
          </label>
          <div className="form-field">
            <label htmlFor="trust-payment-url">
              {strings.adminPaymentVerificationUrl}
            </label>
            <input
              id="trust-payment-url"
              type="url"
              dir="ltr"
              value={config.payment_verification_url}
              onChange={(event) =>
                updateConfig("payment_verification_url", event.target.value)
              }
              placeholder="https://aqayepardakht.ir/verify/..."
            />
            <small>{strings.adminPaymentVerificationHint}</small>
          </div>
          <div className="trust-settings-preview">
            <span>{strings.adminTrustPreview}</span>
            <TrustBadges config={config} />
            {config.enamad_enabled && !enamadPreview && (
              <small>{strings.adminTrustPreviewInvalid}</small>
            )}
          </div>
          <div className="admin-actions">
            <Button variant="filled" size="lg" type="submit" loading={loading}>
              {strings.adminSave}
            </Button>
            <Button
              type="button"
              onClick={() => {
                setConfig({ ...defaultTrustConfig });
                setErrors([]);
                setSaved(false);
              }}
            >
              {strings.adminTrustReset}
            </Button>
          </div>
          <div className="admin-status" role="status" aria-live="polite">
            {errors.length > 0
              ? strings.adminConfigInvalid
              : loadError
                ? loadError
                : saved
                  ? strings.adminTrustSaved
                  : strings.adminConfigStatus}
          </div>
        </form>
      </Glass>
    </div>
  );
}
