import { useCallback, useEffect, useState } from "react";
import { getSceneMetadata } from "../../data/scene-metadata";
import type { SceneVideoMetadata, VideoTarget } from "../../types/scene";

function getInitialTarget(): VideoTarget {
  if (typeof window === "undefined") return "mobile";
  return window.innerWidth <= 767 ? "mobile" : "desktop";
}

export function useSceneMetadata() {
  const [target, setTarget] = useState<VideoTarget>(getInitialTarget);

  useEffect(() => {
    const handleResize = () => setTarget(getInitialTarget());
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const metadata: SceneVideoMetadata = getSceneMetadata(target);
  const retry = useCallback(() => setTarget(getInitialTarget()), []);

  return {
    target,
    metadata,
    error: null,
    retry,
  };
}
