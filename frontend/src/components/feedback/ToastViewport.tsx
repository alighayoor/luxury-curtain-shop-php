import { Button, Glass } from "glisse";
import { useUiStore } from "../../stores/ui-store";
import { strings } from "../../strings";

export function ToastViewport() {
  const toasts = useUiStore((state) => state.toasts);
  const dismissToast = useUiStore((state) => state.dismissToast);

  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <Glass
          key={toast.id}
          variant="regular"
          className={`toast toast--${toast.tone}`}
          style={{ borderRadius: 18, padding: 14 }}
        >
          <span>{toast.message}</span>
          <Button
            size="sm"
            aria-label={strings.close}
            onClick={() => dismissToast(toast.id)}
          >
            {strings.close}
          </Button>
        </Glass>
      ))}
    </div>
  );
}
