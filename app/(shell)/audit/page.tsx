"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/enterprise/Card";
import { PageContainer } from "@/components/enterprise/PageContainer";
import { RiskBadge } from "@/components/enterprise/RiskBadge";
import { StatusBadge } from "@/components/enterprise/StatusBadge";
import { Table } from "@/components/enterprise/Table";

type AuditRow = {
  id: string;
  user: string;
  dept: string;
  risk_level: string;
  status: string;
  approver: string;
  decision_date: string | null;
};

type AuditResponse = {
  rows: AuditRow[];
  departments: string[];
};

type Filters = {
  status: "ALL" | "PENDING" | "APPROVED" | "REJECTED";
  risk_level: "ALL" | "LOW" | "MEDIUM" | "HIGH";
  department: string;
  date_range: "7" | "30" | "90" | "CUSTOM";
  start_date: string;
  end_date: string;
};

export default function AuditPage() {
  const [filters, setFilters] = useState<Filters>({
    status: "ALL",
    risk_level: "ALL",
    department: "ALL",
    date_range: "30",
    start_date: "",
    end_date: "",
  });
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const queryString = useMemo(() => {
    const query = new URLSearchParams();
    query.set("status", filters.status);
    query.set("risk_level", filters.risk_level);
    query.set("department", filters.department);
    query.set("date_range", filters.date_range);
    if (filters.date_range === "CUSTOM") {
      query.set("start_date", filters.start_date);
      query.set("end_date", filters.end_date);
    }
    return query.toString();
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    async function loadRows() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/audit?${queryString}`, { cache: "no-store" });
        const payload = (await response.json()) as AuditResponse | { error?: string };
        if (!response.ok) {
          throw new Error("error" in payload ? payload.error ?? "Failed to load audit rows." : "Failed to load audit rows.");
        }
        if (!cancelled) {
          setRows(payload.rows);
          setDepartments(payload.departments);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load audit data.");
          setRows([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    loadRows();
    return () => {
      cancelled = true;
    };
  }, [queryString]);

  function exportJson() {
    const blob = new Blob([JSON.stringify(rows, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <PageContainer
      title="Audit"
      subtitle="Filter and export decision history with governance context."
    >
      <Card title="Filters">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <SelectField
            label="Status"
            value={filters.status}
            onChange={(value) => setFilters((prev) => ({ ...prev, status: value as Filters["status"] }))}
            options={[
              { value: "ALL", label: "All" },
              { value: "PENDING", label: "Pending" },
              { value: "APPROVED", label: "Approved" },
              { value: "REJECTED", label: "Rejected" },
            ]}
          />
          <SelectField
            label="Risk Level"
            value={filters.risk_level}
            onChange={(value) =>
              setFilters((prev) => ({ ...prev, risk_level: value as Filters["risk_level"] }))
            }
            options={[
              { value: "ALL", label: "All" },
              { value: "LOW", label: "Low" },
              { value: "MEDIUM", label: "Medium" },
              { value: "HIGH", label: "High" },
            ]}
          />
          <SelectField
            label="Department"
            value={filters.department}
            onChange={(value) => setFilters((prev) => ({ ...prev, department: value }))}
            options={[
              { value: "ALL", label: "All" },
              ...departments.map((dept) => ({ value: dept, label: dept })),
            ]}
          />
          <SelectField
            label="Date Range"
            value={filters.date_range}
            onChange={(value) =>
              setFilters((prev) => ({ ...prev, date_range: value as Filters["date_range"] }))
            }
            options={[
              { value: "7", label: "Last 7" },
              { value: "30", label: "Last 30" },
              { value: "90", label: "Last 90" },
              { value: "CUSTOM", label: "Custom" },
            ]}
          />
          <div className="flex items-end">
            <button
              type="button"
              onClick={exportJson}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Export JSON
            </button>
          </div>
        </div>
        {filters.date_range === "CUSTOM" ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <InputField
              label="Start Date"
              type="date"
              value={filters.start_date}
              onChange={(value) => setFilters((prev) => ({ ...prev, start_date: value }))}
            />
            <InputField
              label="End Date"
              type="date"
              value={filters.end_date}
              onChange={(value) => setFilters((prev) => ({ ...prev, end_date: value }))}
            />
          </div>
        ) : null}
      </Card>

      <Card title="Audit Records">
        {error ? <ErrorBanner message={error} /> : null}
        <Table headers={["ID", "User", "Dept", "Risk", "Status", "Approver", "Decision Date", "View"]}>
          {isLoading ? (
            <LoadingRows />
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                No records match the selected filters.
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={`${row.id}-${row.decision_date ?? "open"}`}>
                <td className="px-4 py-3 font-mono text-xs">{row.id}</td>
                <td className="px-4 py-3 text-sm font-medium text-slate-700">{row.user}</td>
                <td className="px-4 py-3 text-sm text-slate-600">{row.dept}</td>
                <td className="px-4 py-3">
                  <RiskBadge risk={row.risk_level} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-4 py-3 text-sm text-slate-700">{row.approver}</td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {row.decision_date ? new Date(row.decision_date).toLocaleString() : "-"}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/request/${encodeURIComponent(row.id)}`}
                    className="inline-flex rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))
          )}
        </Table>
      </Card>
    </PageContainer>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <div className="grid gap-1">
      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</label>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function InputField({
  label,
  type,
  value,
  onChange,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="grid gap-1">
      <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
      />
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
      {message}
    </div>
  );
}

function LoadingRows() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, index) => (
        <tr key={`loading-${index}`}>
          {Array.from({ length: 8 }).map((__, col) => (
            <td key={`loading-${index}-${col}`} className="px-4 py-3">
              <div className="h-4 animate-pulse rounded bg-slate-200" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
