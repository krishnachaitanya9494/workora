"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { STAFFING_KEYS } from "@/lib/staffingTimeData";
import { useLocalStorage } from "@/lib/storage";
import TimesheetModuleView from "./TimesheetModuleView";

/**
 * Schedules & Attendance Management (Sections 10 & 11).
 * Keeps Attendance separate from Timesheets while interconnecting shift targets & regularisation.
 */
export default function SchedulesAttendanceView() {
  const [schedules, setSchedules] = useLocalStorage(
    STAFFING_KEYS.SCHEDULES,
    []
  );
  const [attendance, setAttendance] = useLocalStorage(
    STAFFING_KEYS.ATTENDANCE,
    []
  );

  const [tab, setTab] = useState("schedules"); // "schedules" | "attendance"
  const [showForm, setShowForm] = useState(false);

  const [schName, setSchName] = useState("");
  const [schType, setSchType] = useState("Standard");
  const [schClient, setSchClient] = useState("");
  const [schStart, setSchStart] = useState("09:00");
  const [schEnd, setSchEnd] = useState("18:00");
  const [schBreak, setSchBreak] = useState("60");
  const [schTarget, setSchTarget] = useState("40");

  const safeSchedules = Array.isArray(schedules) ? schedules : [];
  const safeAttendance = Array.isArray(attendance) ? attendance : [];

  const handleAddSchedule = (e) => {
    e.preventDefault();
    if (!schName.trim()) return;
    setSchedules((prev) => [
      ...(Array.isArray(prev) ? prev : []),
      {
        id: `SCH-${Date.now()}`,
        name: schName.trim(),
        type: schType,
        client: schClient,
        startTime: schStart,
        endTime: schEnd,
        breakMinutes: Number(schBreak) || 60,
        workingDays: "Mon – Fri",
        weeklyTarget: Number(schTarget) || 40,
        effectiveDate: new Date().toISOString().slice(0, 10),
      },
    ]);
    setSchName("");
    setShowForm(false);
  };

  const handleRegularise = (id) => {
    setAttendance((prev) =>
      (Array.isArray(prev) ? prev : []).map((row) =>
        row.id === id
          ? {
              ...row,
              clockOut: row.clockOut === "—" ? "18:00" : row.clockOut,
              totalHours: row.totalHours || 8.0,
              status: "Regularisation Requested",
            }
          : row
      )
    );
  };

  return (
    <TimesheetModuleView
      title="Schedules & Attendance"
      subtitle="Configure client shift schedules and manage separate attendance & regularisation records."
      stats={[
        { label: "Active Schedules", value: String(safeSchedules.length) },
        { label: "Attendance Records", value: String(safeAttendance.length) },
        {
          label: "Regularisations",
          value: String(
            safeAttendance.filter((a) => a.status.includes("Regularisation")).length
          ),
        },
      ]}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={tab === "schedules" ? "default" : "outline"}
              onClick={() => setTab("schedules")}
            >
              Shift Schedules
            </Button>
            <Button
              size="sm"
              variant={tab === "attendance" ? "default" : "outline"}
              onClick={() => setTab("attendance")}
            >
              Attendance &amp; Regularisation
            </Button>
          </div>

          {tab === "schedules" && (
            <Button size="sm" onClick={() => setShowForm((v) => !v)}>
              <Plus className="h-3.5 w-3.5" />
              <span>New Schedule</span>
            </Button>
          )}
        </div>

        {tab === "schedules" && (
          <>
            {showForm && (
              <form
                onSubmit={handleAddSchedule}
                className="grid grid-cols-1 gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-4 sm:grid-cols-3"
              >
                <Input
                  value={schName}
                  onChange={(e) => setSchName(e.target.value)}
                  placeholder="Schedule Name (e.g. Weekend Support)"
                  required
                />
                <select
                  value={schType}
                  onChange={(e) => setSchType(e.target.value)}
                  className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
                >
                  <option value="Standard">Standard</option>
                  <option value="Rotational">Rotational</option>
                  <option value="Night Shift">Night Shift</option>
                  <option value="Weekend">Weekend</option>
                  <option value="Flexible">Flexible</option>
                </select>
                <Input
                  value={schClient}
                  onChange={(e) => setSchClient(e.target.value)}
                  placeholder="Client name"
                  required
                />
                <Input
                  type="time"
                  value={schStart}
                  onChange={(e) => setSchStart(e.target.value)}
                />
                <Input
                  type="time"
                  value={schEnd}
                  onChange={(e) => setSchEnd(e.target.value)}
                />
                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={schTarget}
                    onChange={(e) => setSchTarget(e.target.value)}
                    placeholder="Weekly hrs"
                  />
                  <Button type="submit" size="sm">
                    Save
                  </Button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto rounded-md border border-[var(--border-subtle)]">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="p-2.5">Schedule Name</th>
                    <th className="p-2.5">Type</th>
                    <th className="p-2.5">Client</th>
                    <th className="p-2.5">Shift Window</th>
                    <th className="p-2.5">Break</th>
                    <th className="p-2.5">Working Days</th>
                    <th className="p-2.5">Weekly Target</th>
                    <th className="p-2.5">Effective</th>
                  </tr>
                </thead>
                <tbody>
                  {safeSchedules.map((s) => (
                    <tr
                      key={s.id}
                      className="border-t border-[var(--border-subtle)]"
                    >
                      <td className="p-2.5 font-semibold">{s.name}</td>
                      <td className="p-2.5">
                        <Badge variant="default">{s.type}</Badge>
                      </td>
                      <td className="p-2.5">{s.client}</td>
                      <td className="p-2.5">
                        {s.startTime} – {s.endTime}
                      </td>
                      <td className="p-2.5">{s.breakMinutes} min</td>
                      <td className="p-2.5">{s.workingDays}</td>
                      <td className="p-2.5 font-semibold">{s.weeklyTarget}h</td>
                      <td className="p-2.5">{s.effectiveDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "attendance" && (
          <div className="overflow-x-auto rounded-md border border-[var(--border-subtle)]">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                <tr>
                  <th className="p-2.5">Employee</th>
                  <th className="p-2.5">Date</th>
                  <th className="p-2.5">Clock In</th>
                  <th className="p-2.5">Clock Out</th>
                  <th className="p-2.5">Source</th>
                  <th className="p-2.5">Location</th>
                  <th className="p-2.5">Duration</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5">Regularisation</th>
                </tr>
              </thead>
              <tbody>
                {safeAttendance.map((a) => (
                  <tr
                    key={a.id}
                    className="border-t border-[var(--border-subtle)]"
                  >
                    <td className="p-2.5 font-semibold">
                      {a.employeeName} ({a.employeeId})
                    </td>
                    <td className="p-2.5">{a.date}</td>
                    <td className="p-2.5">{a.clockIn}</td>
                    <td className="p-2.5">{a.clockOut}</td>
                    <td className="p-2.5">{a.source}</td>
                    <td className="p-2.5">{a.location}</td>
                    <td className="p-2.5 font-semibold">{a.totalHours}h</td>
                    <td className="p-2.5">
                      <Badge
                        variant={
                          a.status === "Present"
                            ? "approved"
                            : a.status.includes("Missing")
                            ? "rejected"
                            : "pending"
                        }
                      >
                        {a.status}
                      </Badge>
                    </td>
                    <td className="p-2.5">
                      {a.status !== "Present" &&
                        !a.status.includes("Regularisation") && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRegularise(a.id)}
                          >
                            Request Regularisation
                          </Button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </TimesheetModuleView>
  );
}
