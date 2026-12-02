import { readFile } from "node:fs/promises";
import { join } from "node:path";

export async function executiveWorkspaceDocument(view, canEdit = false) {
  const directory = join(process.cwd(), "private-assets", "executive-workspace");
  const [styles, data, script, image] = await Promise.all([
    readFile(join(directory, "app.css"), "utf8"),
    readFile(join(directory, "data.js"), "utf8"),
    readFile(join(directory, "app.js"), "utf8"),
    readFile(join(directory, "hero.webp")),
  ]);
  const inlineStyles = styles.replace("assets/hero.webp", `data:image/webp;base64,${image.toString("base64")}`);
  return `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="description" content="RPG Excellence Integrated Compliance and Performance Command Centre. Private design prototype.">
<title>RPG Excellence · Executive Command Centre</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'">
<style>${inlineStyles}</style>
</head>
<body data-embedded="true" data-initial-view="${view}" data-can-edit="${canEdit}">
<a class="skip" href="#content">Skip to dashboard</a>
<div class="app">
  <aside class="sidebar" id="sidebar">
    <a class="wordmark" href="#overview" aria-label="RPG Excellence, executive overview"><span class="logo">R<span>·</span></span><span><strong>RPG Excellence</strong><small>RPG Intelligence</small></span></a>
    <p class="nav-section">EXECUTIVE WORKSPACE</p>
    <nav id="navigation" aria-label="Command centre views">
      <a href="#overview"><span class="nav-icon" aria-hidden="true">▦</span>Executive Overview</a>
      <a href="#compliance"><span class="nav-icon" aria-hidden="true">✓</span>Compliance &amp; Standards</a>
      <a href="#performance"><span class="nav-icon" aria-hidden="true">⌁</span>Performance &amp; Trends</a>
      <a href="#risk"><span class="nav-icon" aria-hidden="true">◇</span>Enterprise Risk</a>
      <a href="#focus"><span class="nav-icon" aria-hidden="true">◎</span>Management Focus</a>
      <a href="#roadmap"><span class="nav-icon" aria-hidden="true">☷</span>Improvement Roadmap</a>
      <a href="#review"><span class="nav-icon" aria-hidden="true">⊞</span>Management Review</a>
    </nav>
    <button type="button" class="sources-nav" data-open="sources"><span aria-hidden="true">▤</span> Module sources <span class="source-count">12</span></button>
    <div class="sidebar-foot"><span class="demo-dot"></span><span>Approval prototype<small>Illustrative organisation data</small></span></div>
  </aside>
  <div class="workspace">
    <header class="topbar">
      <div class="top-inner">
        <button type="button" id="menu-toggle" aria-controls="sidebar" aria-expanded="false">Menu</button>
        <p class="breadcrumb">RPG Intelligence <span aria-hidden="true">/</span> <strong id="crumb">Executive Overview</strong></p>
        <div class="org"><span class="org-avatar">RPG</span><span><strong>RPG Excellence</strong><small>Organisation view</small></span></div>
      </div>
    </header>
    <main id="content" class="content" tabindex="-1"></main>
    <footer class="footer">RPG Excellence · Integrated Compliance &amp; Performance Command Centre <span>Design for approval</span></footer>
  </div>
</div>
<dialog id="detail" aria-labelledby="dialog-title">
  <header class="modal-head"><div><h2 id="dialog-title"></h2><p id="dialog-subtitle" hidden></p></div><form method="dialog"><button type="submit" class="close" aria-label="Close details">×</button></form></header>
  <div id="dialog-body" class="modal-body"></div>
</dialog>
<div id="notice" class="toast" role="status" hidden></div>
<script>${data}</script>
<script>${script}</script>
</body>
</html>
`;
}
