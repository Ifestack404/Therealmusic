// shadcn/ui-style component library for Soundforge (adapted patterns, own styling).
import { useEffect, useRef, useState } from "react";

export const Button = ({ variant = "default", size, className = "", ...p }) => (
  <button className={`ui-btn ui-btn-${variant}${size ? ` ui-btn-${size}` : ""} ${className}`} {...p} />
);
export const Badge = ({ children, variant = "default" }) => <span className={`ui-badge ui-badge-${variant}`}>{children}</span>;
export const Card = ({ children, className = "" }) => <div className={`ui-card ${className}`}>{children}</div>;
export const Input = (p) => <input className="ui-input" {...p} />;
export const Label = ({ children, htmlFor }) => <label className="ui-label" htmlFor={htmlFor}>{children}</label>;
export const Separator = () => <hr className="ui-separator" />;
export const Skeleton = ({ className = "" }) => <div className={`ui-skeleton ${className}`} aria-hidden="true" />;
export const Avatar = ({ name, background }) => (
  <span className="ui-avatar" style={{ background }} aria-hidden="true">{(name || "?").slice(0, 1).toUpperCase()}</span>
);
export const Progress = ({ value }) => (
  <div className="ui-progress" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin="0" aria-valuemax="100">
    <span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
  </div>
);
export function Switch({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label}
      className={`ui-switch${checked ? " on" : ""}`} onClick={() => onChange(!checked)}><span /></button>
  );
}
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="ui-tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t} role="tab" aria-selected={value === t}
          className={value === t ? "on" : ""} onClick={() => onChange(t)}>{t}</button>
      ))}
    </div>
  );
}
export function Accordion({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="ui-accordion">
      {items.map((item, i) => (
        <div key={item.q} className="ui-accordion-item">
          <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            {item.q}<span>{open === i ? "−" : "+"}</span>
          </button>
          {open === i && <p>{item.a}</p>}
        </div>
      ))}
    </div>
  );
}
export function Dialog({ open, onClose, title, children }) {
  useEffect(() => {
    const fn = (e) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="ui-overlay" onClick={onClose}>
      <div className="ui-dialog" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="ui-dialog-head"><strong>{title}</strong>
          <button onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}
export function DropdownMenu({ label, items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("click", fn);
    return () => document.removeEventListener("click", fn);
  }, []);
  return (
    <span className="ui-dropdown" ref={ref}>
      <button aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>{label}</button>
      {open && (
        <span className="ui-menu" role="menu">
          {items.map((item) => (
            <button key={item.label} role="menuitem" onClick={() => { item.onClick(); setOpen(false); }}>{item.label}</button>
          ))}
        </span>
      )}
    </span>
  );
}
export const Breadcrumb = ({ items }) => (
  <nav className="ui-breadcrumb" aria-label="Breadcrumb">
    {items.map((item, i) => (
      <span key={item}>{i > 0 && <span className="ui-crumb-sep">/</span>}{item}</span>
    ))}
  </nav>
);
export const Alert = ({ children }) => <div className="ui-alert" role="alert">{children}</div>;
export function Toast({ message }) {
  if (!message) return null;
  return <div className="ui-toast" role="status">{message}</div>;
}
