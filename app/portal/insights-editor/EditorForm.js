"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { insightsTopics, suggestInsightsTopics } from "../../../lib/insights-topics";
import { saveEdition, saveFeatured } from "./actions";

export function FeaturedForm({ editions, featuredNumber }) {
  const [result, setResult] = useState(null);
  const [pending, startTransition] = useTransition();
  return (
    <form className="ic-editor-featured" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      startTransition(async () => setResult(await saveFeatured(data)));
    }}>
      <label>
        Featured edition
        <select name="featured" defaultValue={featuredNumber || ""}>
          <option value="">Automatically use latest published issue</option>
          {editions.map(edition => <option key={edition.number} value={edition.number}>Issue {edition.number} · {edition.title}</option>)}
        </select>
      </label>
      <button className="ic-button ic-secondary" disabled={pending}>Save featured edition</button>
      {result && <p role="status">{result.error || "Featured edition saved."}</p>}
    </form>
  );
}

export default function EditorForm({ edition }) {
  const router = useRouter();
  const [categories, setCategories] = useState(edition.categories ?? []);
  const [status, setStatus] = useState(edition.status ?? "draft");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form className="ic-editor-form" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      startTransition(async () => {
        try {
          const result = await saveEdition(data);
          if (result.error) {
            setMessage(result.error);
            return;
          }
          router.push(`/portal/insights-editor?issue=${result.number}&saved=1`);
          router.refresh();
        } catch {
          setMessage("The issue could not be saved. Please try again.");
        }
      });
    }}>
      <input type="hidden" name="number" value={edition.number || ""} />
      <input type="hidden" name="revision" value={edition.updated_at || ""} />
      <label>Title<input name="title" defaultValue={edition.title} maxLength={130} required /></label>
      <label>Summary<textarea name="description" defaultValue={edition.description} maxLength={500} required /></label>
      {(!edition.number || Number(edition.number) >= 37) && (
        <label>Article<textarea name="article" defaultValue={edition.article} rows={10} maxLength={50000} /></label>
      )}
      <label>
        Publication status
        <select name="status" value={status} onChange={event => setStatus(event.target.value)}>
          <option value="draft">Draft</option><option value="scheduled">Scheduled</option>
          <option value="published">Published</option><option value="archived">Archived</option>
        </select>
      </label>
      {status === "scheduled" && <label>Publish date and time (UTC)<input type="datetime-local" name="scheduled_at" required defaultValue={edition.scheduled_at?.slice(0, 16)} /></label>}
      <fieldset>
        <legend>Categories</legend>
        {insightsTopics.map(topic => <label className="ic-editor-check" key={topic}>
          <input name="category" type="checkbox" value={topic} checked={categories.includes(topic)} onChange={event => setCategories(event.target.checked ? [...categories, topic] : categories.filter(value => value !== topic))} />
          {topic}
        </label>)}
        <button type="button" className="ic-quiet" onClick={event => {
          const fields = new FormData(event.currentTarget.form);
          const suggested = suggestInsightsTopics(["title", "description", "tags"].map(key => fields.get(key)).join(" "));
          setCategories([...new Set([...categories, ...suggested])]);
          setMessage(suggested.length ? "Review the suggested categories before saving." : "No categories suggested. Choose the relevant topics.");
        }}>Suggest categories</button>
      </fieldset>
      <label>Search tags and ISO standards<input name="tags" defaultValue={edition.tags?.join(", ")} placeholder="ISO 19011, audit evidence" /></label>
      <label>Publication poster (PNG, JPEG or WebP, up to 4 MB)<input name="poster" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <label>Related resource URL<input name="related" type="url" maxLength={600} defaultValue={edition.related} /></label>
      <label>Social description<input name="seo" maxLength={170} defaultValue={edition.seo} /></label>
      <div className="ic-actions"><button className="ic-button" disabled={pending}>{pending ? "Saving…" : "Save edition"}</button></div>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
