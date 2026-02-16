"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/enterprise/Card";
import { RiskPanel } from "@/components/enterprise/RiskPanel";

type UserOption = {
  id: string;
  name: string;
  org: string;
  dept: string;
  level: number;
  location: string;
  manager: string | null;
};

type RoleOption = {
  id: string;
  role_name: string;
  privilege_level: number;
  domain: string;
};

type CreateRequestFormProps = {
  roles: RoleOption[];
};

type CreateResponse = {
  request_id: string;
  risk_score: number;
  risk_level: string;
  flags: string[];
  matched_conflicts: Array<{
    rule_id: string;
    existing_role: string;
    requested_role: string;
    severity: string;
    description: string;
  }>;
};

export function CreateRequestForm({ roles }: CreateRequestFormProps) {
  const [userSearch, setUserSearch] = useState("");
  const [roleSearch, setRoleSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);
  const [userResults, setUserResults] = useState<UserOption[]>([]);
  const [userSearchError, setUserSearchError] = useState<string | null>(null);
  const [isUserSearching, setIsUserSearching] = useState(false);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<CreateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedRoles = useMemo(
    () => roles.filter((role) => selectedRoleIds.includes(role.id)),
    [roles, selectedRoleIds]
  );

  useEffect(() => {
    const q = userSearch.trim();
    if (q.length < 2) {
      setUserResults([]);
      setUserSearchError(null);
      setIsUserSearching(false);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsUserSearching(true);
      try {
        const response = await fetch(`/api/raas/users?query=${encodeURIComponent(q)}`, {
          cache: "no-store",
        });
        const payload = (await response.json()) as
          | { users: UserOption[] }
          | { error?: string };
        if (!response.ok) {
          throw new Error(
            "error" in payload
              ? payload.error ?? "Failed to load users."
              : "Failed to load users."
          );
        }
        if (!cancelled) {
          setUserResults(payload.users);
          setUserSearchError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setUserSearchError(
            err instanceof Error ? err.message : "Failed to load users."
          );
          setUserResults([]);
        }
      } finally {
        if (!cancelled) {
          setIsUserSearching(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [userSearch]);

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    const unselected = roles.filter((role) => !selectedRoleIds.includes(role.id));
    if (!q) return unselected.slice(0, 25);
    return unselected
      .filter(
        (role) =>
          role.role_name.toLowerCase().includes(q) ||
          role.id.toLowerCase().includes(q) ||
          role.domain.toLowerCase().includes(q)
      )
      .slice(0, 25);
  }, [roles, roleSearch, selectedRoleIds]);

  function addRole(roleId: string) {
    setSelectedRoleIds((prev) => (prev.includes(roleId) ? prev : [...prev, roleId]));
  }

  function removeRole(roleId: string) {
    setSelectedRoleIds((prev) => prev.filter((id) => id !== roleId));
  }

  function clearForm() {
    setUserSearch("");
    setRoleSearch("");
    setSelectedUser(null);
    setUserResults([]);
    setUserSearchError(null);
    setSelectedRoleIds([]);
    setReason("");
    setResult(null);
    setError(null);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!selectedUser) {
      setError("Select a user before submitting.");
      return;
    }
    if (selectedRoleIds.length === 0) {
      setError("Select at least one role.");
      return;
    }
    if (!reason.trim()) {
      setError("Provide business justification.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/requests/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: selectedUser.id,
          requested_role_ids: selectedRoleIds,
          reason: reason.trim(),
        }),
      });
      const payload = (await response.json()) as CreateResponse | { error?: string };
      if (!response.ok) {
        setError(payload && "error" in payload ? payload.error ?? "Request failed." : "Request failed.");
        return;
      }
      setResult(payload as CreateResponse);
    } catch {
      setError("Unable to submit request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card title="Create Access Request">
        <form className="space-y-6" onSubmit={onSubmit}>
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-800">1) Employee Information</h3>
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">User</label>
              <input
                type="text"
                value={userSearch}
                onChange={(event) => setUserSearch(event.target.value)}
                placeholder="Type at least 2 characters (name, id, dept, org)"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
              />
              <div className="max-h-44 overflow-auto rounded-xl border border-slate-200 bg-white">
                {userSearch.trim().length < 2 ? (
                  <p className="px-3 py-2 text-sm text-slate-500">
                    Start typing to search users.
                  </p>
                ) : isUserSearching ? (
                  <p className="px-3 py-2 text-sm text-slate-500">Searching users...</p>
                ) : userSearchError ? (
                  <p className="px-3 py-2 text-sm text-rose-600">{userSearchError}</p>
                ) : userResults.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-slate-500">No matching users found.</p>
                ) : (
                  userResults.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => {
                        setSelectedUser(user);
                        setUserSearch(`${user.name} (${user.id})`);
                      }}
                      className={[
                        "flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-sm last:border-b-0",
                        selectedUser?.id === user.id
                          ? "bg-slate-100 text-slate-900"
                          : "hover:bg-slate-50 text-slate-700",
                      ].join(" ")}
                    >
                      <span>{user.name}</span>
                      <span className="text-xs text-slate-500">{user.id}</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 md:grid-cols-5">
              <InfoField label="Org" value={selectedUser?.org ?? "-"} />
              <InfoField label="Dept" value={selectedUser?.dept ?? "-"} />
              <InfoField label="Level" value={selectedUser ? String(selectedUser.level) : "-"} />
              <InfoField label="Location" value={selectedUser?.location ?? "-"} />
              <InfoField label="Manager" value={selectedUser?.manager ?? "-"} />
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-800">2) Access Request</h3>
            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Roles</label>
              <input
                type="text"
                value={roleSearch}
                onChange={(event) => setRoleSearch(event.target.value)}
                placeholder="Search roles by name, id, or domain"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
              />
              <div className="max-h-52 overflow-auto rounded-xl border border-slate-200 bg-white">
                {filteredRoles.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => addRole(role.id)}
                    className="flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-sm text-slate-700 last:border-b-0 hover:bg-slate-50"
                  >
                    <span>
                      {role.role_name} <span className="text-xs text-slate-500">({role.domain})</span>
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                      P{role.privilege_level}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedRoles.map((role) => (
                <span
                  key={role.id}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs text-slate-700"
                >
                  {role.role_name}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">P{role.privilege_level}</span>
                  <button
                    type="button"
                    className="text-slate-500 hover:text-slate-900"
                    onClick={() => removeRole(role.id)}
                    aria-label={`Remove ${role.role_name}`}
                  >
                    x
                  </button>
                </span>
              ))}
            </div>

            <div className="grid gap-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Business Justification
              </label>
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={4}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-500"
                placeholder="Explain business need and why these roles are required."
              />
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-800">3) Actions</h3>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-sm font-medium text-slate-100 shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Submitting..." : "Submit"}
              </button>
              <button
                type="button"
                onClick={clearForm}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
              >
                Clear
              </button>
            </div>
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          </section>
        </form>
      </Card>

      {result ? (
        <RiskPanel
          requestId={result.request_id}
          riskScore={result.risk_score}
          riskLevel={result.risk_level}
          flags={result.flags}
          matchedConflicts={result.matched_conflicts}
        />
      ) : null}
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-800">{value}</p>
    </div>
  );
}
