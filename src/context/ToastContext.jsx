import { useCallback, useMemo, useRef, useState } from "react";
import { ToastContext } from "../hooks/useToast";

const TYPES = new Set(["success", "error", "warning", "info"]);
const DEFAULT_DURATION = { success: 5000, error: 8500, warning: 7500, info: 6000 };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const sequence = useRef(0);
  const dismiss = useCallback(id => setToasts(current => current.filter(item => item.id !== id)), []);
  const clearScope = useCallback(scope => setToasts(current => current.filter(item => item.scope !== scope)), []);
  const notify = useCallback(({ type = "info", title, message = "", scope = "global", duration, announce = true }) => {
    const kind = TYPES.has(type) ? type : "info";
    const id = ++sequence.current;
    const toast = { id, type: kind, title: String(title || "Información"), message: String(message || ""), scope,
      duration: Number.isFinite(duration) ? Math.max(0, duration) : DEFAULT_DURATION[kind], announce };
    setToasts(current => {
      const same = current.some(item => item.scope === scope && item.type === kind && item.title === toast.title && item.message === toast.message);
      if (same) return current;
      const other = current.filter(item => item.scope !== scope);
      return [...other, ...(scope === "global" ? current.filter(item => item.scope === scope).slice(-2) : []), toast];
    });
  }, []);
  const value = useMemo(() => ({ toasts, notify, dismiss, clearScope }), [toasts, notify, dismiss, clearScope]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
