"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { STAFFING_KEYS } from "@/lib/staffingTimeData";
import { useLocalStorage } from "@/lib/storage";
import TimesheetModuleView from "./TimesheetModuleView";

/**
 * Exceptions Management Dashboard (Section 9).
 */
export default function ExceptionsView() {
  const [exceptions, setExceptions] = useLocalStorage(
    STAFFING_KEYS.EXCEPTIONS,
    []
  );
  const [severityFilter, setSeverityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const safeList = Array.isArray(exceptions) ? exceptions : [];
  const filtered = safeList.filter((item) => {
    if (severityFilter !== "All" && item.severity !== severityFilter) return false;
    if (statusFilter !== "All" && item.status !== statusFilter) return false;
    return true;
  });

  const updateStatus = (id, nextStatus) => {
    setExceptions((prev) =>
      (Array.isArray(prev) ? prev : []).map((item) =>
        item.id === id ? { ...item, status: nextStatus } : item
      )
    );
  };

  return (
    <TimesheetModuleView
      title="Exceptions Management"
      subtitle="Monitor missing punches, incomplete hours, unapproved overtime, and attendance-timesheet mismatches."
      stats={[
        {
          label: "Open Exceptions",
          value: String(safeList.filter((e) => e.status === "Open").length),
        },
        {
          label: "In Review",
          value: String(safeList.filter((e) => e.status === "In Review").length),
        },
        {
          label: "Resolved",
          value: String(safeList.filter((e) => e.status === "Resolved").length),
        },
      ]}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
          >
            <option value="All">All Severities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs"
          >
            <option value="All">All Resolution Statuses</option>
            <option value="Open">Open</option>
            <option value="In Review">In Review</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-md border border-[var(--border-subtle)]">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
              <tr>
                <th className="p-2.5">Employee</th>
                <th className="p-2.5">Client</th>
                <th className="p-2.5">Exception Category</th>
                <th className="p-2.5">Date</th>
                <th className="p-2.5">Severity</th>
                <th className="p-2.5">Assigned Reviewer</th>
                <th className="p-2.5">Resolution</th>
                <th className="p-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  className="border-t border-[var(--border-subtle)]"
                >
                  <td className="p-2.5 font-semibold">
                    {item.employeeName} ({item.employeeId})
                  </td>
                  <td className="p-2.5">{item.client}</td>
                  <td className="p-2.5">{item.category}</td>
                  <td className="p-2.5">{item.date}</td>
                  <td className="p-2.5">
                    <Badge
                      variant={
                        item.severity === "High"
                          ? "rejected"
                          : item.severity === "Medium"
                          ? "pending"
                          : "default"
                      }
                    >
                      {item.severity}
                    </Badge>
                  </td>
                  <td className="p-2.5">{item.reviewer}</td>
                  <td className="p-2.5">
                    <Badge
                      variant={item.status === "Resolved" ? "approved" : "pending"}
                    >
                      {item.status}
                    </Badge>
                  </td>
                  <td className="p-2.5">
                    <div className="flex gap-1.5">
                      {item.status !== "Resolved" && (
                        <Button
                          size="sm"
                          onClick={() => updateStatus(item.id, "Resolved")}
                        >
                          Resolve
                        </Button>
                      )}
                      {item.status === "Open" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateStatus(item.id, "In Review")}
                        >
                          Review
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </TimesheetModuleView>
  );
}
