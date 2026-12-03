import { existingEditions } from "../app/[locale]/insights/existing-editions";
import { createAdminClient } from "./supabase/admin";
import { createClient } from "./supabase/server";
import { isPlatformOwner } from "./portal-admin-access";

export const insightsEditorPath = "/portal/insights-editor";
const editionSummaryFields = "number,title,description,status,scheduled_at,categories,tags,related,seo,updated_at,has_cover";

export async function getInsightsEditor() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return null;
  }
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  return isPlatformOwner(user) ? user : null;
}

export function isInsightsEditionVisible(row, now = Date.now()) {
  return row.status === "published"
    || (row.status === "scheduled" && Date.parse(row.scheduled_at) <= now);
}

export function editionPath(locale, number) {
  return `/${locale}/insights/edition/${number}`;
}

export async function loadInsights(locale, { editorial = false } = {}) {
  const originals = existingEditions(locale);
  let editions = originals;
  let featuredNumber = null;

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { editions, featuredNumber, available: false };
  }

  try {
    const client = createAdminClient();
    const [rows, featured] = await Promise.all([
      client.from("insights_editions").select(editionSummaryFields).order("number", { ascending: false }),
      client.from("insights_settings").select("featured_number").eq("id", true).maybeSingle(),
    ]);
    if (rows.error || featured.error) throw rows.error || featured.error;
    const base = new Map(originals.map(edition => [edition.number, edition]));
    for (const row of rows.data) {
      const number = String(row.number).padStart(3, "0");
      const existing = base.get(number);
      if (!editorial && !isInsightsEditionVisible(row)) {
        base.delete(number);
        continue;
      }
      base.set(number, {
        ...existing,
        ...row,
        number,
        href: existing?.href || editionPath(locale, number),
        image: row.has_cover ? `/api/newsletter/cover/${number}?v=${encodeURIComponent(row.updated_at)}` : existing?.image,
      });
    }
    editions = [...base.values()].sort((a, b) => Number(b.number) - Number(a.number));
    featuredNumber = featured.data?.featured_number ? String(featured.data.featured_number).padStart(3, "0") : null;
    if (!editions.some(edition => edition.number === featuredNumber)) featuredNumber = null;
    return { editions, featuredNumber, available: true };
  } catch (error) {
    console.error("Unable to load RPG Insights editorial catalogue", error.message);
    return { editions, featuredNumber, available: false };
  }
}

export async function loadManagedEdition(number, fields) {
  if (!/^[1-9]\d{0,8}$/.test(String(Number(number))) || !/^\d+$/.test(number)) return null;

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;

  const { data, error } = await createAdminClient()
    .from("insights_editions")
    .select(fields)
    .eq("number", Number(number))
    .maybeSingle();

  if (error) throw error;
  return data;
}
