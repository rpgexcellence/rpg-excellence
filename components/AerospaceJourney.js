"use client";
import Image from "next/image";
import styles from "./InternalAuditLanding.module.css";
import {useRef,useState} from "react";
import s from "./AerospaceJourney.module.css";

const stages = [
  {
    image:"hangar", tint:"#eef8ff", accent:"#157cb5", title:"Approval scope", label:"Contract review",
    question:"Does the approval cover this order?",
    intro:"A supplier can hold a current AS9100 certificate while a particular site, process or customer approval still falls outside the scope you need. Start with the purchase order and identify the exact work being placed.",
    checks:[
      ["Match the configuration","Compare the part number, drawing revision and specification issue on the order with the manufacturing plan. Resolve conflicting revisions before work starts."],
      ["Check the performing site","Identify the facility doing the work, including any subcontracted special process. Compare its approved scope and expiry date against the contract."],
      ["Record the decision","Identify who reviewed the evidence, any customer conditions and which work remains on hold. Retain the approved changes with the order."]
    ],
    records:["Purchase order","Drawing register","Approved supplier list","Process approval"],
    example:"The purchase order specifies anodising at an approved facility. The supplier moves the process to a second site. Its company certificate is still valid, but the customer’s approval lists only the original address.",
    prompt:"Is the company certificate sufficient?",
    answers:["Yes, the company is unchanged","Check the new site’s approval first"], correct:1,
    reason:"The order contains a site-specific condition. Confirm that the second site is covered or obtain the required customer decision before accepting the change."
  },
  {
    image:"check", tint:"#eafaf5", accent:"#087c76", title:"People & privileges", label:"Part-145 · personnel",
    question:"Who can sign for this work?",
    intro:"An appointment, a training record and an authorisation answer different questions. For a maintenance task, compare the actual work with the privileges and limitations recorded by the organisation.",
    checks:[
      ["Define the task","Identify the aircraft or component, location, task and type of certification required. Separate the person carrying out the work from the person authorised to certify it."],
      ["Read the limitations","Check the individual’s current authorisation, permitted scope, restrictions and relevant competence evidence. Confirm any independent inspection arrangements."],
      ["Test deputy cover","Repeat the checks for the nominated deputy. Record gaps before the shift changes and escalate work for which no authorised person is available."]
    ],
    records:["Authorisation reference","Scope and limitations","Competence evidence","Deputy register"],
    example:"The nominated deputy has completed the relevant course. Their current authorisation covers a different aircraft type and the usual certifying person is absent.",
    prompt:"Can the deputy certify this task?",
    answers:["Arrange appropriately authorised cover","Use the training record as approval"], correct:0,
    reason:"The deputy appointment and course completion alone do not establish the required privilege. Check formal authorisation for the actual task and aircraft type."
  },
  {
    image:"quality", tint:"#f6f2ff", accent:"#69519b", title:"Part traceability", label:"AS9100 · product conformity",
    question:"Can you trace this part back to its batch?",
    intro:"A traceability check should work in both directions. Start with a physical component and find the records supporting its acceptance. Then start with the supplier’s batch and identify every affected receipt, assembly and shipment.",
    checks:[
      ["Reconcile identifiers","Compare the part and revision, serial or lot number, quantity and supplier identity across the component, packaging, certificate of conformity and goods receipt."],
      ["Check the inspection evidence","Match the drawing characteristic to the measured result, tolerance and measuring equipment record. Where 9102 first article inspection applies, check the applicable configuration and characteristic accountability."],
      ["Establish the affected population","Trace stock, work in progress and delivered assemblies. Record the affected quantities, containment decisions and the person authorised to determine disposition."]
    ],
    records:["Certificate of conformity","Lot history","Inspection results","First article report"],
    example:"A delivery contains 24 parts. Six have entered production, four have shipped and fourteen remain in stores. The supplier’s certificate and the physical batch markings disagree.",
    prompt:"How many parts need tracing initially?",
    answers:["Only the 14 still in stores","All 24, including the four shipped"], correct:1,
    reason:"Start with the full affected delivery until evidence narrows the scope. Reconcile all 24 parts and escalate the shipped population through the applicable customer and safety procedures."
  },
  {
    image:"engineer", tint:"#fff6e9", accent:"#a25d1a", title:"Occurrence reporting", label:"Safety · ECCAIRS2",
    question:"When did the reporting clock start?",
    intro:"Keep the time of the event, the time the organisation became aware and the time of external submission separate. An authority finding grade and an occurrence reporting decision serve different purposes.",
    checks:[
      ["Capture the facts","Record the event, first awareness in UTC, affected products and immediate controls. Escalate urgent safety concerns through the applicable emergency and reporting procedures."],
      ["Determine the reporting route","Identify the applicable rules, reporting organisation, competent authority and any earlier notification duties. Where a 72-hour limit applies, report as soon as possible."],
      ["Verify submission","Retain the submission time, reporting reference and follow-up owner. The RPG checkpoint records the decision. An internal email does not file a report with ECCAIRS2."]
    ],
    records:["Awareness time","Reporting assessment","External reference","Follow-up record"],
    example:"The organisation becomes aware on Friday at 14:30 UTC. The reporting lead opens the internal case on Monday at 09:00 UTC. Assume the applicable rule sets a 72-hour limit from awareness.",
    prompt:"When is the 72-hour point?",
    answers:["Monday at 14:30 UTC","Thursday at 09:00 UTC"], correct:0,
    reason:"The interval starts on Friday at 14:30 UTC and includes the weekend. Monday at 14:30 is the outer checkpoint in this example. Report sooner and observe any immediate duties."
  },
  {
    image:"review", tint:"#ebf8fa", accent:"#007887", title:"Corrective action", label:"8D · effectiveness review",
    question:"Did the correction prevent a repeat?",
    intro:"A replacement certificate can correct one delivery. It does not explain how the wrong document reached the receiving team or why the discrepancy escaped inspection. Test both causes before accepting closure.",
    checks:[
      ["Separate the causes","Use the 8D investigation to establish how the incorrect certificate was generated and why the receiving check missed it. Verify each explanation against records."],
      ["Test the revised control","Define the acceptance criteria before testing. For example, use controlled test data to check that a mismatched batch is flagged and a valid match can proceed."],
      ["Review effectiveness","Sample later deliveries across relevant shifts and suppliers. Record sample size, exceptions and the verifier’s decision. Reopen the action if the control fails."]
    ],
    records:["8D investigation","Control revision","Verification sample","Closure decision"],
    example:"Ten later deliveries have matching certificates. During a controlled challenge, the receiving process still accepts a deliberately mismatched test record.",
    prompt:"Is the action ready for closure?",
    answers:["Close on the ten clean deliveries","Keep it open and address the failed test"], correct:1,
    reason:"The clean deliveries show that no discrepancy was observed in that sample. The challenge demonstrates that the revised control can still miss one."
  },
  {
    image:"crew", tint:"#eef3ff", accent:"#345997", title:"Document control", label:"Drawings & revision control",
    question:"Which drawing revision applies to this serial number?",
    intro:"Trace a drawing change from engineering approval to the records for each unit built.",
    checks:[
      ["Identify the approved revision","Match the drawing number and revision to the order, parts list and applicable serial or batch range. Check the release date and any customer approval conditions."],
      ["Control the change","Record the reason, approver and affected units on the change notice. Review work in progress and stock. Update work instructions and inspection plans, then withdraw obsolete copies from affected workstations."],
      ["Preserve traceability","Link each serial or lot number to the drawing revision used, the inspection results and any approved deviation. Retain superseded versions and their approval history for later review."]
    ],
    records:["Drawing register","Engineering change notice","Job card","As-built record"],
    example:"Drawing A-217 revision C changes a hole tolerance from serial 501 onwards. The job card for serial 498 still specifies revision B.",
    prompt:"Which revision should the inspector use for unit 498?",
    answers:["Revision B, after confirming the approved serial range","Revision C, because it was released most recently"], correct:0,
    reason:"The change takes effect at serial 501. Unit 498 remains on revision B. Record B against the inspection result so a later review can trace the tolerance used."
  }
];

export default function AerospaceJourney(){
  const [flipped, setFlipped] = useState(() => stages.map(() => false));
  const frontButtons = useRef([]);
  const backHeadings = useRef([]);
  const turnCard = (index, next) => {
    setFlipped(current => current.map((value, i) => i === index ? next : value));
    requestAnimationFrame(() => (next ? backHeadings : frontButtons).current[index]?.focus());
  };

  return <>
      <div className={`${styles.cards} ${s.cards}`}>{stages.map((stage,index) => <article key={stage.image} className={styles.card} style={{"--card-tint":stage.tint,"--card-accent":stage.accent}} aria-label={`${index+1}. ${stage.title}`} onKeyDown={event=>{if(event.key==="Escape" && flipped[index]){event.preventDefault();turnCard(index,false);}}}>
        <div className={`${styles.cardInner} ${flipped[index] ? styles.isFlipped : ""}`}>
          <div className={`${styles.face} ${styles.front}`} aria-hidden={flipped[index]} inert={flipped[index] ? true : undefined}>
            <div className={styles.illustration}><Image src={`/aerospace/${stage.image}.webp`} fill sizes="(max-width: 600px) 92vw, (max-width: 1100px) 45vw, 31vw" alt=""/><span className={styles.number}>{String(index+1).padStart(2,"0")}</span></div>
            <div className={styles.frontCopy}><h3>{stage.title}</h3><p>{stage.intro}</p><button ref={node=>{frontButtons.current[index]=node;}} className={styles.flipButton} type="button" aria-label={`View steps and quiz for ${stage.title}`} onClick={()=>turnCard(index,true)}>View steps &amp; quiz <span aria-hidden="true">↻</span></button></div>
          </div>
          <div className={`${styles.face} ${styles.back}`} aria-hidden={!flipped[index]} inert={!flipped[index] ? true : undefined}>
            <span className={styles.backLabel}>{stage.label} · {String(index+1).padStart(2,"0")}</span><h3 tabIndex={-1} ref={node=>{backHeadings.current[index]=node;}}>{stage.question}</h3>
            <ol className={styles.steps}>{stage.checks.map(([title,text])=><li key={title}><span><strong>{title}. </strong>{text}</span></li>)}</ol>
            <div className={styles.value}><strong>Evidence to review</strong><p>{stage.records.join(" · ")}</p></div>
            <CaseQuiz stage={stage} />
            <div className={styles.backActions}><button className={styles.flipButton} type="button" aria-label={`Back to ${stage.title}`} onClick={()=>turnCard(index,false)}>Back <span aria-hidden="true">↶</span></button></div>
          </div>
        </div>
      </article>)}</div>
  </>
}

function CaseQuiz({stage}) {
  const [answer, setAnswer] = useState(null);
  return (
    <div className={s.quiz}>
      <strong className={s.kicker}>Try the case</strong>
      <p>{stage.example}</p>
      <fieldset>
        <legend>{stage.prompt}</legend>
        {stage.answers.map((text, i) => (
          <label key={text}>
            <input type="radio" name={`case-${stage.image}`}
              checked={answer === i} onChange={() => setAnswer(i)} />
            {text}
          </label>
        ))}
      </fieldset>
      <div role="status">
        {answer !== null && (
          <div className={s.result}>
            <strong>{answer === stage.correct ? "Correct" : "Review your decision"}</strong>
            <p>{stage.reason}</p>
          </div>
        )}
      </div>
    </div>
  );
}
