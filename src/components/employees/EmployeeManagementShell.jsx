"use client";

import { useState } from "react";
import EmployeesHeader from "./EmployeesHeader";
import EmployeesFilterBar from "./EmployeesFilterBar";
import EmployeesTable from "./EmployeesTable";
import EmployeeProfileView from "./EmployeeProfileView";
import AddEmployeeModal from "./AddEmployeeModal";
import { useLocalStorage } from "../../lib/storage";

export default function EmployeeManagementShell({ initialEmployees = [] }) {
  const [activeSubTab, setActiveSubTab] = useState("All Employees");
  const [employees, setEmployees] = useLocalStorage(
    "workora_employees",
    initialEmployees
  );
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState("");

  const departments = Array.from(
    new Set(employees.map((e) => e.department).filter(Boolean))
  );
  const locations = Array.from(
    new Set(employees.map((e) => e.location).filter(Boolean))
  );

  const query = search.trim().toLowerCase();
  const filteredEmployees = employees.filter((emp) => {
    const matchesQuery =
      !query ||
      emp.name?.toLowerCase().includes(query) ||
      emp.id?.toLowerCase().includes(query) ||
      emp.designation?.toLowerCase().includes(query);
    const matchesDept = !department || emp.department === department;
    const matchesLoc = !location || emp.location === location;
    const matchesStatus = !status || emp.status === status;
    return matchesQuery && matchesDept && matchesLoc && matchesStatus;
  });

  const handleSaveEmployee = (newEmp) => {
    setEmployees((prev) => [newEmp, ...prev]);
  };

  return (
    <>
      {selectedEmployee ? (
        <EmployeeProfileView
          employee={selectedEmployee}
          onBack={() => setSelectedEmployee(null)}
        />
      ) : (
        <>
          <EmployeesHeader
            activeTab={activeSubTab}
            onTabChange={setActiveSubTab}
            onAddEmployee={() => setModalOpen(true)}
          />

          <div className="flex flex-col gap-4 p-4 md:p-6">
            <EmployeesFilterBar
              search={search}
              onSearchChange={setSearch}
              department={department}
              onDepartmentChange={setDepartment}
              departments={departments}
              location={location}
              onLocationChange={setLocation}
              locations={locations}
              status={status}
              onStatusChange={setStatus}
            />

            <EmployeesTable
              employees={filteredEmployees}
              onSelectEmployee={setSelectedEmployee}
              onAddEmployee={() => setModalOpen(true)}
            />
          </div>
        </>
      )}

      <AddEmployeeModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveEmployee}
      />
    </>
  );
}
