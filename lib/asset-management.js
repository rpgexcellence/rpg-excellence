import { redirect } from "next/navigation";
import { getWorkspaceModuleAccess } from "./company-workspace";
import { getUserSubscription, hasPlanAccess } from "./subscription";
import { assetPermission } from "./asset-permissions";

const ASSET_ROOT = "/portal/asset-management";

function safeAssetDestination(value) {
  if (typeof value !== "string") return ASSET_ROOT;

  const insideModule =
    value === ASSET_ROOT || value.startsWith(ASSET_ROOT + "/");

  if (!insideModule) return ASSET_ROOT;

  const invalidCharacter = Array.from(value).some(character => {
    const code = character.charCodeAt(0);
    return (
      code < 32 ||
      code === 127 ||
      code === 92 ||
      code === 63 ||
      code === 35
    );
  });

  if (invalidCharacter) return ASSET_ROOT;
  if (value.split("/").includes("..")) return ASSET_ROOT;

  return value;
}

export async function requireAssetAccess(minimum = "view", next = ASSET_ROOT) {
  const context = await getWorkspaceModuleAccess("asset_management", minimum, safeAssetDestination(next));

  if (!context.user) {
    const destination = safeAssetDestination(next);
    redirect("/portal/login?next=" + encodeURIComponent(destination));
  }

  const permission = context.switchedCompany ? switchedAssetPermission(context) : assetPermission(context);

  if (!permission.allowed || (minimum !== "view" && !permission.canWrite)) {
    redirect("/portal/my-access?error=asset_management");
  }

  const subscription = context.switchedCompany ? await switchedAssetSubscription(context) : await getUserSubscription(context.user.id);

  const wrongCompanySubscription =
    subscription?.access_source === "organization_subscription" &&
    subscription.organization_id !== context.organization.id && !context.switchedCompany;

  if (!hasPlanAccess(subscription, "professional") || wrongCompanySubscription) {
    redirect(
      "/en/pricing?upgrade=professional&feature=Asset%20Management#subscriptions",
    );
  }

  return { ...context, ...permission, subscription };
}

export async function switchedAssetSubscription(context) {
  const subscription = await getUserSubscription(context.organization.owner_id);
  if (subscription?.access_source === "organization_subscription" &&
      subscription.subscriber_owner_id !== context.organization.owner_id) return null;
  return subscription;
}

export function switchedAssetPermission(context) {
  // Current asset queries are organisation-wide. A narrower grant cannot widen them.
  return assetPermission({
    ...context,
    permissions: context.permissions.filter(permission => permission.scope_type === "organisation"),
  });
}

// Read every company-scoped page instead of silently truncating the results.
export async function loadAssetRows(
  admin,
  table,
  organizationId,
  columns = "*",
) {
  const rows = [];

  for (let offset = 0; ; offset += 500) {
    const { data, error } = await admin
      .from(table)
      .select(columns)
      .eq("organization_id", organizationId)
      .order("id")
      .range(offset, offset + 499);

    if (error) throw new Error(error.message);

    rows.push(...(data || []));
    if (!data || data.length < 500) return rows;
  }
}

// Match the current customer-facing document register, without its default row limit.
export async function loadAssetDocumentOptions(client) {
  const documents = [];
  for (let offset = 0;; offset += 500) {
    const {
      data,
      error
    } = await client.from("controlled_documents").select("id,document_number,title,document_type,standard,revision,status,description").eq("status", "Current").in("audience", ["Customer", "Both"]).order("document_number").order("id").range(offset, offset + 499);
    if (error) throw new Error(error.message);
    documents.push(...(data || []));
    if (!data || data.length < 500) return documents;
  }
}
