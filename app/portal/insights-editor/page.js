import Link from "next/link";
import { redirect } from "next/navigation";
import {
  editionPath, getInsightsEditor, insightsEditorPath, isInsightsEditionVisible, loadInsights, loadManagedEdition,
} from "../../../lib/insights-library";
import { createAdminClient } from "../../../lib/supabase/admin";
import EditorForm, { FeaturedForm } from "./EditorForm";
import "../../[locale]/insights/insights-centre.css";
import "./editor.css";

export const metadata = { title: "RPG Insights Editorial Workspace", robots: { index: false, follow: false } };

export default async function InsightsEditorPage({ searchParams }) {
  if (!await getInsightsEditor()) redirect(`/portal/login?next=${encodeURIComponent(insightsEditorPath)}`);

  const { issue, saved, tab, page } = await searchParams;
  const { editions, featuredNumber, available } = await loadInsights("en", { editorial: true });
  const publicEditions = editions.filter(edition => isInsightsEditionVisible(edition));
  const selected = editions.find(edition => edition.number === issue);
  const editing = issue === "new" || Boolean(selected);
  const managed = selected?.updated_at ? await loadManagedEdition(issue, "article") : null;
  const currentPage = Math.min(10000, Math.max(1, Number.parseInt(page, 10) || 1));
  const pageSize = 40;

  let subscribers = { data: [], count: 0, error: null };
  if (tab === "subscribers") {
    subscribers = await createAdminClient().from("newsletter_subscribers")
      .select("id,email,status,source,consented_at,unsubscribed_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range((currentPage - 1) * pageSize, currentPage * pageSize - 1);
  }
  const date = value => value ? new Date(value).toLocaleDateString("en-GB", { timeZone: "Europe/London" }) : "—";
  const statusLabel = edition => edition.status === "scheduled" && isInsightsEditionVisible(edition) ? "Published" : edition.status;

  return (
    <main className="ic-centre">
      <div className="ic-wrap ic-editor">
        <div className="ic-editor-title">
          <div><p className="ic-eyebrow">RPG Insights · Editorial workspace</p><h1>Manage RPG Insights</h1></div>
          <div className="ic-actions">
            <Link href="/en/insights" className="ic-button ic-secondary">Reader view</Link>
            <Link href={`${insightsEditorPath}?issue=new`} className="ic-button">Create draft</Link>
          </div>
        </div>
        <nav className="ic-actions ic-editor-tabs" aria-label="Editorial sections">
          <Link className="ic-button ic-secondary" aria-current={!tab ? "page" : undefined} href={insightsEditorPath}>Editions</Link>
          <Link className="ic-button ic-secondary" aria-current={tab === "subscribers" ? "page" : undefined} href={`${insightsEditorPath}?tab=subscribers`}>Subscribers</Link>
        </nav>

        {!available && <p role="alert">The editorial catalogue is temporarily unavailable.</p>}
        {tab === "subscribers" && (
          <section className="ic-editor-panel">
            <h2>Subscribers and consent</h2>
            {subscribers.error ? <p role="alert">Subscriber records could not be loaded.</p> : <>
              <p>{subscribers.count} records</p>
              <div className="ic-editor-table"><table>
                <thead><tr><th>Email address</th><th>Status</th><th>Source</th><th>Consented</th><th>Unsubscribed</th></tr></thead>
                <tbody>{subscribers.data.map(record => <tr key={record.id}>
                  <td>{record.email}</td><td>{record.status}</td><td>{record.source}</td><td>{date(record.consented_at)}</td><td>{date(record.unsubscribed_at)}</td>
                </tr>)}</tbody>
              </table></div>
              <div className="ic-actions">
                {currentPage > 1 && <Link href={`${insightsEditorPath}?tab=subscribers&page=${currentPage - 1}`}>Previous page</Link>}
                {currentPage * pageSize < subscribers.count && <Link href={`${insightsEditorPath}?tab=subscribers&page=${currentPage + 1}`}>Next page</Link>}
              </div>
            </>}
          </section>
        )}

        {!tab && available && (editing ? (
          <section className="ic-editor-panel">
            <div className="ic-editor-title">
              <h2>{selected ? `Edit issue ${selected.number}` : "Create an edition"}</h2>
              <div className="ic-actions">
                {selected && <Link className="ic-button ic-secondary" href={selected.updated_at ? `${editionPath("en", issue)}?preview=1` : selected.href}>Preview edition</Link>}
                <Link className="ic-button ic-secondary" href={insightsEditorPath}>All editions</Link>
              </div>
            </div>
            {saved === "1" && <p role="status">Edition saved.</p>}
            <EditorForm key={`${issue}:${selected?.updated_at ?? ""}`} edition={{ ...selected, ...managed }} />
          </section>
        ) : <>
          <section className="ic-editor-panel">
            <FeaturedForm editions={publicEditions} featuredNumber={featuredNumber} />
          </section>
          <section className="ic-editor-panel">
            <h2>Editions</h2>
            <div className="ic-editor-table"><table>
              <thead><tr><th>Issue / title</th><th>Topics</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{editions.map(edition => <tr key={edition.number}>
                <td><strong>{edition.number}</strong> · {edition.title}</td>
                <td>{edition.categories.join(", ")}</td>
                <td>{statusLabel(edition)}</td>
                <td><Link className="ic-button ic-secondary ic-small-link" href={`${insightsEditorPath}?issue=${edition.number}`} aria-label={`Edit issue ${edition.number}`}>Edit</Link></td>
              </tr>)}</tbody>
            </table></div>
          </section>
        </>)}
      </div>
    </main>
  );
}
