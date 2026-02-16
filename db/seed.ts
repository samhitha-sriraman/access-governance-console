import path from "node:path";
import Database from "better-sqlite3";

type Role = {
  id: string;
  role_name: string;
  privilege_level: number;
  domain: string;
};

type SodRule = {
  id: string;
  role_a: string;
  role_b: string;
  severity: "LOW" | "MED" | "HIGH";
  description: string;
};

type User = {
  id: string;
  name: string;
  org: string;
  dept: string;
  level: number;
  location: string;
  manager: string | null;
};

const dbPath = path.join(process.cwd(), "db", "app.db");
const db = new Database(dbPath);

function mulberry32(seed: number) {
  let t = seed;
  return function next() {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), t | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function intInRange(rng: () => number, min: number, max: number) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function padId(prefix: string, n: number, width: number) {
  return `${prefix}${String(n).padStart(width, "0")}`;
}

function pickUnique<T>(rng: () => number, arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

const rng = mulberry32(20260215);

const departments = [
  "Finance",
  "Procurement",
  "HR",
  "IT",
  "Legal",
  "Operations",
] as const;

const roleNamesByDomain: Record<(typeof departments)[number], string[]> = {
  Finance: [
    "Vendor Payments",
    "Expense Approval",
    "General Ledger Accountant",
    "Treasury Operations Analyst",
    "Budget Planning Manager",
    "Accounts Receivable Specialist",
    "Accounts Payable Lead",
    "Financial Controls Reviewer",
    "Tax Reporting Analyst",
    "Payroll Reconciliation Reviewer",
  ],
  Procurement: [
    "Create Vendor",
    "Pay Vendor",
    "Strategic Sourcing Specialist",
    "Purchase Order Approver",
    "Supplier Risk Analyst",
    "Contract Negotiation Lead",
    "Category Portfolio Manager",
    "RFP Evaluation Reviewer",
    "Procurement Compliance Analyst",
    "Spend Analytics Manager",
  ],
  HR: [
    "HR Admin",
    "Benefits Program Specialist",
    "Talent Acquisition Partner",
    "Employee Relations Manager",
    "Compensation Analyst",
    "Learning and Development Lead",
    "HR Master Data Steward",
    "Workforce Planning Analyst",
    "Leave Administration Specialist",
    "Payroll Approver",
  ],
  IT: [
    "IT Admin",
    "Security Audit Viewer",
    "Service Desk Analyst",
    "Identity and Access Provisioner",
    "Endpoint Management Engineer",
    "Cloud Platform Engineer",
    "Network Operations Engineer",
    "Release and Deployment Manager",
    "Incident Response Analyst",
    "Change Advisory Board Reviewer",
  ],
  Legal: [
    "Legal Counsel Reviewer",
    "Contract Policy Approver",
    "Litigation Case Manager",
    "Data Privacy Officer",
    "Regulatory Compliance Reviewer",
    "Legal Records Custodian",
    "External Counsel Coordinator",
    "Policy Exception Approver",
    "IP Portfolio Analyst",
    "Legal Intake Specialist",
  ],
  Operations: [
    "Operations Shift Lead",
    "Inventory Control Analyst",
    "Logistics Planning Coordinator",
    "Facility Access Supervisor",
    "Quality Assurance Inspector",
    "Service Delivery Manager",
    "Continuous Improvement Analyst",
    "Business Continuity Manager",
    "Asset Lifecycle Coordinator",
    "Operations Reporting Analyst",
  ],
};

const allRoles: Role[] = [];
const roleByName = new Map<string, Role>();
let roleCounter = 1;
for (const domain of departments) {
  const names = roleNamesByDomain[domain];
  names.forEach((roleName, idx) => {
    const role: Role = {
      id: padId("role_", roleCounter++, 3),
      role_name: roleName,
      privilege_level: (idx % 5) + 1,
      domain,
    };
    allRoles.push(role);
    roleByName.set(roleName, role);
  });
}

const users: User[] = [];
const firstNames = [
  "Amelia",
  "Benjamin",
  "Charlotte",
  "Daniel",
  "Elena",
  "Farhan",
  "Grace",
  "Hector",
  "Isabella",
  "Jasper",
  "Kavya",
  "Liam",
  "Mina",
  "Noah",
  "Olivia",
  "Priyanka",
  "Quentin",
  "Rohan",
  "Sophia",
  "Thomas",
];
const lastNames = [
  "Anderson",
  "Bhatt",
  "Carter",
  "D'Souza",
  "Edwards",
  "Fernandez",
  "Gupta",
  "Hassan",
  "Ibrahim",
  "Johnson",
  "Khan",
  "Larsen",
  "Mendes",
  "Nakamura",
  "O'Neil",
  "Patel",
  "Quinn",
  "Ramirez",
  "Sharma",
  "Turner",
];
const locations = ["New York", "Chicago", "Dublin", "Hyderabad", "Singapore", "Toronto"];
const orgs = [
  "Enterprise Services",
  "Global Operations",
  "Digital Platforms",
  "Corporate Functions",
] as const;
const managerNames = [
  "Andrea Holmes",
  "Rakesh Menon",
  "Claire Donovan",
  "Vikram Sethi",
  "Meghan Walsh",
  "Luis Ortega",
  "Tanya Roy",
  "Daniela Costa",
  "Harish Nair",
  "Monica Reed",
];

for (let i = 1; i <= 200; i++) {
  const dept = departments[(i - 1) % departments.length];
  const first = firstNames[(i - 1) % firstNames.length];
  const last = lastNames[Math.floor((i - 1) / firstNames.length) % lastNames.length];
  users.push({
    id: padId("user_", i, 3),
    name: `${first} ${last}`,
    org: orgs[(i - 1) % orgs.length],
    dept,
    level: ((i - 1) % 7) + 1,
    location: locations[(i - 1) % locations.length],
    manager: i % 6 === 0 ? null : managerNames[(i - 1) % managerNames.length],
  });
}

const rolesByDomain = new Map<string, Role[]>();
for (const role of allRoles) {
  const domainRoles = rolesByDomain.get(role.domain) ?? [];
  domainRoles.push(role);
  rolesByDomain.set(role.domain, domainRoles);
}

const userRoleRows: Array<{ user_id: string; role_id: string }> = [];
for (const user of users) {
  const totalRoles = intInRange(rng, 2, 6);
  const deptRoles = rolesByDomain.get(user.dept) ?? [];
  const crossDomainPool = allRoles.filter((role) => role.domain !== user.dept);
  const primaryCount = Math.max(1, Math.min(totalRoles - 1, intInRange(rng, 1, 3)));
  const secondaryCount = totalRoles - primaryCount;
  const selected = [
    ...pickUnique(rng, deptRoles, primaryCount),
    ...pickUnique(rng, crossDomainPool, secondaryCount),
  ];
  const uniqueIds = [...new Set(selected.map((role) => role.id))];
  for (const roleId of uniqueIds) {
    userRoleRows.push({ user_id: user.id, role_id: roleId });
  }
}

const requiredConflictPairs: Array<{
  roleA: string;
  roleB: string;
  severity: SodRule["severity"];
  description: string;
}> = [
  {
    roleA: "Vendor Payments",
    roleB: "Expense Approval",
    severity: "HIGH",
    description: "Same user must not both submit and approve outgoing payments.",
  },
  {
    roleA: "Create Vendor",
    roleB: "Pay Vendor",
    severity: "HIGH",
    description: "Vendor creation and payment execution must be segregated.",
  },
  {
    roleA: "HR Admin",
    roleB: "Payroll Approver",
    severity: "HIGH",
    description: "Payroll approval must be independent from HR administration.",
  },
  {
    roleA: "IT Admin",
    roleB: "Security Audit Viewer",
    severity: "MED",
    description: "Audit visibility and privileged administration should be separated.",
  },
];

const sodRules: SodRule[] = [];
const pairKeySet = new Set<string>();
let sodCounter = 1;

function pairKey(roleA: string, roleB: string) {
  return [roleA, roleB].sort().join("::");
}

for (const pair of requiredConflictPairs) {
  const a = roleByName.get(pair.roleA);
  const b = roleByName.get(pair.roleB);
  if (!a || !b) {
    throw new Error(`Missing role for guaranteed conflict pair: ${pair.roleA} vs ${pair.roleB}`);
  }
  sodRules.push({
    id: padId("sod_", sodCounter++, 3),
    role_a: a.id,
    role_b: b.id,
    severity: pair.severity,
    description: pair.description,
  });
  pairKeySet.add(pairKey(a.id, b.id));
}

while (sodRules.length < 30) {
  const a = allRoles[intInRange(rng, 0, allRoles.length - 1)];
  const b = allRoles[intInRange(rng, 0, allRoles.length - 1)];
  if (a.id === b.id) continue;
  const key = pairKey(a.id, b.id);
  if (pairKeySet.has(key)) continue;
  pairKeySet.add(key);
  const sevRoll = rng();
  const severity: SodRule["severity"] =
    sevRoll < 0.2 ? "HIGH" : sevRoll < 0.55 ? "MED" : "LOW";
  sodRules.push({
    id: padId("sod_", sodCounter++, 3),
    role_a: a.id,
    role_b: b.id,
    severity,
    description: `Potential SoD conflict between ${a.role_name} and ${b.role_name}.`,
  });
}

const conflictLookup = new Map<string, SodRule["severity"]>();
for (const rule of sodRules) {
  conflictLookup.set(pairKey(rule.role_a, rule.role_b), rule.severity);
}

type RequestStatus = "PENDING" | "APPROVED" | "DENIED";
const roleRequests: Array<{
  id: string;
  user_id: string;
  requested_roles: string;
  reason: string;
  created_at: string;
  status: RequestStatus;
  risk_score: number;
  risk_level: "LOW" | "MED" | "HIGH";
  flags: string;
}> = [];

const approvals: Array<{
  id: string;
  request_id: string;
  approver: string;
  decision: "APPROVED" | "DENIED";
  decided_at: string;
  ai_summary: string;
}> = [];

function computeRisk(selectedRoles: Role[]) {
  let risk = 15 + selectedRoles.reduce((sum, role) => sum + role.privilege_level * 5, 0);
  const flags: string[] = [];
  if (selectedRoles.some((role) => role.privilege_level >= 5)) {
    risk += 12;
    flags.push("ELEVATED_PRIVILEGE");
  }
  const domains = new Set(selectedRoles.map((role) => role.domain));
  if (domains.size >= 2) {
    risk += 8;
    flags.push("CROSS_DOMAIN");
  }

  let highestConflict: SodRule["severity"] | null = null;
  for (let i = 0; i < selectedRoles.length; i++) {
    for (let j = i + 1; j < selectedRoles.length; j++) {
      const sev = conflictLookup.get(pairKey(selectedRoles[i].id, selectedRoles[j].id));
      if (!sev) continue;
      highestConflict = highestConflict === "HIGH" ? "HIGH" : sev === "HIGH" ? "HIGH" : "MED";
      flags.push("SOD_CONFLICT");
      risk += sev === "HIGH" ? 40 : sev === "MED" ? 22 : 10;
    }
  }

  const bounded = Math.min(99, risk);
  const riskLevel: "LOW" | "MED" | "HIGH" =
    bounded >= 75 ? "HIGH" : bounded >= 45 ? "MED" : "LOW";
  return { riskScore: bounded, riskLevel, flags: [...new Set(flags)] };
}

const guaranteedHighRiskUser = users[0];
const guaranteedHighRiskRoles = [
  roleByName.get("Vendor Payments"),
  roleByName.get("Expense Approval"),
].filter((role): role is Role => Boolean(role));

if (guaranteedHighRiskRoles.length !== 2) {
  throw new Error("Unable to create guaranteed high risk request.");
}

roleRequests.push({
  id: "req_0001",
  user_id: guaranteedHighRiskUser.id,
  requested_roles: JSON.stringify(guaranteedHighRiskRoles.map((role) => role.id)),
  reason: "Urgent quarter-end payout processing requested during finance team capacity gap.",
  created_at: "2026-02-15T09:30:00.000Z",
  status: "PENDING",
  risk_score: 98,
  risk_level: "HIGH",
  flags: JSON.stringify(["SOD_CONFLICT", "ELEVATED_PRIVILEGE", "DEMO_HIGH_RISK"]),
});

const requestReasonTemplates = [
  "Cross-functional project requires temporary access to unblock delivery milestones.",
  "Backfill coverage is needed while the primary role owner is on leave.",
  "Year-end reconciliation and audit activities require additional operational access.",
  "Regional rollout support requires elevated permissions for incident triage.",
  "Compliance remediation tasks require short-term privileged role assignment.",
];

const approverNames = [
  "Anita Menon",
  "Marcus Hall",
  "Priya Krishnan",
  "David Romero",
  "Sonia Verma",
  "Ethan Cole",
  "Nora Abbas",
  "Rafael Costa",
  "Meera Iyer",
  "Jonathan Blake",
  "Harpreet Gill",
  "Elise Martin",
];

for (let i = 2; i <= 500; i++) {
  const user = users[intInRange(rng, 0, users.length - 1)];
  const requestedCount = intInRange(rng, 1, 3);
  const selectedRoles = pickUnique(rng, allRoles, requestedCount);
  const risk = computeRisk(selectedRoles);

  const statusRoll = rng();
  const status: RequestStatus =
    statusRoll < 0.38 ? "PENDING" : statusRoll < 0.78 ? "APPROVED" : "DENIED";

  const createdAt = new Date(Date.UTC(2025, 0, 1, 0, 0, i * 7)).toISOString();
  const requestId = padId("req_", i, 4);

  roleRequests.push({
    id: requestId,
    user_id: user.id,
    requested_roles: JSON.stringify(selectedRoles.map((role) => role.id)),
    reason: requestReasonTemplates[(i - 2) % requestReasonTemplates.length],
    created_at: createdAt,
    status,
    risk_score: risk.riskScore,
    risk_level: risk.riskLevel,
    flags: JSON.stringify(risk.flags),
  });

  if (status !== "PENDING") {
    const decisionAt = new Date(Date.parse(createdAt) + 1000 * 60 * 60 * 6).toISOString();
    const decision = status === "APPROVED" ? "APPROVED" : "DENIED";
    approvals.push({
      id: padId("apr_", approvals.length + 1, 4),
      request_id: requestId,
      approver: approverNames[(i - 2) % approverNames.length],
      decision,
      decided_at: decisionAt,
      ai_summary: JSON.stringify({
        summary:
          decision === "APPROVED"
            ? "Request aligns with role policy and manager endorsement."
            : "Request denied due to risk and insufficient segregation controls.",
        checklist: [
          "Manager validation",
          "SoD scan complete",
          "Privilege boundary checked",
        ],
        next_step:
          decision === "APPROVED"
            ? "Provision roles and monitor first 30 days."
            : "Submit revised request with mitigation plan.",
      }),
    });
  }
}

const insertUser = db.prepare(
  "INSERT INTO users (id, name, org, dept, level, location, manager) VALUES (@id, @name, @org, @dept, @level, @location, @manager)"
);
const insertRole = db.prepare(
  "INSERT INTO roles (id, role_name, privilege_level, domain) VALUES (@id, @role_name, @privilege_level, @domain)"
);
const insertUserRole = db.prepare(
  "INSERT INTO user_roles (user_id, role_id) VALUES (@user_id, @role_id)"
);
const insertSodRule = db.prepare(
  "INSERT INTO sod_rules (id, role_a, role_b, severity, description) VALUES (@id, @role_a, @role_b, @severity, @description)"
);
const insertRoleRequest = db.prepare(
  "INSERT INTO role_requests (id, user_id, requested_roles, reason, created_at, status, risk_score, risk_level, flags) VALUES (@id, @user_id, @requested_roles, @reason, @created_at, @status, @risk_score, @risk_level, @flags)"
);
const insertApproval = db.prepare(
  "INSERT INTO approvals (id, request_id, approver, decision, decided_at, ai_summary) VALUES (@id, @request_id, @approver, @decision, @decided_at, @ai_summary)"
);

const seedTxn = db.transaction(() => {
  db.exec("PRAGMA foreign_keys = OFF");
  db.exec("DELETE FROM approvals");
  db.exec("DELETE FROM role_requests");
  db.exec("DELETE FROM user_roles");
  db.exec("DELETE FROM sod_rules");
  db.exec("DELETE FROM users");
  db.exec("DELETE FROM roles");
  db.exec("PRAGMA foreign_keys = ON");

  for (const user of users) insertUser.run(user);
  for (const role of allRoles) insertRole.run(role);
  for (const row of userRoleRows) insertUserRole.run(row);
  for (const rule of sodRules) insertSodRule.run(rule);
  for (const request of roleRequests) insertRoleRequest.run(request);
  for (const approval of approvals) insertApproval.run(approval);
});

seedTxn();
db.close();

console.log(
  [
    "Seed complete.",
    `Users: ${users.length}`,
    `Roles: ${allRoles.length}`,
    `User role links: ${userRoleRows.length}`,
    `SoD rules: ${sodRules.length}`,
    `Role requests: ${roleRequests.length}`,
    `Approvals: ${approvals.length}`,
    "Guaranteed high-risk request: req_0001",
  ].join("\n")
);
