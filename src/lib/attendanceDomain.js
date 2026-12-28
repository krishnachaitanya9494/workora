/**
 * Workora Unified Calendar-Based Attendance Management — Domain Model & Policies.
 *
 * Hierarchy:
 * Staffing Company (Costaff Global) -> Client -> Project -> Employee Deployment -> Shift -> Attendance Record
 *
 * Kept strictly separate from Timesheets (project hour allocation & billing).
 */

import { PUNCH_EMPLOYEES, buildPunchAttendanceRecords } from "./punchReportData";

export const ATTENDANCE_STORAGE_KEYS = {
  RECORDS: "workora_attendance_records_v2",
  PREFS: "workora_attendance_prefs_v2",
};

export const ATTENDANCE_STATUSES = [
  "Present",
  "Absent",
  "Late",
  "Half Day",
  "Leave",
  "Holiday",
  "Weekly Off",
  "Missing Punch",
  "Pending Verification",
];

export const STATUS_SHORT_CODES = {
  Present: "P",
  Absent: "A",
  Late: "L",
  "Half Day": "HD",
  Leave: "LV",
  Holiday: "H",
  "Weekly Off": "WO",
  "Missing Punch": "MP",
  "Pending Verification": "PV",
};

export const CLIENT_ATTENDANCE_POLICIES = [
  {
    clientId: "CLI-COSTAFF",
    clientName: "Costaff Global",
    timezone: "Asia/Kolkata (IST)",
    weeklyOffDays: [0], // Sunday off (matches Saturday punches in report)
    gracePeriodMinutes: 30,
    overtimeThresholdHours: 8,
    standardBreakMinutes: 60,
    holidays: {},
    shifts: {
      general: { id: "SH-NOVEL-GEN", name: "General IST", start: "09:00", end: "18:00", isOvernight: false, breakMinutes: 60 },
    },
  },
];

export const DEPLOYED_EMPLOYEES = PUNCH_EMPLOYEES;

export function getPolicyByClientId(clientId) {
  return (
    CLIENT_ATTENDANCE_POLICIES.find((p) => p.clientId === clientId) ||
    CLIENT_ATTENDANCE_POLICIES[0]
  );
}

export function getEmployeeShift(employee) {
  const policy = getPolicyByClientId(employee.clientId);
  const shift =
    policy.shifts[employee.shiftKey] || Object.values(policy.shifts)[0];
  return { ...shift, timezone: policy.timezone, policy };
}

export function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseTimeToMinutes(str) {
  if (!str || typeof str !== "string" || !str.includes(":")) return null;
  const [h, m] = str.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function formatMinutesToHHMM(mins) {
  const wrapped = ((mins % 1440) + 1440) % 1440;
  const h = String(Math.floor(wrapped / 60)).padStart(2, "0");
  const m = String(wrapped % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/**
 * Calculates net working hours & overtime handling overnight shifts and break deductions.
 */
export function calculateAttendanceHours({
  clockIn,
  clockOut,
  breakMinutes = 60,
  isOvernight = false,
  overtimeThresholdHours = 8,
}) {
  const s = parseTimeToMinutes(clockIn);
  const e = parseTimeToMinutes(clockOut);
  if (s === null || e === null) {
    return { netHours: 0, overtimeHours: 0, isOvernight: false, missingPunch: true };
  }
  let gross = e - s;
  let overnightFlag = false;
  if (gross <= 0) {
    if (isOvernight || e < s) {
      gross = e + 1440 - s;
      overnightFlag = true;
    } else {
      return { netHours: 0, overtimeHours: 0, isOvernight: false, missingPunch: false };
    }
  }
  const brk = Math.max(0, Number(breakMinutes) || 0);
  const netMins = Math.max(0, gross - brk);
  const netHours = Number((netMins / 60).toFixed(2));
  const overtimeHours = Number(Math.max(0, netHours - overtimeThresholdHours).toFixed(2));
  return {
    netHours,
    overtimeHours,
    isOvernight: overnightFlag,
    missingPunch: false,
  };
}

/**
 * Evaluates punctuality against shift start + client grace period.
 */
export function evaluatePunctuality(clockIn, shiftStart, graceMinutes = 15) {
  const actual = parseTimeToMinutes(clockIn);
  const sched = parseTimeToMinutes(shiftStart);
  if (actual === null || sched === null) return { isLate: false, lateMinutes: 0 };
  const diff = actual - sched;
  if (diff > graceMinutes) {
    return { isLate: true, lateMinutes: diff };
  }
  return { isLate: false, lateMinutes: 0 };
}

/**
 * Builds a Monday-to-Sunday 7-day week array around `anchorDate`.
 */
export function getWeekDays(anchorDate = new Date()) {
  const dt = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate());
  const dow = dt.getDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  dt.setDate(dt.getDate() + diff);
  const todayKey = toDateKey(new Date());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + i);
    const key = toDateKey(d);
    return {
      date: d,
      dateKey: key,
      dayShort: d.toLocaleDateString("en-US", { weekday: "short" }),
      dayNum: d.getDate(),
      shortLabel: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      isToday: key === todayKey,
      dayOfWeek: d.getDay(),
    };
  });
}

/**
 * Builds a calendar month grid (Sun–Sat rows) for `year` / `month` (0-indexed).
 */
export function buildMonthCalendarMatrix(year, month) {
  const firstOfMonth = new Date(year, month, 1);
  const startDayOfWeek = firstOfMonth.getDay();
  const gridStart = new Date(year, month, 1 - startDayOfWeek);
  const todayKey = toDateKey(new Date());

  const weeks = [];
  for (let w = 0; w < 6; w += 1) {
    const row = [];
    for (let d = 0; d < 7; d += 1) {
      const cur = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + w * 7 + d
      );
      const key = toDateKey(cur);
      row.push({
        date: cur,
        dateKey: key,
        dayNum: cur.getDate(),
        dayOfWeek: cur.getDay(),
        isCurrentMonth: cur.getMonth() === month,
        isToday: key === todayKey,
      });
    }
    if (w === 5 && row.every((c) => !c.isCurrentMonth)) break;
    weeks.push(row);
  }
  return weeks;
}

/**
 * Deterministic hash so demo attendance data stays realistic and consistent.
 */
function seededIndex(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h % 100;
}

/**
 * Generates realistic attendance records for all deployed employees across a target month.
 */
export function generateMonthAttendanceRecords(year, month) {
  if (year === 2026 && month === 10) {
    return buildPunchAttendanceRecords();
  }
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const records = [];

  for (const emp of DEPLOYED_EMPLOYEES) {
    const shift = getEmployeeShift(emp);
    const policy = shift.policy;
    const schedStart = parseTimeToMinutes(shift.start);
    const schedEnd = parseTimeToMinutes(shift.end);

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dt = new Date(year, month, day);
      const dateKey = toDateKey(dt);
      const dow = dt.getDay();
      const holidayName = policy.holidays[dateKey];
      const isWeeklyOff = policy.weeklyOffDays.includes(dow);

      let status = "Present";
      let clockIn = shift.start;
      let clockOut = shift.end;
      let breakMinutes = shift.breakMinutes;
      let comments = "";
      let regularizationHistory = [];
      let activityHistory = [];

      if (holidayName) {
        status = "Holiday";
        clockIn = "—";
        clockOut = "—";
        breakMinutes = 0;
        comments = holidayName;
      } else if (isWeeklyOff) {
        status = "Weekly Off";
        clockIn = "—";
        clockOut = "—";
        breakMinutes = 0;
      } else {
        const roll = seededIndex(`${emp.employeeId}-${dateKey}`);
        if (roll < 5) {
          status = "Absent";
          clockIn = "—";
          clockOut = "—";
          breakMinutes = 0;
          comments = "No punch event recorded.";
        } else if (roll < 10) {
          status = "Leave";
          clockIn = "—";
          clockOut = "—";
          breakMinutes = 0;
          comments = "Approved casual leave.";
        } else if (roll < 16) {
          status = "Missing Punch";
          clockOut = "—";
          comments = "Clock-out event missing — regularization required.";
          activityHistory.push({
            id: `act-${emp.employeeId}-${dateKey}`,
            action: "Missing clock-out detected",
            actor: "Attendance Engine",
            time: `${dateKey} 23:59`,
          });
        } else if (roll < 22) {
          status = "Pending Verification";
          clockIn = formatMinutesToHHMM(schedStart + 35);
          comments = "Late punch flagged for manager verification.";
          regularizationHistory.push({
            id: `reg-${emp.employeeId}-${dateKey}`,
            status: "Pending",
            reason: "Traffic delay near client office; stayed 35m extra.",
            submittedAt: `${dateKey} 18:10`,
          });
        } else if (roll < 30) {
          status = "Late";
          clockIn = formatMinutesToHHMM(schedStart + policy.gracePeriodMinutes + 18);
          clockOut = formatMinutesToHHMM(schedEnd + 15);
          comments = `Arrived ${policy.gracePeriodMinutes + 18}m past shift start.`;
        } else if (roll < 34) {
          status = "Half Day";
          clockOut = formatMinutesToHHMM(schedStart + 270);
          breakMinutes = 30;
          comments = "Partial shift (approved personal errand).";
        } else if (roll < 44) {
          // Extended shift with OT
          clockOut = formatMinutesToHHMM(schedEnd + 90);
          comments = "Extended support window (+1.5h OT).";
        }
      }

      const calc =
        clockIn !== "—" && clockOut !== "—"
          ? calculateAttendanceHours({
              clockIn,
              clockOut,
              breakMinutes,
              isOvernight: shift.isOvernight,
              overtimeThresholdHours: policy.overtimeThresholdHours,
            })
          : { netHours: 0, overtimeHours: 0, isOvernight: shift.isOvernight, missingPunch: status === "Missing Punch" };

      const punct =
        clockIn !== "—"
          ? evaluatePunctuality(clockIn, shift.start, policy.gracePeriodMinutes)
          : { isLate: false, lateMinutes: 0 };

      if (activityHistory.length === 0 && clockIn !== "—") {
        activityHistory.push({
          id: `act-${emp.employeeId}-${dateKey}`,
          action: "Biometric / Web clock-in recorded",
          actor: emp.name,
          time: `${dateKey} ${clockIn}`,
        });
      }

      records.push({
        id: `ATT-${emp.employeeId}-${dateKey}`,
        date: dateKey,
        employeeId: emp.employeeId,
        employeeName: emp.name,
        clientId: emp.clientId,
        client: emp.client,
        project: emp.project,
        location: emp.location,
        department: emp.department,
        shiftId: shift.id,
        shiftName: shift.name,
        scheduledStart: shift.start,
        scheduledEnd: shift.end,
        timezone: shift.timezone,
        isOvernight: shift.isOvernight,
        gracePeriodMinutes: policy.gracePeriodMinutes,
        clockIn,
        clockOut,
        breakMinutes,
        netHours: calc.netHours,
        overtimeHours: calc.overtimeHours,
        isLate: punct.isLate,
        lateMinutes: punct.lateMinutes,
        status,
        missingPunch: status === "Missing Punch" || (clockIn !== "—" && clockOut === "—"),
        managerComments: comments,
        activityHistory,
        regularizationHistory,
      });
    }
  }

  return records;
}

/**
 * Computes clickable KPI metrics for a target date (e.g. today or selected date).
 */
export function computeAttendanceDashboardKpis(records = [], targetDateKey) {
  const dayRecords = records.filter((r) => r.date === targetDateKey);
  const total = dayRecords.length;
  const present = dayRecords.filter(
    (r) => r.status === "Present" || r.status === "Late" || r.status === "Half Day"
  ).length;
  const absent = dayRecords.filter((r) => r.status === "Absent").length;
  const late = dayRecords.filter((r) => r.status === "Late").length;
  const onLeave = dayRecords.filter((r) => r.status === "Leave").length;
  const missingPunches = dayRecords.filter((r) => r.status === "Missing Punch").length;
  const pendingVerification = dayRecords.filter(
    (r) => r.status === "Pending Verification"
  ).length;
  const scheduled = dayRecords.filter(
    (r) => r.status !== "Weekly Off" && r.status !== "Holiday"
  ).length;
  const attendancePct =
    scheduled > 0 ? Math.round(((present + pendingVerification) / scheduled) * 100) : 0;

  return {
    total,
    present,
    absent,
    late,
    onLeave,
    missingPunches,
    pendingVerification,
    attendancePct,
  };
}

/**
 * Exports filtered attendance records to a CSV download.
 */
export function exportAttendanceCsv(rows = [], label = "attendance") {
  const headers = [
    "Date",
    "Employee ID",
    "Employee Name",
    "Client",
    "Project",
    "Location",
    "Department",
    "Shift",
    "Scheduled Window",
    "Timezone",
    "Clock In",
    "Clock Out",
    "Break (min)",
    "Net Hours",
    "Overtime",
    "Status",
    "Comments",
  ];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    headers.map(esc).join(","),
    ...rows.map((r) =>
      [
        r.date,
        r.employeeId,
        r.employeeName,
        r.client,
        r.project,
        r.location,
        r.department,
        r.shiftName,
        `${r.scheduledStart}–${r.scheduledEnd}`,
        r.timezone,
        r.clockIn,
        r.clockOut,
        r.breakMinutes,
        r.netHours,
        r.overtimeHours,
        r.status,
        r.managerComments,
      ]
        .map(esc)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `costaff-${label}-${toDateKey(new Date())}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
