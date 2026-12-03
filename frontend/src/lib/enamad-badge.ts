import type { EnamadBadge } from "../types/trust";

const ENAMAD_HOST = "trustseal.enamad.ir";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function decodeHtmlAttribute(value: string): string {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", "\"")
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

function extractAttribute(
  html: string,
  tagName: "a" | "img",
  attributeName: "href" | "src",
): string | null {
  const tagPattern = new RegExp(`<${tagName}\\b[^>]*>`, "i");
  const tag = html.match(tagPattern)?.[0];
  if (!tag) return null;
  const attributePattern = new RegExp(
    `\\b${attributeName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,
    "i",
  );
  const match = tag.match(attributePattern);
  return match ? decodeHtmlAttribute(match[1] ?? match[2] ?? "") : null;
}

export function isTrustedEnamadUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.toLowerCase() === ENAMAD_HOST &&
      url.port === "" &&
      url.username === "" &&
      url.password === ""
    );
  } catch {
    return false;
  }
}

export function parseEnamadBadge(
  code: string,
  fallbackVerificationUrl = "",
): EnamadBadge | null {
  if (!code.trim()) return null;

  const codeHref = extractAttribute(code, "a", "href");
  if (!codeHref || !isTrustedEnamadUrl(codeHref)) return null;
  if (fallbackVerificationUrl && !isTrustedEnamadUrl(fallbackVerificationUrl)) {
    return null;
  }
  const verificationUrl = codeHref;

  const codeImageSource = extractAttribute(code, "img", "src");
  if (!codeImageSource || !isTrustedEnamadUrl(codeImageSource)) return null;

  return {
    verification_url: verificationUrl,
    image_url: codeImageSource,
  };
}

export function buildEnamadLogoUrl(verificationUrl: string): string | null {
  try {
    const url = new URL(verificationUrl);
    const id = url.searchParams.get("id");
    const code = url.searchParams.get("Code") ?? url.searchParams.get("p");
    if (!id || !code) return null;
    const logoUrl = new URL("https://trustseal.enamad.ir/logo.aspx");
    logoUrl.searchParams.set("id", id);
    logoUrl.searchParams.set(
      url.searchParams.has("Code") ? "Code" : "p",
      code,
    );
    return logoUrl.toString();
  } catch {
    return null;
  }
}

export function hasUnsafeEnamadMarkup(code: string): boolean {
  return (
    /<script\b/i.test(code) ||
    /\son[a-z]+\s*=/i.test(code) ||
    /javascript:/i.test(code)
  );
}

export function isPaymentVerificationUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    return (
      url.protocol === "https:" &&
      (hostname === "aqayepardakht.ir" ||
        hostname.endsWith(".aqayepardakht.ir")) &&
      url.port === "" &&
      url.username === "" &&
      url.password === ""
    );
  } catch {
    return false;
  }
}

export function isTrustConfig(value: unknown): value is Record<string, unknown> {
  return isRecord(value);
}
