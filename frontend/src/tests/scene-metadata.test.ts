import { describe, expect, it } from "vitest";
import { loadSceneMetadata } from "../lib/scene-metadata";
import { sceneMetadataByTarget } from "../data/scene-metadata";

describe("scene metadata loading", () => {
  it("exports the loader used by the app", () => {
    expect(typeof loadSceneMetadata).toBe("function");
  });

  it("keeps both responsive scene contracts bundled", async () => {
    await expect(loadSceneMetadata("mobile")).resolves.toBe(sceneMetadataByTarget.mobile);
    await expect(loadSceneMetadata("desktop")).resolves.toBe(sceneMetadataByTarget.desktop);
  });
});
