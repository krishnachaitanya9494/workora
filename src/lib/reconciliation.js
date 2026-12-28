/**
 * Workora Employee vs Admin Time Reconciliation & Variance Engine.
 *
 * Keeps two datasets strictly separate:
 *   1. Admin Actuals (biometric / First & Last punch CSV/Excel uploads) -> STORAGE_KEYS.RECORDS
 *   2. Employee Self-Logged Time -> SELF_STORAGE_KEY
 */

import { PUNCH_EMPLOYEES, buildPunchTimeRecords } from "./punchReportData";

export const SELF_STORAGE_KEY = "workora_employee_self_entries_v1";
export const WEEK_SUBMISSIONS_KEY = "workora_week_submissions_v1";
export const DISCREPANCY_NOTES_KEY = "workora_discrepancy_notes_v1";
export const RECONCILIATION_TOLERANCE_MINUTES = 15;

/**
 * Deterministic helper so demo self-logged entries stay consistent across reloads.
 */
function seededVarianceMinutes(empId, dateKey) {
  const str = `${empId}|${dateKey}`;
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  const bucket = h % 10;
  if (bucket < 4) return 0; // exact match (40%)
  if (bucket === 4) return 10; // within 15m tolerance (Match)
  if (bucket === 5) return 30; // +30m over-reported
  if (bucket === 6) return 45; // +45m over-reported
  if (bucket === 7) return -30; // -30m under-reported
  if (bucket === 8) return -60; // -60m under-reported
  return null; // simulate employee forgot to log (Missing Entry)
}

function addMinutesToHHMM(hhmm, deltaMins) {
  if (!hhmm || !hhmm.includes(":")) return hhmm || "09:00";
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return "09:00";
  const total = Math.max(0, Math.min(23 * 60 + 59, h * 60 + m + deltaMins));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(
    total % 60
  ).padStart(2, "0")}`;
}

/**
 * Builds realistic initial employee self-logged entries for November 2026
 * so the Admin Variance & Evaluation dashboard is immediately meaningful.
 */
export function buildInitialSelfEntries(adminRecords = null) {
  const source = Array.isArray(adminRecords) && adminRecords.length > 0
    ? adminRecords
    : buildPunchTimeRecords();

  const selfEntries = [];

  source.forEach((rec) => {
    const delta = seededVarianceMinutes(rec.employeeId, rec.date);
    if (delta === null) return; // employee didn't submit this day (Missing Entry)

    const netHours = Number(Math.max(0.5, (Number(rec.netHours) || 8) + delta / 60).toFixed(2));
    const endTime = addMinutesToHHMM(rec.endTime, delta);

    selfEntries.push({
      id: `SELF-${rec.employeeId}-${rec.date}`,
      employeeId: rec.employeeId,
      date: rec.date,
      entryType: rec.entryType || "Work",
      startTime: rec.startTime || "09:00",
      endTime,
      breakMinutes: rec.breakMinutes ?? 60,
      netHours,
      notes:
        delta === 0
          ? "Employee logged standard shift."
          : delta > 0
          ? `Employee self-reported +${delta}m extended work.`
          : `Employee self-reported ${delta}m shorter shift.`,
      submittedAt: `${rec.date}T19:00:00.000Z`,
    });
  });

  // Add 2 realistic "Missing Punch" cases (employee logged, no Admin punch)
  const extraMissingPunch = [
    { empId: "DEMO-001", date: "2026-11-17", start: "09:15", end: "18:15", netHours: 8, notes: "Remote work — sample punch not recorded." },
    { empId: "DEMO-002", date: "2026-11-18", start: "09:30", end: "18:30", netHours: 8, notes: "Sample client site visit — punch pending." },
  ];
  extraMissingPunch.forEach((ex) => {
    if (!selfEntries.some((s) => s.employeeId === ex.empId && s.date === ex.date)) {
      selfEntries.push({
        id: `SELF-${ex.empId}-${ex.date}`,
        employeeId: ex.empId,
        date: ex.date,
        entryType: "WFH",
        startTime: ex.start,
        endTime: ex.end,
        breakMinutes: 60,
        netHours: ex.netHours,
        notes: ex.notes,
        submittedAt: `${ex.date}T18:45:00.000Z`,
      });
    }
  });

  return selfEntries;
}

/**
 * Compares Admin Actuals vs Employee Self-Logged Entries for a target month (`YYYY-MM`).
 */
export function computeReconciliation({
  employees = PUNCH_EMPLOYEES,
  adminRecords = [],
  selfEntries = [],
  monthPrefix = "2026-11-",
  toleranceMinutes = RECONCILIATION_TOLERANCE_MINUTES,
}) {
  const empById = new Map(employees.map((e) => [e.id, e]));
  const adminMap = new Map();
  const selfMap = new Map();
  const allKeys = new Set();

  adminRecords.forEach((r) => {
    if (!r.date || !r.date.startsWith(monthPrefix)) return;
    const key = `${r.employeeId}|${r.date}`;
    adminMap.set(key, r);
    allKeys.add(key);
  });

  selfEntries.forEach((s) => {
    if (!s.date || !s.date.startsWith(monthPrefix)) return;
    const key = `${s.employeeId}|${s.date}`;
    selfMap.set(key, s);
    allKeys.add(key);
  });

  const rows = Array.from(allKeys)
    .map((key) => {
      const [employeeId, date] = key.split("|");
      const emp = empById.get(employeeId);
      const admin = adminMap.get(key) || null;
      const self = selfMap.get(key) || null;

      const adminHours = admin ? Number(admin.netHours || 0) : 0;
      const selfHours = self ? Number(self.netHours || 0) : 0;
      const varianceHours = Number((selfHours - adminHours).toFixed(2));
      const varianceMinutes = Math.round(varianceHours * 60);

      let status = "Match";
      if (admin && !self) {
        status = "Missing Entry";
      } else if (!admin && self) {
        status = "Missing Punch";
      } else if (Math.abs(varianceMinutes) <= toleranceMinutes) {
        status = "Match";
      } else if (varianceMinutes > toleranceMinutes) {
        status = "Over-reported";
      } else {
        status = "Under-reported";
      }

      return {
        key,
        employeeId,
        employeeName: emp?.name || employeeId,
        date,
        admin,
        self,
        adminHours,
        selfHours,
        varianceHours,
        varianceMinutes,
        status,
        isFlagged: status !== "Match",
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.employeeName.localeCompare(b.employeeName));

  // Per-employee evaluation summary
  const byEmployee = employees.map((emp) => {
    const empRows = rows.filter((r) => r.employeeId === emp.id);
    const totalAdminHrs = Number(
      empRows.reduce((s, r) => s + r.adminHours, 0).toFixed(2)
    );
    const totalSelfHrs = Number(
      empRows.reduce((s, r) => s + r.selfHours, 0).toFixed(2)
    );
    const netVarianceHrs = Number((totalSelfHrs - totalAdminHrs).toFixed(2));
    const matchDays = empRows.filter((r) => r.status === "Match").length;
    const overDays = empRows.filter((r) => r.status === "Over-reported").length;
    const underDays = empRows.filter((r) => r.status === "Under-reported").length;
    const missingEntryDays = empRows.filter((r) => r.status === "Missing Entry").length;
    const missingPunchDays = empRows.filter((r) => r.status === "Missing Punch").length;
    const accuracyPct =
      empRows.length > 0 ? Math.round((matchDays / empRows.length) * 100) : 100;

    return {
      employeeId: emp.id,
      employeeName: emp.name,
      totalDays: empRows.length,
      totalAdminHrs,
      totalSelfHrs,
      netVarianceHrs,
      matchDays,
      overDays,
      underDays,
      missingEntryDays,
      missingPunchDays,
      flaggedDays: empRows.length - matchDays,
      accuracyPct,
    };
  });

  const totalAdminHrs = Number(
    rows.reduce((s, r) => s + r.adminHours, 0).toFixed(2)
  );
  const totalSelfHrs = Number(
    rows.reduce((s, r) => s + r.selfHours, 0).toFixed(2)
  );
  const matchCount = rows.filter((r) => r.status === "Match").length;
  const flaggedCount = rows.length - matchCount;
  const matchRatePct =
    rows.length > 0 ? Math.round((matchCount / rows.length) * 100) : 100;

  return {
    rows,
    byEmployee: byEmployee.sort((a, b) => a.accuracyPct - b.accuracyPct),
    summary: {
      totalComparisons: rows.length,
      totalAdminHrs,
      totalSelfHrs,
      netVarianceHrs: Number((totalSelfHrs - totalAdminHrs).toFixed(2)),
      matchCount,
      flaggedCount,
      matchRatePct,
      overCount: rows.filter((r) => r.status === "Over-reported").length,
      underCount: rows.filter((r) => r.status === "Under-reported").length,
      missingEntryCount: rows.filter((r) => r.status === "Missing Entry").length,
      missingPunchCount: rows.filter((r) => r.status === "Missing Punch").length,
    },
  };
}

export function exportVarianceCsv(rows = [], label = "variance-report") {
  const headers = [
    "Date",
    "Employee ID",
    "Employee Name",
    "Admin Start",
    "Admin End",
    "Admin Hours",
    "Employee Start",
    "Employee End",
    "Employee Hours",
    "Variance Hours",
    "Variance Minutes",
    "Status",
    "Employee Notes",
  ];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    headers.map(esc).join(","),
    ...rows.map((r) =>
      [
        r.date,
        r.employeeId,
        r.employeeName,
        r.admin?.firstPunch || r.admin?.startTime || "—",
        r.admin?.lastPunch || r.admin?.endTime || "—",
        r.adminHours,
        r.self?.startTime || "—",
        r.self?.endTime || "—",
        r.selfHours,
        r.varianceHours,
        r.varianceMinutes,
        r.status,
        r.self?.notes || "",
      ]
        .map(esc)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `costaff-${label}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
