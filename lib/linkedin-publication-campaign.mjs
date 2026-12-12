import {campaignLink} from './publication-discovery.mjs';

export const linkedinCampaignAngles = [
  ['scenario', 'Worked scenario'],
  ['checklist', 'Practical checklist'],
  ['discussion', 'Discussion question'],
];

// These are illustrative situations. Book claims are limited to the guide's subject.
const transition = [
  'A process owner has updated the procedure for ISO 9001:2026. What evidence shows the process has changed?',
  'At a transition review, the revised procedure is ready to sign off, but the latest job still follows the old approval route.',
  ['Trace a recent job through the new approval route.', 'Ask the process owner who handles exceptions.', 'Record a follow-up check where the old practice is still in use.'],
  'Use it to plan your ISO 9001:2026 transition and decide what implementation evidence to collect.',
  '#ISO9001 #QualityManagement',
];

const campaignTopics = {
  'global-iso-9001-2026-guide': transition,
  'decoding-iso-9001-2026': transition,
  'decoding-iso-19011-2026': [
    'You have one audit day left. Do you follow the schedule or revisit the process where a finding has come back twice?',
    'Imagine the previous finding was closed after a procedure update. On the next shift, people still use the old checks.',
    ['Review the evidence used to close the original finding.', 'Sample current work across the affected shifts.', 'Revisit the audit programme if the current evidence changes the risk.'],
    'Use it to prioritise audits and decide what evidence to sample.',
    '#ISO19011 #InternalAudit',
  ],
  '8d-that-works': [
    'The team retrained the operator. Why did the same defect reach the customer again?',
    'Imagine a fixture can be loaded in reverse and the final check misses the error. The investigation has two questions to answer: how the defect occurred and how it escaped.',
    ['Contain affected stock and check what was shipped.', 'Test the suspected occurrence cause and escape point.', 'Set an effectiveness check before closing the 8D.'],
    'Use it to structure an 8D investigation from containment through effectiveness review.',
    '#RootCauseAnalysis #CorrectiveAction',
  ],
  'decoding-quality-performance': [
    'Scrap is down and rework is up. Which result would you take to management review?',
    'Imagine scrap fell because operators started reworking more parts on the line. The scrap chart improved while the work and cost moved elsewhere.',
    ['Check scrap and rework together for the same product mix.', 'Find where the extra hours are being spent.', 'Assign an owner to investigate and bring the result back to the next review.'],
    'Use it to connect quality measures to decisions and follow-up.',
    '#QualityManagement #ManagementReview',
  ],
  'decoding-iso-14001-2026': [
    'An effluent result exceeds the site limit. What does the shift team do before the next release?',
    'Imagine a change to cleaning chemistry was approved without checking its effect on the effluent treatment process. The latest sample is above the site’s discharge limit.',
    ['Hold the release and preserve the result.', 'Escalate through the site procedure and check applicable notification obligations.', 'Trace the process change and verify the corrective action.'],
    'Use it to connect environmental controls, compliance evaluation and corrective action.',
    '#ISO14001 #EnvironmentalManagement',
  ],
  'decoding-environmental-aspects': [
    'A new solvent cuts process waste. What other environmental effects need a review?',
    'Imagine the new solvent reduces the volume of waste sent off site but needs different storage and handling. The change affects more than the waste entry in the register.',
    ['Map storage, use and disposal for the new solvent.', 'Review normal operations and credible spill conditions.', 'Record the significant impacts and assign the relevant controls.'],
    'Use it to review environmental aspects and consider impacts across the life cycle.',
    '#ISO14001 #EnvironmentalAspects',
  ],
  'decoding-iso-17025-2017': [
    'A test result is close to the limit. How should the lab respond when production asks for a more favourable repeat?',
    'Imagine an analyst is asked to repeat a near-limit test and release the better result. An authorised reviewer needs the original reading and the agreed basis for any repeat.',
    ['Preserve the raw data and hold the report for review.', 'Check the method and the agreed conditions for repeating the test.', 'Apply the agreed decision rule where a conformity statement is required.'],
    'Use it to connect technical records, impartiality and reporting decisions.',
    '#ISO17025 #LaboratoryQuality',
  ],
  'decoding-iso-45001': [
    'Maintenance says the equipment is ready to restart. Who verifies the control the next crew will rely on?',
    'Imagine a maintenance change affects how operators isolate equipment. The day shift understands the change, but the next shift has yet to see it in use.',
    ['Ask the people who will use the revised control to walk through it.', 'Verify the control and record who authorises restart.', 'Brief the next shift and check how the change works in practice.'],
    'Use it to connect worker participation, operational control and change decisions.',
    '#ISO45001 #HealthAndSafety',
  ],
  'iso-9001-2026-technical-insights': [
    'Could a process owner use your ISO 9001 briefing to decide what to do on the next shift?',
    'Imagine a slide lists five requirements and nobody can identify which record to keep when the process changes.',
    ['Pick one requirement that affects the team’s work.', 'Show one decision and the record that supports it.', 'Ask the team to apply the example to a recent job.'],
    'Use the collection to support practical ISO 9001 briefings and discussions.',
    '#ISO9001 #QualityManagement',
  ],
  'iso-9001-2026-clause-4': [
    'A key supplier moves production to another site. Which assumptions in your quality management system need a review?',
    'Imagine a supplier transfer changes lead times and traceability. The contract is unchanged, but the conditions under which the team meets it have shifted.',
    ['Identify which customer and process needs are affected.', 'Review dependencies and the processes within scope.', 'Assign an owner to review the change with the affected teams.'],
    'Explore how organisational context shapes the quality management system.',
    '#ISO9001 #QualityManagement',
  ],
  'iso-9001-2026-clause-5': [
    'Production is behind schedule. What does leadership do when the release decision is disputed?',
    'Imagine a supervisor and quality lead disagree about releasing an order with incomplete evidence. The team needs to know who can make the decision and what evidence matters.',
    ['Confirm who has authority to decide.', 'Ask what support the team needs to resolve the issue.', 'Review how leaders communicate and follow through on the decision.'],
    'Explore how leadership commitments show up in operational decisions.',
    '#ISO9001 #QualityLeadership',
  ],
  'iso-9001-2026-clause-6': [
    'A line is about to take on twice its usual volume. What goes into the change plan?',
    'Imagine demand rises and a second shift is introduced. Handover and inspection capacity can become constraints before the first delivery is due.',
    ['Identify risks created by the change.', 'Give each action an owner and a review date.', 'Decide how to check whether the actions worked.'],
    'Explore how to turn risks and opportunities into actions people can own.',
    '#ISO9001 #QualityManagement',
  ],
  'iso-9001-2026-clause-7': [
    'The training matrix is green. Can the new operator recognise when a result needs escalation?',
    'Imagine the training record shows completion. When the output drifts on the next job, the handover gives the operator no clear way to escalate it.',
    ['Define the decision the role needs to make.', 'Observe the operator make that decision on a realistic job.', 'Record the evidence and any further support needed.'],
    'Explore competence and support through decisions that people make in practice.',
    '#ISO9001 #Competence',
  ],
  'iso-9001-2026-clause-8': [
    'The customer changes a requirement after work starts. How do you stop the old instruction reaching the next shift?',
    'Imagine a drawing is revised while work is in progress and the shop floor has a printed copy of the previous issue.',
    ['Identify the affected jobs and hold them for review where needed.', 'Confirm which revision applies to each job.', 'Verify that the current instructions reach the point of work.'],
    'Explore operational controls through practical changes on the shop floor.',
    '#ISO9001 #OperationalControl',
  ],
  'iso-9001-2026-clause-9': [
    'Delivery performance looks stable. Why are customer escalations rising?',
    'Imagine the overall delivery figure is steady while urgent orders from one customer are regularly late. The average hides where action is needed.',
    ['Break down performance by customer and order type.', 'Compare the trend with customer feedback.', 'Take a decision and review date into management review.'],
    'Explore how to turn performance data into management decisions.',
    '#ISO9001 #ManagementReview',
  ],
  'iso-9001-2026-clause-10': [
    'A corrective action is marked complete. What would convince you the problem is unlikely to recur?',
    'Imagine the team issued a revised instruction and closed the action. The next production run gives you a chance to see whether the process actually changed.',
    ['Check how the action addresses the identified cause.', 'Sample recent work under comparable conditions.', 'Record your conclusion and reopen the issue if the evidence calls for it.'],
    'Explore how corrective action links cause, implementation and effectiveness.',
    '#ISO9001 #CorrectiveAction',
  ],
  'difficult-conversations-at-work': [
    'A colleague keeps missing a handover. How do you raise it before the next shift?',
    'Imagine two handovers in a row omitted the same update. The people picking up the work had to stop and reconstruct what was agreed.',
    ['Describe one specific handover and its effect.', 'Ask what got in the way and listen to the answer.', 'Agree what the next handover should include and when to review it.'],
    'Explore practical ways to prepare for difficult conversations at work.',
    '#Leadership #Management',
  ],
  'your-first-90-days-as-a-manager': [
    'Your new team brings you three urgent priorities on day one. Which one do you act on first?',
    'Imagine customer complaints, staffing gaps and a long-standing process issue are all described as urgent. The team needs a decision and a clear reason for it.',
    ['Ask what is affected today and who owns the issue.', 'Check where delaying action would have the greatest impact.', 'Agree the first priority and a date to review it with the team.'],
    'Explore how to understand, align and deliver during your first 90 days as a manager.',
    '#Leadership #NewManagers',
  ],
};

const readerPrompts = {
  'audit programme managers': 'When would you move this audit up the programme?',
  'internal auditors': 'Which piece of evidence would you sample first?',
  'qhse and ims leads': 'Who should act on the finding, and how would you check progress?',
  'quality / ims managers': 'What evidence would you bring to your next management review?',
  'quality consultants': 'What would you ask the client to demonstrate first?',
  'iso consultants': 'What would you ask the client to demonstrate first?',
  'operations leaders': 'What could the next shift check to see whether the change is working?',
  'corrective action leads': 'What would you need to see before closing the action?',
  'quality engineers': 'Which data would you collect to test the suspected cause?',
  'process owners': 'What should your team do on the next job?',
  'environmental managers': 'Who owns the decision, and where is it recorded?',
  'environmental auditors': 'What records would you sample to trace the decision?',
  'environmental consultants': 'What would you ask the site to demonstrate during your review?',
  'laboratory quality managers': 'How would you show that the original result was preserved and the decision reviewed?',
  'technical managers': 'What technical evidence would you check before authorising the report?',
  'laboratory assessors': 'Could you trace the release decision back to the original data?',
  'health and safety managers': 'What evidence would you review before approving the change?',
  'safety auditors': 'What would you sample to see whether workers were consulted?',
  'new managers': 'What would you do before the next team meeting?',
  'team leaders': 'What would you agree with the team before the next shift?',
  'leadership coaches': 'How would you help a manager practise that decision?',
};

const auditHooks = [
  campaignTopics['decoding-iso-19011-2026'][0],
  'A finding has returned after closure. Which evidence would tell you why?',
  'The same finding is back. What should your next assurance review ask the process owner to demonstrate?',
];

export function buildLinkedInCampaign({publication, buyer, placement, angle, variant, opening = '', example = ''}) {
  const tracked = campaignLink(publication.slug, placement, buyer, [angle, variant.trim() || 'v1'].join('-'));
  const topic = Object.hasOwn(campaignTopics, publication.slug) ? campaignTopics[publication.slug] : null;
  if (!topic && (!opening.trim() || !example.trim())) return {tracked, body: '', hashtags: '', requiresBrief: true};

  const [hook, scenario, checks, benefit, hashtags] = topic || [opening.trim(), example.trim(), [], '', ''];
  const audience = publication.buyers[buyer][0].toLowerCase();
  const question = readerPrompts[audience] || 'How would your team handle this decision?';
  const openingLine = opening.trim() || (publication.slug === 'decoding-iso-19011-2026' ? auditHooks[buyer] : hook);
  const situation = example.trim() || scenario;
  const practical = checks.map(check => '• ' + check).join('\n');
  const resource = [publication.title + ' from RPG Excellence', benefit].filter(Boolean).join('\n');
  const newsletter = placement === 'newsletter';
  const frames = {
    scenario: [openingLine, situation, checks.join(' '), question],
    checklist: [openingLine, ['Use these checks at your next review.', practical].join('\n'), example.trim(), question],
    discussion: [opening.trim() || question, situation, checks[0] || '', 'How has your team handled a similar decision?'],
  };
  const paragraphs = angle === 'checklist' && !checks.length ? [openingLine, situation, question] : frames[angle] || frames.scenario;
  const body = [...paragraphs, newsletter ? 'Further reading\n' + resource : resource].filter(Boolean).join('\n\n');
  return {tracked, body, hashtags, requiresBrief: !topic};
}

export function formatLinkedInCampaign({body, tracked, hashtags}) {
  return body.trim()
    ? [body.trim(), 'Read more at RPG Excellence\n' + tracked, hashtags].filter(Boolean).join('\n\n')
    : '';
}
