const adminSessionKey = "admin-session:v1";

function storage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

export function loginAdmin(username: string, password: string): boolean {
  const expectedUsername = import.meta.env.VITE_ADMIN_USERNAME ?? "admin";
  const expectedPassword = import.meta.env.VITE_ADMIN_PASSWORD ?? "admin1234";
  if (username.trim() !== expectedUsername || password !== expectedPassword) return false;
  storage()?.setItem(adminSessionKey, JSON.stringify({ authenticated: true, created_at: new Date().toISOString() }));
  return true;
}

export function isAdminAuthenticated(): boolean {
  try {
    const raw = storage()?.getItem(adminSessionKey);
    return Boolean(raw && (JSON.parse(raw) as { authenticated?: boolean }).authenticated);
  } catch {
    return false;
  }
}

export function logoutAdmin(): void {
  storage()?.removeItem(adminSessionKey);
}
