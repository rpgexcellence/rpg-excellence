export function mocDecisionAccess(intent) {
  if (intent.startsWith("approve_") || intent === "close") return "approve";
  if (intent === "verify_gate" || intent === "return_gate") return "review";
  return "contribute";
}

export function mocDecisionAvailable(item, intent) {
  if (intent.startsWith("approve_")) {
    const role = intent.slice("approve_".length);
    return ["approval", "risk_review"].includes(item.status) && item.approvals?.[role]?.status !== "approved";
  }
  switch (intent) {
    case "verify_gate":
    case "return_gate":
      return item.status === "hse_gate";
    case "begin_implementation":
      return item.status === "approved";
    case "complete_implementation":
      return item.status === "implementation";
    case "complete_pssr":
      return item.pssr_required && !item.pssr_complete && !["closed", "rejected", "cancelled"].includes(item.status);
    case "close":
      return item.status === "verification";
    default:
      return false;
  }
}
