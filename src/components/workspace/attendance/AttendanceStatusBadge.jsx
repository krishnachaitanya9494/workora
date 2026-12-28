"use client";

import {
  AlertCircle,
  CalendarOff,
  CheckCircle2,
  Clock,
  Coffee,
  HelpCircle,
  Moon,
  XCircle,
} from "lucide-react";
import { STATUS_SHORT_CODES } from "@/lib/attendanceDomain";

const STATUS_META = {
  Present: {
    bg: "var(--status-approved-bg)",
    text: "var(--status-approved-text)",
    border: "var(--status-approved-border)",
    Icon: CheckCircle2,
  },
  Absent: {
    bg: "var(--status-rejected-bg)",
    text: "var(--status-rejected-text)",
    border: "var(--status-rejected-border)",
    Icon: XCircle,
  },
  Late: {
    bg: "var(--status-pending-bg)",
    text: "var(--status-pending-text)",
    border: "var(--status-pending-border)",
    Icon: Clock,
  },
  "Half Day": {
    bg: "var(--status-submitted-bg)",
    text: "var(--status-submitted-text)",
    border: "var(--status-submitted-border)",
    Icon: Coffee,
  },
  Leave: {
    bg: "var(--status-submitted-bg)",
    text: "var(--status-submitted-text)",
    border: "var(--status-submitted-border)",
    Icon: CalendarOff,
  },
  Holiday: {
    bg: "var(--status-approved-bg)",
    text: "var(--status-approved-text)",
    border: "var(--status-approved-border)",
    Icon: CalendarOff,
  },
  "Weekly Off": {
    bg: "var(--status-draft-bg)",
    text: "var(--status-draft-text)",
    border: "var(--status-draft-border)",
    Icon: Moon,
  },
  "Missing Punch": {
    bg: "var(--status-rejected-bg)",
    text: "var(--status-rejected-text)",
    border: "var(--status-rejected-border)",
    Icon: AlertCircle,
  },
  "Pending Verification": {
    bg: "var(--status-pending-bg)",
    text: "var(--status-pending-text)",
    border: "var(--status-pending-border)",
    Icon: HelpCircle,
  },
};

export default function AttendanceStatusBadge({
  status = "Present",
  compact = false,
  className = "",
}) {
  const meta = STATUS_META[status] || STATUS_META.Present;
  const Icon = meta.Icon;
  const short = STATUS_SHORT_CODES[status] || status.slice(0, 2).toUpperCase();

  if (compact) {
    return (
      <span
        title={status}
        aria-label={status}
        className={`inline-flex h-7 min-w-8 items-center justify-center rounded-[6px] border px-1.5 font-mono text-[10px] font-bold tracking-tight ${className}`}
        style={{
          backgroundColor: meta.bg,
          color: meta.text,
          borderColor: meta.border,
        }}
      >
        {short}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-4 ${className}`}
      style={{
        backgroundColor: meta.bg,
        color: meta.text,
        borderColor: meta.border,
      }}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
