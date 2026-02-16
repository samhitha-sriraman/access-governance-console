import { describe, expect, it } from "vitest";
import { analyzeRisk, type RiskRole, type RiskSodRule, type RiskUser } from "./riskEngine";

const baseUser: RiskUser = {
  id: "user_001",
  name: "Avery Shaw",
  dept: "Finance",
  level: 4,
  location: "Austin",
};

function role(
  id: string,
  role_name: string,
  privilege_level: number,
  domain: string
): RiskRole {
  return { id, role_name, privilege_level, domain };
}

describe("analyzeRisk", () => {
  it("returns LOW risk for no-risk request", () => {
    const current_roles = [role("r_gl", "General Ledger Viewer", 2, "Finance")];
    const requested_roles = [role("r_budget", "Budget Planner", 2, "Finance")];
    const sod_rules: RiskSodRule[] = [];

    const result = analyzeRisk(baseUser, current_roles, requested_roles, sod_rules);

    expect(result.risk_score).toBe(0);
    expect(result.risk_level).toBe("LOW");
    expect(result.flags).toHaveLength(0);
    expect(result.matched_conflicts).toHaveLength(0);
  });

  it("applies privileged role points only (capped at +40)", () => {
    const current_roles = [role("r_fin", "Finance Analyst", 2, "Finance")];
    const requested_roles = [
      role("r_hr_admin", "HR Admin", 4, "Finance"),
      role("r_it_admin", "IT Admin", 5, "Finance"),
      role("r_extra", "Treasury Lead", 5, "Finance"),
    ];
    const sod_rules: RiskSodRule[] = [];

    const result = analyzeRisk(baseUser, current_roles, requested_roles, sod_rules);

    expect(result.risk_score).toBe(40);
    expect(result.risk_level).toBe("MEDIUM");
    expect(result.flags.some((flag) => flag.includes("HR Admin"))).toBe(true);
    expect(result.flags.some((flag) => flag.includes("IT Admin"))).toBe(true);
    expect(result.matched_conflicts).toHaveLength(0);
  });

  it("marks request HIGH when SoD conflict is present", () => {
    const current_roles = [role("r_vendor_pay", "Vendor Payments", 3, "Finance")];
    const requested_roles = [role("r_expense_approve", "Expense Approval", 4, "Finance")];
    const sod_rules: RiskSodRule[] = [
      {
        id: "sod_001",
        role_a: "r_vendor_pay",
        role_b: "r_expense_approve",
        severity: "HIGH",
        description: "Submitter and approver must be separate.",
      },
    ];

    const result = analyzeRisk(baseUser, current_roles, requested_roles, sod_rules);

    expect(result.risk_score).toBe(80);
    expect(result.risk_level).toBe("HIGH");
    expect(result.matched_conflicts).toEqual([
      {
        rule_id: "sod_001",
        existing_role: "Vendor Payments",
        requested_role: "Expense Approval",
        severity: "HIGH",
        description: "Submitter and approver must be separate.",
      },
    ]);
    expect(result.flags.some((flag) => flag.includes("SoD conflict"))).toBe(true);
  });

  it("caps department mismatch points at +30", () => {
    const current_roles = [role("r_fin_base", "Finance Analyst", 2, "Finance")];
    const requested_roles = [
      role("r_it1", "IT Admin", 2, "IT"),
      role("r_it2", "Security Audit Viewer", 2, "IT"),
      role("r_hr1", "HR Admin", 2, "HR"),
    ];
    const sod_rules: RiskSodRule[] = [];

    const result = analyzeRisk(baseUser, current_roles, requested_roles, sod_rules);

    expect(result.risk_score).toBe(30);
    expect(result.risk_level).toBe("LOW");
    expect(result.flags.filter((flag) => flag.includes("Department mismatch")).length).toBe(3);
    expect(result.matched_conflicts).toHaveLength(0);
  });
});
