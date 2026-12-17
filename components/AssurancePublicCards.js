"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import styles from "./AssurancePublic.module.css";

function FlipCard({ item, section, step, heading = "What this means", closing = "Required control" }) {
  const [flipped, setFlipped] = useState(false);
  const frontButton = useRef(null);
  const backButton = useRef(null);
  const backId = `assurance-${section}-${item.id}-detail`;
  function turn(next) {
    setFlipped(next);
    requestAnimationFrame(() => (next ? backButton : frontButton).current?.focus({ preventScroll: true }));
  }
  return (
    <article className={styles.flipCard} aria-label={item.title} onKeyDown={(event) => {
      if (event.key === "Escape" && flipped) {
        event.preventDefault();
        turn(false);
      }
    }}>
      <div className={`${styles.rotator} ${flipped ? styles.flipped : ""}`}>
        <div className={`${styles.face} ${styles.front} ${item.tone ? styles[item.tone] : ""}`} aria-hidden={flipped} inert={flipped ? true : undefined}>
          {item.image && <div className={`${styles.cardArt} ${item.image.includes("/isms-glance/") ? styles.screenArt : ""}`}><Image src={item.image} alt="" fill sizes="(max-width: 590px) 95vw, (max-width: 1180px) 50vw, 33vw" /></div>}
          <div className={styles.frontCopy}>
            {item.status && <span className={styles.status}>{item.status}</span>}
            {step && <span className={styles.step}>Stage {step}</span>}
            <h3>{item.title}</h3>
            <p>{item.summary}</p>
            <button type="button" ref={frontButton} className={styles.flipButton} aria-expanded={flipped} aria-controls={backId} aria-label={`View details: ${item.title}`} onClick={() => turn(true)}>View details</button>
          </div>
        </div>
        <div id={backId} className={`${styles.face} ${styles.back}`} aria-hidden={!flipped} inert={!flipped ? true : undefined}>
          <h3>{item.title}</h3>
          <div className={styles.detail}><strong>{heading}</strong><p>{item.detail}</p></div>
          <div className={styles.control}><strong>{closing}</strong><p>{item.control}</p></div>
          <button type="button" ref={backButton} className={styles.flipButton} aria-label={`Back to overview: ${item.title}`} onClick={() => turn(false)}>Back</button>
        </div>
      </div>
    </article>
  );
}

export function CardSection({ id, title, description, cards, layout = "four", section, heading, closing, stages = false }) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <header className={styles.sectionHeading}>
        <h2 id={`${id}-title`}>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      <div className={`${styles.cardGrid} ${styles[layout]}`}>
        {cards.map((item, index) => <FlipCard key={item.id} item={item} section={section} step={stages ? index + 1 : undefined} heading={heading} closing={closing} />)}
      </div>
    </section>
  );
}
