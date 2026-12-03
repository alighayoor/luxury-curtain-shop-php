import type { SceneVideoMetadata, VideoTarget } from "../types/scene";
import { getSceneMetadata } from "../data/scene-metadata";

export async function loadSceneMetadata(
  target: VideoTarget,
  _signal?: AbortSignal,
): Promise<SceneVideoMetadata> {
  return getSceneMetadata(target);
}
