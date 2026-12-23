import { requirePlanAccess } from "../../../lib/plan-access";
import { requireReportWorkspace } from "../../../lib/report-workspace";

export default async function ReportsLayout({ children }) {
  const access = await requireReportWorkspace();
  if (!access.switchedCompany) await requirePlanAccess(access.user, "starter", "Reports");
  return children;
}
