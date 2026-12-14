import art from "../aviation.module.css";
import Link from "next/link";
import { getAviationSuppliers } from "../supplier-actions";
import s from "../../../soa/management-board/board.module.css";
export const dynamic="force-dynamic";
export default async function AviationSupplierLive(){
 const snapshot=await getAviationSuppliers();
 const {suppliers,actions,findings,asOf,organization}=snapshot;
 const expired=suppliers.filter(x=>x.approval_expiry&&x.approval_expiry<asOf);
 const due=suppliers.filter(x=>x.next_review_date&&x.next_review_date<=asOf);
 const open=actions.filter(x=>["open","in_progress","awaiting_review"].includes(x.status));
 const metrics=[["Supplier portfolio",suppliers.length],["Recorded approval expiry passed",expired.length],["Review due or overdue",due.length],["Open QBR actions",open.length]];
 return <main className={s.boardPage+" "+art.hub} style={{padding:"20px 24px 60px"}}><header className={s.hero+" "+art.banner}><div><span>Aerospace pilot · Live shared supplier records</span><h1>Aviation Supplier Assurance</h1><p>{organization.name} · As of {asOf}</p></div><nav><Link href="/portal/aerospace/preview?workspace=9">Aerospace overview</Link><Link href="/portal/suppliers?view=board">Supplier management board</Link></nav></header><section className={s.insight}><h2>Shared portfolio oversight</h2><p>These figures reflect the existing authorised supplier portfolio, not a verified aviation-only population. Aviation applicability and approval scope have not yet been established.</p></section><div className={s.cards}>{metrics.map(([label,value])=><article key={label} className={s.card+" "+art.tile}><h3>{label}</h3><strong>{value}</strong></article>)}</div><section className={s.panel}><h2>Live supplier register</h2><p>Read-only view. Maintain supplier records in the existing Supplier Assurance module.</p><div className={s.queueScroll}><table style={{width:"100%",textAlign:"left"}}><thead><tr>{["Supplier","Approval status","Approval expiry","Next review","Recorded standards"].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{suppliers.map(x=><tr key={x.id}><td>{x.legal_name||x.trading_name||"Unnamed supplier"}</td><td>{x.approval_status||"Not recorded"}</td><td>{x.approval_expiry||"Not recorded"}</td><td>{x.next_review_date||"Not recorded"}</td><td>{Array.isArray(x.applicable_standards)?x.applicable_standards.join(", "):"Not recorded"}</td></tr>)}</tbody></table></div>{!suppliers.length&&<p>No suppliers in the authorised portfolio.</p>}<p><Link href="/portal/suppliers">Open authoritative supplier register</Link></p></section></main>
}
