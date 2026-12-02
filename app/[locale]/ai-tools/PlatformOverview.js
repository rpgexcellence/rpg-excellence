"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./PlatformOverview.module.css";

const capabilities = [
  { name: 'ISO Gap Analysis', line: 'Find and prioritise the gaps against your chosen standard.', path: '/portal', action: 'Open assessments' },
  { name: 'Internal Audit', line: 'Plan audits, capture evidence and follow up on findings.', path: '/en/en/internal-audit', action: 'Explore hub' },
  { name: 'Corrective Action & 8D', line: 'Investigate recurring problems and verify corrective actions.', path: '/en/en/capa-8d', action: 'Explore hub' },
  { name: 'Health & Safety', line: 'Manage assessments, inspections and controls where work happens.', path: '/en/en/hs-hub', action: 'Explore hub' },
  { name: 'Business Continuity', line: 'Identify critical activities and plan for disruption.', path: '/en/en/business-continuity', action: 'Explore hub' },
  { name: 'Information Security', line: 'Assess ISO/IEC 27001 readiness and document control decisions.', path: '/en/en/information-security', action: 'Explore hub' }
];

function AssuranceRecords() {
  return (
    <>
              <dl className={styles["metrics"]}>
                <div className={styles["metric"] + " " + styles["open"]}><dt>Open findings</dt><dd>12</dd></div>
                <div className={styles["metric"] + " " + styles["overdue"]}><dt>Overdue actions</dt><dd>3</dd></div>
                <div className={styles["metric"] + " " + styles["review-queue"]}><dt>Awaiting review</dt><dd>4</dd></div>
              </dl>
              <div className={styles["app-register"]}>
                <table className={styles["app-table"]}>
                  <caption>Recent findings</caption>
                  <thead><tr><th scope="col">Finding</th><th scope="col">Owner</th><th scope="col">Status</th></tr></thead>
                  <tbody>
                    <tr>
                      <th scope="row"><strong>Permit close-out evidence</strong><span>NC-026 · Control of work</span></th>
                      <td>Site Manager</td><td><span className={styles["finding-status"] + " " + styles["progress"]}>In progress</span></td>
                    </tr>
                    <tr>
                      <th scope="row"><strong>Supplier approval record</strong><span>NC-025 · Supplier assurance</span></th>
                      <td>Procurement</td><td><span className={styles["finding-status"] + " " + styles["ready"]}>Ready to review</span></td>
                    </tr>
                    <tr>
                      <th scope="row"><strong>Calibration record gap</strong><span>NC-024 · Internal audit</span></th>
                      <td>Quality Lead</td><td><span className={styles["finding-status"] + " " + styles["verified"]}>Verified</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
    </>
  );
}

export default function PlatformOverview() {
  const dialog = useRef(null);
  const track = useRef(null);
  const [carousel, setCarousel] = useState({ atStart: true, atEnd: false, label: "" });

  function updateCarousel() {
    const rail = track.current;
    const edge = rail.getBoundingClientRect();
    const visible = Array.from(rail.children, (card, index) => {
      const box = card.getBoundingClientRect();
      const overlap = Math.min(box.right, edge.right) - Math.max(box.left, edge.left);
      return overlap >= box.width * 0.6 ? index + 1 : null;
    }).filter(Boolean);
    if (!visible.length) return;
    const range = visible.length === 1 ? visible[0] : `${visible[0]}–${visible.at(-1)}`;
    setCarousel({
      atStart: rail.scrollLeft < 3,
      atEnd: rail.scrollWidth - rail.clientWidth - rail.scrollLeft < 3,
      label: `${range} of ${capabilities.length} capabilities`,
    });
  }

  useEffect(() => {
    const observer = new ResizeObserver(updateCarousel);
    observer.observe(track.current);
    return () => observer.disconnect();
  }, []);

  function moveCarousel(direction) {
    const rail = track.current;
    const [first, second] = rail.children;
    const step = second.offsetLeft - first.offsetLeft;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({ left: step * direction, behavior: reduceMotion ? "instant" : "smooth" });
  }

  return (
    <main className={styles.platform}>
    <section className={styles["hero"]} aria-labelledby="hero-title">
      <div className={styles["shell"] + " " + styles["hero-layout"]}>
        <div className={styles["hero-copy"]}>
          <p className={styles["eyebrow"]}><span></span> RPG Intelligence</p>
          <h1 id="hero-title">See what needs attention. <em>Know what’s been resolved.</em></h1>
          <p>RPG Intelligence brings evidence, findings and corrective actions into one workspace, so your team can act and management can review the outcome.</p>
          <div className={styles["actions"]}>
            <a className={styles["button"] + " " + styles["primary"]} href="#workflow">See how records connect</a>
            <a className={styles["button"] + " " + styles["outline"]} href="#capabilities">Explore capabilities</a>
          </div>
        </div>
        <div className={styles["hero-visual"]}>
          <section className={styles.dashboard} aria-labelledby="dashboard-title">
            <div className={styles["app-bar"]}>
              <span className={styles["app-brand"]}><span className={styles["app-mark"]} aria-hidden="true">R</span> RPG Intelligence</span>
              <button className={styles["expand-dashboard"]} onClick={() => dialog.current.showModal()} type="button" aria-haspopup="dialog" aria-label="Expand assurance overview">
                <span className={styles["expand-icon"]} aria-hidden="true"></span> Expand
              </button>
            </div>
            <div className={styles["app-content"]}>
              <div className={styles["app-intro"]}>
                <div>
                  <h2 id="dashboard-title">Assurance overview</h2>
                  <p>Findings, actions and verification</p>
                </div>
                <span className={styles["sample-badge"]}>Sample data</span>
              </div>
                <AssuranceRecords />
              </div>
            </section>
          </div>
        </div>
      </section>
    <section className={styles.section} id="workflow" aria-labelledby="workflow-title">
      <div className={styles["shell"]}>
        <div className={styles["section-head"]}>
          <h2 id="workflow-title">See how the records connect</h2>
          <p>A calibration finding shows what the team records, what the owner does and what management can use to make a decision.</p>
        </div>
        <div className={styles["connection"]}>
          <div className={styles["connection-head"]}><strong>NC-024 · Calibration record gap</strong><span>Illustrative example</span></div>
          <ol className={styles["connection-records"]}>
            <li><h3>Evidence</h3><p>An audit sample identified a measuring instrument without a current calibration certificate on file.</p></li>
            <li><h3>Owned action</h3><p>The Quality Lead revised the recall process and assigned deputy cover.</p></li>
            <li><h3>Management review</h3><p>A follow-up sample verified the revised control. Management can review the finding, completed action and verification together.</p></li>
          </ol>
        </div>
        <Link className={styles["text-link"]} href="/en/how-it-works">See detailed product walkthroughs</Link>
      </div>
    </section>

    <section className={styles["capabilities"] + " " + styles["section"]} id="capabilities" aria-labelledby="capabilities-title">
      <div className={styles["shell"]}>
        <div className={styles["section-head"] + " " + styles["carousel-head"]}>
          <div>
            <p className={styles["eyebrow"]}><span></span> Capabilities</p>
            <h2 id="capabilities-title">Explore the platform</h2>
            <p>Swipe or use the controls, then go straight to the relevant hub or assessment.</p>
          </div>
          <div className={styles["controls"]} aria-label="Poster controls">
            <button type="button" onClick={() => moveCarousel(-1)} disabled={carousel.atStart} aria-label="Previous capability">‹</button>
            <button type="button" onClick={() => moveCarousel(1)} disabled={carousel.atEnd} aria-label="Next capability">›</button>
          </div>
        </div>
        <ul className={styles["poster-track"]} aria-label="Platform capabilities" ref={track} onScroll={updateCarousel}>
          {capabilities.map(({ name, line, path, action }, index) => (
            <li key={path}>
              <Link className={styles.poster} href={path} aria-label={`${action}: ${name}`}>
                <Image src={`/images/platform-overview/poster-${index + 1}.webp`} alt="" width={508} height={508} />
                <span className={styles["poster-content"]}>
                  <strong>{name}</strong>
                  <span className={styles["poster-line"]}>{line}</span>
                  <span className={styles["poster-link"]}>{action}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className={styles["position"]} aria-live="polite">{carousel.label}</p>
      </div>
    </section>
    <section className={styles["next-step"]} aria-labelledby="next-title">
      <div className={styles["shell"] + " " + styles["next-layout"]}>
        <h2 id="next-title">Find the right plan for your team</h2>
        <Link className={styles["button"] + " " + styles["primary"]} href="/en/pricing">View RPG Intelligence pricing</Link>
      </div>
    </section>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="dashboard-dialog-title"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right ||
              event.clientY < bounds.top || event.clientY > bounds.bottom) event.currentTarget.close();
        }}>
        <div className={styles["dialog-header"]}>
          <h2 id="dashboard-dialog-title">Assurance overview · Sample data</h2>
          <form method="dialog"><button type="submit" aria-label="Close preview">×</button></form>
        </div>
        <div className={styles["dialog-body"]}>
          <div className={styles["app-content"]}><AssuranceRecords /></div>
        </div>
      </dialog>
    </main>
  );
}
