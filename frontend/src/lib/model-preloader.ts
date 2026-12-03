const warmedModels = new Set<string>();

export function warmModelCache(modelFile: string): void {
  if (typeof window === "undefined" || warmedModels.has(modelFile)) return;
  warmedModels.add(modelFile);
  const schedule = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 120));
  schedule(() => {
    void fetch(modelFile, { cache: "force-cache" })
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(new Error("model unavailable"))))
      .catch(() => {
        warmedModels.delete(modelFile);
      });
  });
}
