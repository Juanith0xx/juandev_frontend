import useToast from "../../hooks/useToast";
import Toast from "./Toast";

export default function ToastContainer({ scope = "global", inDialog = false }) {
  const { toasts, dismiss } = useToast();
  const visible = toasts.filter(item => item.scope === scope);
  if (!visible.length) return null;
  return <div className={`jd-toast-container${inDialog ? " jd-toast-container--dialog" : ""}`} aria-label="Notificaciones">
    {visible.map(toast => <Toast key={toast.id} toast={toast} onDismiss={dismiss} />)}
  </div>;
}
