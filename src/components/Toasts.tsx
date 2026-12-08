import { CheckCircle2, Info, XCircle, X } from "lucide-react";
import { useUiStore } from "../store/ui";

export function Toasts() {
  const toasts = useUiStore((s) => s.toastList);
  const dismiss = useUiStore((s) => s.dismissToast);
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div className={`toast toast-${toast.kind || "info"}`} key={toast.id}>
          <span className="toast-icon">
            {toast.kind === "success" ? (
              <CheckCircle2 size={16} />
            ) : toast.kind === "error" ? (
              <XCircle size={16} />
            ) : (
              <Info size={16} />
            )}
          </span>
          <span>{toast.message}</span>
          <button onClick={() => dismiss(toast.id)} aria-label="关闭提示">
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
