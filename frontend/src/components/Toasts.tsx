import * as Toast from "@radix-ui/react-toast";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

interface ToastItem {
  id: number;
  message: string;
  error: boolean;
}

type Notify = (message: string, options?: { error?: boolean }) => void;

const ToastContext = createContext<Notify>(() => {});

let nextId = 1;

/** Short messages, bottom right, for 4 seconds (FRM-4). Errors carry a small coral label. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback<Notify>((message, options) => {
    setToasts((current) => [...current, { id: nextId++, message, error: Boolean(options?.error) }]);
  }, []);

  const remove = (id: number) => setToasts((current) => current.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={notify}>
      <Toast.Provider duration={4000} swipeDirection="right" label="Notification">
        {children}
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            className="toast"
            type={toast.error ? "foreground" : "background"}
            onOpenChange={(open) => {
              if (!open) remove(toast.id);
            }}
          >
            {toast.error && <span className="toast-tag">Error</span>}
            <Toast.Description>{toast.message}</Toast.Description>
          </Toast.Root>
        ))}
        <Toast.Viewport className="toast-viewport" />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}

export function useToast(): Notify {
  return useContext(ToastContext);
}
