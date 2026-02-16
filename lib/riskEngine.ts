export type RiskUser = {
  id: string;
  name: string;
  dept: string;
  level: number;
  location: string;
};

export type RiskRole = {
  id: string;
  role_name: string;
  privilege_level: number;
  domain: string;
};

export type RiskSodRule = {
  id: string;
  role_a: string;
  role_b: string;
  severity: string;
  description: string;
};

export type MatchedConflict = {
  rule_id: string;
  existing_role: string;
  requested_role: string;
  severity: string;
  description: string;
};

export type RiskAnalysisResult = {
  risk_score: number;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  flags: string[];
  matched_conflicts: MatchedConflict[];
};

function pairKey(a: string, b: string) {
  return [a, b].sort().join("::");
}

export function analyzeRisk(
  user: RiskUser,
  current_roles: RiskRole[],
  requested_roles: RiskRole[],
  sod_rules: RiskSodRule[]
): RiskAnalysisResult {
  const flags = new Set<string>();
  const matched_conflicts: MatchedConflict[] = [];
  let score = 0;

  const sodByPair = new Map<string, RiskSodRule[]>();
  for (const rule of sod_rules) {
    const key = pairKey(rule.role_a, rule.role_b);
    const existing = sodByPair.get(key) ?? [];
    existing.push(rule);
    sodByPair.set(key, existing);
  }

  let hasSodConflict = false;
  for (const existingRole of current_roles) {
    for (const requestedRole of requested_roles) {
      const key = pairKey(existingRole.id, requestedRole.id);
      const rules = sodByPair.get(key) ?? [];
      for (const rule of rules) {
        hasSodConflict = true;
        matched_conflicts.push({
          rule_id: rule.id,
          existing_role: existingRole.role_name,
          requested_role: requestedRole.role_name,
          severity: rule.severity,
          description: rule.description,
        });
        flags.add(
          `SoD conflict: requested "${requestedRole.role_name}" conflicts with current "${existingRole.role_name}" (${rule.severity}).`
        );
      }
    }
  }

  if (hasSodConflict) {
    score += 60;
  }

  let privilegePoints = 0;
  for (const role of requested_roles) {
    if (role.privilege_level >= 4) {
      privilegePoints += 20;
      flags.add(
        `High privilege requested: "${role.role_name}" is level ${role.privilege_level}.`
      );
    }
  }
  score += Math.min(privilegePoints, 40);

  let deptMismatchPoints = 0;
  for (const role of requested_roles) {
    if (role.domain !== user.dept) {
      deptMismatchPoints += 15;
      flags.add(
        `Department mismatch: "${role.role_name}" is in ${role.domain}, user is in ${user.dept}.`
      );
    }
  }
  score += Math.min(deptMismatchPoints, 30);

  const risk_score = Math.min(score, 100);
  const risk_level: RiskAnalysisResult["risk_level"] =
    risk_score <= 30 ? "LOW" : risk_score <= 70 ? "MEDIUM" : "HIGH";

  return {
    risk_score,
    risk_level,
    flags: [...flags],
    matched_conflicts,
  };
}
