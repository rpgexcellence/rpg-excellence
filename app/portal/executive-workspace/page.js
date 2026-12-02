import { redirect } from "next/navigation";
import { getOrganizationAccess } from "../../../lib/organization-access";
import {
  canAccessExecutiveWorkspace,
  executiveWorkspaceHref,
  executiveWorkspaceView,
} from "../../../lib/executive-workspace";
import { executiveWorkspaceMode } from "../../../lib/executive-workspace-access";
import { executiveWorkspaceDocument } from "./workspace-document";
import ExecutiveWorkspaceFrame from "./ExecutiveWorkspaceFrame";
import styles from "./workspace.module.css";

export const metadata = {
  title: "Executive Workspace",
  robots: { index: false, follow: false },
};

export default async function ExecutiveWorkspacePage({ searchParams }) {
  const { view } = await searchParams;
  const selectedView = executiveWorkspaceView(view);
  const context = await getOrganizationAccess();
  if (!context.user) {
    redirect(`/portal/login?next=${encodeURIComponent(executiveWorkspaceHref(selectedView))}`);
  }
  if (!canAccessExecutiveWorkspace(context)) {
    redirect("/portal/my-access?error=access");
  }
  const mode = await executiveWorkspaceMode(context);
  const document = await executiveWorkspaceDocument(selectedView, mode === "edit");
  return (
    <main className={styles.workspace}>
      <p className={styles.notice}>
        <strong>Executive Workspace preview · {mode === "edit" ? "Full edit" : "Read only"}</strong>
        <span>{mode === "edit"
          ? "Illustrative data only. Use sample information when trying the review workflow. Drafts and snapshots are cleared when the preview reloads."
          : "Illustrative data only. You can filter charts and inspect evidence."}</span>
      </p>
      <ExecutiveWorkspaceFrame key={selectedView} document={document} className={styles.frame} />
    </main>
  );
}
