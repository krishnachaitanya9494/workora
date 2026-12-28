/**
 * Workora Enterprise Timesheet Management — Domain Model, Business Rules & Mock Service.
 *
 * Relationship Hierarchy:
 * Staffing Company (Costaff Global) -> Client -> Project -> Employee Deployment -> Timesheet -> Time Entry
 *
 * All business rules (schedules, break policies, deadlines, overtime thresholds, overnight allowance)
 * live here so UI components stay clean and API integration can replace localStorage seamlessly.
 */

import { buildPunchTeamTimesheets, buildPunchTimeRecords } from "./punchReportData";

export const STAFFING_COMPANY = {
  id: "SC-COSTAFF",
  name: "Costaff Global Pvt Ltd",
  code: "CG",
};

export const TS_STORAGE_KEYS = {
  ENTRIES: "workora_ts_entries_v3",
  WEEK_STATUS: "workora_ts_week_status_v3",
  SUBMISSION_HISTORY: "workora_ts_history_v3",
  TEAM_TIMESHEETS: "workora_ts_team_v3",
};

export const TASK_CATEGORIES = [
  "Application Support",
  "Incident Management",
  "Enhancement & Development",
  "QA & Testing",
  "Deployment & Release",
  "Client Meetings & Sync",
  "Documentation & KT",
];

export const OVERTIME_CATEGORIES = [
  "None (Regular)",
  "Weekday Extended",
  "Weekend Support",
  "On-Call Escalation",
  "Release Window",
];

export const WORK_LOCATIONS = [
  "Bengaluru",
  "Hyderabad",
  "Pune",
  "Chennai",
  "Remote",
  "Client Site",
];

export const CLIENTS = [
  {
    id: "CLI-COSTAFF",
    name: "Costaff Global",
    code: "CG",
    submissionDeadline: "Friday 6:00 PM IST",
    standardShiftHours: 9,
    defaultBreakMinutes: 60,
    regularDailyLimitHours: 8,
    allowOvernight: false,
    periodType: "Weekly (Mon–Sun)",
    projects: [
      { id: "PRJ-GENERAL", name: "General", code: "GEN-01", defaultBillable: true },
    ],
  },
];

/**
 * Primary logged-in employee profile derived from the uploaded punch report.
 */
export const CURRENT_EMPLOYEE = {
  employeeId: "00014892",
  name: "Krishna Chaitanya",
  role: "Costaff Global Pvt Ltd",
  email: "—",
  department: "Costaff Global Pvt Ltd",
  staffingCompany: STAFFING_COMPANY.name,
  workLocation: "Not specified",
  reportingManager: "Costaff Global Pvt Ltd",
  clientManager: "Costaff Global",
  assignments: [
    {
      id: "DEP-00014892-1",
      clientId: "CLI-COSTAFF",
      clientName: "Costaff Global",
      projectId: "PRJ-GENERAL",
      projectName: "General",
      workLocation: "Not specified",
      isPrimary: true,
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    },
  ],
};

export function getClientById(clientId) {
  return CLIENTS.find((c) => c.id === clientId) || CLIENTS[0];
}

export function getClientPolicy(clientId) {
  const client = getClientById(clientId);
  return {
    clientId: client.id,
    clientName: client.name,
    standardShiftHours: client.standardShiftHours,
    defaultBreakMinutes: client.defaultBreakMinutes,
    regularDailyLimitHours: client.regularDailyLimitHours,
    allowOvernight: client.allowOvernight,
    submissionDeadline: client.submissionDeadline,
    periodType: client.periodType,
  };
}

export function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getWeekStart(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = Sun, 1 = Mon
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

export function getWeekDays(anchorDate = new Date()) {
  const start = getWeekStart(anchorDate);
  const todayKey = toDateKey(new Date());
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const key = toDateKey(dt);
    const dow = dt.getDay();
    return {
      date: dt,
      dateKey: key,
      dayShort: dt.toLocaleDateString("en-US", { weekday: "short" }),
      dayName: dt.toLocaleDateString("en-US", { weekday: "long" }),
      dayNum: dt.getDate(),
      monthShort: dt.toLocaleDateString("en-US", { month: "short" }),
      shortLabel: dt.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      isWeekend: dow === 0 || dow === 6,
      isToday: key === todayKey,
    };
  });
}

export function getWeekPeriodKey(anchorDate = new Date()) {
  const days = getWeekDays(anchorDate);
  return `${days[0].dateKey}_${days[6].dateKey}`;
}

export function formatWeekRange(weekDays) {
  if (!weekDays || weekDays.length < 7) return "";
  const first = weekDays[0];
  const last = weekDays[6];
  return `${first.shortLabel} – ${last.shortLabel}, ${last.date.getFullYear()}`;
}

export function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) return null;
  const [h, m] = timeStr.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function formatHours(val) {
  const n = Number(val) || 0;
  return `${n.toFixed(n % 1 === 0 ? 1 : 2).replace(/\.00$/, ".0")}h`;
}

/**
 * Calculates shift duration with explicit overnight support and regular/overtime split.
 */
export function calculateEntryDuration({
  startTime,
  endTime,
  breakMinutes = 60,
  allowOvernight = false,
  regularDailyLimit = 8,
  isOvernightFlag = false,
}) {
  const startMins = parseTimeToMinutes(startTime);
  const endMins = parseTimeToMinutes(endTime);
  const brk = Number(breakMinutes);

  if (startMins === null || endMins === null) {
    return { valid: false, error: "Enter valid start and end times.", grossMinutes: 0, netMinutes: 0, totalHours: 0, regularHours: 0, overtimeHours: 0, isOvernight: false };
  }
  if (Number.isNaN(brk) || brk < 0 || brk > 360) {
    return { valid: false, error: "Break duration must be between 0 and 360 minutes.", grossMinutes: 0, netMinutes: 0, totalHours: 0, regularHours: 0, overtimeHours: 0, isOvernight: false };
  }

  let grossMinutes = endMins - startMins;
  let overnight = false;

  if (grossMinutes <= 0) {
    if ((allowOvernight || isOvernightFlag) && endMins < startMins) {
      grossMinutes = endMins + 24 * 60 - startMins;
      overnight = true;
    } else if (endMins === startMins) {
      return { valid: false, error: "End time cannot be identical to start time.", grossMinutes: 0, netMinutes: 0, totalHours: 0, regularHours: 0, overtimeHours: 0, isOvernight: false };
    } else {
      return {
        valid: false,
        error: "End time must be after start time (enable Overnight Shift if crossing midnight).",
        grossMinutes: 0,
        netMinutes: 0,
        totalHours: 0,
        regularHours: 0,
        overtimeHours: 0,
        isOvernight: false,
      };
    }
  }

  if (brk >= grossMinutes) {
    return { valid: false, error: "Break duration must be less than total shift length.", grossMinutes, netMinutes: 0, totalHours: 0, regularHours: 0, overtimeHours: 0, isOvernight: overnight };
  }

  const netMinutes = grossMinutes - brk;
  const totalHours = Number((netMinutes / 60).toFixed(2));
  const limit = Number(regularDailyLimit) || 8;
  const regularHours = Number(Math.min(limit, totalHours).toFixed(2));
  const overtimeHours = Number(Math.max(0, totalHours - limit).toFixed(2));

  return {
    valid: true,
    error: "",
    grossMinutes,
    netMinutes,
    totalHours,
    regularHours,
    overtimeHours,
    isOvernight: overnight,
  };
}

function toIntervalRange(entry) {
  const s = parseTimeToMinutes(entry.startTime);
  const e = parseTimeToMinutes(entry.endTime);
  if (s === null || e === null) return null;
  const endAdjusted = e <= s ? e + 24 * 60 : e;
  return [s, endAdjusted];
}

/**
 * Validates a time entry against assignment authorization, time range, break policy,
 * and overlap/duplicate prevention.
 */
export function validateTimeEntry(candidate, existingEntries = [], employee = CURRENT_EMPLOYEE) {
  if (!candidate.date) {
    return { valid: false, error: "Work date is required." };
  }
  const assignment = employee.assignments.find(
    (a) => a.clientId === candidate.clientId && a.projectId === candidate.projectId
  );
  if (!assignment) {
    return { valid: false, error: "Selected client and project are not assigned to this employee." };
  }
  if (!candidate.taskCategory || !candidate.taskCategory.trim()) {
    return { valid: false, error: "Task category is required." };
  }

  const policy = getClientPolicy(candidate.clientId);
  const calc = calculateEntryDuration({
    startTime: candidate.startTime,
    endTime: candidate.endTime,
    breakMinutes: candidate.breakMinutes,
    allowOvernight: policy.allowOvernight,
    isOvernightFlag: Boolean(candidate.isOvernight),
    regularDailyLimit: policy.regularDailyLimitHours,
  });
  if (!calc.valid) {
    return { valid: false, error: calc.error };
  }

  const candRange = toIntervalRange({
    startTime: candidate.startTime,
    endTime: candidate.endTime,
  });

  const sameDay = existingEntries.filter(
    (e) => e.id !== candidate.id && e.date === candidate.date
  );

  const overlap = sameDay.find((e) => {
    const r = toIntervalRange(e);
    if (!r || !candRange) return false;
    return candRange[0] < r[1] && candRange[1] > r[0];
  });

  if (overlap) {
    return {
      valid: false,
      error: `Overlaps with existing entry (${overlap.startTime}–${overlap.endTime}, ${overlap.taskCategory}).`,
    };
  }

  return { valid: true, error: "", calc, policy };
}

/**
 * Computes weekly summary totals across entries in the active week window.
 */
export function computeWeeklySummary(entries, weekDays, expectedDailyNetHours = 8) {
  const keys = new Set(weekDays.map((d) => d.dateKey));
  const weekEntries = entries.filter((e) => keys.has(e.date));

  const dailyTotals = {};
  weekDays.forEach((d) => {
    dailyTotals[d.dateKey] = 0;
  });

  let actualHours = 0;
  let billableHours = 0;
  let nonBillableHours = 0;
  let totalBreakMinutes = 0;

  for (const e of weekEntries) {
    const hrs = Number(e.totalHours) || 0;
    actualHours += hrs;
    totalBreakMinutes += Number(e.breakMinutes) || 0;
    if (e.billable) billableHours += hrs;
    else nonBillableHours += hrs;
    if (dailyTotals[e.date] !== undefined) {
      dailyTotals[e.date] = Number((dailyTotals[e.date] + hrs).toFixed(2));
    }
  }

  // Calculate regular vs overtime accurately at the DAY level (handles multiple entries per day)
  let regularHours = 0;
  let overtimeHours = 0;
  weekDays.forEach((d) => {
    const dayHrs = dailyTotals[d.dateKey] || 0;
    if (d.isWeekend) {
      overtimeHours += dayHrs;
    } else {
      regularHours += Math.min(expectedDailyNetHours, dayHrs);
      overtimeHours += Math.max(0, dayHrs - expectedDailyNetHours);
    }
  });

  const expectedHours = expectedDailyNetHours * 5;
  const missingDays = weekDays.filter(
    (d) => !d.isWeekend && (dailyTotals[d.dateKey] || 0) === 0
  );

  return {
    weekEntries,
    dailyTotals,
    actualHours: Number(actualHours.toFixed(2)),
    expectedHours: Number(expectedHours.toFixed(2)),
    varianceHours: Number((actualHours - expectedHours).toFixed(2)),
    regularHours: Number(regularHours.toFixed(2)),
    overtimeHours: Number(overtimeHours.toFixed(2)),
    billableHours: Number(billableHours.toFixed(2)),
    nonBillableHours: Number(nonBillableHours.toFixed(2)),
    totalBreakMinutes,
    missingDays,
  };
}

/**
 * Seeds initial entries for Krishna Chaitanya (00014892) from the uploaded punch report.
 */
export function buildInitialMyEntries() {
  return buildPunchTimeRecords()
    .filter((r) => r.employeeId === CURRENT_EMPLOYEE.employeeId)
    .map((r) => ({
      id: r.id,
      date: r.date,
      clientId: "CLI-COSTAFF",
      clientName: "Costaff Global",
      projectId: "PRJ-GENERAL",
      projectName: "General",
      workLocation: "Not specified",
      taskCategory: "General",
      startTime: r.startTime,
      endTime: r.endTime,
      breakMinutes: r.breakMinutes,
      isOvernight: false,
      regularHours: r.regularHours,
      overtimeHours: r.overtimeHours,
      totalHours: r.netHours,
      billable: true,
      overtimeCategory: r.overtimeHours > 0 ? "Weekday Extended" : "None (Regular)",
      comments: r.notes,
      status: "Submitted",
    }));
}

export function buildInitialHistory() {
  return [
    {
      id: "HIST-REPORT-1",
      period: "Nov 01 – Nov 30, 2026",
      action: "Imported",
      actor: "Report (01/12/2026 at 11:41)",
      timestamp: "Dec 01, 2026, 11:41 AM",
      status: "Submitted",
      notes: "First and Last Record Details Report imported for 9 Costaff employees (162 punch rows).",
    },
  ];
}

/**
 * Generates team timesheet records directly from the uploaded November 2026 punch report.
 */
export function buildInitialTeamTimesheets() {
  return buildPunchTeamTimesheets();
}

/**
 * Triggers a real client-side CSV download for filtered team timesheets.
 */
export function exportTeamTimesheetsCsv(rows) {
  const headers = [
    "Employee ID",
    "Employee Name",
    "Client",
    "Project",
    "Work Location",
    "Period",
    "Regular Hours",
    "Overtime Hours",
    "Total Hours",
    "Billable Hours",
    "Non-Billable Hours",
    "Submission Date",
    "Status",
  ];
  const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escape).join(","),
    ...rows.map((r) =>
      [
        r.employeeId,
        r.employeeName,
        r.client,
        r.project,
        r.workLocation,
        r.period,
        r.regularHours,
        r.overtimeHours,
        r.totalHours,
        r.billableHours,
        r.nonBillableHours,
        r.submissionDate,
        r.status,
      ]
        .map(escape)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `costaff-global-team-timesheets-${toDateKey(new Date())}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
