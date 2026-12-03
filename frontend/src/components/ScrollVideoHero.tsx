import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { EnterStoreDetail, SceneVideoMetadata } from "../types/scene";
import {
  ENTER_STORE_EVENT,
  createEnterStoreDetail,
  getVideoTimeForProgress,
  shouldDispatchEnterStore,
} from "../lib/scroll-video";
import { strings } from "../data/strings";

gsap.registerPlugin(ScrollTrigger);

function posterSourceSet(metadata: SceneVideoMetadata): string | undefined {
  const densities: Record<number, number> =
    metadata.target === "mobile"
      ? { 360: 1, 720: 2, 1080: 3 }
      : { 640: 1, 960: 1.5, 1280: 2, 1920: 3 };
  return metadata.poster_sources
    ?.map((source) => `${source.src} ${densities[source.width] ?? 1}x`)
    .join(", ");
}

function posterFallback(metadata: SceneVideoMetadata): string {
  const preferredWidth = metadata.target === "mobile" ? 720 : 1280;
  return metadata.poster_sources?.find((source) => source.width === preferredWidth)?.src ?? metadata.poster_file;
}

export interface ScrollVideoHeroProps {
  metadata: SceneVideoMetadata;
  onEnterStore?: (detail: EnterStoreDetail) => void;
  isStoreOpen?: boolean;
  handoffResetKey?: number;
}

export function ScrollVideoHero({
  metadata,
  onEnterStore,
  isStoreOpen = false,
  handoffResetKey = 0,
}: ScrollVideoHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasDispatchedRef = useRef(false);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [hasVideoError, setHasVideoError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      setIsVideoReady(true);
      video.currentTime = metadata.start_time_seconds;
    };
    const handleError = () => setHasVideoError(true);

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("error", handleError);
    void video.load();

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("error", handleError);
    };
  }, [metadata.start_time_seconds]);

  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.2,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const progress = Math.min(1, Math.max(0, self.progress));
        const targetTime = getVideoTimeForProgress(progress, metadata);

        if (
          Number.isFinite(targetTime) &&
          Math.abs(video.currentTime - targetTime) > 1 / 60
        ) {
          video.currentTime = targetTime;
        }

        if (shouldDispatchEnterStore(progress, hasDispatchedRef.current)) {
          hasDispatchedRef.current = true;
          const detail = createEnterStoreDetail(metadata);
          onEnterStore?.(detail);
          window.dispatchEvent(
            new CustomEvent<EnterStoreDetail>(ENTER_STORE_EVENT, { detail }),
          );
        }
      },
    });

    return () => trigger.kill();
  }, [metadata, onEnterStore]);

  useEffect(() => {
    hasDispatchedRef.current = false;
  }, [handoffResetKey]);

  return (
    <section ref={sectionRef} className="hero-track">
      <div
        className={`hero ${isStoreOpen ? "hero--handoff" : ""}`}
      aria-label={strings.cinematicEntryLabel}
      aria-hidden={isStoreOpen}
    >
      <picture className="hero__poster">
        {posterSourceSet(metadata) && (
          <source
            type="image/webp"
            srcSet={posterSourceSet(metadata)}
            sizes="100vw"
          />
        )}
        <img
          src={posterFallback(metadata)}
          alt=""
          width={metadata.target === "mobile" ? 720 : 1280}
          height={metadata.target === "mobile" ? 1280 : 720}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
        />
      </picture>

      <video
        ref={videoRef}
        className="hero__video"
        data-glisse-backdrop=""
        src={metadata.video_file}
        muted
        playsInline
        preload="metadata"
        aria-label={strings.entryVideoLabel}
      />

      <div className="hero__veil" aria-hidden="true" />

      <div className="hero__panel">
        <p className="hero__eyebrow">پرده‌فروشی مجلل</p>
        <h1 className="hero__title">فضایی روشن، آرام و حرفه‌ای</h1>
        <p className="hero__hint">{strings.scrollHint}</p>
      </div>

      <div className="hero__status" aria-live="polite">
        {!isVideoReady && !hasVideoError && <span>{strings.loadingVideo}</span>}
        {hasVideoError && <span>{strings.videoError}</span>}
      </div>
      </div>
    </section>
  );
}
