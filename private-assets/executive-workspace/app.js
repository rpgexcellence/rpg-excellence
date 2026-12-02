const content = document.getElementById('content');
const { embedded, canEdit: editMode, initialView = 'overview' } = document.body.dataset;
const isEmbedded = embedded === 'true';
const canEdit = !isEmbedded || editMode === 'true';
const dialog = document.getElementById('detail');
const notice = document.getElementById('notice');
const dive = { kind:'horizon', filter:'All', module:'All modules' };
const periods = {3:'Last 3 months',6:'Last 6 months',12:'Last 12 months'};
const state = { period:6, focus:'All', risk:'All', compliance:'All disciplines', hidden:[], snapshots:[], decisions:[] };
const saved = isEmbedded ? {} : localStorageSafe();
state.snapshots = saved.snapshots || [];
state.decisions = saved.decisions || [];
let active = 'overview';
let embeddedView = initialView;
let toastTimer;

function localStorageSafe() {
  try { return JSON.parse(localStorage.getItem('rpg-command-centre-v1') || '{}'); }
  catch { return {}; }
}
function storeReview() {
  if (isEmbedded) return false;
  try {
    localStorage.setItem('rpg-command-centre-v1', JSON.stringify({snapshots:state.snapshots,decisions:state.decisions}));
    return true;
  } catch { return false; }
}
function safe(value) {
  return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function formatDate(value) {
  return new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value));
}
function flash(message) {
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {notice.hidden = true;}, 4400);
}
const pill = (text, tone='blue') => `<span class="pill ${tone}">${safe(text)}</span>`;
const source = (ref, title=ref) => `<button class="text-button" type="button" data-open="source" data-id="${safe(ref)}">${safe(title)}</button>`;
const link = (view, label) => `<a class="text-link" href="#${view}">${label}</a>`;
const titleRow = (title, sub, action='') => `<header class="card-head"><div><h2>${title}</h2><p>${sub}</p></div>${action}</header>`;
const index = Math.round(disciplines.reduce((sum, item) => sum + item[1],0) / disciplines.length);
const slice = series => series.slice(-state.period);
const movement = series => {const values=slice(series); return values.at(-1)-values[0];};
const delta = value => `${value >= 0 ? '+' : '−'}${Math.abs(value)} pp`;

function heading() {
  return `<div class="page-head"><div><h1>${views[active][0]}</h1><p>${views[active][1]}</p></div><div class="page-tools"><label>Reporting period<select id="period">${Object.entries(periods).map(([n,label])=>`<option value="${n}" ${+n===state.period?'selected':''}>${label}</option>`).join('')}</select></label><a class="button primary" href="#review">Review pack</a></div></div>`;
}
function render() {
  const requested = isEmbedded ? embeddedView : location.hash.slice(1);
  active = Object.hasOwn(views,requested) ? requested : 'overview';
  document.getElementById('crumb').textContent = views[active][0];
  document.querySelectorAll('#navigation a').forEach(a => {
    if (a.hash === '#' + active) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  const renderers = {overview, compliance, performance, risk:riskView, focus:focusView, roadmap, review};
  content.innerHTML = heading() + renderers[active]();
  const canvas = document.getElementById('trend');
  if (canvas) drawTrend(canvas);
}
function metricRow() {
  const data = [
    ['Assurance Index',index+'%','+4 pp vs previous review','compliance','teal','◈'],
    ['Open findings','24','6 fewer than previous review','performance','blue','≡'],
    ['Active risks','18','5 above appetite','risk','red','◇'],
    ['Open actions','37','7 overdue','roadmap','purple','⚑'],
    ['CAPA effectiveness','75%','85% objective','performance','teal','✓']
  ];
  return `<div class="metrics">${data.map(([name,value,caption,view,tone,icon])=>`<a class="metric card" href="#${view}"><span class="metric-icon ${tone}" aria-hidden="true">${icon}</span><span><strong>${name}</strong><b>${value}</b><small>${caption}</small></span></a>`).join('')}</div>`;
}
function hero() {
  return `<section class="hero"><div><p>INTEGRATED COMPLIANCE &amp; PERFORMANCE</p><h2>Improvement required</h2><span>Supplier assurance, competence and asset management need attention.</span></div><div class="hero-stat"><small>ASSURANCE INDEX</small><strong>${index}%</strong><b>+4 pp <span>vs previous review</span></b></div></section>
    <div class="escalation"><span class="alert-icon" aria-hidden="true">!</span><div><strong>Mandatory escalation · Overdue statutory inspection</strong><span>Scheduled work remains open. Management intervention is required now.</span></div>${link('focus','Review escalation')}</div>`;
}
function overview() {
  return hero() + metricRow() + `<div class="overview-grid"><div class="analytics">
    <div class="analytics-top">${assuranceCard(true)}${riskCard(true)}${actionsCard()}</div>
    ${trendCard(true)}
    <div class="analytics-row">${themesCard()}${closureCard()}</div>
    ${roadmapPreview()}
  </div><aside class="focus-column">${focusCard(true)}${decisionSupport()}</aside></div>`;
}
function assuranceCard(compact) {
  const bars = disciplines.map(row=>{
    const [name,value, ,ref] = row;
    return `<li><div>${source(ref,name)}<strong>${value}%</strong></div><div class="track"><span class="${value<70?'low':value<80?'watch':'good'}" style="width:${value}%"></span></div></li>`;
  }).join('');
  return `<section class="card panel">${titleRow('Assurance by area','Illustrative index scores')}${compact?'':'<p class="method-inline">Composite assurance indicator. Mandatory exceptions are tracked separately.</p>'}<ul class="bars">${bars}</ul>${compact?link('compliance','View supporting evidence'):''}</section>`;
}
function riskCard(compact) {
  return `<section class="card panel">${titleRow('Residual risk exposure','Likelihood × impact')}
    <div class="matrix-axis">Likelihood</div><div class="matrix">
    ${riskMatrix.map(([count,level,l,i])=>`<button type="button" data-risk-level="${level}" class="heat ${level.toLowerCase()}" title="${level} · likelihood ${l}, impact ${i}" aria-label="${count} ${level.toLowerCase()} risks, likelihood ${l}, impact ${i}">${count}</button>`).join('')}</div>
    <div class="matrix-impact">Impact</div><div class="risk-count"><strong>5 above appetite</strong><span>1 critical · 4 high</span></div>${compact?link('risk','View risk register'):''}</section>`;
}
function actionsCard() {
  return `<section class="card panel">${titleRow('Actions by horizon',openActions.length+' open actions')}
    <button type="button" class="donut horizon drill-donut" data-open="horizon-dive" data-id="All" aria-label="Explore actions by horizon"><span class="donut-centre"><strong>${openActions.length}</strong><small>Open actions</small></span></button>
    <ul class="horizon-key">${forecast.map((h,i)=>`<li><button type="button" data-open="horizon-dive" data-id="${i}"><span class="key k${i}"></span>${h.name}<b>${h.actions}</b></button></li>`).join('')}</ul>
    <button class="text-button drill-link" type="button" data-open="horizon-dive" data-id="All">Explore action breakdown</button>
    ${link('roadmap','View improvement roadmap')}</section>`;
}
function trendCard(compact) {
  const displayed = trend.dates.slice(-state.period);
  return `<section class="card panel trend-panel">${titleRow('Integrated assurance performance',`${periods[state.period]} · illustrative monthly trend`,compact?link('performance','View trends'):'')}
    <div class="legend" aria-label="Trend series">${trend.series.map(([name,color],i)=>`<button type="button" data-series="${i}" aria-pressed="${!state.hidden.includes(i)}"><span style="--series:${color}"></span>${name}</button>`).join('')}</div>
    <canvas id="trend" role="img" aria-label="Assurance index, CAPA effectiveness and on-time action closure from ${displayed[0]} to ${displayed.at(-1)}. Use View trend data for exact figures."></canvas>
    <button type="button" class="text-button" data-open="trend">View trend data</button>
  </section>`;
}
function themesCard() {
  const themes = [['Process control',8],['Competence & training',6],['Document control',4],['Supplier control',3],['Management oversight',2]];
  return `<section class="card panel">${titleRow('Top nonconformity themes','Categorised sample findings')}<ul class="theme-list">${themes.map(([name,n])=>`<li><span>${name}</span><span class="track"><i style="width:${n*12.5}%"></i></span><b>${n}</b></li>`).join('')}</ul></section>`;
}
function closureCard() {
  return `<section class="card panel">${titleRow('Action closure performance','Current review position')}
    <div class="closure"><button type="button" class="donut closure-donut drill-donut" style="--rate:${onTimeRate}%" data-open="closure-dive" data-id="All closures" aria-label="Explore action closure performance"><span class="donut-centre"><strong>${onTimeRate}%</strong><small>On time</small></span></button>
    <dl><div><dt><button class="text-button" type="button" data-open="closure-dive" data-id="Open">Open actions</button></dt><dd>${openActions.length}</dd></div>
    <div><dt><button class="text-button" type="button" data-open="closure-dive" data-id="All closures">Closed this period</button></dt><dd>${closedActions.length}</dd></div>
    <div><dt><button class="text-button" type="button" data-open="closure-dive" data-id="Overdue">Overdue</button></dt><dd class="red-text">${overdueCount}</dd></div></dl></div>
    <button type="button" class="text-button drill-link" data-open="closure-dive" data-id="All closures">Explore closure breakdown</button></section>`;
}
function roadmapPreview() {
  return `<section class="card panel">${titleRow('Key initiatives and roadmap','Prioritised improvement work',link('roadmap','View all initiatives'))}<div class="roadmap-mini">${forecast.map((h,i)=>`<div><div><span class="key k${i}"></span><strong>${h.name}</strong><small>${h.days}</small></div><button type="button" class="text-button" data-open="initiative" data-id="${i}-0">${h.list[0][0]}</button><span>${h.list.length} initiatives</span></div>`).join('')}</div></section>`;
}
function segmented(kind, options, selected) {
  return `<div class="segmented" aria-label="${kind} filters">${options.map(option=>`<button type="button" data-filter="${kind}" data-value="${option}" aria-pressed="${selected===option}">${option}</button>`).join('')}</div>`;
}
function focusCard(compact) {
  const visible = priorities.filter(p => state.focus==='All' || p.category===state.focus.toLowerCase()).sort((a,b) => Number(Boolean(b.mandatory)) - Number(Boolean(a.mandatory)) || b.score - a.score);
  return `<section class="card panel focus-panel">${titleRow('Management Focus Engine','Priorities requiring management support',pill('Engine simulation','teal'))}
    <div class="focus-filters">${segmented('focus',['All','Urgent','Strategic'],state.focus)}<button class="text-button" data-open="scoring" type="button">Scoring method</button></div>
    <div class="${compact?'priority-list':'priority-list expanded'}">${visible.map(item=>`<article class="priority ${item.mandatory?'mandatory':''}">
      <span class="score" aria-label="Priority score ${item.score} out of 100"><strong>${item.score}</strong><small>/100</small></span>
      <div><div class="priority-meta">${safe(item.source)} · ${item.horizon}</div><h3><button class="text-button" type="button" data-open="priority" data-id="${item.id}">${item.title}</button></h3>
      ${item.mandatory?pill('Mandatory escalation','red'):''}<p>${item.reason}</p>
      <div class="support"><strong>Management support</strong><span>${item.support}</span></div></div>
    </article>`).join('')}</div>
    ${compact?link('focus','Open Management Focus'):''}</section>`;
}
function decisionSupport() {
  const decisions = decisionTypes.map(([name, detail], i) => canEdit
    ? `<button type="button" data-open="decision" data-id="${i}"><strong>${name}</strong><small>${detail}</small></button>`
    : `<li><strong>${name}</strong><small>${detail}</small></li>`).join('');
  return `<section class="card panel">${titleRow('Management decisions required','Intervention and resource allocation')}${canEdit
    ? `<div class="decision-links">${decisions}</div>`
    : `<ul class="simple-list">${decisions}</ul>`}${link('review','Open Management Review')}</section>`;
}
function compliance() {
  const list = state.compliance==='All disciplines' ? disciplines : disciplines.filter(d=>d[1]<80);
  return `<div class="section-notice"><strong>Assurance Index ${index}% · Improvement required</strong><p>Scores indicate the strength and coverage of supporting evidence in this example. Critical risk, statutory failure and missing mandatory evidence stay visible independently.</p></div>
  <div class="two-col"><section class="card panel">${titleRow('Evidence by discipline','Explore the underlying source records')}
  ${segmented('compliance',['All disciplines','Below 80%'],state.compliance)}<div class="scroll-table"><table><thead><tr><th>Discipline</th><th>Index</th><th>Source evidence</th></tr></thead><tbody>${list.map(([name,value,module,ref,evidence])=>`<tr><th scope="row">${name}</th><td>${pill(value+'%',value<70?'red':value<80?'amber':'teal')}</td><td>${source(ref,ref)} <small>${module} · ${evidence}</small></td></tr>`).join('')}</tbody></table></div></section>
  <aside>${assuranceCard(false)}<section class="card panel standards-card">${titleRow('Standards in scope','Illustrative review coverage')}<div class="chips">${standards.map(s=>pill(s)).join('')}</div></section></aside></div>`;
}
function performance() {
  return `<div class="objective-grid">${trend.series.map(([name, ,series,target])=>`<section class="card panel objective"><h2>${name}</h2><strong>${series.at(-1)}%</strong><span>${delta(movement(series))} across selected period</span><small>Objective ${target}% · ${target-series.at(-1)} pp below target</small></section>`).join('')}</div>
    ${trendCard(false)}<div class="equal-grid">${themesCard()}${closureCard()}</div><section class="card panel">${titleRow('Effectiveness of previous decisions','Evidence for the next review')}${previousTable()}</section>`;
}
function riskView() {
  const listed = risks.filter(row=>state.risk==='All'||(state.risk==='Above appetite'?row[4]==='Above appetite':row[3]===state.risk));
  return `<div class="two-col"><section class="card panel">${titleRow('Enterprise risk register','Selected records illustrating the consolidated position')}
    ${segmented('risk',['All','Above appetite','Critical','High','Medium','Low'],state.risk)}
    <div class="scroll-table"><table><thead><tr><th>Risk</th><th>Residual exposure</th><th>Owner</th></tr></thead><tbody>${listed.map(([id,title,module,level,appetite,owner,ref])=>`<tr><th scope="row">${source(id,title)}<small>${id} · ${module}</small></th><td>${pill(level,level==='Critical'||level==='High'?'red':level==='Medium'?'amber':'teal')}<small>${appetite}</small></td><td>${owner}<small>${source(ref)}</small></td></tr>`).join('')}</tbody></table></div></section>
    <aside>${riskCard(false)}<div class="section-notice"><strong>Escalation overrides</strong><p>Critical residual risk, statutory failure and serious safety incidents require escalation independently of the score.</p></div></aside></div>`;
}
function focusView() {
  return `<div class="escalation"><span class="alert-icon" aria-hidden="true">!</span><div><strong>Mandatory escalation remains open</strong><span>Statutory inspection evidence is outstanding.</span></div>${source('AST-004','Open source record')}</div><div class="two-col">${focusCard(false)}<aside>${decisionSupport()}<section class="card panel standards-card">${titleRow('Routing operational work','Illustrative ownership rule')}<p class="body-copy">Routine actions stay with their operational owner. Systemic issues or issues needing funding, cross-functional authority or formal escalation reach management.</p>${source('AST-004','View escalated source record')}</section></aside></div>`;
}
function roadmap() {
  return `<div class="roadmap-grid">${forecast.map((h,i)=>`<section class="card panel road-column road-${i}"><div class="road-header"><h2>${h.name}</h2><span>${h.days}</span><div><strong>${h.list.length}</strong> priority initiatives</div></div>
    <ul>${h.list.map(([title,owner,date,,,ref], j)=>`<li><button class="text-button" type="button" data-open="initiative" data-id="${i}-${j}">${title}</button><small>${owner} · ${formatDate(date)}</small><span>${source(ref)}</span></li>`).join('')}</ul></section>`).join('')}</div>
  <section class="card panel">${titleRow('Strategic improvement timeline','Indicative delivery windows for three priority initiatives')}
    <div class="scroll-table"><table class="timeline"><thead><tr><th>Priority initiative</th><th>Dec</th><th>Jan</th><th>Feb</th><th>Mar</th><th>Apr–Jun</th></tr></thead><tbody><tr><th scope="row">Overdue statutory work</th><td><span>Short</span></td><td></td><td></td><td></td><td></td></tr><tr><th scope="row">Supplier assurance uplift</th><td></td><td colspan="2"><span>Medium</span></td><td></td><td></td></tr><tr><th scope="row">Business resilience</th><td></td><td></td><td></td><td colspan="2"><span>Long</span></td></tr></tbody></table></div>
  </section>`;
}
function previousTable() {
  return `<div class="scroll-table"><table><thead><tr><th>Previous decision</th><th>Owner</th><th>Effectiveness</th></tr></thead><tbody>${previousDecisions.map(([ref,name,owner,result,evidence],i)=>`<tr><th scope="row">${source(ref,name)}<small>${ref}</small></th><td>${owner}</td><td>${pill(result,i===0?'teal':i===1?'amber':'blue')}<small>${evidence}</small></td></tr>`).join('')}</tbody></table></div>`;
}
function review() {
  return `<div class="review-banner"><div><h2>Management Review Mode</h2><p>${canEdit ? 'Capture a dated copy of the evidence presented, including any gaps and the decisions recorded so far.' : 'Explore the evidence and previous management decisions.'}</p></div>${canEdit ? '<button type="button" data-open="capture" class="button primary">Capture review snapshot</button>' : ''}</div>
    <div class="chips review-scope">${standards.map(s=>pill(s)).join('')}</div>
    <div class="two-col review-grid"><div><section class="card panel">${titleRow('Review input pack','12 inputs with traceable evidence')}${inputTable(reviewInputs)}</section>
    <section class="card panel">${titleRow('Previous decisions and effectiveness','Follow up earlier commitments')}${previousTable()}</section></div>
    <aside>${decisionSupport()}
    <section class="card panel">${titleRow('Decision action register','Draft outputs for the next review')}
      ${state.decisions.length?`<ul class="simple-list">${state.decisions.map(d=>`<li><button type="button" class="text-button" data-open="decision-record" data-id="${d.id}">${safe(d.title)}</button><small>${safe(d.owner)} · ${formatDate(d.due)} · ${d.id}</small></li>`).join('')}</ul>`:'<p class="body-copy">No draft actions recorded in this preview.</p>'}
    </section>
    <section class="card panel">${titleRow('Review snapshots','Saved evidence as presented')}
      ${state.snapshots.length?`<ul class="simple-list">${state.snapshots.map(s=>`<li><button type="button" class="text-button" data-open="snapshot" data-id="${s.id}">${safe(s.title)}</button><small>${s.id} · ${formatDate(s.date)}</small></li>`).join('')}</ul>`:'<p class="body-copy">No snapshots captured in this preview.</p>'}
    </section></aside></div>`;
}
function inputTable(rows) {
  return `<div class="scroll-table"><table><thead><tr><th>Review input</th><th>Integrated source</th><th>Evidence status</th></tr></thead><tbody>${rows.map(([name,fr,ref,status])=>`<tr><th scope="row">${name}</th><td>${fr}<small>${source(ref)}</small></td><td>${pill(status,status==='Ready'?'teal':status==='Evidence outstanding'?'red':'amber')}</td></tr>`).join('')}</tbody></table></div>`;
}
function table(headers, rows) {
  return `<div class="scroll-table"><table><thead><tr>${headers.map(h=>`<th scope="col">${safe(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((cell,i)=>i===0?`<th scope="row">${safe(cell)}</th>`:`<td>${safe(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function definitions(pairs) {
  return `<dl class="detail-list">${pairs.map(([key,value])=>`<div><dt>${safe(key)}</dt><dd>${safe(value)}</dd></div>`).join('')}</dl>`;
}
function drawTrend(canvas) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width*scale);
  canvas.height = Math.round(height*scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale,scale);
  const labels = trend.dates.slice(-state.period);
  const left=42, right=width-14, top=11, bottom=height-27;
  const x = i=>left+(right-left)*i/(labels.length-1);
  const y = v=>bottom-(bottom-top)*v/100;
  ctx.font='11px system-ui';
  ctx.textBaseline='middle';
  for (const tick of [0,25,50,75,100]) {
    ctx.beginPath();ctx.strokeStyle='#dce7ee';ctx.lineWidth=1;ctx.moveTo(left,y(tick));ctx.lineTo(right,y(tick));ctx.stroke();
    ctx.fillStyle='#506477';ctx.textAlign='right';ctx.fillText(tick+'%',left-7,y(tick));
  }
  labels.forEach((label,i)=>{
    if (width<420 && labels.length>6 && i%2===1 && i!==labels.length-1) return;
    ctx.fillStyle='#506477';ctx.textAlign='center';ctx.fillText(label,x(i),bottom+15);
  });
  trend.series.forEach(([,color,values],i)=>{
    if (state.hidden.includes(i)) return;
    const data=slice(values);
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=2.3;
    data.forEach((value,j)=>{if(j===0)ctx.moveTo(x(j),y(value));else ctx.lineTo(x(j),y(value));});
    ctx.stroke();
    data.forEach((value,j)=>{ctx.beginPath();ctx.arc(x(j),y(value),3.25,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='#fff';ctx.stroke();});
  });
}
function show(title, body, subtitle='') {
  const heading=document.getElementById('dialog-title');
  const sub=document.getElementById('dialog-subtitle');
  heading.textContent=title;
  sub.textContent=subtitle;
  sub.hidden=!subtitle;
  document.getElementById('dialog-body').innerHTML=body;
  if (!dialog.open) dialog.showModal();
}
function showDive() {
  const horizon = dive.kind==='horizon';
  const filters = horizon ? ['All','0','1','2'] : ['All closures','Closed on time','Closed late','Open','Overdue'];
  const label = value=>horizon?(value==='All'?'All horizons':forecast[Number(value)].name):value;
  const isOpen = horizon || ['Open','Overdue'].includes(dive.filter);
  const base = isOpen ? openActions : closedActions;
  const candidates = base.filter(action=>{
    if(horizon) return dive.filter==='All'||action.horizon===Number(dive.filter);
    return ['All closures','Open'].includes(dive.filter)||action.status===dive.filter;
  });
  const matching = candidates.filter(action=>dive.module==='All modules'||actionModules[action.module][0]===dive.module);
  const picker = `<label class="dive-picker">Source module<select id="dive-module">${['All modules',...actionModules.map(([name])=>name)].map(name=>`<option ${name===dive.module?'selected':''}>${safe(name)}</option>`).join('')}</select></label>`;
  const filterButtons = `<div class="segmented" aria-label="Action filters">${filters.map(value=>`<button type="button" data-dive-filter="${value}" aria-pressed="${value===dive.filter}">${label(value)}</button>`).join('')}</div>`;
  const details = `<div class="dive-filter-row">${filterButtons}${picker}</div><h3 class="dive-records-title">Action records <span>${matching.length} shown</span></h3>${actionRows(matching,isOpen)}`;
  show(horizon?'Actions by horizon':'Action closure performance',
    (horizon?horizonGraph():closureGraph())+details,'Illustrative action records · Review position on 2 Dec 2026');
}
function horizonGraph() {
  return `<section class="dive-panel" aria-label="Open action breakdown by horizon">
    <div class="dive-chart-head"><h3>Open actions by due window</h3><span>${openActions.length} open · ${overdueCount} overdue</span></div>
    <div class="dive-legend"><span><i class="tone-overdue"></i>Overdue</span><span><i class="tone-current"></i>In progress</span><span><i class="tone-planned"></i>Planned</span></div>
    <div class="dive-bars">${forecast.map((h,i)=>{
      const group=openActions.filter(action=>action.horizon===i);
      const counts=['Overdue','In progress','Planned'].map(status=>group.filter(action=>action.status===status).length);
      const descriptions=counts.map((count,index)=>count+' '+['overdue','in progress','planned'][index]).join(', ');
      return `<button class="dive-bar" type="button" data-dive-filter="${i}" aria-pressed="${String(i)===dive.filter}" aria-label="${h.name}, ${descriptions}"><span>${h.name}<small>${h.days}</small></span><span class="dive-meter" aria-hidden="true">${counts.map((count,index)=>`<i class="tone-${['overdue','current','planned'][index]}" style="width:${count/15*100}%"></i>`).join('')}</span><b>${group.length}</b></button>`;
    }).join('')}</div><p class="dive-note">Past-due records stay in the short-term window for escalation.</p></section>`;
}
function closureGraph() {
  const [, , readings, target]=trend.series[2];
  const values=slice(readings);
  const labels=trend.dates.slice(-state.period);
  const moduleRows=actionModules.map(([name],i)=>{
    const records=closedActions.filter(action=>action.module===i);
    const onTime=records.filter(action=>action.status==='Closed on time').length;
    return {name,total:records.length,onTime};
  }).filter(row=>row.total>0);
  return `<div class="dive-kpis"><div><span>On-time closure</span><strong>${onTimeRate}%</strong><small>${onTimeCount} of ${closedActions.length} closed on time</small></div><div><span>Target</span><strong>${target}%</strong><small>${target-onTimeRate} percentage points below target</small></div><div><span>Open and overdue</span><strong>${overdueCount}</strong><small>Of ${openActions.length} currently open</small></div></div>
    <div class="dive-graphs"><section class="dive-panel"><div class="dive-chart-head"><h3>On-time closure trend</h3><span>${periods[state.period]}</span></div>
    <div class="trend-columns" style="--months:${values.length};--target:${target}%"><span class="target-line" aria-hidden="true"></span>${values.map((value,i)=>`<div class="trend-col" role="img" aria-label="${labels[i]}: ${value}%"><span style="--height:${value}%"><b>${value}%</b></span><small>${labels[i]}</small></div>`).join('')}</div>
    <p class="dive-note">Dashed line marks the ${target}% target. Prior readings are illustrative.</p></section>
    <section class="dive-panel"><div class="dive-chart-head"><h3>Closure by source module</h3><span>On time / closed</span></div><div class="dive-bars">${moduleRows.map(({name,total,onTime})=>`<button type="button" class="dive-bar module-bar" data-dive-module="${safe(name)}" aria-pressed="${dive.module===name}" aria-label="${name}, ${onTime} of ${total} closed on time"><span>${name}</span><span class="dive-meter" aria-hidden="true"><i class="tone-current" style="width:${onTime/total*100}%"></i><i class="tone-overdue" style="width:${(total-onTime)/total*100}%"></i></span><b>${onTime}/${total}</b></button>`).join('')}</div></section></div>`;
}
function actionRows(rows,isOpen) {
  if(!rows.length) return '<p class="dive-note">No illustrative action records match these filters.</p>';
  return `<div class="scroll-table"><table class="dive-table"><thead><tr><th scope="col">Action</th><th scope="col">Owner</th><th scope="col">Due</th>${isOpen?'':'<th scope="col">Closed</th>'}<th scope="col">Status</th></tr></thead>
    <tbody>${rows.map(action=>{
      const [module,owner]=actionModules[action.module];
      return `<tr><th scope="row"><button type="button" class="text-button" data-open="action-record" data-id="${action.id}">${safe(action.title)}</button><small>${action.id} · ${safe(module)}</small></th><td>${safe(owner)}</td><td>${formatDate(action.due)}</td>${isOpen?'':`<td>${formatDate(action.closed)}</td>`}<td>${pill(action.status,['Overdue','Closed late'].includes(action.status)?'red':action.status==='Closed on time'?'teal':'blue')}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}
function showDetails(type,id) {
  if (!canEdit && (type === 'decision' || type === 'capture')) return;
  dialog.classList.toggle('deep-dialog', ['horizon-dive','closure-dive','action-record','return-dive'].includes(type));
  if(type==='horizon-dive'||type==='closure-dive'){
    dive.kind=type==='horizon-dive'?'horizon':'closure';
    dive.filter=id;
    dive.module='All modules';
    showDive();
  } else if(type==='return-dive'){
    showDive();
  } else if(type==='action-record'){
    const item=[...openActions,...closedActions].find(action=>action.id===id);
    const [module,owner,ref]=actionModules[item.module];
    show(item.title,
      definitions([['Action',item.id],['Source module',module],['Owner',owner],['Due date',formatDate(item.due)],['Status',item.status],...(item.closed?[['Closed',formatDate(item.closed)]]:[]),['Source reference',ref]])+
      `<div class="modal-actions"><button type="button" class="button secondary" data-open="return-dive">Back to breakdown</button>${source(ref,'Inspect source '+ref)}</div>`,'Illustrative action record');
  } else if(type==='sources'){
    show('Module sources',table(['Source module','Example inputs'],modules),'Proposed integrations · illustrative data');
  } else if(type==='scoring'){
    show('Management Focus scoring',table(['Dynamic factor','Proposed weighting'],[...factors.map(([name,weight])=>[name,weight+'%']),['Total','100%']])+'<p class="body-copy">Each factor has an illustrative input from 0 to 100. The sum of the weighted contributions produces the priority score. Mandatory escalation overrides ranking for critical risk, statutory failure and serious safety incidents.</p>','Scores require validation before live use');
  } else if(type==='priority'){
    const item=priorities.find(p=>p.id===id);
    show(item.title,`<p>${item.reason}</p>${item.mandatory?pill('Mandatory escalation · override applied','red'):''}
      ${definitions([['Priority score',item.score+'/100'],['Recommended intervention',item.support],['Accountable lead',item.owner],['Decision category',item.decision]])}
      ${table(['Scoring factor','Weight','Input','Contribution'],factors.map(([name,weight],i)=>[name,weight+'%',item.values[i],(item.values[i]*weight/100).toFixed(1)]))}
      <div class="modal-actions">${source(item.reference,'Open source record '+item.reference)}${canEdit ? `<button type="button" class="button primary" data-open="decision" data-id="${decisionTypes.findIndex(d=>d[0]===item.decision)}" data-priority="${item.id}">Record draft decision</button>` : ''}</div>`,item.source+' · '+item.horizon);
  } else if(type==='initiative'){
    const [h,i]=id.split('-').map(Number);
    const [name,owner,due,resources,benefit,ref,effectiveness]=forecast[h].list[i];
    show(name,definitions([['Accountable owner',owner],['Target date',formatDate(due)],['Required resources',resources],['Expected business benefit',benefit],['Effectiveness criteria',effectiveness]])+`<div class="modal-actions">${source(ref,'Open linked source '+ref)}</div>`,forecast[h].name+' · '+forecast[h].days);
  } else if(type==='trend'){
    const dates=trend.dates.slice(-state.period);
    show('Integrated assurance trend data',table(['Month',...trend.series.map(s=>s[0])],dates.map((month,i)=>[month,...trend.series.map(s=>slice(s[2])[i]+'%')])),'Illustrative monthly readings');
  } else if(type==='source'){
    const discipline=disciplines.find(d=>d[3]===id);
    const risk=risks.find(r=>r[0]===id);
    const priority=priorities.find(p=>p.reference===id||p.id===id);
    const input=reviewInputs.find(i=>i[2]===id);
    const previous=previousDecisions.find(d=>d[0]===id);
    const initiative=forecast.flatMap(h=>h.list).find(i=>i[5]===id);
    let fields;
    if(risk) fields=[['Record',risk[1]],['Source module',risk[2]],['Residual rating',risk[3]],['Against appetite',risk[4]],['Accountable owner',risk[5]],['Linked reference',risk[6]]];
    else if(previous) fields=[['Decision',previous[1]],['Accountable owner',previous[2]],['Effectiveness',previous[3]],['Evidence retained',previous[4]]];
    else fields=[['Record',priority?.title||discipline?.[0]||input?.[0]||initiative?.[0]||id],['Source',priority?.source||discipline?.[2]||input?.[1]||'Improvement roadmap'],['Evidence',discipline?.[4]||priority?.reason||initiative?.[6]||'Evidence reference retained for management review.']];
    show(id,definitions(fields),'Illustrative record reference');
  } else if(type==='decision'){
    const [name,description]=decisionTypes[+id];
    const priority=priorities.find(p=>p.id===dialog.dataset.priority);
    show(name,`<p>${description}</p><form id="decision-form" class="field-form" data-kind="${safe(name)}">
       <label>Decision or action<input name="title" maxlength="140" required value="${safe(priority?.title||'')}"></label>
       <div class="field-columns"><label>Accountable owner<input name="owner" maxlength="90" required value="${safe(priority?.owner||'')}"></label><label>Target date<input type="date" name="due" required></label></div>
       <label>Management support or resources<textarea name="resources" maxlength="600" required>${safe(priority?.support||'')}</textarea></label>
       <label>Effectiveness criteria<textarea name="effectiveness" maxlength="600" required></textarea></label>
       <label>Source record<input name="ref" maxlength="45" value="${safe(priority?.reference||'')}"></label>
       <p class="body-copy">The sample draft appears in the next review until this preview is reloaded.</p>
       <button type="submit" class="button primary">Save draft action</button></form>`,'Proposed management decision');
  } else if(type==='decision-record'){
    const d=state.decisions.find(item=>item.id===id);
    show(d.title,definitions([['Reference',d.id],['Decision category',d.kind],['Owner',d.owner],['Target date',formatDate(d.due)],['Resources',d.resources],['Effectiveness criteria',d.effectiveness],['Source record',d.ref||'None entered'],['Status','Draft for next management review']]),'Illustrative review output');
  } else if(type==='capture'){
    show('Capture a review snapshot',`<form id="snapshot-form" class="field-form"><label>Review title<input maxlength="120" name="title" value="Integrated management review" required></label><p class="body-copy">The capture retains the selected reporting period, the evidence pack and draft outputs as presented. Later draft actions do not change this snapshot.</p><button type="submit" class="button primary">Save snapshot</button></form>`,'Illustrative review · available until reload');
  } else if(type==='snapshot'){
    const s=state.snapshots.find(item=>item.id===id);
    show(s.title,definitions([['Snapshot reference',s.id],['Captured',formatDate(s.date)],['Reporting period',s.period],['Assurance Index',s.index+'%'],['Standards in scope',s.standards.join(', ')]])+
    '<h3>Retained evidence pack</h3>'+table(['Input','Integrated source','Reference','Evidence status'],s.rows)+
    (s.readings?'<h3>Retained performance readings</h3>'+table(['Month','Assurance Index','CAPA effectiveness','On-time action closure'],s.readings):'')+
    '<h3>Retained decision outputs</h3>'+(s.outputs.length?table(['Reference','Action','Owner','Target date','Effectiveness criteria'],s.outputs.map(d=>[d.id,d.title,d.owner,formatDate(d.due),d.effectiveness])):'<p>No draft outputs were included when this snapshot was captured.</p>'),
    'Read-only copy · illustrative records');
  }
}
function saveOutput(event) {
  const form=event.target;
  if(!['snapshot-form','decision-form'].includes(form.id))return;
  event.preventDefault();
  if (!canEdit) return;
  const fields=Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,value.trim()]));
  const snapshot=form.id==='snapshot-form';
  const required=snapshot?['title']:['title','owner','due','resources','effectiveness'];
  if(required.some(field=>!fields[field])){flash('Enter values in all required fields.');return;}
  const list=snapshot?state.snapshots:state.decisions;
  const id=(snapshot?'MR-S':'MR-A')+'-'+String(list.length+1).padStart(3,'0');
  if(snapshot){
    list.push({id,title:fields.title,date:new Date().toISOString(),period:periods[state.period],index,standards:[...standards],rows:structuredClone(reviewInputs),outputs:structuredClone(state.decisions),readings:trend.dates.slice(-state.period).map((month,i)=>[month,...trend.series.map(series=>slice(series[2])[i]+'%')])});
  } else {
    list.push({id,...fields,kind:form.dataset.kind});
  }
  const persisted=storeReview();
  dialog.close();
  render();
  flash((snapshot?'Review snapshot captured.':'Draft action added to the next review.')+(persisted?'':' Saved for this session only.'));
}
function openEmbeddedView(view) {
  embeddedView = view;
  render();
  content.focus({preventScroll:true});
  window.scrollTo(0,0);
  window.parent.postMessage({kind:'rpg-executive-view',view:active},'*');
}
document.addEventListener('click',event=>{
  const hashLink = isEmbedded && event.target.closest('a[href^="#"]');
  if (hashLink) {
    event.preventDefault();
    const requested = hashLink.getAttribute('href').slice(1);
    if (Object.hasOwn(views, requested)) openEmbeddedView(requested);
    else if (requested === 'content') content.focus();
    return;
  }
  const control=event.target.closest('button');
  if(!control)return;
  if(control.dataset.open){
    dialog.dataset.priority=control.dataset.priority||'';
    showDetails(control.dataset.open,control.dataset.id);
  } else if(control.dataset.diveFilter){
    dive.filter=control.dataset.diveFilter;
    dive.module='All modules';
    showDive();
    [...dialog.querySelectorAll('[data-dive-filter]')].find(b=>b.dataset.diveFilter===dive.filter)?.focus();
  } else if(control.dataset.diveModule){
    dive.module=control.dataset.diveModule;
    showDive();
    const picker=document.getElementById('dive-module');
    picker.focus();
  } else if(control.dataset.filter){
    state[control.dataset.filter]=control.dataset.value;
    render();
    [...content.querySelectorAll('[data-filter]')].find(b=>b.dataset.filter===control.dataset.filter&&b.dataset.value===control.dataset.value)?.focus();
  } else if(control.dataset.riskLevel){
    state.risk=control.dataset.riskLevel;
    if(active==='risk')render();else if(isEmbedded)openEmbeddedView('risk');else location.hash='risk';
  } else if(control.dataset.series!==undefined){
    const i=Number(control.dataset.series);
    state.hidden=state.hidden.includes(i)?state.hidden.filter(n=>n!==i):[...state.hidden,i];
    control.setAttribute('aria-pressed',!state.hidden.includes(i));
    drawTrend(document.getElementById('trend'));
  }
});
content.addEventListener('change',event=>{
  if(event.target.id!=='period')return;
  state.period=Number(event.target.value);
  render();
  document.getElementById('period').focus();
});
dialog.addEventListener('submit',saveOutput);
dialog.addEventListener('change',event=>{
  if(event.target.id!=='dive-module')return;
  dive.module=event.target.value;
  showDive();
  document.getElementById('dive-module').focus();
});
const sidebar=document.getElementById('sidebar');
const menu=document.getElementById('menu-toggle');
menu.addEventListener('click',()=>{
  const open=sidebar.classList.toggle('open');
  menu.setAttribute('aria-expanded',open);
});
function closeNavigation() {
  sidebar.classList.remove('open');
  menu.setAttribute('aria-expanded','false');
}
sidebar.querySelector('nav').addEventListener('click', event => {
  if (!event.target.closest('a') || !sidebar.classList.contains('open')) return;
  closeNavigation();
  menu.focus();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && !dialog.open && sidebar.classList.contains('open')){
    closeNavigation();
    menu.focus();
  }
});
window.addEventListener('hashchange',()=>{
  closeNavigation();
  render();
  content.focus({preventScroll:true});
  window.scrollTo(0,0);
});
window.addEventListener('resize',()=>{
  const chart=document.getElementById('trend');
  if(chart)drawTrend(chart);
});
render();

if (isEmbedded && initialView === 'sources') showDetails('sources');
