import Image from "next/image";
import Link from "next/link";

export default function RpgSignInFrame({ verification = false, supplier = false, title, introduction, children }) {
  const visualTitle = supplier ? <>Supplier assurance.<br />Connected and controlled.</> : <>Business assurance.<br />Connected and controlled.</>;
  const visualDescription = supplier
    ? "Complete your assessment, share supporting evidence and submit it for review."
    : "Bring audits, risk, corrective action and business continuity into one evidence-led workspace.";
  return <main className={"loginPage" + (supplier ? " supplierSignInPage" : "")}>
    <style>{styles}</style>
    <section className="loginVisual" aria-label="RPG Intelligence business continuity command centre">
      <Image src="/bcp/bcp-learning-command-centre.png" alt="Business continuity leaders using the RPG Intelligence command centre" fill priority sizes="(max-width: 900px) 100vw, 55vw"/>
      <div className="visualShade"/><div className="visualBrand"><b>RPG</b> Excellence</div>
      <div className="visualCopy"><span>RPG INTELLIGENCE</span><h1>{visualTitle}</h1><p>{visualDescription}</p>{!supplier && <div className="benefits"><b>✓ Guided ISO workflows</b><b>✓ Controlled evidence</b><b>✓ Management-ready reporting</b></div>}</div>
    </section>
    <section className="loginAccess" aria-labelledby="sign-in-heading"><div className="accessCard">
      {verification ? <Link className="mfaBrand" href="/"><Image src="/rpg-excellence-logo.png" width={258} height={86} alt="RPG Excellence"/></Link> : <Link className="homeLink" href="/">← RPG Excellence</Link>}
      <div className="eyebrow">{verification ? "SECURE CUSTOMER ACCESS · STEP 2 OF 2" : supplier ? "SECURE SUPPLIER ACCESS" : "SECURE CUSTOMER ACCESS"}</div>
      <h2 id="sign-in-heading">{title}</h2>
      {introduction && <p className="intro">{introduction}</p>}
      {children}
    </div></section>
  </main>;
}

const styles=`*{box-sizing:border-box}.loginPage{min-height:100vh;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(430px,.85fr);background:#f4f7fb;color:#081b35;font-family:Arial,sans-serif}.loginVisual{position:relative;min-height:100vh;overflow:hidden;background:#061a35}.loginVisual>img{object-fit:cover}.visualShade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,19,40,.15),rgba(4,19,40,.15) 42%,rgba(4,19,40,.92))}.visualBrand{position:absolute;top:38px;left:44px;padding:11px 15px;border:1px solid rgba(255,255,255,.24);border-radius:9px;background:rgba(4,26,54,.64);backdrop-filter:blur(10px);color:#fff;font-size:19px}.visualBrand b{font-weight:950}.visualCopy{position:absolute;left:clamp(34px,5vw,78px);right:clamp(34px,6vw,90px);bottom:54px;color:#fff}.visualCopy>span{color:#63e7dc;font-size:12px;font-weight:900;letter-spacing:.18em}.visualCopy h1{max-width:700px;margin:13px 0 14px;font-size:clamp(35px,4vw,62px);line-height:1.02;letter-spacing:-.035em}.visualCopy p{max-width:680px;margin:0;color:#d8e5f1;font-size:17px;line-height:1.55}.benefits{display:flex;flex-wrap:wrap;gap:10px;margin-top:23px}.benefits b{padding:9px 12px;border:1px solid rgba(255,255,255,.22);border-radius:999px;background:rgba(7,32,61,.65);font-size:11px}.loginAccess{display:grid;place-items:center;padding:42px;background:radial-gradient(circle at 85% 8%,#e2edff 0,transparent 30%),#f7f9fc}.accessCard{width:min(100%,475px);padding:10px}.homeLink{display:inline-block;margin-bottom:43px;color:#365474;text-decoration:none;font-size:13px;font-weight:800}.eyebrow{color:#315fe6;font-size:11px;font-weight:950;letter-spacing:.14em}.accessCard h2{margin:10px 0 8px;font-size:39px;letter-spacing:-.035em}.intro{margin:0 0 28px;color:#61758a;line-height:1.5}.loginMessage{margin-bottom:16px;padding:12px 14px;border:1px solid #efb4ad;border-radius:9px;background:#fff0ee;color:#9e281e;font-size:13px}.loginForm{display:grid;gap:16px}.loginForm>label{display:grid;gap:7px;font-size:12px;font-weight:850}.loginForm input:not([type=checkbox]){width:100%;padding:14px 15px;border:1px solid #bdccda;border-radius:9px;background:#fff;color:#0c294a;font:inherit;outline:none}.loginForm input:focus{border-color:#315fe6;box-shadow:0 0 0 3px rgba(49,95,230,.12)}.formOptions{display:flex;justify-content:space-between;gap:12px;align-items:center;font-size:11px}.formOptions a,.legal a{color:#245bd3}.remember{display:flex;gap:7px;align-items:center;color:#60758a}.forgotButton{padding:0;border:0;background:transparent;color:#245bd3;font:inherit;font-weight:850;cursor:pointer}.forgotButton:hover{text-decoration:underline}.primaryButton,.createButton,.socialButton{width:100%;min-height:49px;border-radius:9px;font-size:14px;font-weight:900;cursor:pointer}.primaryButton{border:1px solid #315fe6;background:#315fe6;color:#fff;box-shadow:0 9px 24px rgba(49,95,230,.22)}.primaryButton:hover{background:#214ecb}.createButton{border:1px solid #bdccda;background:#fff;color:#173b60}.createButton:hover{border-color:#315fe6;color:#315fe6}.divider{display:flex;align-items:center;gap:13px;margin:24px 0;color:#7b8da0;font-size:10px;text-transform:uppercase;letter-spacing:.09em}.divider:before,.divider:after{content:"";height:1px;flex:1;background:#d8e1ea}.socialLogin{display:grid;grid-template-columns:1fr 1fr;gap:10px}.socialButton{display:flex;justify-content:center;align-items:center;gap:9px;border:1px solid #bdccda;background:#fff;color:#102b49}.socialButton:hover{border-color:#315fe6;background:#f7f9ff}.appleButton{grid-column:1/-1;border-color:#111;background:#111;color:#fff}.appleButton:hover{background:#292929}.socialButton svg{width:20px;height:20px;fill:currentColor}.googleMark{font-size:18px;color:#4285f4}.microsoftMark{width:16px;height:16px;display:grid;grid-template-columns:1fr 1fr;gap:2px}.microsoftMark i:nth-child(1){background:#f25022}.microsoftMark i:nth-child(2){background:#7fba00}.microsoftMark i:nth-child(3){background:#00a4ef}.microsoftMark i:nth-child(4){background:#ffb900}.legal{margin:22px 0 14px;color:#8191a1;font-size:10px;line-height:1.5;text-align:center}.trust{display:flex;justify-content:center;gap:18px;padding-top:14px;border-top:1px solid #dfe6ed;color:#60758a;font-size:10px}@media(max-width:900px){.loginPage{grid-template-columns:1fr}.loginVisual{min-height:330px}.visualCopy{bottom:30px}.visualCopy h1{font-size:38px}.visualCopy p,.benefits{display:none}.loginAccess{padding:38px 22px}.homeLink{margin-bottom:28px}}@media(max-width:520px){.loginVisual{min-height:235px}.visualBrand{top:20px;left:20px}.visualCopy{left:20px;right:20px;bottom:22px}.visualCopy h1{font-size:29px}.loginAccess{padding:30px 20px}.accessCard h2{font-size:34px}.socialLogin{grid-template-columns:1fr}.appleButton{grid-column:auto}.trust{flex-wrap:wrap}}
.supplierSignInPage .homeLink{display:table;margin-bottom:30px}
.supplierSignInPage .primaryButton:disabled{opacity:.65;cursor:wait}
.supplierSignInPage .supplierSignInNotice{margin:16px 0;padding:12px 14px;border:1px solid #b6dcd1;border-radius:9px;background:#edfaf5;color:#156450;font-size:13px;line-height:1.5}
.supplierSignInPage .supplierCodeEntry{margin-top:20px;padding-top:16px;border-top:1px solid #d8e1ea}
.supplierSignInPage .supplierCodeEntry summary{width:fit-content;cursor:pointer;color:#245bd3;font-size:13px;font-weight:800}
.supplierSignInPage .supplierCodeEntry .loginForm{margin-top:16px}
.supplierSignInPage .loginMessage{margin-top:14px;line-height:1.5}
.mfaBrand{display:block;width:fit-content;margin:0 0 26px -10px}
.mfaBrand img,.mfaStep img{display:block;max-width:100%;height:auto}
.loginAccess:has(.mfaBrand){grid-template-columns:minmax(0,1fr)}
.mfaStep{font-size:14px;line-height:1.55;color:#425770;overflow-wrap:anywhere}
.mfaAccount{padding:12px 15px;background:#eaf1fb;border-radius:9px;margin-bottom:20px;color:#122f51}
.mfaStep select{width:100%;min-width:0;padding:12px;border:1px solid #bdccda;border-radius:9px;background:white;color:#10294b;font-size:16px}
.mfaStep .loginForm input:not([type=checkbox]){font-size:21px;letter-spacing:.32em;text-align:center;font-variant-numeric:tabular-nums}
.mfaStep .loginForm{grid-template-columns:minmax(0,1fr)}
.mfaStep button:disabled{opacity:.7;cursor:wait}
.mfaStep a,.mfaStep summary{color:#234abb;cursor:pointer;font-size:13px;font-weight:700}
.mfaStep a{display:block;margin-top:18px;text-align:center}
.mfaStep details{margin:22px 0;padding-top:18px;border-top:1px solid #d5dfec}
.mfaStep [role=status]:not(:empty){padding:12px;background:#fff3da;color:#763e04;margin:16px 0;border-radius:8px}
@media(max-width:900px){.loginPage:has(.mfaBrand) .loginVisual{display:none}.loginPage:has(.mfaBrand) .loginAccess{align-items:start}}
`;
