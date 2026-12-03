import { parseEnamadBadge } from "../../lib/enamad-badge";
import { strings } from "../../strings";
import type { TrustBadgeConfig } from "../../types/trust";

interface TrustBadgesProps {
  config: TrustBadgeConfig;
}

export function TrustBadges({ config }: TrustBadgesProps) {
  const enamadBadge = config.enamad_enabled
    ? parseEnamadBadge(config.enamad_code, config.enamad_link)
    : null;
  const showPaymentBadge =
    config.payment_badge_enabled && config.payment_verification_url;

  if (!enamadBadge && !showPaymentBadge) return null;

  return (
    <div className="trust-badges" aria-label={strings.trustBadgesLabel}>
      {enamadBadge && (
        <a
          className="trust-badge"
          href={enamadBadge.verification_url}
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="origin"
          aria-label={strings.enamadVerifyLabel}
          title={strings.enamadVerifyLabel}
        >
          <img
            referrerPolicy="origin"
            src={enamadBadge.image_url}
            alt=""
            loading="lazy"
          />
        </a>
      )}
      {showPaymentBadge && (
        <a
          className="trust-badge trust-badge--payment"
          href={config.payment_verification_url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={strings.paymentVerifyLabel}
          title={strings.paymentVerifyLabel}
        >
          <img
            src="/assets/aqaye-pardakht-logo.png"
            alt={strings.paymentProvider}
            loading="lazy"
          />
        </a>
      )}
    </div>
  );
}
