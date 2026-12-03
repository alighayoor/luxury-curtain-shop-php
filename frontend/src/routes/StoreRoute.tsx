import { lazy, Suspense, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ErrorState } from "../components/common/ErrorState";
import { LoadingFallback } from "../components/common/LoadingFallback";
import { setDocumentSeo } from "../lib/seo";
import { strings } from "../strings";
import { useSceneMetadata } from "../features/scene/use-scene-metadata";

const PilotScene = lazy(() =>
  import("../pages/PilotScene").then((module) => ({ default: module.PilotScene })),
);

export default function StoreRoute() {
  const navigate = useNavigate();
  useEffect(() => {
    setDocumentSeo({
      title: "فروشگاه پرده‌های مدرن | پرده‌فروشی مجلل",
      description: "شش مدل پرده مدرن با رنگ، طرح و پارچه قابل تغییر در نمایشگاه تعاملی",
      path: "/store",
    });
  }, []);

  const { metadata, error, retry } = useSceneMetadata();

  if (error) {
    return (
      <div className="route-state">
        <ErrorState message={strings.catalogError} onRetry={retry} />
      </div>
    );
  }

  if (!metadata) return <LoadingFallback />;

  return (
    <div className="store-route">
      <Suspense fallback={<LoadingFallback />}>
          <PilotScene
            metadata={metadata}
            onBack={() => navigate("/")}
            onOpenProduct={(productId) => navigate(`/store/curtain/${productId}`)}
          />
      </Suspense>
    </div>
  );
}
