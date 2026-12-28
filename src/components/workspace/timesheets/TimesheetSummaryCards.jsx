"use client";

import {
  CheckCircle2,
  Clock,
  Flame,
  Hourglass,
  TrendingUp,
} from "lucide-react";

const ICON_MAP = {
  total: Clock,
  regular: CheckCircle2,
  overtime: Flame,
  pending: Hourglass,
  attendance: TrendingUp,
};

const TONE_MAP = {
  primary: {
    icon: "bg-[var(--status-submitted-bg)] text-[var(--status-submitted-text)]",
    bar: "bg-[var(--primary)]",
  },
  teal: {
    icon: "bg-[var(--status-approved-bg)] text-[var(--status-approved-text)]",
    bar: "bg-[var(--secondary)]",
  },
  amber: {
    icon: "bg-[var(--status-pending-bg)] text-[var(--status-pending-text)]",
    bar: "bg-amber-600",
  },
  info: {
    icon: "bg-[var(--status-submitted-bg)] text-[var(--status-submitted-text)]",
    bar: "bg-[var(--primary)]",
  },
  neutral: {
    icon: "bg-[var(--bg-surface-subtle)] text-[var(--text-muted)]",
    bar: "bg-[var(--border-strong)]",
  },
};

export default function TimesheetSummaryCards({
  totalHours = 0,
  regularHours = 0,
  overtimeHours = 0,
  pendingHours = 0,
  targetHours = 40,
  periodLabel = "Weekly",
  attendanceRate = null,
}) {
  const safeTotal = Number(totalHours) || 0;
  const safeRegular = Number(regularHours) || 0;
  const safeOvertime = Number(overtimeHours) || 0;
  const safePending = Number(pendingHours) || 0;
  const progressPct =
    targetHours > 0 ? Math.min(100, Math.round((safeTotal / targetHours) * 100)) : 0;

  const cards = [
    {
      id: "total",
      label: `${periodLabel} Hours Logged`,
      value: `${safeTotal.toFixed(safeTotal % 1 === 0 ? 0 : 1)}h`,
      meta:
        targetHours > 0
          ? `of ${targetHours}h target (${progressPct}%)`
          : "Recorded total",
      tone: TONE_MAP.primary,
      progress: targetHours > 0 ? progressPct : null,
    },
    {
      id: "regular",
      label: "Regular Hours",
      value: `${safeRegular.toFixed(safeRegular % 1 === 0 ? 0 : 1)}h`,
      meta:
        attendanceRate !== null
          ? `${attendanceRate}% attendance rate`
          : "Standard shift hours",
      tone: TONE_MAP.teal,
      progress:
        safeTotal > 0
          ? Math.min(100, Math.round((safeRegular / Math.max(safeTotal, targetHours || 1)) * 100))
          : 0,
    },
    {
      id: "overtime",
      label: "Overtime Hours",
      value: `${safeOvertime.toFixed(safeOvertime % 1 === 0 ? 0 : 1)}h`,
      meta: safeOvertime > 0 ? "Above daily policy limit" : "Within standard cap",
      tone: safeOvertime > 0 ? TONE_MAP.amber : TONE_MAP.neutral,
      progress:
        safeTotal > 0
          ? Math.min(100, Math.round((safeOvertime / Math.max(safeTotal, 1)) * 100))
          : 0,
    },
    {
      id: "pending",
      label: "Pending Submission",
      value: `${safePending.toFixed(safePending % 1 === 0 ? 0 : 1)}h`,
      meta: safePending > 0 ? "Draft / awaiting approval" : "All hours approved",
      tone: safePending > 0 ? TONE_MAP.info : TONE_MAP.teal,
      progress:
        safeTotal > 0
          ? Math.min(100, Math.round((safePending / Math.max(safeTotal, 1)) * 100))
          : 0,
    },
  ];

  return (
    <section
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="Timesheet Hour Summary"
    >
      {cards.map((card) => {
        const Icon = ICON_MAP[card.id] || Clock;
        return (
          <div
            key={card.id}
            className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4.5 py-4 shadow-[var(--shadow-xs)] transition-all hover:-translate-y-px hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-sm)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {card.label}
              </span>
              <span
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${card.tone.icon}`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
              </span>
            </div>
            <span className="font-mono text-[26px] font-bold leading-tight tracking-tight tabular-nums text-[var(--text-primary)]">
              {card.value}
            </span>
            <span className="text-xs text-[var(--text-muted)]">{card.meta}</span>
            {card.progress !== null && (
              <div
                aria-hidden="true"
                className="mt-1 h-[5px] w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${card.tone.bar}`}
                  style={{ width: `${card.progress}%` }}
                />
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
