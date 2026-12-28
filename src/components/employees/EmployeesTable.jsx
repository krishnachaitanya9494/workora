"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";

function getStatusVariant(status) {
  if (status === "Active") return "approved";
  if (status === "On Leave") return "pending";
  return "default";
}

export default function EmployeesTable({
  employees = [],
  onSelectEmployee,
  onAddEmployee,
}) {
  const [selectedIds, setSelectedIds] = useState([]);

  const allSelected =
    employees.length > 0 && employees.every((emp) => selectedIds.includes(emp.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(employees.map((e) => e.id));
    }
  };

  const toggleRow = (id, e) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-xs)]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                aria-label="Select all employees"
                className="h-3.5 w-3.5 accent-[var(--primary)]"
              />
            </TableHead>
            <TableHead>Employee</TableHead>
            <TableHead>Employee ID</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Designation</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {employees.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-12 text-center">
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  No employees found
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Add an employee or connect your HR data source to populate the
                  directory.
                </p>
                {onAddEmployee && (
                  <Button size="sm" onClick={onAddEmployee} className="mt-4">
                    + Add Employee
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ) : (
            employees.map((emp) => (
              <TableRow
                key={emp.id}
                onClick={() => onSelectEmployee?.(emp)}
                className="cursor-pointer"
              >
                <TableCell onClick={(e) => toggleRow(emp.id, e)}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(emp.id)}
                    onChange={() => {}}
                    aria-label={`Select ${emp.name}`}
                    className="h-3.5 w-3.5 accent-[var(--primary)]"
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2.5 font-medium text-[var(--text-primary)]">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                      style={{ background: emp.avatarBg || "var(--primary)" }}
                    >
                      {emp.initials || emp.name?.slice(0, 2).toUpperCase()}
                    </span>
                    <span>{emp.name}</span>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs text-[var(--text-muted)]">
                  {emp.id}
                </TableCell>
                <TableCell className="text-[var(--text-secondary)]">
                  {emp.department}
                </TableCell>
                <TableCell className="text-[var(--text-secondary)]">
                  {emp.designation}
                </TableCell>
                <TableCell className="text-[var(--text-secondary)]">
                  {emp.location}
                </TableCell>
                <TableCell>
                  <Badge variant={getStatusVariant(emp.status)}>
                    {emp.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
