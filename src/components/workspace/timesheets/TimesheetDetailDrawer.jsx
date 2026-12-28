"use client";

import {
  Building2,
  Calendar,
  Clock,
  Info,
  Mail,
  MapPin,
  User,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/Sheet";
import { formatHours } from "@/lib/timesheetDomain";
import TimesheetStatusBadge from "./TimesheetStatusBadge";

export default function TimesheetDetailDrawer({ open, onOpenChange, record }) {
  if (!record) return null;

  const days = Array.isArray(record.days) ? record.days : [];
  const maxDayHours = Math.max(8, ...days.map((d) => Number(d.hours) || 0));
  const totalHrs = Number(record.totalHours) || 0;
  const billablePct =
    totalHrs > 0
      ? Math.min(100, Math.round(((Number(record.billableHours) || 0) / totalHrs) * 100))
      : 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full max-w-md flex-col gap-0 overflow-hidden p-0 sm:max-w-[480px]"
      >
        <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4 pr-12">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle className="text-base font-semibold">
              {record.employeeName}
            </SheetTitle>
            <TimesheetStatusBadge status={record.status} />
          </div>
          <SheetDescription className="font-mono">
            {record.employeeId} • {record.role || "Deployed Consultant"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-xs">
          {/* Employee Profile & Assignment */}
          <section className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Deployment &amp; Assignment
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span>
                  <strong className="text-[var(--text-primary)]">
                    {record.client}
                  </strong>
                  <div className="text-[11px]">{record.project}</div>
                </span>
              </div>
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span>{record.workLocation}</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <User className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span>Mgr: {record.reportingManager || "—"}</span>
              </div>
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span>{record.period}</span>
              </div>
            </div>
            {record.email && (
              <div className="flex items-center gap-2 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{record.email}</span>
              </div>
            )}
          </section>

          {/* Hours Breakdown Grid */}
          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">Total</div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {formatHours(record.totalHours)}
              </div>
            </div>
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">Regular</div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {formatHours(record.regularHours)}
              </div>
            </div>
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">Overtime</div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--status-pending-text)]">
                {formatHours(record.overtimeHours)}
              </div>
            </div>
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">Break</div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {record.breakMinutes || 0}m
              </div>
            </div>
          </section>

          {/* Billable vs Non-Billable */}
          <section className="space-y-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[var(--text-primary)]">
                Billable vs Non-Billable
              </span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">
                {formatHours(record.billableHours)} billable ({billablePct}%) •{" "}
                {formatHours(record.nonBillableHours)} non-billable
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-all"
                style={{ width: `${billablePct}%` }}
              />
            </div>
          </section>

          {/* Daily Hours Breakdown */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Weekly Daily Breakdown
            </h3>
            <div className="grid grid-cols-7 gap-1.5 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              {days.map((d) => {
                const hrs = Number(d.hours) || 0;
                const pct = Math.min(100, Math.round((hrs / maxDayHours) * 100));
                return (
                  <div
                    key={d.dateKey}
                    className="flex flex-col items-center gap-1"
                  >
                    <span className="font-mono text-[10px] font-semibold tabular-nums text-[var(--text-secondary)]">
                      {hrs > 0 ? `${hrs}h` : "—"}
                    </span>
                    <div className="flex h-16 w-full max-w-[28px] items-end overflow-hidden rounded-[4px] bg-[var(--bg-surface-subtle)]">
                      <div
                        className={`w-full transition-all ${
                          hrs > 8 ? "bg-[var(--status-pending-text)]" : "bg-[var(--primary)]"
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-[var(--text-muted)]">
                      {d.dayShort}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Comments & Submission Details */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Comments &amp; Submission
            </h3>
            <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-[var(--text-secondary)]">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                <Clock className="h-3 w-3" />
                <span>Submitted: {record.submissionDate || "Not submitted"}</span>
              </div>
              <p>{record.comments || "No comments provided."}</p>
            </div>
          </section>

          {/* Activity History */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Activity History
            </h3>
            {(record.activity || []).length === 0 ? (
              <p className="text-[var(--text-muted)]">No activity recorded yet.</p>
            ) : (
              <ul className="space-y-2 border-l border-[var(--border-subtle)] pl-3">
                {record.activity.map((act) => (
                  <li key={act.id} className="relative">
                    <span className="absolute -left-[16px] top-1.5 h-2 w-2 rounded-full bg-[var(--primary)]" />
                    <div className="font-medium text-[var(--text-primary)]">
                      {act.action}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {act.actor} • {act.time}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Next feature preparation notice */}
          <div className="flex items-start gap-2 rounded-[8px] border border-[var(--status-submitted-border)] bg-[var(--status-submitted-bg)] px-3 py-2.5 text-[11px] text-[var(--status-submitted-text)]">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Multi-stage approval actions will be enabled in the upcoming Approval
              Center module. This drawer provides full review visibility for{" "}
              <strong>{record.employeeName}</strong>.
            </span>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
