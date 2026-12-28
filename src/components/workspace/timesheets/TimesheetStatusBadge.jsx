"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileEdit,
  Send,
  XCircle,
} from "lucide-react";

const CONFIG = {
  Approved: {
    bg: "var(--status-approved-bg)",
    text: "var(--status-approved-text)",
    border: "var(--status-approved-border)",
    Icon: CheckCircle2,
  },
  Submitted: {
    bg: "var(--status-submitted-bg)",
    text: "var(--status-submitted-text)",
    border: "var(--status-submitted-border)",
    Icon: Send,
  },
  Pending: {
    bg: "var(--status-pending-bg)",
    text: "var(--status-pending-text)",
    border: "var(--status-pending-border)",
    Icon: Clock,
  },
  "Correction Requested": {
    bg: "var(--status-pending-bg)",
    text: "var(--status-pending-text)",
    border: "var(--status-pending-border)",
    Icon: AlertCircle,
  },
  Rejected: {
    bg: "var(--status-rejected-bg)",
    text: "var(--status-rejected-text)",
    border: "var(--status-rejected-border)",
    Icon: XCircle,
  },
  Missing: {
    bg: "var(--status-rejected-bg)",
    text: "var(--status-rejected-text)",
    border: "var(--status-rejected-border)",
    Icon: AlertCircle,
  },
  Draft: {
    bg: "var(--status-draft-bg)",
    text: "var(--status-draft-text)",
    border: "var(--status-draft-border)",
    Icon: FileEdit,
  },
};

export default function TimesheetStatusBadge({ status = "Draft", className = "" }) {
  const meta = CONFIG[status] || CONFIG.Draft;
  const Icon = meta.Icon;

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
