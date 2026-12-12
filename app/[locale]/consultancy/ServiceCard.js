"use client";

import { useRef, useState } from "react";

export default function ServiceCard({ id, title, poster, summary, children }) {
  const [expanded, setExpanded] = useState(false);
  const overviewButton = useRef(null);
  const scopeHeading = useRef(null);

  function showScope(show) {
    setExpanded(show);
    requestAnimationFrame(() => {
      (show ? scopeHeading : overviewButton).current?.focus({ preventScroll: true });
    });
  }

  return (
    <article
      className={expanded ? "service is-flipped" : "service"}
      aria-label={title}
      onKeyDown={event => {
        if (event.key === "Escape" && expanded) showScope(false);
      }}
    >
      <div className="service-front" inert={expanded}>
        {poster}
        <div className="service-body">
          <h3>{title}</h3>
          {summary}
          <button ref={overviewButton} type="button" aria-controls={id} aria-expanded={expanded} onClick={() => showScope(true)}>
            View scope and deliverables <span aria-hidden="true">↻</span>
          </button>
        </div>
      </div>
      <div className="service-back service-body" id={id} inert={!expanded}>
        <h3 ref={scopeHeading} tabIndex={-1}>{title}</h3>
        {children}
        <button type="button" onClick={() => showScope(false)}>
          Back to overview <span aria-hidden="true">↶</span>
        </button>
      </div>
    </article>
  );
}
