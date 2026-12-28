"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Clock,
  Edit3,
  Moon,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/Sheet";
import {
  calculateEntryDuration,
  formatHours,
  getClientPolicy,
  OVERTIME_CATEGORIES,
  TASK_CATEGORIES,
  validateTimeEntry,
  WORK_LOCATIONS,
} from "@/lib/timesheetDomain";
import TimesheetStatusBadge from "./TimesheetStatusBadge";

export default function TimeEntryDrawer({
  open,
  onOpenChange,
  selectedDateKey,
  selectedDateLabel,
  presetClientId,
  presetProjectId,
  presetTaskCategory,
  employee,
  allEntries = [],
  dayEntries = [],
  isWeekLocked = false,
  onSaveEntry,
  onDeleteEntry,
}) {
  const assignments = employee.assignments || [];
  const defaultAssign =
    assignments.find(
      (a) => a.clientId === presetClientId && a.projectId === presetProjectId
    ) || assignments[0];

  const [editingId, setEditingId] = useState(null);
  const [workDate, setWorkDate] = useState(selectedDateKey || "");
  const [clientId, setClientId] = useState(defaultAssign?.clientId || "");
  const [projectId, setProjectId] = useState(defaultAssign?.projectId || "");
  const [workLocation, setWorkLocation] = useState(
    defaultAssign?.workLocation || employee.workLocation || "Bengaluru"
  );
  const [taskCategory, setTaskCategory] = useState(
    presetTaskCategory || TASK_CATEGORIES[0]
  );
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [breakMinutes, setBreakMinutes] = useState("60");
  const [isOvernight, setIsOvernight] = useState(false);
  const [billable, setBillable] = useState(true);
  const [overtimeCategory, setOvertimeCategory] = useState(OVERTIME_CATEGORIES[0]);
  const [comments, setComments] = useState("");
  const [formError, setFormError] = useState("");

  // Reset form when drawer opens for a new cell/day
  useEffect(() => {
    if (!open) return;
    const matched =
      assignments.find(
        (a) => a.clientId === presetClientId && a.projectId === presetProjectId
      ) || assignments[0];
    setEditingId(null);
    setWorkDate(selectedDateKey || "");
    setClientId(matched?.clientId || "");
    setProjectId(matched?.projectId || "");
    setWorkLocation(matched?.workLocation || employee.workLocation || "Bengaluru");
    setTaskCategory(presetTaskCategory || TASK_CATEGORIES[0]);
    const policy = matched ? getClientPolicy(matched.clientId) : { defaultBreakMinutes: 60 };
    setStartTime("09:00");
    setEndTime("18:00");
    setBreakMinutes(String(policy.defaultBreakMinutes ?? 60));
    setIsOvernight(false);
    setBillable(true);
    setOvertimeCategory(OVERTIME_CATEGORIES[0]);
    setComments("");
    setFormError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedDateKey, presetClientId, presetProjectId, presetTaskCategory]);

  // Unique assigned clients & filtered assigned projects
  const assignedClients = Array.from(
    new Map(assignments.map((a) => [a.clientId, { id: a.clientId, name: a.clientName }])).values()
  );
  const allowedProjects = assignments.filter((a) => a.clientId === clientId);
  const activePolicy = clientId ? getClientPolicy(clientId) : null;

  const liveCalc = calculateEntryDuration({
    startTime,
    endTime,
    breakMinutes,
    allowOvernight: Boolean(activePolicy?.allowOvernight),
    isOvernightFlag: isOvernight,
    regularDailyLimit: activePolicy?.regularDailyLimitHours || 8,
  });

  const handleLoadForEdit = (entry) => {
    setFormError("");
    setEditingId(entry.id);
    setWorkDate(entry.date);
    setClientId(entry.clientId);
    setProjectId(entry.projectId);
    setWorkLocation(entry.workLocation || "Bengaluru");
    setTaskCategory(entry.taskCategory);
    setStartTime(entry.startTime);
    setEndTime(entry.endTime);
    setBreakMinutes(String(entry.breakMinutes ?? 60));
    setIsOvernight(Boolean(entry.isOvernight));
    setBillable(Boolean(entry.billable));
    setOvertimeCategory(entry.overtimeCategory || OVERTIME_CATEGORIES[0]);
    setComments(entry.comments || "");
  };

  const resetToNew = () => {
    setEditingId(null);
    setFormError("");
    setStartTime("09:00");
    setEndTime("18:00");
    setBreakMinutes(String(activePolicy?.defaultBreakMinutes ?? 60));
    setIsOvernight(false);
    setComments("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isWeekLocked) {
      setFormError("This timesheet is locked after submission. Use Request Correction instead.");
      return;
    }

    const assignment = assignments.find(
      (a) => a.clientId === clientId && a.projectId === projectId
    );
    const candidate = {
      id: editingId,
      date: workDate,
      clientId,
      clientName: assignment?.clientName || "",
      projectId,
      projectName: assignment?.projectName || "",
      workLocation,
      taskCategory,
      startTime,
      endTime,
      breakMinutes: Number(breakMinutes) || 0,
      isOvernight,
      billable,
      overtimeCategory,
      comments: comments.trim(),
    };

    const result = validateTimeEntry(candidate, allEntries, employee);
    if (!result.valid) {
      setFormError(result.error);
      return;
    }

    onSaveEntry(
      {
        ...candidate,
        id: editingId || `ENT-${Date.now()}`,
        isOvernight: result.calc.isOvernight,
        regularHours: result.calc.regularHours,
        overtimeHours: result.calc.overtimeHours,
        totalHours: result.calc.totalHours,
        status: "Draft",
      },
      Boolean(editingId)
    );
    resetToNew();
  };

  const selectClass =
    "h-9 w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] transition-colors focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full max-w-md flex-col gap-0 overflow-hidden p-0 sm:max-w-[460px]"
      >
        <SheetHeader className="border-b border-[var(--border-subtle)] px-5 py-4 pr-12">
          <div className="flex items-center justify-between gap-2">
            <SheetTitle className="text-sm font-semibold">
              {selectedDateLabel || workDate} — Time Entries
            </SheetTitle>
            {isWeekLocked && <TimesheetStatusBadge status="Submitted" />}
          </div>
          <SheetDescription>
            {employee.name} ({employee.employeeId}) •{" "}
            {activePolicy
              ? `Standard ${activePolicy.standardShiftHours}h incl. ${activePolicy.defaultBreakMinutes}m break`
              : "Assigned deployments only"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Existing entries for this day */}
          <section aria-label="Recorded entries for selected day" className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Entries on this day ({dayEntries.length})
              </h3>
              {editingId && !isWeekLocked && (
                <button
                  type="button"
                  onClick={resetToNew}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--primary-text)] hover:underline"
                >
                  <Plus className="h-3 w-3" /> New Entry
                </button>
              )}
            </div>

            {dayEntries.length === 0 ? (
              <div className="rounded-[10px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-4 text-center text-xs text-[var(--text-muted)]">
                No time entries recorded for this date yet.
              </div>
            ) : (
              <ul className="space-y-2">
                {dayEntries.map((entry) => (
                  <li
                    key={entry.id}
                    className={`rounded-[10px] border p-3 transition-colors ${
                      editingId === entry.id
                        ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                          <span>{entry.taskCategory}</span>
                          {entry.isOvernight && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[var(--status-submitted-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-submitted-text)]">
                              <Moon className="h-2.5 w-2.5" /> Overnight
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          {entry.clientName} • {entry.projectName} •{" "}
                          {entry.workLocation}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                        {formatHours(entry.totalHours)}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                      <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                        <span>
                          {entry.startTime}–{entry.endTime}
                        </span>
                        <span>• {entry.breakMinutes}m brk</span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold ${
                            entry.billable
                              ? "bg-[var(--status-approved-bg)] text-[var(--status-approved-text)]"
                              : "bg-[var(--status-draft-bg)] text-[var(--status-draft-text)]"
                          }`}
                        >
                          {entry.billable ? "Billable" : "Non-billable"}
                        </span>
                      </div>

                      {!isWeekLocked && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleLoadForEdit(entry)}
                            aria-label="Edit time entry"
                            title="Edit entry"
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--primary-text)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label="Delete time entry"
                            title="Delete entry"
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--status-rejected-bg)] hover:text-[var(--status-rejected-text)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {entry.comments && (
                      <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                        {entry.comments}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Add / Edit Entry Form */}
          <form onSubmit={handleSubmit} className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              {isWeekLocked
                ? "Read-Only (Submitted)"
                : editingId
                ? "Edit Selected Entry"
                : "Add Time Entry"}
            </h3>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[8px] border border-[var(--status-rejected-border)] bg-[var(--status-rejected-bg)] px-3 py-2 text-xs text-[var(--status-rejected-text)]"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Work Date</span>
                <Input
                  type="date"
                  value={workDate}
                  disabled={isWeekLocked}
                  onChange={(e) => setWorkDate(e.target.value)}
                  className="h-9 text-xs"
                  required
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Work Location</span>
                <select
                  value={workLocation}
                  disabled={isWeekLocked}
                  onChange={(e) => setWorkLocation(e.target.value)}
                  className={selectClass}
                >
                  {WORK_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Client (Assigned)</span>
                <select
                  value={clientId}
                  disabled={isWeekLocked}
                  onChange={(e) => {
                    const nextCli = e.target.value;
                    setClientId(nextCli);
                    const firstProj = assignments.find((a) => a.clientId === nextCli);
                    if (firstProj) setProjectId(firstProj.projectId);
                  }}
                  className={selectClass}
                >
                  {assignedClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Project (Assigned)</span>
                <select
                  value={projectId}
                  disabled={isWeekLocked}
                  onChange={(e) => setProjectId(e.target.value)}
                  className={selectClass}
                >
                  {allowedProjects.map((a) => (
                    <option key={a.projectId} value={a.projectId}>
                      {a.projectName}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>Task Category</span>
              <select
                value={taskCategory}
                disabled={isWeekLocked}
                onChange={(e) => setTaskCategory(e.target.value)}
                className={selectClass}
              >
                {TASK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Start Time</span>
                <Input
                  type="time"
                  value={startTime}
                  disabled={isWeekLocked}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-9 text-xs font-mono"
                  required
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>End Time</span>
                <Input
                  type="time"
                  value={endTime}
                  disabled={isWeekLocked}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="h-9 text-xs font-mono"
                  required
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span>Break (min)</span>
                <Input
                  type="number"
                  min="0"
                  max="360"
                  value={breakMinutes}
                  disabled={isWeekLocked}
                  onChange={(e) => setBreakMinutes(e.target.value)}
                  className="h-9 text-xs font-mono"
                  required
                />
              </label>
            </div>

            {/* Calculated duration preview */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs">
              {liveCalc.valid ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--primary-text)]" />
                    Working:{" "}
                    <strong className="font-mono tabular-nums text-[var(--text-primary)]">
                      {formatHours(liveCalc.totalHours)}
                    </strong>
                    {liveCalc.isOvernight && (
                      <span className="text-[10px] font-semibold text-[var(--primary-text)]">
                        (Overnight)
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    {liveCalc.regularHours}h reg
                    {liveCalc.overtimeHours > 0 ? ` • ${liveCalc.overtimeHours}h OT` : ""}
                  </span>
                </>
              ) : (
                <span className="text-[11px] text-[var(--status-rejected-text)]">
                  {liveCalc.error}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={isOvernight}
                  disabled={isWeekLocked}
                  onChange={(e) => setIsOvernight(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[var(--border-strong)] accent-[var(--primary)]"
                />
                <span>
                  Overnight shift{" "}
                  <span className="text-[10px] text-[var(--text-muted)]">
                    ({activePolicy?.allowOvernight ? "policy allows" : "crosses midnight"})
                  </span>
                </span>
              </label>

              <div
                role="group"
                aria-label="Billable classification"
                className="inline-flex rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[11px]"
              >
                <button
                  type="button"
                  disabled={isWeekLocked}
                  onClick={() => setBillable(true)}
                  className={`rounded-[6px] px-2.5 py-1 font-medium transition-colors ${
                    billable
                      ? "bg-[var(--bg-surface)] text-[var(--primary-text)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Billable
                </button>
                <button
                  type="button"
                  disabled={isWeekLocked}
                  onClick={() => setBillable(false)}
                  className={`rounded-[6px] px-2.5 py-1 font-medium transition-colors ${
                    !billable
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Non-billable
                </button>
              </div>
            </div>

            <label className="block space-y-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>Overtime Category</span>
              <select
                value={overtimeCategory}
                disabled={isWeekLocked}
                onChange={(e) => setOvertimeCategory(e.target.value)}
                className={selectClass}
              >
                {OVERTIME_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>Employee Comments</span>
              <textarea
                rows={2}
                value={comments}
                disabled={isWeekLocked}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Notes for client approver or staffing coordinator..."
                className="w-full rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 disabled:opacity-60"
              />
            </label>

            {!isWeekLocked && (
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Close
                </Button>
                <Button type="submit">
                  {editingId ? "Update Entry" : "Save Entry"}
                </Button>
              </div>
            )}
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
