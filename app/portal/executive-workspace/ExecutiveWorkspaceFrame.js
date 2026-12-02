"use client";

import { useEffect, useRef } from "react";
import { executiveWorkspaceHref, executiveWorkspaceView } from "../../../lib/executive-workspace";

export default function ExecutiveWorkspaceFrame({ document, className }) {
  const frame = useRef(null);

  useEffect(() => {
    function syncNavigation(event) {
      if (event.source !== frame.current?.contentWindow || event.origin !== "null") return;
      const view = event.data?.view;
      if (event.data?.kind !== "rpg-executive-view" || executiveWorkspaceView(view) !== view) return;
      window.history.replaceState(null, "", executiveWorkspaceHref(view));
    }
    window.addEventListener("message", syncNavigation);
    return () => window.removeEventListener("message", syncNavigation);
  }, []);

  return (
    <iframe
      ref={frame}
      title="Executive Workspace interactive preview"
      className={className}
      sandbox="allow-scripts allow-forms"
      srcDoc={document}
    />
  );
}
