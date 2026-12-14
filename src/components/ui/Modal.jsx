import { useEffect, useRef } from "react";
import useToast from "../../hooks/useToast";
import ToastContainer from "./ToastContainer";

// Mount only while open. Native dialog provides focus trapping and background inertness.
export default function Modal({ children, labelledBy, onClose, busy = false, mobileSheet = false, wide = false, toastScope }) {
  const dialogRef = useRef(null);
  const pointerStartedOutside = useRef(false);
  const { clearScope } = useToast();
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (toastScope) clearScope(toastScope);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected && !previousFocus.closest("[inert]")) previousFocus.focus({ preventScroll: true });
    };
  }, [clearScope, toastScope]);
  function close() { if (!busy) onClose(); }
  return <dialog ref={dialogRef} className={`jd-feedback-dialog${mobileSheet ? " jd-feedback-dialog--sheet" : ""}${wide ? " jd-feedback-dialog--wide" : ""}`}
    aria-labelledby={labelledBy} onCancel={event => { event.preventDefault(); close(); }}
    onPointerDown={event => { pointerStartedOutside.current = event.target === event.currentTarget; }}
    onClick={event => { if (pointerStartedOutside.current && event.target === event.currentTarget) close(); pointerStartedOutside.current = false; }}>
    {mobileSheet && <div className="jd-sheet-handle" aria-hidden="true" />}
    <div className="jd-feedback-panel">{children}</div>
    {toastScope && <ToastContainer scope={toastScope} inDialog />}
  </dialog>;
}
