"use client";

import { useState } from "react";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Moon,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/Sheet";
import AttendanceStatusBadge from "./AttendanceStatusBadge";

export default function AttendanceDetailDrawer({
  open,
  onOpenChange,
  record,
  onRequestRegularization,
  onAddComment,
  onVerifyRecord,
}) {
  const [commentText, setCommentText] = useState("");
  const [regReason, setRegReason] = useState("");
  const [showRegForm, setShowRegForm] = useState(false);

  if (!record) return null;

  const handleSaveComment = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(record.id, commentText.trim());
    setCommentText("");
  };

  const handleSubmitReg = (e) => {
    e.preventDefault();
    if (!regReason.trim()) return;
    onRequestRegularization(record.id, regReason.trim());
    setRegReason("");
    setShowRegForm(false);
  };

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
            <AttendanceStatusBadge status={record.status} />
          </div>
          <SheetDescription className="font-mono">
            {record.employeeId} • {record.date}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-xs">
          {/* Missing Punch Warning */}
          {record.missingPunch && (
            <div className="flex items-start gap-2 rounded-[8px] border border-[var(--status-rejected-border)] bg-[var(--status-rejected-bg)] px-3 py-2.5 text-[var(--status-rejected-text)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Missing Punch Detected</div>
                <div className="mt-0.5 text-[11px]">
                  Clock-out timestamp is missing for this shift. Submit a
                  regularization request to correct the record.
                </div>
              </div>
            </div>
          )}

          {/* Deployment Context */}
          <section className="space-y-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Deployment &amp; Shift
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span>
                  <strong className="text-[var(--text-primary)]">{record.client}</strong>
                  <div className="text-[11px]">{record.project}</div>
                </span>
              </div>
              <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span>
                  {record.location} • {record.department}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[var(--text-secondary)] sm:col-span-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  <strong className="text-[var(--text-primary)]">
                    {record.shiftName}
                  </strong>
                  <span className="font-mono text-[11px]">
                    ({record.scheduledStart}–{record.scheduledEnd})
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {record.timezone}
                  </span>
                  {record.isOvernight && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[var(--status-submitted-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-submitted-text)]">
                      <Moon className="h-2.5 w-2.5" /> Overnight
                    </span>
                  )}
                </span>
              </div>
            </div>
          </section>

          {/* Clock & Duration Metrics */}
          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">
                Clock In
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {record.clockIn}
              </div>
            </div>
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">
                Clock Out
              </div>
              <div
                className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                  record.missingPunch
                    ? "text-[var(--status-rejected-text)]"
                    : "text-[var(--text-primary)]"
                }`}
              >
                {record.clockOut}
              </div>
            </div>
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">
                Net / Break
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {record.netHours}h{" "}
                <span className="text-[10px] font-normal text-[var(--text-muted)]">
                  / {record.breakMinutes}m
                </span>
              </div>
            </div>
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">
                Overtime
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[var(--status-pending-text)]">
                {record.overtimeHours > 0 ? `+${record.overtimeHours}h` : "0h"}
              </div>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            {(record.missingPunch ||
              record.status === "Absent" ||
              record.status === "Late") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowRegForm((v) => !v)}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Request Regularization</span>
              </Button>
            )}
            {record.status === "Pending Verification" && (
              <Button
                size="sm"
                onClick={() => onVerifyRecord(record.id)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Verify Locally (Demo)</span>
              </Button>
            )}
          </div>

          {showRegForm && (
            <form
              onSubmit={handleSubmitReg}
              className="space-y-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
            >
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Regularization Reason
              </label>
              <textarea
                rows={2}
                required
                value={regReason}
                onChange={(e) => setRegReason(e.target.value)}
                placeholder="Explain the missing punch or late arrival..."
                className="w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowRegForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Submit Request
                </Button>
              </div>
            </form>
          )}

          {/* Manager Comments */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Manager Comments
            </h3>
            <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-[var(--text-secondary)]">
              {record.managerComments || "No comments recorded yet."}
            </div>
            <form onSubmit={handleSaveComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="h-9 flex-1 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
              />
              <Button type="submit" size="sm" variant="outline">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>
          </section>

          {/* Regularization History */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Regularization History ({(record.regularizationHistory || []).length})
            </h3>
            {(record.regularizationHistory || []).length === 0 ? (
              <p className="text-[var(--text-muted)]">No regularization requests.</p>
            ) : (
              <ul className="space-y-2">
                {record.regularizationHistory.map((reg) => (
                  <li
                    key={reg.id}
                    className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--text-primary)]">
                        {reg.status}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {reg.submittedAt}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      {reg.reason}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Activity History */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Activity History
            </h3>
            {(record.activityHistory || []).length === 0 ? (
              <p className="text-[var(--text-muted)]">No activity logged.</p>
            ) : (
              <ul className="space-y-2 border-l border-[var(--border-subtle)] pl-3">
                {record.activityHistory.map((act) => (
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
        </div>
      </SheetContent>
    </Sheet>
  );
}
