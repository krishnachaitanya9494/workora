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
 * Client-Specific Timesheet Policies & Holiday Calendar.
 * Starts empty and persists user-created client policies & holidays in LocalStorage.
 */
export default function PoliciesView() {
  const [policies, setPolicies] = useLocalStorage(
    STAFFING_KEYS.CLIENT_POLICIES,
    []
  );
  const [holidays, setHolidays] = useLocalStorage(
    "workora_staffing_holidays_v1",
    []
  );

  const [clientName, setClientName] = useState("");
  const [holidayName, setHolidayName] = useState("");
  const [holidayDate, setHolidayDate] = useState("");

  const safePolicies = Array.isArray(policies) ? policies : [];
  const safeHolidays = Array.isArray(holidays) ? holidays : [];

  const handleAddPolicy = (e) => {
    e.preventDefault();
    if (!clientName.trim()) return;
    setPolicies((prev) => [
      ...(Array.isArray(prev) ? prev : []),
      {
        id: `POL-${Date.now()}`,
        name: clientName.trim(),
        frequency: "Weekly",
        approvalMode: "Client + Staffing Dual",
      },
    ]);
    setClientName("");
  };

  const updatePolicy = (id, field, value) => {
    setPolicies((prev) =>
      (Array.isArray(prev) ? prev : []).map((c) =>
        c.id === id ? { ...c, [field]: value } : c
      )
    );
  };

  const handleAddHoliday = (e) => {
    e.preventDefault();
    if (!holidayName.trim() || !holidayDate) return;
    setHolidays((prev) => [
      ...(Array.isArray(prev) ? prev : []),
      { id: `HOL-${Date.now()}`, name: holidayName.trim(), date: holidayDate },
    ]);
    setHolidayName("");
    setHolidayDate("");
  };

  return (
    <TimesheetModuleView
      title="Client Policies & Holidays"
      subtitle="Configure client-specific submission frequencies, approval sequences, and holidays."
      stats={[
        { label: "Client Policies", value: String(safePolicies.length) },
        { label: "Configured Holidays", value: String(safeHolidays.length) },
      ]}
    >
      <div className="space-y-6">
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Client-Specific Timesheet &amp; Approval Configuration
            </h2>
            <form onSubmit={handleAddPolicy} className="flex gap-2">
              <Input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Add client name..."
                className="h-8 w-48 text-xs"
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Policy</span>
              </Button>
            </form>
          </div>

          <div className="overflow-x-auto rounded-md border border-[var(--border-subtle)]">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                <tr>
                  <th className="p-2.5">Client Organisation</th>
                  <th className="p-2.5">Submission Frequency</th>
                  <th className="p-2.5">Approval Sequence</th>
                </tr>
              </thead>
              <tbody>
                {safePolicies.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="p-6 text-center text-[var(--text-secondary)]"
                    >
                      No client policies configured yet. Add a client above.
                    </td>
                  </tr>
                ) : (
                  safePolicies.map((client) => (
                    <tr
                      key={client.id}
                      className="border-t border-[var(--border-subtle)]"
                    >
                      <td className="p-2.5 font-semibold">{client.name}</td>
                      <td className="p-2.5">
                        <select
                          value={client.frequency}
                          onChange={(e) =>
                            updatePolicy(client.id, "frequency", e.target.value)
                          }
                          className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs"
                        >
                          <option value="Daily">Daily</option>
                          <option value="Weekly">Weekly</option>
                          <option value="Monthly">Monthly</option>
                        </select>
                      </td>
                      <td className="p-2.5">
                        <select
                          value={client.approvalMode}
                          onChange={(e) =>
                            updatePolicy(client.id, "approvalMode", e.target.value)
                          }
                          className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs"
                        >
                          <option value="Client + Staffing Dual">
                            Client + Staffing Dual
                          </option>
                          <option value="Client Direct">Client Direct</option>
                          <option value="Internal Staffing Only">
                            Internal Staffing Only
                          </option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Holiday Calendar
            </h2>
            <form onSubmit={handleAddHoliday} className="flex flex-wrap gap-2">
              <Input
                value={holidayName}
                onChange={(e) => setHolidayName(e.target.value)}
                placeholder="Holiday name..."
                className="h-8 w-44 text-xs"
              />
              <Input
                type="date"
                value={holidayDate}
                onChange={(e) => setHolidayDate(e.target.value)}
                className="h-8 w-36 text-xs"
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
                <span>Add Holiday</span>
              </Button>
            </form>
          </div>

          {safeHolidays.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)]">
              No holidays added yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {safeHolidays.map((h) => (
                <div
                  key={h.id}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3 text-xs"
                >
                  <div className="font-semibold text-[var(--text-primary)]">
                    {h.name}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[var(--text-secondary)]">
                    <span>{h.date}</span>
                    <Badge variant="default">Holiday</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </TimesheetModuleView>
  );
}
