"use client";

import { buildMonthCalendarMatrix } from "@/lib/attendanceDomain";
import AttendanceStatusBadge from "./AttendanceStatusBadge";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function AttendanceMonthView({
  year,
  month,
  records = [],
  selectedDateKey,
  onSelectDate,
  onOpenRecord,
}) {
  const weeks = buildMonthCalendarMatrix(year, month);

  const byDate = {};
  for (const r of records) {
    if (!byDate[r.date]) byDate[r.date] = [];
    byDate[r.date].push(r);
  }

  const selectedDayRecords = byDate[selectedDateKey] || [];
  const selectedDateObj = selectedDateKey
    ? new Date(`${selectedDateKey}T00:00:00`)
    : null;
  const selectedDateLabel = selectedDateObj
    ? selectedDateObj.toLocaleDateString("en-US", {
        weekday: "short",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Selected Date";

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      {/* Monthly Calendar Grid */}
      <div className="overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]">
        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="px-2 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {weeks.map((week, wIdx) => (
                <div
                  key={wIdx}
                  className="grid grid-cols-7 divide-x divide-[var(--border-subtle)]"
                >
                  {week.map((cell) => {
                    const dayRows = byDate[cell.dateKey] || [];
                    const isSelected = cell.dateKey === selectedDateKey;
                    const present = dayRows.filter(
                      (r) =>
                        r.status === "Present" || r.status === "Half Day"
                    ).length;
                    const late = dayRows.filter((r) => r.status === "Late").length;
                    const absentOrLeave = dayRows.filter(
                      (r) => r.status === "Absent" || r.status === "Leave"
                    ).length;
                    const attention = dayRows.filter(
                      (r) =>
                        r.status === "Missing Punch" ||
                        r.status === "Pending Verification"
                    ).length;
                    const isHoliday =
                      dayRows.length > 0 &&
                      dayRows.every((r) => r.status === "Holiday");
                    const isAllOff =
                      dayRows.length > 0 &&
                      dayRows.every((r) => r.status === "Weekly Off");

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => onSelectDate(cell.dateKey)}
                        className={`flex min-h-[96px] cursor-pointer flex-col gap-1 p-2 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--primary)] ${
                          !cell.isCurrentMonth
                            ? "bg-[var(--bg-canvas)]/60 opacity-45"
                            : isSelected
                            ? "bg-[var(--primary-soft)]/70 ring-2 ring-inset ring-[var(--primary)]"
                            : isAllOff
                            ? "bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-surface-subtle)]"
                            : "bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)]"
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                              cell.isToday
                                ? "bg-[var(--primary)] font-bold text-white"
                                : "text-[var(--text-primary)]"
                            }`}
                          >
                            {cell.dayNum}
                          </span>
                          {isHoliday && (
                            <span className="rounded bg-[var(--status-approved-bg)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--status-approved-text)]">
                              Holiday
                            </span>
                          )}
                        </div>

                        {cell.isCurrentMonth && dayRows.length > 0 && !isAllOff && !isHoliday && (
                          <div className="mt-1 flex flex-wrap gap-1 text-[10px] font-semibold tabular-nums">
                            {present > 0 && (
                              <span
                                title={`${present} Present`}
                                className="rounded bg-[var(--status-approved-bg)] px-1.5 py-0.5 text-[var(--status-approved-text)]"
                              >
                                {present} P
                              </span>
                            )}
                            {late > 0 && (
                              <span
                                title={`${late} Late`}
                                className="rounded bg-[var(--status-pending-bg)] px-1.5 py-0.5 text-[var(--status-pending-text)]"
                              >
                                {late} L
                              </span>
                            )}
                            {absentOrLeave > 0 && (
                              <span
                                title={`${absentOrLeave} Absent / Leave`}
                                className="rounded bg-[var(--status-rejected-bg)] px-1.5 py-0.5 text-[var(--status-rejected-text)]"
                              >
                                {absentOrLeave} A/LV
                              </span>
                            )}
                            {attention > 0 && (
                              <span
                                title={`${attention} Missing Punch / Pending`}
                                className="rounded bg-[var(--status-submitted-bg)] px-1.5 py-0.5 text-[var(--status-submitted-text)]"
                              >
                                {attention} !
                              </span>
                            )}
                          </div>
                        )}

                        {cell.isCurrentMonth && isAllOff && (
                          <span className="mt-auto text-[10px] font-medium text-[var(--text-muted)]">
                            Weekly Off
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Selected Day Attendance Breakdown Panel */}
      <aside className="flex flex-col overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]">
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3">
          <h3 className="text-xs font-semibold text-[var(--text-primary)]">
            {selectedDateLabel}
          </h3>
          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
            {selectedDayRecords.length} employee record(s) — click any row for details
          </p>
        </div>

        <div className="max-h-[480px] divide-y divide-[var(--border-subtle)] overflow-y-auto">
          {selectedDayRecords.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-[var(--text-muted)]">
              No attendance records match the current filters on this date.
            </div>
          ) : (
            selectedDayRecords.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => onOpenRecord(rec)}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[var(--bg-canvas)]"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {rec.employeeName}
                  </div>
                  <div className="truncate text-[11px] text-[var(--text-muted)]">
                    {rec.client} •{" "}
                    {rec.clockIn !== "—"
                      ? `${rec.clockIn}–${rec.clockOut}`
                      : rec.shiftName}
                  </div>
                </div>
                <AttendanceStatusBadge status={rec.status} compact />
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
