export type VideoTarget = "mobile" | "desktop";

export interface CameraPose {
  position: [number, number, number];
  quaternion: [number, number, number, number];
  fov_degrees: number;
  aspect: number;
  projection: "perspective";
}

export interface SceneVideoMetadata {
  schema_version: string;
  scene_id: string;
  target: VideoTarget;
  asset_status: "ready" | "pending_asset";
  source_file?: string;
  video_file: string;
  poster_file: string;
  poster_sources?: Array<{ src: string; width: number }>;
  asset_requirements?: {
    resolution: string;
    codec: string;
    audio: boolean;
    max_size_mb: number;
    must_not_crop_mobile_video: boolean;
  };
  fps: number;
  frame_count?: number;
  expected_frame_count?: number;
  start_time_seconds: number;
  end_time_seconds: number;
  expected_duration_seconds?: number;
  last_frame_index: number;
  scroll: {
    start_progress: number;
    end_progress: number;
  };
  camera_pose: CameraPose;
  renderer: {
    tone_mapping: string;
    exposure: number;
  };
  handoff: {
    event_name: "enter-store";
    trigger: string;
    fire_once: boolean;
    static_hold_seconds: number;
  };
}

export interface EnterStoreDetail {
  schemaVersion: string;
  sceneId: string;
  target: VideoTarget;
  cameraPose: CameraPose;
}
