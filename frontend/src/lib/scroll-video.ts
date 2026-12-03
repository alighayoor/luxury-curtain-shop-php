import type { EnterStoreDetail, SceneVideoMetadata } from "../types/scene";

export const ENTER_STORE_EVENT = "enter-store";
export const ENTER_STORE_THRESHOLD = 0.999;

export function clampProgress(progress: number): number {
  return Math.min(1, Math.max(0, progress));
}

export function getVideoTimeForProgress(
  progress: number,
  metadata: Pick<SceneVideoMetadata, "start_time_seconds" | "end_time_seconds">,
): number {
  const normalized = clampProgress(progress);
  const start = metadata.start_time_seconds;
  const end = metadata.end_time_seconds;
  return start + (end - start) * normalized;
}

export function shouldDispatchEnterStore(
  progress: number,
  hasDispatched: boolean,
): boolean {
  return !hasDispatched && progress >= ENTER_STORE_THRESHOLD;
}

export function createEnterStoreDetail(
  metadata: SceneVideoMetadata,
): EnterStoreDetail {
  return {
    schemaVersion: metadata.schema_version,
    sceneId: metadata.scene_id,
    target: metadata.target,
    cameraPose: metadata.camera_pose,
  };
}
