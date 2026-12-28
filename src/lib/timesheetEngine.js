/**
 * Shared Timesheet Engine for Workora Staffing & Workforce Management.
 * Implements:
 * 1. Validation & Policy Engine (working rules, overtime, missing hours, assignment checks)
 * 2. Approval & Workflow Engine (routing, manager approval, client approval, rejections)
 * 3. Operations & Payroll Aggregations (client-wise, project-wise, CSV export)
 */

export const SUBMISSION_STORAGE_KEY = "workora_timesheet_submissions_v1";

export const WORKFLOW_STATUS = {
  DRAFT: "Draft",
  PENDING_MANAGER: "Pending Manager Approval",
  PENDING_CLIENT: "Pending Client Approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

/**
 * Validation & Policy Engine:
 * Evaluates a week's entries against staffing policy rules.
 */
export function validateTimesheetWeek(weekDays = [], weekEntries = []) {
  const warnings = [];
  const errors = [];

  let regularHours = 0;
  let overtimeHours = 0;
  let billableHours = 0;
  const missingDays = [];

  weekDays.forEach((day) => {
    const dayItems = weekEntries.filter((e) => e.dateKey === day.dateKey);
    const dayHours = dayItems.reduce((s, e) => s + (Number(e.hours) || 0), 0);

    if (!day.isWeekend && dayHours === 0) {
      missingDays.push(`${day.dayNum} ${day.monthShort}`);
    }

    if (dayHours > 12) {
      errors.push(
        `${day.dayNum} ${day.monthShort}: ${dayHours}h exceeds 12h daily policy cap.`
      );
    }

    dayItems.forEach((item) => {
      const hrs = Number(item.hours) || 0;
      if (!item.client || !item.title) {
        errors.push(
          `${day.dayNum} ${day.monthShort}: Missing Client or Assignment details.`
        );
      }
      if (item.timeType === "overtime") {
        overtimeHours += hrs;
      } else if (item.status !== "leave") {
        regularHours += hrs;
      }
      if (item.billable !== false && item.timeType !== "internal" && item.status !== "leave") {
        billableHours += hrs;
      }
    });
  });

  if (regularHours > 40) {
    const extra = Number((regularHours - 40).toFixed(2));
    warnings.push(
      `Weekly regular hours exceed 40h by ${extra}h (subject to OT policy).`
    );
  }

  if (missingDays.length > 0) {
    warnings.push(`Missing hours on: ${missingDays.join(", ")}.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    regularHours: Number(regularHours.toFixed(2)),
    overtimeHours: Number(overtimeHours.toFixed(2)),
    billableHours: Number(billableHours.toFixed(2)),
    missingDays,
  };
}

/**
 * Operations & Payroll Aggregation: Client-wise & Project-wise hours.
 */
export function aggregateHoursByClient(entries = []) {
  const map = {};
  entries.forEach((item) => {
    const client = item.client || "Internal";
    if (!map[client]) {
      map[client] = { client, regular: 0, overtime: 0, billable: 0, total: 0 };
    }
    const hrs = Number(item.hours) || 0;
    map[client].total += hrs;
    if (item.timeType === "overtime") {
      map[client].overtime += hrs;
    } else if (item.status !== "leave") {
      map[client].regular += hrs;
    }
    if (item.billable !== false && item.timeType !== "internal" && item.status !== "leave") {
      map[client].billable += hrs;
    }
  });
  return Object.values(map);
}

export function aggregateHoursByProject(entries = []) {
  const map = {};
  entries.forEach((item) => {
    const key = `${item.client || "Internal"} — ${item.title || "General"}`;
    if (!map[key]) {
      map[key] = {
        assignment: item.title || "General",
        client: item.client || "Internal",
        jobOrder: item.project || "—",
        hours: 0,
      };
    }
    map[key].hours += Number(item.hours) || 0;
  });
  return Object.values(map);
}

export function exportPayrollCsv(entries = [], filename = "payroll-billing.csv") {
  const rows = [
    ["Date", "Client", "Assignment", "Job Order", "Category", "Billable", "Hours"],
    ...entries.map((e) => [
      e.dateKey || "",
      e.client || "Internal",
      e.title || "",
      e.project || "",
      e.timeType || e.status || "regular",
      e.billable !== false && e.timeType !== "internal" && e.status !== "leave"
        ? "Yes"
        : "No",
      String(e.hours || 0),
    ]),
  ];
  const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
