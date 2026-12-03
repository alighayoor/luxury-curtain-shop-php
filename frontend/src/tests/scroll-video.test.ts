import { describe, expect, it } from "vitest";
import {
  clampProgress,
  createEnterStoreDetail,
  getVideoTimeForProgress,
  shouldDispatchEnterStore,
} from "../lib/scroll-video";
import type { SceneVideoMetadata } from "../types/scene";

const metadata: SceneVideoMetadata = {
  schema_version: "scene-01.v1",
  scene_id: "scene-01",
  target: "mobile",
  asset_status: "ready",
  video_file: "/video/scene-01-mobile.mp4",
  poster_file: "/video/poster_scene-01-mobile.webp",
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
};

describe("scroll video contract", () => {
  it("clamps progress to the valid range", () => {
    expect(clampProgress(-1)).toBe(0);
    expect(clampProgress(0.4)).toBe(0.4);
    expect(clampProgress(2)).toBe(1);
  });

  it("maps scroll progress to video time", () => {
    expect(getVideoTimeForProgress(0, metadata)).toBe(0);
    expect(getVideoTimeForProgress(1, metadata)).toBeCloseTo(7.959);
    expect(getVideoTimeForProgress(0.5, metadata)).toBeCloseTo(3.9795);
  });

  it("dispatches enter-store once at the handoff threshold", () => {
    expect(shouldDispatchEnterStore(0.998, false)).toBe(false);
    expect(shouldDispatchEnterStore(0.999, false)).toBe(true);
    expect(shouldDispatchEnterStore(1, true)).toBe(false);
  });

  it("creates a typed handoff detail", () => {
    expect(createEnterStoreDetail(metadata)).toEqual({
      schemaVersion: "scene-01.v1",
      sceneId: "scene-01",
      target: "mobile",
      cameraPose: metadata.camera_pose,
    });
  });
});
