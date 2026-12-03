// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  hasUnsafeEnamadMarkup,
  isPaymentVerificationUrl,
  parseEnamadBadge,
} from "../lib/enamad-badge";
import {
  defaultTrustConfig,
  getTrustConfig,
  resetTrustConfig,
  saveTrustConfig,
  validateTrustConfig,
} from "../lib/trust-config";

const modernCode = `
  <a referrerpolicy="origin" target="_blank"
     href="https://trustseal.enamad.ir/u?id=12345&amp;Code=abc">
    <img referrerpolicy="origin"
         src="https://trustseal.enamad.ir/logo.aspx?id=12345&amp;Code=abc"
         alt="" />
  </a>
`;

const legacyCode = `
  <a href="https://trustseal.enamad.ir/Verify.aspx?id=9876&p=legacy">
    <img src="https://trustseal.enamad.ir/logo.aspx?id=9876&p=legacy" alt="" />
  </a>
`;

describe("trust badge configuration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetTrustConfig();
  });

  it("parses the official modern eNamad code without injecting HTML", () => {
    expect(parseEnamadBadge(modernCode)).toEqual({
      verification_url:
        "https://trustseal.enamad.ir/u?id=12345&Code=abc",
      image_url:
        "https://trustseal.enamad.ir/logo.aspx?id=12345&Code=abc",
    });
  });

  it("accepts the older official verification and logo URL format", () => {
    expect(parseEnamadBadge(legacyCode)).toEqual({
      verification_url:
        "https://trustseal.enamad.ir/Verify.aspx?id=9876&p=legacy",
      image_url:
        "https://trustseal.enamad.ir/logo.aspx?id=9876&p=legacy",
    });
  });

  it("rejects unofficial domains and executable markup", () => {
    const hostileCode = modernCode
      .replaceAll("trustseal.enamad.ir", "attacker.example")
      .replace("<a ", '<a onclick="alert(1)" ');
    expect(parseEnamadBadge(hostileCode)).toBeNull();
    expect(hasUnsafeEnamadMarkup(hostileCode)).toBe(true);
    expect(hasUnsafeEnamadMarkup(modernCode)).toBe(false);
  });

  it("validates Aqaye Pardakht verification links and persists demo settings", async () => {
    expect(
      isPaymentVerificationUrl(
        "https://aqayepardakht.ir/verify/gateway-123",
      ),
    ).toBe(true);
    expect(
      isPaymentVerificationUrl("http://aqayepardakht.ir/verify/gateway-123"),
    ).toBe(false);

    const config = {
      ...defaultTrustConfig,
      enamad_enabled: true,
      enamad_link:
        "https://trustseal.enamad.ir/u?id=12345&Code=abc",
      enamad_code: modernCode,
      payment_badge_enabled: true,
      payment_verification_url:
        "https://panel.aqayepardakht.ir/trust/gateway-123",
    };
    expect(validateTrustConfig(config)).toEqual([]);
    await saveTrustConfig(config);
    expect(getTrustConfig()).toEqual(config);
  });

  it("reports invalid fields before saving", () => {
    const invalid = {
      ...defaultTrustConfig,
      enamad_enabled: true,
      enamad_link: "https://example.com",
      enamad_code: "<script>alert(1)</script>",
      payment_badge_enabled: true,
      payment_verification_url: "javascript:alert(1)",
    };
    expect(validateTrustConfig(invalid)).toEqual(
      expect.arrayContaining([
        "enamad_link",
        "enamad_code",
        "payment_verification_url",
      ]),
    );
  });
});
