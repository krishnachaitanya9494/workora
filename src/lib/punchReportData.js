/**
 * Synthetic sample data for the local demo only.
 * Never commit employee names, identifiers, or attendance data from a real
 * report. Production data must come from an authenticated backend.
 */

export const REPORT_METADATA = {
  title: "Synthetic sample punch report",
  preparedOn: "Sample data",
  fromDate: "2026-11-01",
  toDate: "2026-11-30",
  year: 2026,
  monthIndex: 10, // November (0-indexed)
  defaultAnchorDate: "2026-11-23", // Mon Nov 23 – Sun Nov 29, 2026
  defaultEmployeeId: "DEMO-001",
};

export const STORAGE_KEYS = {
  EMPLOYEES: "workora_punch_employees_v2",
  RECORDS: "workora_punch_records_v2",
  TIMER: "workora_punch_timer_v2",
};

/** Stable synthetic rows; deliberately contains no real employee details. */
const SAMPLE_EMPLOYEES = Array.from({ length: 9 }, (_, index) => ({
  empId: `DEMO-${String(index + 1).padStart(3, "0")}`,
  empName: `Sample Employee ${String(index + 1).padStart(2, "0")}`,
}));

const SAMPLE_WORK_DATES = Array.from({ length: 30 }, (_, day) => {
  const date = new Date(Date.UTC(2026, 10, day + 1));
  return date.getUTCDay() !== 0 && date.getUTCDay() !== 6
    ? date.toISOString().slice(0, 10)
    : null;
}).filter(Boolean);

export const RAW_PUNCH_RECORDS = SAMPLE_EMPLOYEES.flatMap((employee, employeeIndex) =>
  SAMPLE_WORK_DATES.filter((_, dayIndex) => (dayIndex + employeeIndex) % 10 !== 0)
    .map((isoDate, dayIndex) => {
      const [year, month, day] = isoDate.split("-");
      const startMinutes = 9 * 60 + ((employeeIndex * 7 + dayIndex * 3) % 35);
      const endMinutes = 17 * 60 + 20 + ((employeeIndex * 11 + dayIndex * 5) % 70);
      const toTime = (minutes) =>
        `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}:00`;

      return {
        empId: employee.empId,
        empName: employee.empName,
        department: "Sample Department",
        type: "Sample Project",
        date: `${day}/${month}/${year}`,
        first: toTime(startMinutes),
        last: toTime(endMinutes),
        location: "Sample Location",
      };
    })
);

/*
 * The original private report data was removed from the current source.
 * Keep this generated fixture deterministic so demo screens remain populated.
 */


export function cleanEmployeeName(raw = "") {
  return String(raw)
    .replace(/\s*-\s*Costaff\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function ddmmyyyyToIso(ddmmyyyy = "") {
  const [dd, mm, yyyy] = String(ddmmyyyy).split("/");
  if (!dd || !mm || !yyyy) return ddmmyyyy;
  return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
}

function hhmmssToSeconds(str = "") {
  const parts = String(str).split(":").map(Number);
  if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) return null;
  const [h, m, s = 0] = parts;
  return h * 3600 + m * 60 + s;
}

function hhmmssToHHMM(str = "") {
  const [h = "00", m = "00"] = String(str).split(":");
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

export function computePunchDuration(first, last, breakMinutes = 60, dailyCap = 8) {
  const s = hhmmssToSeconds(first);
  const e = hhmmssToSeconds(last);
  if (s === null || e === null || e <= s) {
    return { grossHours: 0, netHours: 0, regularHours: 0, overtimeHours: 0, breakMinutes: 0 };
  }
  const grossMins = (e - s) / 60;
  // For short shifts (< 5.5h), don't deduct a full 60m break
  const appliedBreak = grossMins >= 330 ? Math.max(0, Number(breakMinutes) || 0) : 0;
  const netMins = Math.max(0, grossMins - appliedBreak);
  const grossHours = Number((grossMins / 60).toFixed(2));
  const netHours = Number((netMins / 60).toFixed(2));
  const regularHours = Number(Math.min(dailyCap, netHours).toFixed(2));
  const overtimeHours = Number(Math.max(0, netHours - dailyCap).toFixed(2));
  return { grossHours, netHours, regularHours, overtimeHours, breakMinutes: appliedBreak };
}

/**
 * Detects late arrivals, early exits, and unusual punch anomalies on a time record.
 */
export function detectPunchAnomalies(record) {
  if (!record || record.entryType === "Leave") return [];
  const firstStr = record.firstPunch || record.startTime;
  const lastStr = record.lastPunch || record.endTime;
  if (!firstStr || !lastStr || firstStr === "—" || lastStr === "—") return [];

  const firstSecs = hhmmssToSeconds(firstStr);
  const lastSecs = hhmmssToSeconds(lastStr);
  if (firstSecs === null || lastSecs === null) return [];

  const flags = [];
  const grossHours = lastSecs > firstSecs ? (lastSecs - firstSecs) / 3600 : 0;

  if (firstSecs < 6 * 3600 || grossHours > 13) {
    flags.push({
      code: "ANOMALY",
      label: "Anomaly",
      reason:
        firstSecs < 6 * 3600
          ? `Unusual early punch (${firstStr})`
          : `Extended shift (${grossHours.toFixed(1)}h gross)`,
      severity: "danger",
    });
  } else if (firstSecs > 9 * 3600 + 45 * 60) {
    const minsLate = Math.round((firstSecs - 9 * 3600) / 60);
    flags.push({
      code: "LATE",
      label: "Late",
      reason: `Arrived ${minsLate}m late (${firstStr})`,
      severity: "warn",
    });
  }

  if (lastSecs < 16 * 3600 + 30 * 60) {
    flags.push({
      code: "EARLY",
      label: "Early",
      reason: `Left early (${lastStr})`,
      severity: "warn",
    });
  }

  return flags;
}

function normalizeUploadedDate(raw) {
  if (raw === null || raw === undefined || raw === "") return "";
  if (typeof raw === "number") {
    // Excel serial date (1900 epoch with leap-year offset)
    const dt = new Date(Math.round((raw - 25569) * 86400 * 1000));
    if (Number.isNaN(dt.getTime())) return "";
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
    const [dd, mm, yyyy] = s.split("/");
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  if (/^\d{1,2}-\d{1,2}-\d{4}$/.test(s)) {
    const [dd, mm, yyyy] = s.split("-");
    return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  return "";
}

function normalizeUploadedTime(raw) {
  if (raw === null || raw === undefined || raw === "") return "";
  if (typeof raw === "number") {
    const totalSecs = Math.round((raw % 1) * 86400);
    const h = String(Math.floor(totalSecs / 3600) % 24).padStart(2, "0");
    const m = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, "0");
    const s = String(totalSecs % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }
  const s = String(raw).trim();
  const match = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return "";
  return `${match[1].padStart(2, "0")}:${match[2]}:${match[3] || "00"}`;
}

/**
 * Parses a 2D array (from SheetJS sheet_to_json({ header: 1 })) matching
 * the First & Last Record Details Report layout into Workora employees & records.
 */
export function parseUploadedPunchRows(matrix = []) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { error: "The uploaded file appears to be empty." };
  }

  let headerIdx = -1;
  let colMap = {};

  for (let i = 0; i < Math.min(matrix.length, 20); i += 1) {
    const row = Array.isArray(matrix[i]) ? matrix[i] : [];
    const normalized = row.map((c) => String(c ?? "").trim().toLowerCase());
    const empIdCol = normalized.findIndex((c) => c === "empid" || c === "employee id" || c === "emp id");
    const dateCol = normalized.findIndex((c) => c === "date" || c === "work date");
    const firstCol = normalized.findIndex((c) => c === "first" || c === "first punch" || c === "in" || c === "clock in");
    const lastCol = normalized.findIndex((c) => c === "last" || c === "last punch" || c === "out" || c === "clock out");
    if (empIdCol !== -1 && dateCol !== -1 && firstCol !== -1 && lastCol !== -1) {
      headerIdx = i;
      colMap = {
        empId: empIdCol,
        empName: normalized.findIndex((c) => c === "empname" || c === "employee name" || c === "name"),
        department: normalized.findIndex((c) => c === "department" || c === "dept"),
        date: dateCol,
        first: firstCol,
        last: lastCol,
        location: normalized.findIndex((c) => c === "location" || c === "work location"),
      };
      break;
    }
  }

  if (headerIdx === -1) {
    return {
      error: "Could not find required columns: EmpID, Date, First, and Last.",
    };
  }

  const empMap = new Map();
  const parsedRecords = [];
  const datesSeen = [];

  for (let i = headerIdx + 1; i < matrix.length; i += 1) {
    const row = matrix[i];
    if (!Array.isArray(row) || row.every((c) => c === null || c === undefined || String(c).trim() === "")) {
      continue;
    }
    const empId = String(row[colMap.empId] ?? "").trim();
    const isoDate = normalizeUploadedDate(row[colMap.date]);
    const first = normalizeUploadedTime(row[colMap.first]);
    const last = normalizeUploadedTime(row[colMap.last]);
    if (!empId || !isoDate || !first || !last) continue;

    const rawName = colMap.empName >= 0 ? String(row[colMap.empName] ?? empId).trim() : empId;
    const dept = colMap.department >= 0 ? String(row[colMap.department] ?? "Costaff Global Pvt Ltd").trim() : "Costaff Global Pvt Ltd";
    const loc = colMap.location >= 0 ? String(row[colMap.location] ?? "").trim() : "";

    if (!empMap.has(empId)) {
      empMap.set(empId, {
        id: empId,
        employeeId: empId,
        rawName,
        name: cleanEmployeeName(rawName) || empId,
        role: dept || "Costaff Global Pvt Ltd",
        department: dept || "Costaff Global Pvt Ltd",
        clientId: "CLI-COSTAFF",
        client: "Costaff Global",
        project: "General",
        location: loc || "Not specified",
        shiftKey: "general",
        shiftStart: "09:00",
        shiftEnd: "18:00",
        breakMinutes: 60,
        dailyCap: 8,
      });
    }

    const calc = computePunchDuration(first, last, 60, 8);
    const entryType = calc.netHours > 0 && calc.netHours < 5.5 ? "Half Day" : "Work";
    datesSeen.push(isoDate);

    parsedRecords.push({
      id: `IMP-${empId}-${isoDate}-${i}`,
      employeeId: empId,
      date: isoDate,
      entryType,
      startTime: hhmmssToHHMM(first),
      endTime: hhmmssToHHMM(last),
      firstPunch: first,
      lastPunch: last,
      breakMinutes: calc.breakMinutes,
      netHours: calc.netHours,
      regularHours: calc.regularHours,
      overtimeHours: calc.overtimeHours,
      billable: true,
      task: `${first} – ${last}`,
      notes: `${dept || "Costaff Global Pvt Ltd"} • First: ${first}, Last: ${last}${loc ? ` • ${loc}` : ""}`,
    });
  }

  if (parsedRecords.length === 0) {
    return { error: "No valid punch records found below the header row." };
  }

  datesSeen.sort();
  return {
    employees: Array.from(empMap.values()),
    records: parsedRecords,
    summary: {
      rowCount: parsedRecords.length,
      empCount: empMap.size,
      firstDate: datesSeen[0],
      lastDate: datesSeen[datesSeen.length - 1],
    },
  };
}

/**
 * Unique employees extracted dynamically from RAW_PUNCH_RECORDS.
 */
export const PUNCH_EMPLOYEES = Array.from(
  RAW_PUNCH_RECORDS.reduce((map, row) => {
    if (!map.has(row.empId)) {
      map.set(row.empId, {
        id: row.empId,
        employeeId: row.empId,
        rawName: row.empName,
        name: cleanEmployeeName(row.empName),
        role: row.department,
        department: row.department,
        clientId: "CLI-COSTAFF",
        client: "Costaff Global",
        project: "General",
        location: row.location || "Not specified",
        shiftKey: "general",
        shiftStart: "09:00",
        shiftEnd: "18:00",
        breakMinutes: 60,
        dailyCap: 8,
      });
    }
    return map;
  }, new Map()).values()
);

/**
 * Converts synthetic punch rows into time-entry records for MyTimesheetView,
 * TimeTrackerView, and ReportsView.
 */
export function buildPunchTimeRecords() {
  return RAW_PUNCH_RECORDS.map((row, idx) => {
    const isoDate = ddmmyyyyToIso(row.date);
    const calc = computePunchDuration(row.first, row.last, 60, 8);
    const entryType = calc.netHours > 0 && calc.netHours < 5.5 ? "Half Day" : "Work";
    return {
      id: `PUNCH-${row.empId}-${isoDate}-${idx}`,
      employeeId: row.empId,
      date: isoDate,
      entryType,
      startTime: hhmmssToHHMM(row.first),
      endTime: hhmmssToHHMM(row.last),
      firstPunch: row.first,
      lastPunch: row.last,
      breakMinutes: calc.breakMinutes,
      netHours: calc.netHours,
      regularHours: calc.regularHours,
      overtimeHours: calc.overtimeHours,
      billable: true,
      task: `${row.first} – ${row.last}`,
      notes: `${row.department} • First: ${row.first}, Last: ${row.last}${row.location ? ` • ${row.location}` : ""}`,
    };
  });
}

/**
 * Builds complete November 2026 attendance records for all 9 employees across
 * all 30 calendar days using sample punch rows (Sunday = Weekly Off, missing = Absent).
 */
export function buildPunchAttendanceRecords() {
  const byEmpDate = new Map();
  RAW_PUNCH_RECORDS.forEach((row) => {
    byEmpDate.set(`${row.empId}|${ddmmyyyyToIso(row.date)}`, row);
  });

  const records = [];
  for (const emp of PUNCH_EMPLOYEES) {
    for (let day = 1; day <= 30; day += 1) {
      const dt = new Date(2026, 10, day);
      const dateKey = `2026-11-${String(day).padStart(2, "0")}`;
      const isSunday = dt.getDay() === 0;
      const punch = byEmpDate.get(`${emp.id}|${dateKey}`);

      if (punch) {
        const calc = computePunchDuration(punch.first, punch.last, 60, 8);
        const firstSecs = hhmmssToSeconds(punch.first) || 0;
        const graceLimit = 9 * 3600 + 30 * 60; // 09:30:00 grace threshold
        const lateMinutes = firstSecs > graceLimit ? Math.round((firstSecs - 9 * 3600) / 60) : 0;

        let status = "Present";
        if (calc.netHours < 5.5) status = "Half Day";
        else if (lateMinutes > 30) status = "Late";

        records.push({
          id: `ATT-${emp.id}-${dateKey}`,
          date: dateKey,
          employeeId: emp.id,
          employeeName: emp.name,
          clientId: emp.clientId,
          client: emp.client,
          project: emp.project,
          location: punch.location || "Not specified",
          department: punch.department,
          shiftId: "SH-NOVEL-GEN",
          shiftName: "General IST",
          scheduledStart: "09:00",
          scheduledEnd: "18:00",
          timezone: "Asia/Kolkata (IST)",
          isOvernight: false,
          gracePeriodMinutes: 30,
          clockIn: punch.first,
          clockOut: punch.last,
          breakMinutes: calc.breakMinutes,
          netHours: calc.netHours,
          overtimeHours: calc.overtimeHours,
          isLate: status === "Late",
          lateMinutes,
          status,
          missingPunch: false,
          managerComments: `Punch report: First ${punch.first}, Last ${punch.last}.`,
          activityHistory: [
            {
              id: `act-${emp.id}-${dateKey}`,
              action: "First/Last punch imported",
              actor: "Report (01/12/2026)",
              time: `${dateKey} ${punch.first}`,
            },
          ],
          regularizationHistory: [],
        });
      } else if (isSunday) {
        records.push({
          id: `ATT-${emp.id}-${dateKey}`,
          date: dateKey,
          employeeId: emp.id,
          employeeName: emp.name,
          clientId: emp.clientId,
          client: emp.client,
          project: emp.project,
          location: emp.location,
          department: emp.department,
          shiftId: "SH-NOVEL-GEN",
          shiftName: "General IST",
          scheduledStart: "09:00",
          scheduledEnd: "18:00",
          timezone: "Asia/Kolkata (IST)",
          isOvernight: false,
          gracePeriodMinutes: 30,
          clockIn: "—",
          clockOut: "—",
          breakMinutes: 0,
          netHours: 0,
          overtimeHours: 0,
          isLate: false,
          lateMinutes: 0,
          status: "Weekly Off",
          missingPunch: false,
          managerComments: "",
          activityHistory: [],
          regularizationHistory: [],
        });
      } else {
        records.push({
          id: `ATT-${emp.id}-${dateKey}`,
          date: dateKey,
          employeeId: emp.id,
          employeeName: emp.name,
          clientId: emp.clientId,
          client: emp.client,
          project: emp.project,
          location: emp.location,
          department: emp.department,
          shiftId: "SH-NOVEL-GEN",
          shiftName: "General IST",
          scheduledStart: "09:00",
          scheduledEnd: "18:00",
          timezone: "Asia/Kolkata (IST)",
          isOvernight: false,
          gracePeriodMinutes: 30,
          clockIn: "—",
          clockOut: "—",
          breakMinutes: 0,
          netHours: 0,
          overtimeHours: 0,
          isLate: false,
          lateMinutes: 0,
          status: "Absent",
          missingPunch: false,
          managerComments: "No punch record in November 2026 report.",
          activityHistory: [],
          regularizationHistory: [],
        });
      }
    }
  }
  return records;
}

/**
 * Builds Team Timesheet summary rows for all 9 employees from their actual
 * November 2026 punch records (scoped to the last full week: Mon Nov 23 – Sun Nov 29, 2026).
 */
export function buildPunchTeamTimesheets() {
  const weekDates = [
    { dateKey: "2026-11-23", dayShort: "Mon", shortLabel: "Nov 23" },
    { dateKey: "2026-11-24", dayShort: "Tue", shortLabel: "Nov 24" },
    { dateKey: "2026-11-25", dayShort: "Wed", shortLabel: "Nov 25" },
    { dateKey: "2026-11-26", dayShort: "Thu", shortLabel: "Nov 26" },
    { dateKey: "2026-11-27", dayShort: "Fri", shortLabel: "Nov 27" },
    { dateKey: "2026-11-28", dayShort: "Sat", shortLabel: "Nov 28" },
    { dateKey: "2026-11-29", dayShort: "Sun", shortLabel: "Nov 29" },
  ];
  const weekSet = new Set(weekDates.map((d) => d.dateKey));
  const allEntries = buildPunchTimeRecords();

  return PUNCH_EMPLOYEES.map((emp) => {
    const empAll = allEntries.filter((e) => e.employeeId === emp.id);
    const empWeek = empAll.filter((e) => weekSet.has(e.date));
    const regularHours = Number(empWeek.reduce((s, e) => s + e.regularHours, 0).toFixed(2));
    const overtimeHours = Number(empWeek.reduce((s, e) => s + e.overtimeHours, 0).toFixed(2));
    const totalHours = Number((regularHours + overtimeHours).toFixed(2));
    const breakMinutes = empWeek.reduce((s, e) => s + e.breakMinutes, 0);
    const byDate = new Map(empWeek.map((e) => [e.date, e.netHours]));
    const monthDays = empAll.length;

    return {
      id: `TS-${emp.id}`,
      employeeId: emp.id,
      employeeName: emp.name,
      role: emp.role,
      email: "—",
      clientId: emp.clientId,
      client: emp.client,
      project: emp.project,
      workLocation: emp.location,
      reportingManager: "Costaff Global Pvt Ltd",
      regularHours,
      overtimeHours,
      totalHours,
      billableHours: totalHours,
      nonBillableHours: 0,
      breakMinutes,
      submissionDate: totalHours > 0 ? "Dec 01, 2026" : "—",
      status: totalHours > 0 ? "Submitted" : "Missing",
      period: "Nov 23 – Nov 29, 2026",
      comments: `${monthDays} punch day(s) recorded across November 2026 report.`,
      days: weekDates.map((d) => ({
        dateKey: d.dateKey,
        dayShort: d.dayShort,
        shortLabel: d.shortLabel,
        hours: byDate.get(d.dateKey) || 0,
      })),
      activity: [
        {
          id: `act-ts-${emp.id}`,
          action: "Imported from First & Last Record report",
          actor: "Report (01/12/2026)",
          time: "01/12/2026 at 11:41",
        },
      ],
    };
  });
}
