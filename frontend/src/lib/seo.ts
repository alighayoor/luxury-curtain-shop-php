const configuredSiteUrl = (import.meta.env.VITE_SITE_URL ?? "https://luxury-curtain-shop.ir").replace(/\/$/, "");

export const siteUrl = configuredSiteUrl;

export interface DocumentSeoInput {
  title: string;
  description: string;
  path: string;
  image?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

function setMeta(name: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.name = name;
    document.head.appendChild(element);
  }
  element.content = content;
}

function setProperty(property: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute("property", property);
    document.head.appendChild(element);
  }
  element.content = content;
}

export function setDocumentSeo(input: DocumentSeoInput): void {
  const canonicalUrl = `${siteUrl}${input.path.startsWith("/") ? input.path : `/${input.path}`}`;
  const imageUrl = input.image ? `${siteUrl}${input.image}` : `${siteUrl}/video/poster_scene-01-desktop-1280.webp`;
  document.title = input.title;
  setMeta("description", input.description);
  setProperty("og:title", input.title);
  setProperty("og:description", input.description);
  setProperty("og:url", canonicalUrl);
  setProperty("og:image", imageUrl);
  setProperty("og:locale", "fa_IR");
  setMeta("twitter:card", "summary_large_image");
  setMeta("twitter:title", input.title);
  setMeta("twitter:description", input.description);
  setMeta("twitter:image", imageUrl);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalUrl;

  let script = document.head.querySelector<HTMLScriptElement>("#route-json-ld");
  if (input.jsonLd) {
    if (!script) {
      script = document.createElement("script");
      script.id = "route-json-ld";
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(input.jsonLd);
  } else {
    script?.remove();
  }
}
