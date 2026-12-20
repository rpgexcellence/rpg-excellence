'use client';
import {FRAMEWORK_GROUPS,frameworkFor,frameworkSources,sourceCoverage,sourceStatus,levelLabel} from "../../../../lib/aviation-global-frameworks.mjs";
import c from "./setup.module.css";
export default function FrameworkCoverage({authorities,setAuthorities,byAuthority,setByAuthority,health,enabled,onChange}){
 function choose(key,checked){
  onChange();setAuthorities(old=>checked?[...new Set([...old,key])]:old.filter(v=>v!==key));
  setByAuthority(old=>{const next={...old};if(checked)next[key]=old[key]||[];else delete next[key];return next});
 }
 function chooseGroup(group,checked){onChange();setAuthorities(old=>checked?[...new Set([...old,...group.items.map(f=>f.key)])]:old.filter(k=>!group.items.some(f=>f.key===k)));setByAuthority(old=>{const next={...old};for(const f of group.items){if(checked)next[f.key]=old[f.key]||[];else delete next[f.key]}return next})}
 function level(key,value){onChange();setByAuthority(old=>({...old,[key]:old[key]?.includes(value)?old[key].filter(v=>v!==value):[...(old[key]||[]),value]}))}
 const status=(sources)=>!enabled&&sources.length?"Scanner disabled / manual follow-up":sourceStatus(sources,health);
 return <>
 <h3>Global regulatory &amp; standards coverage <span>{authorities.length} selected</span></h3>
 <p>Choose each framework and its publication types; these are screening preferences, not approval scope or legal applicability. Automatic coverage is limited to the listed public indexes. Select manual coverage for anything not indexed or licensed.</p>
 {FRAMEWORK_GROUPS.map((group,i)=><details className={c.frameworkGroup} key={group.name} open={i===0||group.items.some(f=>authorities.includes(f.key))||undefined}>
  <summary><b>{group.name}</b><span>{group.items.filter(f=>authorities.includes(f.key)).length}/{group.items.length} selected</span></summary>
  <div className={c.groupActions}><button type="button" onClick={()=>chooseGroup(group,!group.items.every(f=>authorities.includes(f.key)))}>{group.items.every(f=>authorities.includes(f.key))?"Clear group":"Select group"}</button></div>
  <div className={c.frameworkList}>{group.items.map(f=>{
   const checked=authorities.includes(f.key),sources=frameworkSources(f.key),levels=byAuthority[f.key]||[];
   return <div key={f.key} className={c.frameworkCard} data-selected={checked}>
    <label className={c.frameworkTick}><input type="checkbox" form="regulatory-routing" name="authorities" value={f.key} checked={checked} onChange={ev=>choose(f.key,ev.target.checked)}/><b>{f.label}</b><small data-status={status(sources)}>{status(sources)}</small></label>
    <div className={c.frameworkDetail}>{f.note} {f.url&&<a href={f.url} target="_blank" rel="noreferrer">Official source ↗</a>}</div>
    {checked&&<div className={c.frameworkLevels}><div><strong>Coverage level</strong> <button type="button" onClick={()=>{onChange();setByAuthority(old=>({...old,[f.key]:levels.length===f.levels.length?[]:[...f.levels]}))}}>{levels.length===f.levels.length?"Clear levels":"Select all levels"}</button></div>
     <div className={c.roles}>{f.levels.map(v=>{const linked=sources.filter(s=>sourceCoverage(s,v));return <label key={v}><input type="checkbox" checked={levels.includes(v)} onChange={()=>level(f.key,v)}/><span>{levelLabel(v)}<small className={c.coverageNote}>{status(linked)}{linked.length?" · indexed portion only":""}</small></span></label>})}</div>
     {!levels.length&&<p className={c.cadenceWarning}>Tick at least one coverage level.</p>}
    </div>}
   </div>
  })}</div>
 </details>)}
 <input type="hidden" form="regulatory-routing" name="coverage_json" value={JSON.stringify(byAuthority)}/>
 </>;
}
