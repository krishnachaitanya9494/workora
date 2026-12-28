"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";

export default function AddEmployeeModal({ open, onClose, onSave }) {
  const [form, setForm] = useState({
    name: "",
    id: "",
    department: "",
    designation: "",
    location: "",
    reportingTo: "",
    joiningDate: "",
    employmentType: "Full Time",
    status: "Active",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.id.trim()) return;
    const initials = form.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase() || "")
      .join("");

    onSave?.({
      ...form,
      initials,
      avatarBg: "var(--primary)",
      tenure: "New",
      onLeave: 0,
      attendance: "100%",
      leaveBalance: { casual: 6, sick: 5, earned: 12 },
    });
    setForm({
      name: "",
      id: "",
      department: "",
      designation: "",
      location: "",
      reportingTo: "",
      joiningDate: "",
      employmentType: "Full Time",
      status: "Active",
    });
    onClose?.();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose?.();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Employee</DialogTitle>
          <DialogDescription>
            Create a new employee record in the Workora directory.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <Input
            required
            placeholder="Full Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            required
            placeholder="Employee ID (e.g. EMP001) *"
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value })}
          />
          <Input
            placeholder="Department"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
          />
          <Input
            placeholder="Designation"
            value={form.designation}
            onChange={(e) => setForm({ ...form, designation: e.target.value })}
          />
          <Input
            placeholder="Work Location"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
          <Input
            placeholder="Reporting To"
            value={form.reportingTo}
            onChange={(e) => setForm({ ...form, reportingTo: e.target.value })}
          />
          <Input
            placeholder="Joining Date (e.g. 12 Dec 2024)"
            value={form.joiningDate}
            onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
          />
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--primary)]"
          >
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>

          <DialogFooter className="sm:col-span-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save Employee</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
