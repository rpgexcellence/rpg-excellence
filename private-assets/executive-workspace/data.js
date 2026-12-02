const views = {
  overview: ['Executive Overview', 'Review assurance performance, significant risk and the decisions that need management attention.'],
  compliance: ['Compliance & Standards', 'Review assurance by discipline and trace the supporting evidence to its source module.'],
  performance: ['Performance & Trends', 'Compare assurance, corrective action effectiveness and closure performance with objectives.'],
  risk: ['Enterprise Risk', 'See residual exposure against approved appetite and trace escalation to the originating record.'],
  focus: ['Management Focus', 'Prioritise issues that need senior management support and see how the engine scored them.'],
  roadmap: ['Improvement Roadmap', 'Translate priorities into accountable short-, medium- and long-term work.'],
  review: ['Management Review', 'Prepare the review pack, retain its evidence snapshot and record accountable decisions.']
};

const modules = [
  ['Internal Audit','Audit programmes, objective evidence and results'],
  ['Findings & Actions','Nonconformities, actions, owners and due dates'],
  ['CAPA-8D','Root cause, corrective action and effectiveness verification'],
  ['Health & Safety','Incidents, inspections, permits, change and risk assessments'],
  ['Information Security','ISMS risks, controls and Statement of Applicability'],
  ['Business Continuity','Business impact analysis, continuity plans and exercising'],
  ['Supplier Assurance','Approvals, performance, certificates and supplier actions'],
  ['Asset Management','Asset condition, statutory inspections and maintenance'],
  ['Document Management','Controlled documents, approvals and acknowledgements'],
  ['Training & Competence','Role requirements, competence evidence and training'],
  ['Gap Assessments','Requirement-level readiness and supporting evidence'],
  ['People & Governance','Objectives, roles, context and management decisions']
];

const disciplines = [
  ['Quality Management',91,'Gap Assessments','QA-042','Internal audit sampling and quality objectives review'],
  ['Environmental Management',84,'Gap Assessments','EMS-018','Environmental objectives and obligations evidence'],
  ['Health & Safety',76,'Health & Safety','HS-031','Workplace controls and inspection evidence'],
  ['Information Security',82,'Information Security','ISMS-022','Treatment progress and control applicability records'],
  ['Business Continuity',72,'Business Continuity','BC-012','Critical activity profiles and recovery exercise records'],
  ['Supplier Assurance',65,'Supplier Assurance','SUP-017','Supplier approvals and outstanding certificates'],
  ['Asset Management',68,'Asset Management','AST-004','Statutory work schedule and inspection evidence'],
  ['Document Management',94,'Document Management','DOC-026','Approved revisions and acknowledgement records'],
  ['Training & Competence',70,'Training & Competence','TRN-039','Role requirements and missing competence evidence']
];

const factors = [
  ['Legal and regulatory exposure',25], ['Residual risk severity',25],
  ['Overdue actions and commitments',15], ['Recurrence and systemic failures',15],
  ['Business and operational impact',10], ['Deteriorating performance trends',10]
];

const priorities = [
  { id:'MF-001', title:'Overdue statutory inspection', source:'Asset Management', reference:'AST-004', horizon:'Immediate', category:'urgent', mandatory:true, values:[100,100,100,100,90,90], reason:'Scheduled statutory work remains open and requires a competent-person review.', support:'Competent-person review and immediate resource allocation.', decision:'Financial resources', owner:'Head of Operations' },
  { id:'MF-002', title:'Recurring nonconformities', source:'CAPA-8D', reference:'CAPA-018', horizon:'Short term', category:'urgent', values:[80,88,80,100,90,80], reason:'Repeated failures indicate potentially ineffective corrective action.', support:'Commission a cross-functional investigation and agree process redesign.', decision:'Cross-functional support', owner:'Quality Director' },
  { id:'MF-003', title:'Supplier assurance gaps', source:'Supplier Assurance', reference:'SUP-017', horizon:'Short term', category:'urgent', values:[80,80,80,80,80,70], reason:'Supplier evidence and corrective actions remain outstanding.', support:'Assign procurement and quality leadership to unblock closure.', decision:'People and capacity', owner:'Procurement Lead' },
  { id:'MF-004', title:'Competence gaps', source:'Training & Competence', reference:'TRN-039', horizon:'Medium term', category:'strategic', values:[70,72,70,80,70,70], reason:'Required competence evidence is incomplete across several roles.', support:'Approve training budget and departmental ownership.', decision:'Financial resources', owner:'People Director' },
  { id:'MF-005', title:'Business continuity resilience', source:'Business Continuity', reference:'BC-012', horizon:'Long term', category:'strategic', values:[60,60,50,50,70,60], reason:'Recovery arrangements require further validation.', support:'Approve scenario testing and review strategic investment.', decision:'Policy and strategic changes', owner:'Continuity Lead' }
];
priorities.forEach(item => { item.score = Math.round(factors.reduce((total, factor, index) => total + factor[1] * item.values[index], 0) / 100); });

const risks = [
  ['R-014','Overdue statutory inspection','Asset Management','Critical','Above appetite','Head of Operations','AST-004'],
  ['R-021','Supplier competence evidence','Supplier Assurance','High','Above appetite','Procurement Lead','SUP-017'],
  ['R-018','Repeat process release failures','CAPA-8D','High','Above appetite','Quality Director','CAPA-018'],
  ['R-024','Gaps in role competence evidence','Training & Competence','High','Above appetite','People Director','TRN-039'],
  ['R-028','Recovery exercise coverage','Business Continuity','High','Above appetite','Continuity Lead','BC-012'],
  ['R-030','Document acknowledgements','Document Management','Medium','Within appetite','IMS Lead','DOC-026'],
  ['R-033','ISMS control evidence refresh','Information Security','Medium','Within appetite','ISMS Lead','ISMS-022'],
  ['R-034','Local audit rescheduling','Internal Audit','Low','Within appetite','Audit Lead','AUD-031']
];
const riskMatrix = [
  [1,'Medium',3,1], [2,'High',3,2], [1,'Critical',3,3],
  [1,'Low',2,1], [4,'Medium',2,2], [2,'High',2,3],
  [2,'Low',1,1], [2,'Low',1,2], [3,'Medium',1,3]
];

const forecast = [
  {name:'Short term', days:'0–30 days', actions:12, list:[
    ['Address overdue statutory work','Head of Operations','2026-12-08','Competent inspection provider and site access','Restore verified inspection coverage','AST-004','Inspection completed and evidence accepted'],
    ['Review critical risks','Risk Committee Chair','2026-12-10','Risk owners and review time','Bring critical risks within appetite','R-014','Treatment accepted and residual rating reassessed'],
    ['Resolve overdue major NCs','Quality Director','2026-12-16','Process owners and quality support','Reduce age of major nonconformities','NC-026','Major findings closed with accepted evidence'],
    ['Assign outstanding owners','IMS Lead','2026-12-10','Department leads','Clear action ownership','ACT-041','All open priority actions have an owner'],
    ['Remove operational blockers','Operations Director','2026-12-22','Operations and maintenance capacity','Release stalled actions','ACT-047','Blockers cleared and progress reviewed']
  ]},
  {name:'Medium term', days:'31–90 days', actions:15, list:[
    ['Improve supplier assurance','Procurement Lead','2027-01-29','Procurement and supplier quality capacity','Improve supplier evidence coverage','SUP-017','Priority supplier records meet approval criteria'],
    ['Close competence gaps','People Director','2027-02-19','Training budget and department trainers','Reduce uncovered critical role requirements','TRN-039','Role evidence checked against competence criteria'],
    ['Verify CAPA effectiveness','Quality Director','2027-01-29','Independent verification time','Reduce recurrence of release failures','CAPA-018','Follow-up sampling meets agreed acceptance criteria'],
    ['Review process performance','Operations Director','2027-02-26','Process owners and performance data','Improve consistency against process objectives','KPI-012','Agreed KPIs reach target or have approved treatment']
  ]},
  {name:'Long term', days:'91–365 days', actions:10, list:[
    ['Strengthen business resilience','Continuity Lead','2027-06-30','Exercise planning and recovery teams','Improve recovery confidence for critical services','BC-012','Recovery exercise meets agreed RTOs'],
    ['Improve management systems','IMS Lead','2027-08-31','IMS team and senior sponsor','Reduce duplicated controls across standards','IMS-011','Duplicate controls removed and evidence mapped'],
    ['Deliver strategic objectives','Managing Director','2027-11-30','Executive sponsorship and quarterly reviews','Progress approved strategic goals','OBJ-021','Year-end results reviewed against agreed objectives']
  ]}
];

const trend = {
  dates:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
  series:[
    ['Assurance Index','#097b75',[60,61,62,64,66,68,69,71,72,73,74,78],85],
    ['CAPA effectiveness','#1f60b1',[53,55,57,56,59,61,63,64,68,70,72,75],85],
    ['On-time action closure','#7656b7',[59,60,63,65,67,70,71,74,73,77,78,81],90]
  ]
};

const standards = ['ISO 9001','ISO 14001','ISO 45001','ISO/IEC 27001','ISO 22301','ISO/IEC 17025','ISO/IEC 17024','AS9100'];
const reviewInputs = [
  ['Previous management decisions','Management review action register','MR-012','Ready'],
  ['Changes in internal and external issues','Context and interested parties','CTX-006','Ready'],
  ['Objectives and performance','Integrated KPI engine','KPI-012','Ready'],
  ['Audit results','Internal Audit Hub','AUD-031','Ready'],
  ['Nonconformities','NC Register','NC-026','Ready'],
  ['Corrective action effectiveness','CAPA-8D · D6 effectiveness evidence','CAPA-018','Follow-up required'],
  ['Risks and opportunities','Risk registers across hubs','R-014','Ready'],
  ['Legal and regulatory obligations','Applicable compliance records','AST-004','Evidence outstanding'],
  ['Supplier performance','Supplier Assurance Hub','SUP-017','Ready'],
  ['Resource adequacy','People, competence and assets','TRN-039','Follow-up required'],
  ['Emergency preparedness','H&S and Business Continuity','BC-012','Ready'],
  ['Improvement opportunities','Management Focus Engine','MF-001','Ready']
];

const decisionTypes = [
  ['Financial resources','Fund statutory inspections and competence development.'],
  ['People and capacity','Assign accountable capacity to overdue corrective actions.'],
  ['Cross-functional support','Coordinate procurement, operations and quality improvement.'],
  ['Risk escalation','Agree treatment where residual risk exceeds approved appetite.'],
  ['Policy and strategic changes','Approve changes to objectives, processes and management arrangements.']
];

const previousDecisions = [
  ['MR-012','Assign deputy coverage for calibration recalls','Quality Director','Verified effective','Follow-up sampling found current records and deputy coverage.'],
  ['MR-013','Restore current evidence across priority suppliers','Procurement Lead','Further action needed','A second review found outstanding supplier evidence.'],
  ['MR-014','Agree containment for repeat release failures','Operations Director','Verification due','D6 follow-up sampling has yet to be accepted.']
];

const actionModules = [
  ['Asset Management','Head of Operations','AST-004'],
  ['CAPA-8D','Quality Director','CAPA-018'],
  ['Supplier Assurance','Procurement Lead','SUP-017'],
  ['Training & Competence','People Director','TRN-039'],
  ['Business Continuity','Continuity Lead','BC-012'],
  ['Health & Safety','H&S Lead','HS-031'],
  ['Internal Audit','Audit Lead','AUD-031'],
  ['Document Management','IMS Lead','DOC-026'],
  ['Information Security','ISMS Lead','ISMS-022'],
  ['People & Governance','IMS Lead','CTX-006']
];

const actionSchedule = [
  [
    ['Complete the overdue statutory inspection',0,-16],['Review repeat process release failures',1,-12],
    ['Obtain priority supplier certificates',2,-10],['Confirm competence for critical roles',3,-8],
    ['Review workshop inspection findings',5,-6],['Accept the internal audit evidence pack',6,-4],
    ['Issue outstanding document acknowledgements',7,-2],['Agree treatment for critical residual risk',5,6],
    ['Verify interim containment controls',1,9],['Assign owners to the major findings',6,12],
    ['Update roles for the statutory inspection schedule',0,18],['Approve management review inputs',9,24]
  ],[
    ['Review evidence for priority suppliers',2,37],['Deliver refresher training for critical roles',3,42],
    ['Sample CAPA effectiveness after implementation',1,47],['Review equipment maintenance coverage',0,52],
    ['Reassess contractor controls',5,55],['Test incident escalation handovers',5,61],
    ['Review quarterly audit coverage',6,66],['Update controlled procedure ownership',7,70],
    ['Confirm security control evidence owners',8,72],['Review dependency recovery assumptions',4,76],
    ['Approve supplier improvement plans',2,78],['Assess deputy competence evidence',3,82],
    ['Review process performance against objectives',9,85],['Complete a follow-up site verification',1,88],
    ['Confirm outstanding management resources',9,90]
  ],[
    ['Exercise recovery arrangements',4,110],['Review maintenance renewal budget',0,128],
    ['Refresh annual internal audit programme',6,145],['Review security treatment effectiveness',8,166],
    ['Consolidate duplicate IMS procedures',7,188],['Review year-end competence outcomes',3,210],
    ['Evaluate strategic supplier resilience',2,240],['Review statutory inspection coverage',0,270],
    ['Update enterprise assurance objectives',9,300],['Review annual corrective action trends',1,350]
  ]
];
const actionDate = offset => new Date(Date.UTC(2026,11,2+offset)).toISOString().slice(0,10);
const openActions = actionSchedule.flatMap((rows,horizon)=>rows.map(([title,module,offset],index)=>({
  id:'ACT-'+String(101+horizon*30+index), title, module, horizon, due:actionDate(offset),
  status:offset<0?'Overdue':index%3===0?'Planned':'In progress'
})));
const closureGroups = [
  ['Verify statutory maintenance evidence',0,8,2],['Verify corrective action evidence',1,7,2],
  ['Review supplier approval evidence',2,6,1],['Accept competence evidence',3,5,1],
  ['Verify workplace inspection close-out',5,5,1],['Accept internal audit action evidence',6,3,0],
  ['Verify controlled document updates',7,3,0]
];
let closedActionOffset = 0;
const closedActions = closureGroups.flatMap(([title,module,count,late])=>Array.from({length:count},(_,index)=>{
  const offset = closedActionOffset++;
  const completion = -1-offset*4;
  const isLate = index<late;
  return {id:'ACT-'+String(201+offset),title:title+' · sample '+(index+1),module,
    due:actionDate(completion+(isLate?-3:2)), closed:actionDate(completion),
    status:isLate?'Closed late':'Closed on time'};
}));
const overdueCount = openActions.filter(action=>action.status==='Overdue').length;
const onTimeCount = closedActions.filter(action=>action.status==='Closed on time').length;
const onTimeRate = Math.round(100*onTimeCount/closedActions.length);
