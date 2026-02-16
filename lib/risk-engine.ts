import type { AccessRequestRow } from "@/lib/query-helpers";

const classificationWeight: Record<
  AccessRequestRow["data_classification"],
  number
> = {
  public: 10,
  internal: 25,
  confidential: 40,
  restricted: 55,
};

const accessLevelWeight: Record<AccessRequestRow["access_level"], number> = {
  read: 10,
  write: 25,
  admin: 45,
};

export function computeRiskScore(request: AccessRequestRow) {
  const statusWeight = request.status === "pending" ? 10 : 0;
  return Math.min(
    100,
    classificationWeight[request.data_classification] +
      accessLevelWeight[request.access_level] +
      statusWeight
  );
}

export function riskBand(score: number) {
  if (score >= 80) return "critical";
  if (score >= 55) return "high";
  if (score >= 35) return "medium";
  return "low";
}
