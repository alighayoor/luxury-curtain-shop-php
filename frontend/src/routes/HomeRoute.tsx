import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ScrollVideoHero } from "../components/ScrollVideoHero";
import { LoadingFallback } from "../components/common/LoadingFallback";
import { ErrorState } from "../components/common/ErrorState";
import { setDocumentSeo } from "../lib/seo";
import { strings } from "../strings";
import { useSceneMetadata } from "../features/scene/use-scene-metadata";
import type { EnterStoreDetail } from "../types/scene";

const PilotScene = lazy(() =>
  import("../pages/PilotScene").then((module) => ({ default: module.PilotScene })),
);

export default function HomeRoute() {
  const navigate = useNavigate();
  const { metadata, error, retry } = useSceneMetadata();
  const [storePhase, setStorePhase] = useState<"closed" | "open" | "closing">("closed");
  const [handoffResetKey, setHandoffResetKey] = useState(0);
  const handoffScrollYRef = useRef(0);
  const historyPushedRef = useRef(false);
  const returnTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setDocumentSeo({
      title: "پرده‌فروشی مجلل | خرید پرده مدرن و سفارشی",
      description: "پرده‌های مدرن با انتخاب زنده رنگ، طرح و پارچه و خرید مطمئن اینترنتی",
      path: "/",
    });
  }, []);

  useEffect(
    () => () => {
      if (returnTimerRef.current !== null) window.clearTimeout(returnTimerRef.current);
    },
    [],
  );

  const handleEnterStore = useCallback((_detail: EnterStoreDetail) => {
    handoffScrollYRef.current = window.scrollY;
    if (!historyPushedRef.current) {
      window.history.pushState({ luxuryStoreHandoff: true }, "", "/store");
      historyPushedRef.current = true;
    }
    setStorePhase("open");
  }, []);

  const finishReturn = useCallback(() => {
    returnTimerRef.current = null;
    window.scrollTo({ top: 0, behavior: "auto" });
    if (historyPushedRef.current) {
      window.history.replaceState({}, "", "/");
      historyPushedRef.current = false;
    }
    setStorePhase("closed");
    setHandoffResetKey((current) => current + 1);
  }, []);

  const handleBack = useCallback(() => {
    if (storePhase !== "open") return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStorePhase("closing");
    if (reducedMotion) {
      finishReturn();
      return;
    }
    window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    returnTimerRef.current = window.setTimeout(finishReturn, 850);
  }, [finishReturn, storePhase]);

  if (error) {
    return (
      <div className="route-state">
        <ErrorState message={strings.videoError} onRetry={retry} />
      </div>
    );
  }

  if (!metadata) return <LoadingFallback />;

  return (
    <div className="home-route">
      <ScrollVideoHero
        metadata={metadata}
        onEnterStore={handleEnterStore}
        isStoreOpen={storePhase === "open"}
        handoffResetKey={handoffResetKey}
      />
      {storePhase !== "closed" && (
        <Suspense fallback={<LoadingFallback />}>
            <PilotScene
              metadata={metadata}
              isClosing={storePhase === "closing"}
              onBack={handleBack}
              onOpenProduct={(productId) => navigate(`/store/curtain/${productId}`)}
            />
        </Suspense>
      )}
    </div>
  );
}
