export interface TrustBadgeConfig {
  enamad_enabled: boolean;
  enamad_link: string;
  enamad_code: string;
  payment_badge_enabled: boolean;
  payment_verification_url: string;
}

export interface EnamadBadge {
  verification_url: string;
  image_url: string;
}
