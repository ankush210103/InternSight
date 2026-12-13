import React, { useEffect, useId, useRef, useState } from "react";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Animates a number from its previous value to `target`
export function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(prefersReducedMotion() ? target : 0);
  const from = useRef(0);

  useEffect(() => {
    if (prefersReducedMotion() || typeof target !== "number") {
      setValue(target);
      return undefined;
    }
    const start = performance.now();
    const initial = from.current;
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(initial + (target - initial) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}

/* Stat card with an icon, accent color and an animated number */
export const StatCard = ({ label, value, suffix = "", icon, color, soft, note, index = 0 }) => {
  const shown = useCountUp(typeof value === "number" ? value : 0);
  return (
    <div className="stat animate-in" style={{ "--i": index, "--accent-soft": soft }}>
      <div className="stat-top">
        <span className="icon-badge" style={{ background: soft, color }}>{icon}</span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">
        {typeof value === "number" ? `${shown}${suffix}` : value}
      </div>
      {note && <div className="stat-note">{note}</div>}
    </div>
  );
};

/* Circular progress ring; percent may be null (no data) */
export const ProgressRing = ({ percent, size = 92, stroke = 9, color, label }) => {
  const gradientId = `ring-${useId().replace(/:/g, "")}`;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    // Start empty, then animate to the value on the next frame
    const id = requestAnimationFrame(() => setDrawn(percent ?? 0));
    return () => cancelAnimationFrame(id);
  }, [percent]);
  const shown = useCountUp(percent ?? 0);

  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6d4aff" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        <circle
          className="ring-value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          stroke={color || `url(#${gradientId})`}
          strokeDasharray={c}
          strokeDashoffset={c - (c * drawn) / 100}
        />
      </svg>
      <span className="ring-label">{percent === null || percent === undefined ? "–" : `${shown}%`}</span>
    </div>
  );
};

/* Colored initial for a company, stable per name */
const PALETTE = [
  ["#e8f0fe", "#2563eb"],
  ["#f0eaff", "#6d4aff"],
  ["#e3f8f0", "#0f8a5f"],
  ["#fef3dc", "#b45309"],
  ["#fdecec", "#dc2626"],
  ["#e0f7fb", "#0e7490"],
  ["#fce7f3", "#be185d"],
];

export const CompanyAvatar = ({ name = "" }) => {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const [bg, fg] = PALETTE[hash % PALETTE.length];
  return (
    <span className="company-avatar" style={{ background: bg, color: fg }} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
};

/* Shimmering placeholder block */
export const Skeleton = ({ height = 16, width = "100%", style }) => (
  <div className="skeleton" style={{ height, width, ...style }} aria-hidden="true" />
);

/* Page title with optional subtitle and actions */
export const PageHead = ({ title, subtitle, children }) => (
  <div className="page-head animate-in">
    <div>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
    {children && <div className="row">{children}</div>}
  </div>
);
