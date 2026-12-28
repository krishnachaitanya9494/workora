"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";

const AVATAR_COLORS = [
  { id: "purple", label: "Purple", hex: "#5b21b6" },
  { id: "pink", label: "Pink", hex: "#db2777" },
  { id: "blue", label: "Blue", hex: "#2563eb" },
  { id: "amber", label: "Amber", hex: "#eab308" },
  { id: "green", label: "Green", hex: "#16a34a" },
];

/**
 * Add Row modal for Clients, Internal, or Time Off in the Weekly Timesheet Matrix.
 */
export default function LogTimeDialog({
  open,
  onOpenChange,
  defaultSection = "Clients",
  onSaveRow,
}) {
  const [section, setSection] = useState(defaultSection);
  const [client, setClient] = useState("");
  const [assignment, setAssignment] = useState("");
  const [taskTag, setTaskTag] = useState("");
  const [color, setColor] = useState("#5b21b6");

  useEffect(() => {
    if (defaultSection) setSection(defaultSection);
  }, [defaultSection, open]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const displayName =
      section === "Clients" && client.trim()
        ? `${client.trim()}: ${assignment.trim() || "Assignment"}`
        : assignment.trim() || client.trim();
    if (!displayName) return;

    const words = displayName.replace(/[^a-zA-Z0-9 ]/g, "").trim().split(/\s+/);
    const initials =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : displayName.slice(0, 2).toUpperCase();

    onSaveRow({
      section,
      client: client.trim() || (section === "Clients" ? "Client" : section),
      title: displayName,
      taskTag: taskTag.trim(),
      initials,
      color,
    });

    setClient("");
    setAssignment("");
    setTaskTag("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add {section} Row</DialogTitle>
          <DialogDescription>
            Add a client placement, internal activity, or time-off row to your
            weekly timesheet.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>Section</span>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="Clients">Clients (Billable Placements)</option>
              <option value="Internal">Internal (Sales / Training / Bench)</option>
              <option value="Time Off">Time Off (PTO / Sick Leave)</option>
              <option value="Other"> Other Misillanious </option>
            </select>
          </label>

          {section === "Clients" && (
            <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>Client Name</span>
              <Input
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="e.g. Acme Corp, Northstar Financial"
                required
              />
            </label>
          )} 

          
          
          }

          <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
            <span>
              {section === "Clients"
                ? "Project / Assignment"
                : section === "Internal"
                ? "Internal Activity"
                : "Leave Type"}
            </span>
            <Input
              value={assignment}
              onChange={(e) => setAssignment(e.target.value)}
              placeholder={
                section === "Clients"
                  ? "e.g. Website Redesign"
                  : section === "Internal"
                  ? "e.g. Sales, Training"
                  : "e.g. Paid Time Off, Sick Leave"
              }
              required
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>Task Tag (optional)</span>
              <Input
                value={taskTag}
                onChange={(e) => setTaskTag(e.target.value)}
                placeholder="e.g. Meeting, Development"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)]">
              <span>Badge Color</span>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-9 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm text-[var(--text-primary)]"
              >
                {AVATAR_COLORS.map((c) => (
                  <option key={c.id} value={c.hex}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Add Row</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
