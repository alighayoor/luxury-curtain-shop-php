import { strings } from "../../strings";

export function LoadingFallback() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      <span className="route-loading__spinner" aria-hidden="true" />
      <span>{strings.routeFallback}</span>
    </div>
  );
}
