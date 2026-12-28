"use client";

import {
  AlertCircle,
  CalendarOff,
  CheckCircle2,
  Clock,
  HelpCircle,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";

export default function AttendanceDashboard({
  kpis,
  activeStatusFilter = "All",
  onSelectStatus,
  dateLabel,
}) {
  const cards = [
    {
      id: "All",
      label: "Total Deployed",
      value: kpis.total,
      Icon: Users,
      tone: "text-[var(--text-primary)]",
      iconBg: "bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]",
    },
    {
      id: "Present",
      label: "Present Today",
      value: kpis.present,
      Icon: CheckCircle2,
      tone: "text-[var(--status-approved-text)]",
      iconBg: "bg-[var(--status-approved-bg)] text-[var(--status-approved-text)]",
    },
    {
      id: "Absent",
      label: "Absent Today",
      value: kpis.absent,
      Icon: XCircle,
      tone: "text-[var(--status-rejected-text)]",
      iconBg: "bg-[var(--status-rejected-bg)] text-[var(--status-rejected-text)]",
    },
    {
      id: "Late",
      label: "Late Arrivals",
      value: kpis.late,
      Icon: Clock,
      tone: "text-[var(--status-pending-text)]",
      iconBg: "bg-[var(--status-pending-bg)] text-[var(--status-pending-text)]",
    },
    {
      id: "Leave",
      label: "On Leave",
      value: kpis.onLeave,
      Icon: CalendarOff,
      tone: "text-[var(--status-submitted-text)]",
      iconBg: "bg-[var(--status-submitted-bg)] text-[var(--status-submitted-text)]",
    },
    {
      id: "Missing Punch",
      label: "Missing Punches",
      value: kpis.missingPunches,
      Icon: AlertCircle,
      tone: "text-[var(--status-rejected-text)]",
      iconBg: "bg-[var(--status-rejected-bg)] text-[var(--status-rejected-text)]",
    },
    {
      id: "AttendancePct",
      filterValue: "All",
      label: "Attendance %",
      value: `${kpis.attendancePct}%`,
      Icon: TrendingUp,
      tone: "text-[var(--primary-text)]",
      iconBg: "bg-[var(--primary-soft)] text-[var(--primary-text)]",
    },
    {
      id: "Pending Verification",
      label: "Pending Verification",
      value: kpis.pendingVerification,
      Icon: HelpCircle,
      tone: "text-[var(--status-pending-text)]",
      iconBg: "bg-[var(--status-pending-bg)] text-[var(--status-pending-text)]",
    },
  ];

  return (
    <section aria-label={`Attendance KPIs for ${dateLabel || "selected date"}`}>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
        {cards.map((card) => {
          const Icon = card.Icon;
          const targetFilter = card.filterValue ?? card.id;
          const isSelected =
            card.id !== "AttendancePct" &&
            activeStatusFilter === targetFilter &&
            targetFilter !== "All";

          return (
            <button
              key={card.id}
              type="button"
              onClick={() =>
                onSelectStatus(
                  activeStatusFilter === targetFilter ? "All" : targetFilter
                )
              }
              title={`Filter by ${card.label}`}
              className={`flex cursor-pointer flex-col gap-1.5 rounded-[10px] border p-3 text-left transition-all hover:border-[var(--primary)] hover:shadow-[var(--shadow-xs)] focus-visible:outline-2 focus-visible:outline-[var(--primary)] ${
                isSelected
                  ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-[10.5px] font-medium text-[var(--text-muted)]">
                  {card.label}
                </span>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] ${card.iconBg}`}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>
              <span
                className={`font-mono text-lg font-semibold leading-none tabular-nums ${card.tone}`}
              >
                {card.value}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
