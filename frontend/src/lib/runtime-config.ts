const configuredBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").trim();
const demoFlag = (import.meta.env.VITE_USE_DEMO_API ?? "true").toLowerCase();

export const apiBaseUrl = configuredBaseUrl.replace(/\/$/, "");
export const useDemoApi = demoFlag !== "false";

export function apiUrl(path: string): string {
  return `${apiBaseUrl}${path}`;
}
