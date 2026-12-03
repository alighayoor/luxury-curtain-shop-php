import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getTrustConfig, loadTrustConfig } from "../../lib/trust-config";
import { strings } from "../../strings";
import { TrustBadges } from "./TrustBadges";
import type { TrustBadgeConfig } from "../../types/trust";

export function SiteFooter() {
  const [trustConfig, setTrustConfig] = useState<TrustBadgeConfig>(() =>
    getTrustConfig(),
  );

  useEffect(() => {
    let active = true;
    loadTrustConfig()
      .then((nextConfig) => {
        if (active) setTrustConfig(nextConfig);
      })
      .catch(() => {
        if (active) setTrustConfig(getTrustConfig());
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <footer className="site-footer">
      <div>
        <strong>{strings.brand}</strong>
        <p>{strings.footerText}</p>
      </div>
      <div className="site-footer__links">
        <Link to="/store">{strings.store}</Link>
        <Link to="/cart">{strings.cart}</Link>
        <Link to="/account">{strings.account}</Link>
        <Link to="/admin/login">{strings.adminPayment}</Link>
        <span>{strings.footerContact}</span>
      </div>
      <TrustBadges config={trustConfig} />
    </footer>
  );
}
