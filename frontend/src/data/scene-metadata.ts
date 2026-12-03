import type { SceneVideoMetadata, VideoTarget } from "../types/scene";

export const sceneMetadataByTarget: Record<VideoTarget, SceneVideoMetadata> = {
  mobile: {
    schema_version: "scene-01.v1",
    scene_id: "scene-01",
    target: "mobile",
    asset_status: "ready",
    source_file: "/assets/video/scene-01-mobile-source.mp4",
    video_file: "/video/scene-01-mobile.mp4",
    poster_file: "/video/poster_scene-01-mobile.webp",
    poster_sources: [
      { src: "/video/poster_scene-01-mobile-360.webp", width: 360 },
      { src: "/video/poster_scene-01-mobile-720.webp", width: 720 },
      { src: "/video/poster_scene-01-mobile-1080.webp", width: 1080 },
    ],
    fps: 24,
    frame_count: 191,
    start_time_seconds: 0,
    end_time_seconds: 7.959,
    last_frame_index: 190,
    scroll: { start_progress: 0, end_progress: 1 },
    camera_pose: {
      position: [0, 1.6, 1.8],
      quaternion: [0, 0, 0, 1],
      fov_degrees: 50,
      aspect: 0.5625,
      projection: "perspective",
    },
    renderer: { tone_mapping: "ACESFilmic", exposure: 1 },
    handoff: {
      event_name: "enter-store",
      trigger: "scrollProgress >= 0.999",
      fire_once: true,
      static_hold_seconds: 0.23,
    },
  },
  desktop: {
    schema_version: "scene-01.v1",
    scene_id: "scene-01",
    target: "desktop",
    asset_status: "ready",
    source_file: "/assets/video/scene-01-desktop-source.mp4",
    video_file: "/video/scene-01-desktop.mp4",
    poster_file: "/video/poster_scene-01-desktop.webp",
    poster_sources: [
      { src: "/video/poster_scene-01-desktop-640.webp", width: 640 },
      { src: "/video/poster_scene-01-desktop-960.webp", width: 960 },
      { src: "/video/poster_scene-01-desktop-1280.webp", width: 1280 },
      { src: "/video/poster_scene-01-desktop-1920.webp", width: 1920 },
    ],
    fps: 24,
    frame_count: 192,
    start_time_seconds: 0,
    end_time_seconds: 8,
    last_frame_index: 191,
    scroll: { start_progress: 0, end_progress: 1 },
    camera_pose: {
      position: [0, 1.6, 1.8],
      quaternion: [0, 0, 0, 1],
      fov_degrees: 50,
      aspect: 1.777777778,
      projection: "perspective",
    },
    renderer: { tone_mapping: "ACESFilmic", exposure: 1 },
    handoff: {
      event_name: "enter-store",
      trigger: "scrollProgress >= 0.999",
      fire_once: true,
      static_hold_seconds: 0.25,
    },
    asset_requirements: {
      resolution: "1920x1080",
      codec: "H.264",
      audio: false,
      max_size_mb: 15,
      must_not_crop_mobile_video: true,
    },
  },
};

export function getSceneMetadata(target: VideoTarget): SceneVideoMetadata {
  return sceneMetadataByTarget[target];
}
