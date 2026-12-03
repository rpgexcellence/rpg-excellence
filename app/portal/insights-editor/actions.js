"use server";

import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { getInsightsEditor, insightsEditorPath, isInsightsEditionVisible, loadInsights } from "../../../lib/insights-library";
import { insightsTopics } from "../../../lib/insights-topics";
import { createAdminClient } from "../../../lib/supabase/admin";

function input(form, field) {
  return String(form.get(field) ?? "").trim();
}

export async function saveEdition(form) {
  if (!await getInsightsEditor()) return { error: "Platform owner access is required." };

  const editedNumber = input(form, "number");
  const number = editedNumber ? Number(editedNumber) : null;
  const title = input(form, "title");
  const description = input(form, "description");
  const article = input(form, "article");
  const status = input(form, "status");
  const seo = input(form, "seo");
  const related = input(form, "related");
  const categories = insightsTopics.filter(topic => form.getAll("category").includes(topic));
  const tags = [...new Set(input(form, "tags").split(",").map(tag => tag.trim()).filter(Boolean))];
  const schedule = input(form, "scheduled_at");
  const scheduledAt = schedule ? new Date(`${schedule}Z`) : null;

  if (!title || title.length > 130 || !description || description.length > 500 || article.length > 50000
      || !categories.length || tags.length > 20 || tags.some(tag => tag.length > 80) || seo.length > 170
      || !["draft", "scheduled", "published", "archived"].includes(status)) {
    return { error: "Check the title, summary, categories and field lengths." };
  }
  if (editedNumber && (!Number.isInteger(number) || number < 1 || number > 999999999)) {
    return { error: "Invalid issue number." };
  }
  if (status === "scheduled" && (!scheduledAt || Number.isNaN(scheduledAt.getTime()))) {
    return { error: "Enter a valid UTC publication date and time." };
  }
  if ((status === "published" || status === "scheduled") && (!number || number >= 37) && !article) {
    return { error: "Add the article before publishing or scheduling this edition." };
  }
  if (related) {
    try {
      const url = new URL(related);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || related.length > 600) throw new Error();
    } catch {
      return { error: "Enter a complete HTTPS or HTTP link for the related resource." };
    }
  }

  const client = createAdminClient();
  const { editions, available } = await loadInsights("en", { editorial: true });
  if (!available) return { error: "The editorial catalogue is temporarily unavailable." };
  const original = number && editions.find(edition => Number(edition.number) === number);
  if (number && !original) return { error: "The issue could not be found." };
  const submittedRevision = input(form, "revision");
  if (original && submittedRevision !== (original.updated_at ?? "")) {
    return { error: "This issue changed while it was open. Reload it before saving." };
  }

  const payload = {
    title, description, article, status, categories, tags,
    seo: seo || null,
    related: related || null,
    scheduled_at: status === "scheduled" ? scheduledAt.toISOString() : null,
    updated_at: new Date().toISOString(),
  };
  const poster = form.get("poster");
  if (poster?.size) {
    if (poster.size > 4 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(poster.type)) {
      return { error: "Choose a PNG, JPEG or WebP poster under 4 MB." };
    }
    try {
      payload.cover = (await sharp(Buffer.from(await poster.arrayBuffer()), { limitInputPixels: 25_000_000 })
        .rotate().resize({ width: 1100, height: 850, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 84 }).toBuffer()).toString("base64");
    } catch {
      return { error: "The poster could not be processed." };
    }
  }

  const write = original?.updated_at
    ? client.from("insights_editions").update(payload).eq("number", number).eq("updated_at", submittedRevision)
    : client.from("insights_editions").insert(number ? { ...payload, number } : payload);
  const { data, error } = await write.select("number,updated_at").maybeSingle();
  if (error || !data) return { error: "The issue could not be saved. Reload before retrying." };

  revalidatePath(insightsEditorPath);
  revalidatePath("/[locale]/insights", "page");
  return { number: String(data.number).padStart(3, "0"), revision: data.updated_at };
}

export async function saveFeatured(form) {
  if (!await getInsightsEditor()) return { error: "Platform owner access is required." };
  const number = input(form, "featured");
  const { editions, available } = await loadInsights("en");
  if (!available) return { error: "The editorial catalogue is temporarily unavailable." };
  if (number && !editions.some(edition => edition.number === number && isInsightsEditionVisible(edition))) {
    return { error: "Select an available published edition." };
  }
  const { error } = await createAdminClient().from("insights_settings")
    .upsert({ id: true, featured_number: number ? Number(number) : null });
  if (error) return { error: "The featured edition could not be saved." };

  revalidatePath(insightsEditorPath);
  revalidatePath("/[locale]/insights", "page");
  return { saved: true };
}
