"use client";

import { useMemo } from "react";
import { toDateKey } from "@/lib/attendanceDomain";
import AttendanceStatusBadge from "./AttendanceStatusBadge";

export default function EmployeeAttendanceGrid({
  year,
  month,
  records = [],
  groupBy = "client",
  onOpenRecord,
}) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = toDateKey(new Date());

  const dateCols = useMemo(
    () =>
      Array.from({ length: daysInMonth }, (_, i) => {
        const dt = new Date(year, month, i + 1);
        const key = toDateKey(dt);
        return {
          key,
          dayNum: i + 1,
          dayShort: dt.toLocaleDateString("en-US", { weekday: "narrow" }),
          isWeekend: dt.getDay() === 0 || dt.getDay() === 6,
          isToday: key === todayKey,
        };
      }),
    [year, month, daysInMonth, todayKey]
  );

  // Build lookup: employeeId -> { meta, byDate }
  const groupedEmployees = useMemo(() => {
    const empMap = new Map();
    for (const r of records) {
      if (!empMap.has(r.employeeId)) {
        empMap.set(r.employeeId, {
          employeeId: r.employeeId,
          employeeName: r.employeeName,
          client: r.client,
          project: r.project,
          location: r.location,
          byDate: {},
        });
      }
      empMap.get(r.employeeId).byDate[r.date] = r;
    }

    const list = Array.from(empMap.values()).sort((a, b) =>
      a.employeeName.localeCompare(b.employeeName)
    );

    if (groupBy === "none") {
      return [{ label: "All Deployed Employees", rows: list }];
    }

    const groups = new Map();
    for (const emp of list) {
      const gKey = groupBy === "project" ? `${emp.client} — ${emp.project}` : emp.client;
      if (!groups.has(gKey)) groups.set(gKey, []);
      groups.get(gKey).push(emp);
    }

    return Array.from(groups.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, rows]) => ({ label, rows }));
  }, [records, groupBy]);

  if (groupedEmployees.length === 0 || groupedEmployees.every((g) => g.rows.length === 0)) {
    return (
      <div className="rounded-[10px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-12 text-center text-xs text-[var(--text-muted)]">
        No employees match the current filters for this month.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]">
      {/* Compact Legend */}
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-[10.5px] text-[var(--text-muted)]">
        <span className="font-semibold text-[var(--text-secondary)]">Legend:</span>
        <span><strong>P</strong> Present</span>
        <span><strong>L</strong> Late</span>
        <span><strong>A</strong> Absent</span>
        <span><strong>HD</strong> Half Day</span>
        <span><strong>LV</strong> Leave</span>
        <span><strong>H</strong> Holiday</span>
        <span><strong>WO</strong> Weekly Off</span>
        <span><strong>MP</strong> Missing Punch</span>
        <span><strong>PV</strong> Pending Verification</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
              <th className="sticky left-0 z-10 min-w-[210px] border-r border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Employee
              </th>
              {dateCols.map((col) => (
                <th
                  key={col.key}
                  className={`min-w-[40px] px-1 py-2 text-center font-mono text-[10px] font-semibold tabular-nums ${
                    col.isToday
                      ? "bg-[var(--primary-soft)] text-[var(--primary-text)]"
                      : col.isWeekend
                      ? "text-[var(--text-muted)] opacity-70"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  <div>{col.dayShort}</div>
                  <div>{col.dayNum}</div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {groupedEmployees.map((group) => (
              <FragmentGroup
                key={group.label}
                group={group}
                dateCols={dateCols}
                onOpenRecord={onOpenRecord}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FragmentGroup({ group, dateCols, onOpenRecord }) {
  return (
    <>
      <tr className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)]/70">
        <td
          colSpan={dateCols.length + 1}
          className="sticky left-0 z-10 px-4 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)]"
        >
          {group.label}{" "}
          <span className="font-normal text-[var(--text-muted)]">
            ({group.rows.length})
          </span>
        </td>
      </tr>

      {group.rows.map((emp) => (
        <tr
          key={emp.employeeId}
          className="border-b border-[var(--border-subtle)] hover:bg-[var(--bg-canvas)]/50"
        >
          <td className="sticky left-0 z-10 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2">
            <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {emp.employeeName}
            </div>
            <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
              {emp.employeeId} • {emp.location}
            </div>
          </td>
          {dateCols.map((col) => {
            const rec = emp.byDate[col.key];
            return (
              <td
                key={col.key}
                className={`p-0.5 text-center ${
                  col.isToday ? "bg-[var(--primary-soft)]/40" : ""
                }`}
              >
                {rec ? (
                  <button
                    type="button"
                    onClick={() => onOpenRecord(rec)}
                    className="cursor-pointer rounded-[6px] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-[var(--primary)]"
                    aria-label={`${emp.employeeName} on ${col.key}: ${rec.status}`}
                  >
                    <AttendanceStatusBadge status={rec.status} compact />
                  </button>
                ) : (
                  <span className="text-[10px] text-[var(--text-muted)]">—</span>
                )}
              </td>
            );
          })}
        </tr>
      ))}
    </>
  );
}
