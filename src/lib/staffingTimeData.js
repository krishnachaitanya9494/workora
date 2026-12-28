/**
 * Workora Staffing Time Entry Management – Calculations, Validation & Persistence Keys.
 * Designed for clean separation between business logic and React UI,
 * and structured so LocalStorage can be swapped for PostgreSQL APIs later.
 */

export const STAFFING_KEYS = {
  ENTRIES: "workora_staffing_entries_v1",
  ASSIGNMENTS: "workora_staffing_assignments_v1",
  ACTIVE_ASSIGNMENT_ID: "workora_staffing_active_assignment_v1",
  SUBMISSIONS: "workora_staffing_submissions_v1",
  AUDIT: "workora_staffing_audit_v1",
  EXCEPTIONS: "workora_staffing_exceptions_v1",
  ATTENDANCE: "workora_staffing_attendance_v1",
  SCHEDULES: "workora_staffing_schedules_v1",
  CLIENT_POLICIES: "workora_staffing_client_policies_v1",
  LIVE_CLOCK: "workora_staffing_live_clock_v1",
};

export const TIMESHEET_STATUSES = [
  "Draft",
  "Submitted",
  "Pending Approval",
  "Approved",
  "Rejected",
  "Reopened",
];

/**
 * Formats a Date object as YYYY-MM-DD in local time.
 */
export function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Builds a Monday-to-Sunday 7-day week array around `anchorDate`.
 */
export function getMondayToSundayWeek(anchorDate) {
  const day = anchorDate.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate() + diffToMonday
  );

  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i
    );
    const dayOfWeek = d.getDay();
    days.push({
      date: d,
      dateKey: toDateKey(d),
      dayName: d.toLocaleDateString("en-US", { weekday: "long" }),
      shortLabel: d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    });
  }
  return days;
}

/**
 * Converts HH:MM string into minutes since midnight.
 */
function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) {
    return null;
  }
  const [h, m] = timeStr.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

/**
 * Core Time Calculation:
 * Working Hours = End Time - Start Time - Break Duration
 * Supports optional duration-based entry and assignment-controlled overnight shifts.
 */
export function calculateWorkingHours({
  entryMode = "time_range", // "time_range" | "duration"
  startTime = "",
  endTime = "",
  breakMinutes = 0,
  durationHours = 0,
  allowOvernight = false,
  dailyRegularLimit = 8,
}) {
  const brkMins = Number(breakMinutes) || 0;
  if (brkMins < 0) {
    return {
      valid: false,
      error: "Break duration cannot be negative.",
      regularHours: 0,
      overtimeHours: 0,
      totalHours: 0,
    };
  }

  let netMinutes = 0;

  if (entryMode === "duration") {
    const durMins = Math.round((Number(durationHours) || 0) * 60);
    if (durMins <= 0) {
      return {
        valid: false,
        error: "Duration must be greater than 0 hours.",
        regularHours: 0,
        overtimeHours: 0,
        totalHours: 0,
      };
    }
    if (brkMins >= durMins) {
      return {
        valid: false,
        error: "Break duration must be less than total duration.",
        regularHours: 0,
        overtimeHours: 0,
        totalHours: 0,
      };
    }
    netMinutes = durMins - brkMins;
  } else {
    const startMins = parseTimeToMinutes(startTime);
    const endMins = parseTimeToMinutes(endTime);
    if (startMins === null || endMins === null) {
      return {
        valid: false,
        error: "Please enter valid Start Time and End Time.",
        regularHours: 0,
        overtimeHours: 0,
        totalHours: 0,
      };
    }

    let rawMins = endMins - startMins;
    if (rawMins <= 0) {
      if (allowOvernight && endMins < startMins) {
        // Overnight shift crosses midnight (e.g., 22:00 -> 06:00)
        rawMins = endMins + 24 * 60 - startMins;
      } else {
        return {
          valid: false,
          error: allowOvernight
            ? "End Time must differ from Start Time."
            : "End Time must be later than Start Time (overnight shifts are disabled for this assignment).",
          regularHours: 0,
          overtimeHours: 0,
          totalHours: 0,
        };
      }
    }

    if (brkMins >= rawMins) {
      return {
        valid: false,
        error: "Break duration cannot equal or exceed shift duration.",
        regularHours: 0,
        overtimeHours: 0,
        totalHours: 0,
      };
    }

    netMinutes = rawMins - brkMins;
  }

  const totalHours = Number((netMinutes / 60).toFixed(2));
  const limit = Number(dailyRegularLimit) || 8;
  const regularHours = Number(Math.min(limit, totalHours).toFixed(2));
  const overtimeHours = Number(Math.max(0, totalHours - limit).toFixed(2));

  return {
    valid: true,
    error: "",
    regularHours,
    overtimeHours,
    totalHours,
  };
}

/**
 * Legacy-compatible wrapper kept for existing callers.
 */
export function calculateShiftHours(clockIn, clockOut, breakMinutes = 60) {
  const res = calculateWorkingHours({
    entryMode: "time_range",
    startTime: clockIn,
    endTime: clockOut,
    breakMinutes,
  });
  return {
    regularHours: res.regularHours,
    overtimeHours: res.overtimeHours,
    totalHours: res.totalHours,
  };
}

/**
 * Validates a time entry against required fields, assignment policy, time range,
 * break duration, and duplicate/overlapping entries.
 */
export function validateTimeEntry(candidate, existingEntries = [], activeAssignment = null) {
  if (!activeAssignment) {
    return { valid: false, error: "Please select or create an active assignment first." };
  }
  if (!candidate.date) {
    return { valid: false, error: "Work date is required." };
  }
  if (
    activeAssignment.startDate &&
    candidate.date < activeAssignment.startDate
  ) {
    return {
      valid: false,
      error: `Date cannot be earlier than assignment start (${activeAssignment.startDate}).`,
    };
  }
  if (activeAssignment.endDate && candidate.date > activeAssignment.endDate) {
    return {
      valid: false,
      error: `Date cannot be after assignment end (${activeAssignment.endDate}).`,
    };
  }
  if (!candidate.task || !candidate.task.trim()) {
    return { valid: false, error: "Task / Activity is required." };
  }

  const calc = calculateWorkingHours({
    entryMode: candidate.entryMode,
    startTime: candidate.clockIn,
    endTime: candidate.clockOut,
    breakMinutes: candidate.breakMinutes,
    durationHours: candidate.durationHours,
    allowOvernight: Boolean(activeAssignment.allowOvernight),
    dailyRegularLimit: Number(activeAssignment.dailyPolicyHours) || 8,
  });

  if (!calc.valid) {
    return { valid: false, error: calc.error };
  }

  // Duplicate / overlap prevention on the same date for the same assignment
  const sameDayEntries = existingEntries.filter(
    (e) =>
      e.id !== candidate.id &&
      e.date === candidate.date &&
      (e.assignmentId || activeAssignment.id) === activeAssignment.id
  );

  if (candidate.entryMode === "duration") {
    const dupTask = sameDayEntries.some(
      (e) => e.task?.trim().toLowerCase() === candidate.task.trim().toLowerCase()
    );
    if (dupTask) {
      return {
        valid: false,
        error: "An entry for this task on the same date already exists.",
      };
    }
  } else {
    const candStart = parseTimeToMinutes(candidate.clockIn);
    const candEnd = parseTimeToMinutes(candidate.clockOut);
    const hasOverlap = sameDayEntries.some((e) => {
      const eStart = parseTimeToMinutes(e.clockIn);
      const eEnd = parseTimeToMinutes(e.clockOut);
      if (eStart === null || eEnd === null || candStart === null || candEnd === null) {
        return false;
      }
      return candStart < eEnd && candEnd > eStart;
    });

    if (hasOverlap) {
      return {
        valid: false,
        error: "Time range overlaps with an existing entry on this date.",
      };
    }
  }

  return { valid: true, error: "", calc };
}

/**
 * Returns weekdays (Mon-Fri) in the given week that have zero logged entries.
 */
export function getMissingWeekdays(weekDays = [], weekEntries = []) {
  return weekDays.filter(
    (day) =>
      !day.isWeekend &&
      !weekEntries.some((entry) => entry.date === day.dateKey)
  );
}

/**
 * Generates sample staffing assignment + Monday-Friday entries ONLY when the
 * user clicks "Load Demo Data" (never loaded automatically as default const data).
 */
export function buildDemoTimesheetBundle(anchorDate = new Date()) {
  const weekDays = getMondayToSundayWeek(anchorDate);
  const assignment = {
    id: `ASG-DEMO-1`,
    employeeName: "Aarav Mehta",
    employeeId: "EMP-1042",
    clientName: "Apex Healthcare Systems",
    projectName: "Patient Portal Modernization",
    assignmentName: "Senior Frontend Consultant",
    reportingManager: "Rohan Kapoor",
    clientApprover: "Sarah Jenkins",
    startDate: "2026-01-01",
    endDate: "2027-12-31",
    workLocation: "Bengaluru / Hybrid",
    dailyPolicyHours: 8,
    allowOvernight: false,
    allowDurationEntry: true,
  };

  const sampleShifts = [
    { idx: 0, in: "09:00", out: "18:00", brk: 60, task: "UI Component Architecture", status: "Submitted" },
    { idx: 1, in: "09:15", out: "18:15", brk: 60, task: "Patient Intake Integration", status: "Submitted" },
    { idx: 2, in: "09:00", out: "19:00", brk: 60, task: "Sprint Release & QA", status: "Draft" },
    { idx: 3, in: "09:00", out: "18:00", brk: 60, task: "Accessibility Review", status: "Draft" },
    { idx: 4, in: "09:00", out: "17:30", brk: 60, task: "Client Demo Prep", status: "Draft" },
  ];

  const entries = sampleShifts.map((s, i) => {
    const day = weekDays[s.idx];
    const calc = calculateWorkingHours({
      entryMode: "time_range",
      startTime: s.in,
      endTime: s.out,
      breakMinutes: s.brk,
      dailyRegularLimit: assignment.dailyPolicyHours,
    });
    return {
      id: `ENT-DEMO-${i + 1}`,
      assignmentId: assignment.id,
      assignmentName: assignment.assignmentName,
      employeeId: assignment.employeeId,
      employeeName: assignment.employeeName,
      date: day.dateKey,
      day: day.dayName,
      client: assignment.clientName,
      project: assignment.projectName,
      task: s.task,
      workMode: i === 2 ? "WFH" : i === 4 ? "Client Site" : "Office",
      remarks: `${s.task} (${assignment.clientName})`,
      description: `${s.task} (${assignment.clientName})`,
      entryMode: "time_range",
      clockIn: s.in,
      clockOut: s.out,
      breakMinutes: s.brk,
      regularHours: calc.regularHours,
      overtimeHours: calc.overtimeHours,
      totalHours: calc.totalHours,
      source: "Weekly Timesheet",
      status: s.status,
    };
  });

  // Also seed previous week so the Monthly Heatmap & "Copy Previous Week" look rich
  const prevWeekAnchor = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate() - 7
  );
  const prevWeekDays = getMondayToSundayWeek(prevWeekAnchor);
  const prevShifts = [
    { idx: 0, in: "09:00", out: "18:00", brk: 60, task: "API Contract Review", workMode: "Office", status: "Approved" },
    { idx: 1, in: "09:00", out: "18:30", brk: 60, task: "Authentication Flow", workMode: "Office", status: "Approved" },
    { idx: 2, in: "09:30", out: "18:00", brk: 60, task: "Component Styling", workMode: "WFH", status: "Approved" },
    { idx: 3, in: "09:00", out: "19:30", brk: 60, task: "Performance Audit", workMode: "Office", status: "Approved" },
    { idx: 4, in: "09:00", out: "17:00", brk: 60, task: "Weekly Release Notes", workMode: "WFH", status: "Approved" },
  ];

  const prevEntries = prevShifts.map((s, i) => {
    const day = prevWeekDays[s.idx];
    const calc = calculateWorkingHours({
      entryMode: "time_range",
      startTime: s.in,
      endTime: s.out,
      breakMinutes: s.brk,
      dailyRegularLimit: assignment.dailyPolicyHours,
    });
    return {
      id: `ENT-DEMO-PREV-${i + 1}`,
      assignmentId: assignment.id,
      assignmentName: assignment.assignmentName,
      employeeId: assignment.employeeId,
      employeeName: assignment.employeeName,
      date: day.dateKey,
      day: day.dayName,
      client: assignment.clientName,
      project: assignment.projectName,
      task: s.task,
      workMode: s.workMode,
      remarks: `${s.task} (${assignment.clientName})`,
      description: `${s.task} (${assignment.clientName})`,
      entryMode: "time_range",
      clockIn: s.in,
      clockOut: s.out,
      breakMinutes: s.brk,
      regularHours: calc.regularHours,
      overtimeHours: calc.overtimeHours,
      totalHours: calc.totalHours,
      source: "Weekly Timesheet",
      status: s.status,
    };
  });

  return { assignment, entries: [...prevEntries, ...entries] };
}

/**
 * Formats seconds into HH:MM:SS for the live clock-in timer.
 */
export function formatElapsedSeconds(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = String(Math.floor(safe / 3600)).padStart(2, "0");
  const mins = String(Math.floor((safe % 3600) / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

/**
 * Converts HH:MM string to decimal hour (e.g. "09:30" -> 9.5) for timeline rendering.
 */
export function timeToDecimalHour(timeStr) {
  const mins = parseTimeToMinutes(timeStr);
  if (mins === null) return null;
  return mins / 60;
}

/**
 * Computes monthly attendance metrics from staffing entries & calendar absences.
 */
export function getMonthAttendanceStats(year, month, staffingEntries = [], calendarEntries = {}, dailyCap = 8) {
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}-`;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = toDateKey(new Date());

  let totalWorkdays = 0;
  let elapsedWorkdays = 0;
  let presentDays = 0;
  let overtimeDays = 0;
  let partialDays = 0;
  let leaveDays = 0;
  let totalHours = 0;
  let regularHours = 0;
  let overtimeHours = 0;
  let pendingHours = 0;

  const byDate = {};
  for (const entry of staffingEntries) {
    if (!entry.date || !entry.date.startsWith(prefix)) continue;
    if (!byDate[entry.date]) byDate[entry.date] = [];
    byDate[entry.date].push(entry);
    totalHours += Number(entry.totalHours) || 0;
    regularHours += Number(entry.regularHours) || 0;
    overtimeHours += Number(entry.overtimeHours) || 0;
    if (["Draft", "Submitted", "Pending Approval", "Reopened"].includes(entry.status)) {
      pendingHours += Number(entry.totalHours) || 0;
    }
  }

  for (let d = 1; d <= daysInMonth; d += 1) {
    const dt = new Date(year, month, d);
    const dow = dt.getDay();
    const isWeekend = dow === 0 || dow === 6;
    const key = toDateKey(dt);
    const dayStaff = byDate[key] || [];
    const dayCal = Array.isArray(calendarEntries[key]) ? calendarEntries[key] : [];
    const hasAbsence = dayCal.some((c) => c.type === "absence");
    const dayHrs = dayStaff.reduce((s, e) => s + (Number(e.totalHours) || 0), 0);

    if (!isWeekend) {
      totalWorkdays += 1;
      if (key <= todayKey) elapsedWorkdays += 1;
    }

    if (hasAbsence) {
      leaveDays += 1;
    } else if (dayHrs > 0) {
      presentDays += 1;
      if (dayHrs > dailyCap) overtimeDays += 1;
      else if (dayHrs < dailyCap * 0.75) partialDays += 1;
    }
  }

  const denom = Math.max(elapsedWorkdays - leaveDays, 1);
  const attendanceRate = elapsedWorkdays > 0 ? Math.min(100, Math.round((presentDays / denom) * 100)) : 0;

  return {
    totalWorkdays,
    elapsedWorkdays,
    presentDays,
    overtimeDays,
    partialDays,
    leaveDays,
    totalHours: Number(totalHours.toFixed(2)),
    regularHours: Number(regularHours.toFixed(2)),
    overtimeHours: Number(overtimeHours.toFixed(2)),
    pendingHours: Number(pendingHours.toFixed(2)),
    targetHours: totalWorkdays * dailyCap,
    attendanceRate,
  };
}
