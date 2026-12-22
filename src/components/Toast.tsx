import type { ToastMessage } from '../types/note';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const handleAction = () => {
    toast.onAction?.();
    onDismiss();
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom,0px))] z-40 flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div className="animate-toast-up pointer-events-auto flex max-w-[340px] items-center gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-toast)] px-4 py-2.5 text-[14px] text-[var(--text-toast)] shadow-[var(--popover-shadow)] backdrop-blur-md">
        <span className="truncate">{toast.text}</span>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={handleAction}
            className="-my-1 -mr-1 min-h-[36px] shrink-0 rounded-lg px-2 text-[14px] font-medium text-[var(--text-toast-action)] transition-opacity active:opacity-70"
          >
            {toast.actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
