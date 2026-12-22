"use client";
import Link from "next/link";
import {PortalAccountBar,useAccountSession} from "./AccountMenu";
import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { navigationForAccess, portalGroupActive, portalActiveChild, portalStandalone } from "../lib/portalNavigation";
function Sidebar({badge,path,search="",onNavigate,navigation}) {
  const [expanded,setExpanded]=useState(()=>Object.fromEntries(navigation.map((group)=>[group.id,Boolean(group.expanded||portalGroupActive(group,path,search))])));
  const currentLink=useRef(null);
  useEffect(()=>{setExpanded((old)=>({...old,...Object.fromEntries(navigation.filter((g)=>portalGroupActive(g,path,search)).map((g)=>[g.id,true]))}));},[path,search,navigation]);
  useEffect(()=>{const link=currentLink.current,scroller=link?.closest(".rpgPortalSidebar");if(!link||!scroller||link.closest("[hidden]"))return;const a=link.getBoundingClientRect(),b=scroller.getBoundingClientRect();if(a.top<b.top+70||a.bottom>b.bottom-20)scroller.scrollTop+=a.top-b.top-120;},[path,search,expanded]);
  return <><Link className="rpgPortalBrand" href="/portal" onClick={onNavigate}><b>RPG</b> Excellence</Link><small className="rpgPortalCaption">ASSURANCE WORKSPACE</small><nav className="rpgPortalNav" aria-label="Assurance workspace navigation">{navigation.map((group)=>{const active=portalGroupActive(group,path,search),child=portalActiveChild(group,path,search),open=expanded[group.id];return <div className="rpgPortalGroup" key={group.id}>{group.id==='platform-admin'&&<small className="rpgPortalCaption" style={{color:'#f1ce80',display:'block',marginTop:18}}>PLATFORM MANAGEMENT</small>}<div className={`rpgPortalGroupHeading ${active?"active":""}`}><Link className="rpgPortalMainLink" href={group.href} aria-current={active?"location":undefined} onClick={onNavigate}>{group.id==='platform-admin'?<svg width="18" height="20" viewBox="0 0 24 24" style={{flexShrink:0}} fill="none" stroke="#f7ce79" strokeWidth="2" aria-hidden="true"><path d="M12 2 3 6v6q0 6 9 10 9-4 9-10V6Z"/><path d="m8 12 3 3 5-6"/></svg>:<i aria-hidden="true"/>}<span>{group.label}{group.id==='tasks'&&badge}</span></Link>{group.children&&<button type="button" className="rpgPortalExpand" aria-expanded={Boolean(open)} aria-controls={`portal-group-${group.id}`} aria-label={`${open?"Collapse":"Expand"} ${group.label}`} onClick={()=>setExpanded((old)=>({...old,[group.id]:!old[group.id]}))}><span aria-hidden="true">{open?"−":"+"}</span></button>}</div>{group.children&&<div id={`portal-group-${group.id}`} className="rpgPortalSub" hidden={!open}>{group.children.map((entry)=><Link key={entry.href} href={entry.href} ref={child===entry.href&&active?currentLink:undefined} aria-current={child===entry.href&&active?"page":undefined} className={child===entry.href&&active?"current":""} onClick={onNavigate}>{entry.label}</Link>)}</div>}</div>;})}</nav><div className="rpgPortalSideFoot"><strong>RPG Excellence</strong><span>Connected assurance workspace</span><form action="/auth/signout" method="post"><button type="submit">Sign out</button></form></div></>;
}
function QuerySidebar(props){const search=useSearchParams();return <Sidebar {...props} search={search?.toString()||""}/>;}
export default function PortalWorkspace({children,access,currentUserId=null}) {
  const path=usePathname()||"/portal",[open,setOpen]=useState(false),toggle=useRef(null);
  const [count,setCount]=useState(null);
  useEffect(()=>{
    if(!currentUserId||portalStandalone(path)||access?.secondaryWorkspace){setCount(null);return;}
    const controller=new AbortController();
    let busy=false;
    async function refresh(){
      if(document.hidden||busy)return;
      busy=true;
      try{
        const response=await fetch('/portal/communication-inbox/count',{cache:'no-store',signal:controller.signal});
        const data=response.ok?await response.json():{};
        if(!controller.signal.aborted)setCount(Number.isInteger(data.count)?data.count:null);
      }catch{if(!controller.signal.aborted)setCount(null);}
      finally{busy=false;}
    }
    refresh();
    const timer=setInterval(refresh,60000);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('focus',refresh);
    window.addEventListener('rpg-alert-change',refresh);
    return ()=>{window.removeEventListener('rpg-alert-change',refresh);controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh)};
  },[currentUserId,path,access?.secondaryWorkspace]);
  const badge=count>0?<strong style={{marginLeft:5,background:'#be123c',color:'white',padding:'2px 6px',borderRadius:20,fontSize:12}}>{count}</strong>:null;
  const navigation=[...navigationForAccess(access)];
  if(access?.platformAdministrator)navigation.push({id:'platform-admin',label:'RPG Platform Administration Centre',href:'/portal/platform-admin',matches:['/portal/platform-admin']});
  if(access?.mfaPilot){
    const group=navigation.find(g=>g.id==="administration");
    const entry={label:"Security & Authentication",href:"/portal/security"};
    if(group){navigation[navigation.indexOf(group)]={...group,children:[...group.children,entry],matches:[...(group.matches||[]),entry.href]};}
    else navigation.push({id:"administration",label:"Administration",href:entry.href,matches:[entry.href],children:[entry]});
  }
  if(access?.aerospaceHub&&!access?.secondaryWorkspace){const index=navigation.findIndex(g=>g.id==="bcp");navigation.splice(index<0?navigation.length:index+1,0,{id:"aerospace-preview",label:"Aerospace, Aviation & Defence",href:"/portal/aerospace/preview",children:[{"label":"Accountable Manager Dashboard","href":"/portal/aerospace/preview?workspace=-1"},{"label":"Regulatory Compliance Intelligence","href":"/portal/aerospace/preview?workspace=0"},{"label":"Aviation Safety Management","href":"/portal/aerospace/preview?workspace=1"},{"label":"Independent Compliance Monitoring","href":"/portal/aerospace/preview?workspace=2"},{"label":"Exposition Management Studio","href":"/portal/aerospace/preview?workspace=3"},{"label":"Approvals & Capability","href":"/portal/aerospace/preview?workspace=4"},{"label":"Aviation Occurrence Reporting","href":"/portal/aerospace/preview?workspace=5"},{"label":"Product & Airworthiness Assurance","href":"/portal/aerospace/preview?workspace=6"},{"label":"People & Authorisations","href":"/portal/aerospace/preview?workspace=7"},{"label":"Aviation Management of Change","href":"/portal/aerospace/preview?workspace=8"},{"label":"Aviation Supplier Assurance","href":"/portal/aerospace/preview?workspace=9"},{"label":"Regulatory Findings & CAPA","href":"/portal/aerospace/preview?workspace=10"},{"label":"Safety & Management Review","href":"/portal/aerospace/preview?workspace=11"}].filter((item,i)=>access.aviationProfile?.level==="owner"||i===0||i===12||(["assessments,evidence","health,incidents","audits","evidence","evidence","incidents","assets,evidence","people","health","suppliers","audits"][i-1]||"").split(",").some(g=>access.aviationProfile?.groups?.includes(g)))});}
  const session=useAccountSession(),standalone=portalStandalone(path);
  const verifiedMismatch=!standalone&&Boolean(currentUserId)&&((session.status==='signed_in'&&session.identity.id!==currentUserId)||(Boolean(currentUserId)&&session.status==='signed_out'));
  const pendingMismatch=!standalone&&Boolean(currentUserId)&&session.status==='loading'&&session.pendingUserId&&session.pendingUserId!==currentUserId;
  useEffect(()=>{
    if(verifiedMismatch)window.location.replace(session.status==='signed_out'?'/portal/login':'/portal');
  },[verifiedMismatch,session.status]);
  const roleLabel=access?.platformAdministrator?'Platform administrator':access?.companyAdministrator?'Company administrator':'';
  useEffect(()=>setOpen(false),[path]);
  if(standalone)return <>{children}</>;
  if(verifiedMismatch||pendingMismatch)return <div className="rpgAccountChange" role="status" style={{padding:30,color:"#12385f",background:"#eef5fc"}}><h2>Updating your account</h2><p>Your browser account changed. Reloading the platform for the current account.</p><a href="/portal">Reload platform</a></div>;
  const close=()=>{setOpen(false);toggle.current?.focus();};
  return <div className="rpgPortalShell"><a href="#rpg-portal-content" className="rpgPortalSkip">Skip to workspace</a><header className="rpgPortalMobile"><Link href="/portal"><b>RPG</b> Excellence</Link><button ref={toggle} type="button" aria-controls="rpg-portal-sidebar" aria-expanded={open} onClick={()=>setOpen((v)=>!v)}>{open?"Close navigation":"Menu"}<span aria-hidden="true">{open?" ×":" ☰"}</span></button></header><aside id="rpg-portal-sidebar" className={`rpgPortalSidebar ${open?"mobileOpen":""}`} onKeyDown={(e)=>{if(e.key==="Escape"){e.preventDefault();close();}}}><Suspense fallback={<Sidebar badge={badge} path={path} navigation={navigation} onNavigate={()=>setOpen(false)}/>}><QuerySidebar badge={badge} path={path} navigation={navigation} onNavigate={()=>setOpen(false)}/></Suspense></aside><div id="rpg-portal-content" tabIndex={-1} className="rpgPortalContent"><PortalAccountBar roleLabel={roleLabel}>{access?.workspaceSwitcher&&<Link href="/portal/workspaces" prefetch={false} style={{fontWeight:700,marginLeft:12}}>Switch workspace{access.activeCompany ? ` · ${access.activeCompany}` : ""}</Link>}{access?.mfaPilot&&<Link href="/portal/security" style={{fontWeight:700,marginLeft:12}}>My security</Link>}{currentUserId&&!access?.secondaryWorkspace&&<Link href="/portal/tasks#alerts" prefetch={false} title="My Tasks & Approvals · Alerts" aria-label={'My Tasks & Approvals · Alerts'+(count===null?'':', '+count+' awaiting acknowledgement')} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',marginLeft:'auto',marginRight:8,minWidth:40,minHeight:40,color:'#10365b',background:'#edf5fa',borderRadius:12,textDecoration:'none'}}><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21a3 3 0 0 0 4 0"/></svg>{badge}</Link>}</PortalAccountBar>{children}</div></div>;
}
