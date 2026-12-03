import { strings } from "../../strings";

export interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  actionLabel?: string;
  onAction?: () => void;
}

export function ErrorState({
  message,
  onRetry,
  actionLabel,
  onAction,
}: ErrorStateProps) {
  return (
    <div className="error-state">
      <p>{message}</p>
      {onRetry && (
        <button className="native-button native-button--filled" type="button" onClick={onRetry}>
          {strings.retry}
        </button>
      )}
      {onAction && actionLabel && (
        <button className="native-button" type="button" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
