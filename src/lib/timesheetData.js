/**
 * Utilities for the My Timesheet module (Weekly Log Time Board + Monthly Calendar).
 * All user recordings and audit logs persist in LocalStorage.
 */

export const TIMESHEET_STORAGE_KEYS = {
  ENTRIES: "workora_timesheet_entries_v1",
  WEEK_BLOCKS: "workora_timesheet_week_blocks_v1",
  MATRIX_ROWS: "workora_timesheet_matrix_rows_v1",
  STATUSES: "workora_timesheet_statuses_v1",
  AUDIT: "workora_timesheet_audit_v1",
};

export const BLOCK_THEMES = {
  blue: {
    label: "Blue",
    loggedBg: "#2b9df4",
    scheduledBg: "#dbeeff",
    scheduledBorder: "#bfdcfa",
  },
  pink: {
    label: "Pink",
    loggedBg: "#ec1c65",
    scheduledBg: "#fde6ee",
    scheduledBorder: "#f8cadb",
  },
  green: {
    label: "Green",
    loggedBg: "#16a34a",
    scheduledBg: "#dff3e4",
    scheduledBorder: "#bee3c7",
  },
  amber: {
    label: "Amber",
    loggedBg: "#ea580c",
    scheduledBg: "#feecd6",
    scheduledBorder: "#fad4a8",
  },
  purple: {
    label: "Purple",
    loggedBg: "#6366f1",
    scheduledBg: "#e6e8fa",
    scheduledBorder: "#c9cdf4",
  },
};

export function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatMonthKey(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

export function formatMinutesToHours(totalMinutes) {
  const mins = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs} hr ${String(rem).padStart(2, "0")} min`;
}

export function calcDurationMinutes(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  if (Number.isNaN(sh) || Number.isNaN(sm) || Number.isNaN(eh) || Number.isNaN(em)) {
    return 0;
  }
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : 0;
}

/**
 * Returns the 7 days (Sunday..Saturday) for the week containing `anchorDate`.
 */
export function buildWeekDays(anchorDate) {
  const start = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate() - anchorDate.getDay()
  );
  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + i
    );
    days.push({
      date: d,
      dateKey: formatDateKey(d),
      monthShort: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      dayNum: d.getDate(),
      weekdayUpper: d.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase(),
      isWeekend: d.getDay() === 0 || d.getDay() === 6,
    });
  }
  return days;
}

export function formatWeekRange(weekDays) {
  if (!weekDays || weekDays.length === 0) return "";
  const first = weekDays[0].date;
  const last = weekDays[weekDays.length - 1].date;
  const fmt = (d) =>
    `${d.getDate()} ${d.toLocaleDateString("en-US", { month: "short" })} ${d.getFullYear()}`;
  return `${fmt(first)} - ${fmt(last)}`;
}

/**
 * Builds a Sunday-to-Saturday calendar matrix for a given month.
 */
export function buildMonthGrid(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  const startOffset = firstDay.getDay();
  const totalDays = lastDay.getDate();

  const cells = [];
  const startDate = new Date(year, monthIndex, 1 - startOffset);
  const totalCells = Math.ceil((startOffset + totalDays) / 7) * 7;

  for (let i = 0; i < totalCells; i += 1) {
    const date = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i
    );
    const dayOfWeek = date.getDay();
    cells.push({
      date,
      dateKey: formatDateKey(date),
      dayNumber: date.getDate(),
      isCurrentMonth: date.getMonth() === monthIndex,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    });
  }

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

export function getPlannedMinutesForMonth(year, monthIndex) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  let workingDays = 0;
  for (let d = 1; d <= daysInMonth; d += 1) {
    const day = new Date(year, monthIndex, d).getDay();
    if (day !== 0 && day !== 6) workingDays += 1;
  }
  return workingDays * 8 * 60;
}
