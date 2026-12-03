"use client";

import { useEffect, useRef, useState } from "react";
import { sites, stageData, steps } from "./journey-data";

function OnboardingStage({ index, title, benefit, detail }) {
  const [flipped, setFlipped] = useState(false);
  const front = useRef(null);
  const back = useRef(null);
  const shouldFocus = useRef(false);

  useEffect(() => {
    if (shouldFocus.current) {
      (flipped ? back : front).current?.focus({ preventScroll: true });
      shouldFocus.current = false;
    }
  }, [flipped]);

  function flip(next) {
    shouldFocus.current = true;
    setFlipped(next);
  }

  return (
    <article className={flipped ? "pra-stage pra-flipped" : "pra-stage"}>
      <div className="pra-faces">
        <div
          className="pra-face pra-front"
          inert={flipped}
          aria-hidden={flipped}
        >
          <span className="pra-num">{String(index + 1).padStart(2, "0")}</span>
          <h3>{title}</h3>
          <p>{benefit}</p>
          <button
            ref={front}
            type="button"
            className="pra-textbtn"
            aria-label={`Discover ${title.toLowerCase()}`}
            onClick={() => flip(true)}
          >
            Discover this stage →
          </button>
        </div>
        <div
          className="pra-face pra-back"
          inert={!flipped}
          aria-hidden={!flipped}
        >
          <span className="pra-num">In RPG Intelligence</span>
          <h3>{title}</h3>
          <p>{detail}</p>
          <button
            ref={back}
            type="button"
            className="pra-textbtn"
            onClick={() => flip(false)}
          >
            ← Back to benefit
          </button>
        </div>
      </div>
    </article>
  );
}

export function OnboardingStages() {
  return (
    <div className="pra-stages">
      {stageData.map(([title, benefit, detail], index) => (
        <OnboardingStage
          key={title}
          index={index}
          title={title}
          benefit={benefit}
          detail={detail}
        />
      ))}
    </div>
  );
}

export function OrganisationExample() {
  const [selected, setSelected] = useState(0);
  const [title, description] = sites[selected];

  return (
    <div className="pra-branch">
      <div className="pra-branch-root">
        Northfield Engineering · illustrative company
      </div>
      <div className="pra-sites" role="group" aria-label="Example sites">
        {sites.map(([site], index) => (
          <button
            type="button"
            key={site}
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            {site.split(" · ")[0]}
          </button>
        ))}
      </div>
      <div className="pra-site-result" aria-live="polite">
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
    </div>
  );
}

export function EmployeeWalkthrough() {
  const [current, setCurrent] = useState(0);
  const [, title, fields] = steps[current];
  const last = current === steps.length - 1;

  return (
    <div className="pra-demo">
      <div className="pra-demo-top">
        <strong>People, Roles &amp; Access</strong>
        <span>Example workspace</span>
      </div>
      <div className="pra-steps" role="group" aria-label="Walkthrough steps">
        {steps.map(([label], index) => (
          <button
            className="pra-step"
            type="button"
            key={label}
            aria-pressed={current === index}
            onClick={() => setCurrent(index)}
          >
            {index + 1} {label}
          </button>
        ))}
      </div>
      <div className="pra-demo-content">
        <div className="pra-person">
          <span className="pra-initials" aria-hidden="true">
            SM
          </span>
          <div>
            <b>Sarah Mitchell</b>
            <small>Quality Engineer · EMP-024</small>
          </div>
        </div>
        <div className="pra-record" aria-live="polite">
          <h3>{title}</h3>
          <dl>
            {fields.map(([field, value]) => (
              <div key={field}>
                <dt>{field}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="pra-demo-foot">
        <button
          className="pra-btn pra-secondary"
          type="button"
          disabled={current === 0}
          onClick={() => setCurrent(current - 1)}
        >
          Previous
        </button>
        <span>
          {current + 1} of {steps.length}
        </span>
        <button
          className="pra-btn"
          type="button"
          onClick={() => setCurrent(last ? 0 : current + 1)}
        >
          {last ? "Restart walkthrough" : "Continue →"}
        </button>
      </div>
    </div>
  );
}
