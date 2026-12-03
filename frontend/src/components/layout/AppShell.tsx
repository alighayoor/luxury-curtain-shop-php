import { Suspense, lazy, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { useUiStore } from "../../stores/ui-store";
import { strings } from "../../strings";

const ToastViewport = lazy(() =>
  import("../feedback/ToastViewport").then((module) => ({ default: module.ToastViewport })),
);

export function AppShell() {
  const hasToasts = useUiStore((state) => state.toasts.length > 0);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        {strings.accessibilitySkip}
      </a>
      <SiteHeader />
      <main id="main-content" className="app-main">
        <Outlet />
      </main>
      <SiteFooter />
      {!isOnline && (
        <div className="offline-banner" role="status">
          {strings.offline}
        </div>
      )}
      {hasToasts && (
        <Suspense fallback={null}>
          <ToastViewport />
        </Suspense>
      )}
    </div>
  );
}
