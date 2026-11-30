"use client";

import { useState } from "react";
import { SCENARIO_PRODUCTS } from "../../../../lib/scenario-training.mjs";
import styles from "./page.module.css";

const cards = [
  {
    code: "elevate-leadership",
    image: "/pricing/record.webp",
    headline: "Make the decision clear.",
    outcomes: [
      ["Expect", "Rehearse an executive briefing, a difficult feedback conversation and informal workplace interactions."],
      ["Improve", "State your recommendation, handle pushback and agree the next step without taking over."],
      ["Learn", "Use a clear decision request, give specific feedback and revise your wording after a challenge."],
    ],
  },
  {
    code: "internal-auditor-practice",
    image: "/pricing/review.webp",
    headline: "Follow the evidence under pressure.",
    outcomes: [
      ["Expect", "Work through a disputed finding, a confidentiality challenge and a closing conversation."],
      ["Improve", "Ask neutral questions, stay composed when challenged and communicate the limits of the evidence."],
      ["Learn", "Connect observations to criteria, explain the conclusion and clarify the follow-up."],
    ],
  },
  {
    code: "workplace-hse-inspector",
    image: "/pricing/inspect.webp",
    headline: "Challenge unsafe conditions.",
    outcomes: [
      ["Expect", "Practise raising a concern with a supervisor under pressure to keep work moving."],
      ["Improve", "Describe what you observed, raise urgent concerns calmly and agree who will follow up."],
      ["Learn", "Separate evidence from assumptions and ask how corrective action will be verified."],
    ],
  },
];

function TrainingCard({ card, accessHref }) {
  const [flipped, setFlipped] = useState(false);
  const product = SCENARIO_PRODUCTS[card.code];
  const detailsId = `details-${card.code}`;

  return <article className={styles.card}>
    <div className={`${styles.faces} ${flipped ? styles.flipped : ""}`} id={detailsId}>
      <div className={styles.front} aria-hidden={flipped} style={{ "--poster": `url("${card.image}")` }}>
        <div>
          <p>{product.name}</p>
          <h3>{card.headline}</h3>
          <span>£{product.pence / 100} one-off</span>
        </div>
      </div>
      <div className={styles.back} aria-hidden={!flipped} inert={!flipped ? true : undefined}>
        <h3>{product.name}</h3>
        <dl>{card.outcomes.map(([label, detail]) => <div key={label}><dt>{label}</dt><dd>{detail}</dd></div>)}</dl>
        <a href={accessHref}>Access training →</a>
      </div>
    </div>
    <button type="button" className={styles.flip} aria-controls={detailsId} aria-expanded={flipped}
      aria-label={`${flipped ? "Show poster for" : "Show outcomes for"} ${product.name}`}
      onClick={() => setFlipped(current => !current)}>
      {flipped ? "← Back to poster" : "Flip for outcomes ↻"}
    </button>
  </article>;
}

export default function TrainingCards({ accessHref }) {
  return <div className={styles.cards}>{cards.map(card => <TrainingCard key={card.code} card={card} accessHref={accessHref} />)}</div>;
}
