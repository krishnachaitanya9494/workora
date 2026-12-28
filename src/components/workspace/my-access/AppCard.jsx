"use client";

import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Settings,
  Timer,
  Users,
} from "lucide-react";

const ICON_MAP = {
  Clock,
  CalendarDays,
  Timer,
  Users,
  ClipboardCheck,
  AlertTriangle,
  CalendarClock,
  BarChart3,
  Settings,
};

export default function AppCard({ app, onOpenApp }) {
  const Icon = ICON_MAP[app.icon] || Clock;

  return (
    <button
      type="button"
      onClick={() => onOpenApp(app)}
      className="group relative flex cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 pb-4.5 pt-5.5 text-center shadow-[var(--shadow-xs)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--primary)] hover:bg-[var(--bg-canvas)] hover:shadow-[var(--shadow-md)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
    >
      {typeof app.badgeCount === "number" && app.badgeCount > 0 && (
        <span
          aria-label={`${app.badgeCount} pending`}
          className="absolute right-2 top-2 h-5 min-w-5 rounded-full bg-red-600 px-1.5 text-center text-[11px] font-bold leading-5 text-white"
        >
          {app.badgeCount}
        </span>
      )}

      <div
        className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)]"
        style={{ backgroundColor: app.iconBg || "var(--primary-soft)" }}
      >
        <Icon
          className="h-5.5 w-5.5"
          strokeWidth={2}
          style={{ color: app.iconColor || "var(--primary-text)" }}
        />
      </div>

      <div className="flex max-w-full flex-col items-center gap-1">
        <span className="text-[13px] font-semibold leading-tight text-[var(--text-primary)] group-hover:text-[var(--primary-text)]">
          {app.name}
        </span>
        {app.category && (
          <span className="rounded-[4px] bg-[var(--bg-surface-subtle)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--text-muted)] group-hover:bg-[var(--primary-soft)] group-hover:text-[var(--primary-text)]">
            {app.category}
          </span>
        )}
      </div>
    </button>
  );
}
