"use client";

import { Moon } from "lucide-react";
import AttendanceStatusBadge from "./AttendanceStatusBadge";

export default function AttendanceWeekView({
  weekDays = [],
  records = [],
  onOpenRecord,
}) {
  const weekKeys = new Set(weekDays.map((d) => d.dateKey));
  const weekRecords = records
    .filter((r) => weekKeys.has(r.date))
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.employeeName.localeCompare(b.employeeName)
    );

  return (
    <div className="overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              <th className="px-4 py-2.5">Date</th>
              <th className="px-3 py-2.5">Employee</th>
              <th className="px-3 py-2.5">Client / Project</th>
              <th className="px-3 py-2.5">Scheduled Shift</th>
              <th className="px-3 py-2.5">Clock In</th>
              <th className="px-3 py-2.5">Clock Out</th>
              <th className="px-3 py-2.5 text-right">Break</th>
              <th className="px-3 py-2.5 text-right">Net Hours</th>
              <th className="px-3 py-2.5 text-right">OT</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--border-subtle)]">
            {weekRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="px-4 py-12 text-center text-xs text-[var(--text-muted)]"
                >
                  No attendance records match the current filters for this week.
                </td>
              </tr>
            ) : (
              weekRecords.map((rec) => (
                <tr
                  key={rec.id}
                  onClick={() => onOpenRecord(rec)}
                  className="h-11 cursor-pointer transition-colors hover:bg-[var(--bg-canvas)]/70"
                >
                  <td className="px-4 py-2 font-mono text-[11px] whitespace-nowrap text-[var(--text-secondary)]">
                    {rec.date}
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {rec.employeeName}
                    </div>
                    <div className="font-mono text-[10.5px] text-[var(--text-muted)]">
                      {rec.employeeId} • {rec.location}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="text-[var(--text-primary)]">{rec.client}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {rec.project}
                    </div>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
                      <span>{rec.shiftName}</span>
                      {rec.isOvernight && (
                        <span
                          title="Overnight shift"
                          className="inline-flex items-center gap-0.5 rounded bg-[var(--status-submitted-bg)] px-1 py-0.5 text-[9.5px] font-semibold text-[var(--status-submitted-text)]"
                        >
                          <Moon className="h-2.5 w-2.5" /> Night
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[10.5px] text-[var(--text-muted)]">
                      {rec.scheduledStart}–{rec.scheduledEnd} IST
                    </div>
                  </td>
                  <td className="px-3 py-2 font-mono tabular-nums text-[var(--text-primary)]">
                    {rec.clockIn}
                  </td>
                  <td
                    className={`px-3 py-2 font-mono tabular-nums ${
                      rec.missingPunch
                        ? "font-semibold text-[var(--status-rejected-text)]"
                        : "text-[var(--text-primary)]"
                    }`}
                  >
                    {rec.missingPunch ? "Missing" : rec.clockOut}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--text-muted)]">
                    {rec.breakMinutes}m
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                    {rec.netHours}h
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-[var(--status-pending-text)]">
                    {rec.overtimeHours > 0 ? `+${rec.overtimeHours}h` : "—"}
                  </td>
                  <td className="px-4 py-2">
                    <AttendanceStatusBadge status={rec.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
