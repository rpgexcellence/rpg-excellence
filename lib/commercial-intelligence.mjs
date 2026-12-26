export const AGENTS = Object.freeze([
  {id:'director',name:'Marketing Director',focus:'Daily commercial priorities and coordination',workspace:'strategy'},
  {id:'market',name:'Market Intelligence Analyst',focus:'Evidence-led market and competitor assessment',workspace:'market'},
  {id:'seo',name:'SEO & GEO Specialist',focus:'Search visibility and discovery opportunities',workspace:'seo'},
  {id:'content',name:'Content Creator',focus:'B2B articles, newsletters and creative briefs',workspace:'content'},
  {id:'campaign',name:'Campaign Manager',focus:'Channel planning and draft review',workspace:'campaigns'},
  {id:'acquisition',name:'Customer Acquisition Specialist',focus:'Prospect qualification and next steps',workspace:'leads'},
  {id:'performance',name:'Commercial Performance Analyst',focus:'Website traffic, registration, memberships, pipeline and revenue evidence',workspace:'revenue'},
  {id:'assurance',name:'Marketing Compliance Reviewer',focus:'Claims, consent, brand and release checks',workspace:'governance'},
]);
export const WORKSPACES = Object.freeze([
  ['strategy','AI Marketing Director','Priorities, daily workflow and actions','director'],
  ['market','Market Intelligence','Competitor register and research briefs','market'],
  ['seo','SEO & AI Discovery','Search evidence and optimisation plan','seo'],
  ['campaigns','Campaign Studio','Campaign preparation and approval queue','campaign'],
  ['leads','Lead Generation','Private prospect register and qualification','acquisition'],
  ['content','Content Studio','Article, newsletter and creative briefs','content'],
  ['membership','Platform & Membership','Registration, entitlements, trial and renewal intelligence','performance'],
  ['products','Products & Services','Training, assessments, consultancy and partnership opportunities','acquisition'],
  ['publications','Publication Intelligence','Publication discovery and store evidence','seo'],
  ['revenue','Revenue Intelligence','Portfolio-wide billing, checkout and pipeline evidence','performance'],
  ['journey','Customer Journey','Website acquisition, registration, checkout and conversion evidence','performance'],
  ['governance','Marketing Governance','Review, permissions and operating controls','assurance'],
]);
export const TARGETS = Object.freeze(['Full RPG commercial portfolio','RPG compliance platform','Platform memberships and subscriptions','Aerospace, Aviation & Defence Assurance Hub','Assessments and standalone SoA','Consultancy','Professional training','Scenario training','Publications','Certification partnership']);
export const CHANNELS = Object.freeze(['LinkedIn','Website','Newsletter','Outlook draft','Other']);
export const STATE_VERSION=1;
export function initialStudioState(){
  return {version:STATE_VERSION,paused:false,scheduleEnabled:false,lastDailyDay:null,enabled:AGENTS.map(a=>a.id),focus:TARGETS[0],region:'United Kingdom',audience:'Engineering and assurance organisations',channel:'LinkedIn',dailyLimitPence:0,monthlyLimitPence:0,items:[],runs:[],events:[]};
}
export function studioError(message,status=400){return Object.assign(new Error(message),{status});}
function clean(value,max,field){
  if(typeof value!=='string'||value.trim().length<1||value.trim().length>max)throw studioError('Invalid '+field+'.');
  return value.trim();
}
export function londonDay(now=new Date()){
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
export function summarizeProspects(records){
  if(!Array.isArray(records))return {state:'unavailable'};
  const active=records.filter(p=>['Qualified','Contacted','Meeting','Proposal'].includes(p.stage));
  return {state:'available',companies:records.length,qualified:records.filter(p=>p.stage==='Qualified').length,
    openOpportunities:active.length,recordedPipelineGBP:active.reduce((n,p)=>n+Math.max(0,Number.isFinite(Number(p.value))?Number(p.value):0),0)};
}
export function buildAgentRequest(agentId,settings){
  const agent=AGENTS.find(a=>a.id===agentId);
  if(!agent)throw studioError('Unknown specialist.');
  // Common provider contract; no API call, customer records, credentials or implicit tool permissions.
  return {agentId,task:agent.focus,context:{focus:settings.focus,region:settings.region,audience:settings.audience,channel:settings.channel},
    constraints:['No invented facts, sources, results or contacts.','Separate evidence from recommendations.','Draft only; no external publication or contact.','Use no personal data or confidential customer records.']};
}
const OUTPUTS={
 director: ['Draft a three-action commercial plan for the selected service.','Review evidence availability, prioritise the highest relevance channel, and assign a human reviewer.'],
 market: ['Prepare a competitor and opportunity research brief.','Collect public source URLs, access dates and comparable offers; no competitor findings are claimed.'],
 seo: ['Prepare a search visibility review.','Validate search queries and landing-page evidence before recommending changes; do not invent volumes or rankings.'],
 content: ['Prepare a B2B content brief.','Draft a professional article outline covering a buyer problem, RPG value proposition, supporting evidence and a call to action.'],
 campaign: ['Prepare a channel-specific campaign brief.','Create draft copy, select a landing page, add proposed campaign tracking and require human approval before publishing.'],
 acquisition: ['Prepare a prospect qualification plan.','Use the existing prospect register, verify business relevance and contact restrictions; no new leads are claimed or contacted.'],
 performance: ['Prepare a commercial performance review.','Review registration, current membership entitlement, training and assessment records, website traffic, paid checkout and billing evidence; distinguish pipeline from receipts and report missing integrations.'],
 assurance: ['Prepare a marketing assurance checklist.','Verify claims, rights, confidentiality, brand consistency and consent requirements before any external release.'],
};
export function simulateAgent(request){
  const output=OUTPUTS[request.agentId];
  if(!output)throw studioError('Unknown specialist.');
  return {title:output[0],body:output[1]+' Focus: '+request.context.focus+'. Audience: '+request.context.audience+'. Region: '+request.context.region+'. Channel: '+request.context.channel+'.',mode:'simulation',evidence:'Template exercise — not an AI or research result.'};
}
export function validateNoLive(mode){
  if(mode!=='simulation')throw studioError('Live AI is disabled pending acceptance and separate financial authorisation.',403);
}
export function applyStudioAction(state,input,{id,now=new Date()}={}){
  if(!input||typeof input!=='object'||Array.isArray(input))throw studioError('Invalid request.');
  if(!id)throw studioError('Missing internal request identifier.',500);
  const timestamp=now.toISOString(), next=structuredClone(state), addEvent=(label)=>{next.events=[{id,timestamp,label},...next.events].slice(0,100);};
  if(input.action==='settings'){
    if(typeof input.paused!=='boolean'||typeof input.scheduleEnabled!=='boolean'||!Array.isArray(input.enabled)||new Set(input.enabled).size!==input.enabled.length||input.enabled.some(a=>!AGENTS.some(x=>x.id===a)))throw studioError('Invalid operating controls.');
    if(!TARGETS.includes(input.focus)||!CHANNELS.includes(input.channel))throw studioError('Select a valid focus and channel.');
    if(input.dailyLimitPence!==0||input.monthlyLimitPence!==0)throw studioError('AI budget is locked at zero in simulation.',403);
    Object.assign(next,{paused:input.paused,scheduleEnabled:input.scheduleEnabled,enabled:input.enabled,focus:input.focus,region:clean(input.region,100,'region'),audience:clean(input.audience,250,'audience'),channel:input.channel});
    addEvent(input.paused?'Simulation paused':'Operating controls saved');return next;
  }
  if(input.action==='pause'){
    next.paused=true;addEvent('Emergency stop: new simulation runs paused');return next;
  }
  if(input.action==='run'){
    validateNoLive(input.mode);
    if(next.paused)throw studioError('Operations paused. Resume in the operating controls.',409);
    let selected;
    if(input.agentId==='daily')selected=AGENTS.filter(a=>next.enabled.includes(a.id));
    else {const a=AGENTS.find(a=>a.id===input.agentId);if(!a||!next.enabled.includes(a.id))throw studioError('Specialist disabled or unavailable.',409);selected=[a];}
    if(!selected.length)throw studioError('Enable at least one specialist.',409);
    if(next.items.length+selected.length>200)throw studioError('Archive reviewed items before creating more drafts.',409);
    const day=londonDay(now);
    if(input.agentId==='daily'&&next.lastDailyDay===day)throw studioError('The daily simulation has already run today.',409);
    if(input.agentId==='daily')next.lastDailyDay=day;
    const chosen=WORKSPACES.find(w=>w[0]===input.workspace);
    if(input.workspace&&(!chosen||selected.length!==1||chosen[3]!==selected[0].id||input.agentId==='daily'))throw studioError('Workspace does not match the specialist.');
    const items=selected.map(a=>({id:id+':'+a.id,runId:id,agent:a.id,workspace:chosen?.[0]||a.workspace,createdAt:timestamp,status:'draft',...simulateAgent(buildAgentRequest(a.id,next))}));
    next.items=[...items,...next.items];next.runs=[{id,day,timestamp,agentId:input.agentId,mode:'simulation',drafts:items.length,costPence:0},...next.runs].slice(0,100);
    addEvent('Simulation completed: '+items.length+' draft(s)');return next;
  }
  if(input.action==='create'){
    if(next.paused)throw studioError('Operations are paused.',409);
    if(next.items.length>=200)throw studioError('Archive reviewed items before adding more.',409);
    const workspace=WORKSPACES.find(w=>w[0]===input.workspace);
    if(!workspace)throw studioError('Choose a workspace.');
    next.items=[{id,agent:null,workspace:workspace[0],createdAt:timestamp,status:'draft',mode:'manual',evidence:'User-authored draft; evidence must be verified before release.',title:clean(input.title,160,'title'),body:clean(input.body,5000,'draft')},...next.items];
    addEvent('Manual draft created');return next;
  }
  if(input.action==='review'){
    const item=next.items.find(i=>i.id===input.itemId);
    if(!item||item.status!=='draft')throw studioError('Draft no longer available for review.',409);
    if(!['reviewed','rejected'].includes(input.decision))throw studioError('Choose a review decision.');
    item.status=input.decision;item.reviewedAt=timestamp;item.reviewNote=clean(input.note,500,'review note');
    addEvent('Draft '+input.decision+'; no publication');return next;
  }
  if(input.action==='archive'){
    const item=next.items.find(i=>i.id===input.itemId);
    if(!item||item.status==='draft')throw studioError('Review or reject the draft before archiving.',409);
    next.items=next.items.filter(i=>i.id!==input.itemId);addEvent('Reviewed item removed from active queue: '+item.title);return next;
  }
  throw studioError('Unsupported action.');
}
