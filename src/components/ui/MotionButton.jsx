import { Link } from 'react-router-dom';

/** Stable label; all public interactions are handled by motion-buttons.css. */
export default function MotionButton({
  label,
  to,
  href,
  children,
  className = '',
  disabled = false,
  onClick,
  type = 'button',
  ...props
}) {
  const shared = {
    ...props,
    className: `jd-motion-button ${className}`.trim(),
    onClick: event => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      onClick?.(event);
    },
  };
  const content = <><span className="jd-motion-label">{label}</span>{children}</>;
  if (disabled && (to !== undefined || href !== undefined)) {
    return <a {...shared} role="link" aria-disabled="true" tabIndex={-1}>{content}</a>;
  }
  if (to !== undefined) return <Link {...shared} to={to}>{content}</Link>;
  if (href !== undefined) return <a {...shared} href={href}>{content}</a>;
  return <button {...shared} type={type} disabled={disabled}>{content}</button>;
}
