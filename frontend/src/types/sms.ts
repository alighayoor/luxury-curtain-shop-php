export type SmsRegistrationMethod = "email" | "sms";
export type SmsOtpPurpose = "registration" | "login";
export type SmsVariableSeparator = ";" | ",";

export interface SmsGatewayConfig {
  enabled: boolean;
  username: string;
  api_key: string;
  body_id: number;
  template_title: string;
  template_text: string;
  otp_length: number;
  otp_ttl_seconds: number;
  resend_cooldown_seconds: number;
  max_attempts: number;
  variable_separator: SmsVariableSeparator;
  username_configured?: boolean;
  api_key_configured?: boolean;
}

export interface SmsOtpRequestResult {
  status: "sent";
  provider: "melipayamak";
  expires_in_seconds: number;
  resend_after_seconds: number;
  demo_code?: string;
}

export interface SmsOtpVerifyResult {
  status: "verified";
  phone: string;
  verification_token: string;
  expires_in_seconds: number;
}

export interface SmsOtpConsumeResult {
  status: "consumed";
  phone: string;
  purpose: SmsOtpPurpose;
}
