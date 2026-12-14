import { useEffect, useRef, useState } from "react";

const SYMBOLS = { success: "✓", error: "×", warning: "!", info: "i" };

export default function Toast({ toast, onDismiss }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const remaining = useRef(toast.duration);
  const paused = hovered || focused;
  const { id, duration } = toast;
  useEffect(() => {
    if (paused || duration === 0) return undefined;
    const started = performance.now();
    const timer = window.setTimeout(() => onDismiss(id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (performance.now() - started));
    };
  }, [paused, duration, id, onDismiss]);

  return <div className={`jd-toast jd-toast--${toast.type}`} onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
    <div className="jd-toast-body">
      <span className="jd-toast-symbol" aria-hidden="true">{SYMBOLS[toast.type]}</span>
      <div className="jd-toast-copy" role={toast.announce ? (toast.type === "error" ? "alert" : "status") : undefined}>
        <strong>{toast.title}</strong>{toast.message && <p>{toast.message}</p>}
      </div>
      <button type="button" className="jd-feedback-close" aria-label={`Cerrar aviso: ${toast.title}`} onClick={() => onDismiss(id)}>×</button>
    </div>
    {duration > 0 && <div aria-hidden="true" className="jd-toast-progress" style={{ animationDuration: `${duration}ms`, animationPlayState: paused ? "paused" : "running" }} />}
  </div>;
}
