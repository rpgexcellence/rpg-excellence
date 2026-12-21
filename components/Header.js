import WebsiteTopicMenu from "./WebsiteTopicMenu";
import { HOW_IT_WORKS_GROUPS } from "../lib/howItWorks";
import AccountMenu from "./AccountMenu";
import { HeaderBasket } from "./PublicationBasket";
import Link from "next/link";
import ISO9001ReleaseBar from "./ISO9001ReleaseBar";
const AUDITOR_TRAINING = "/internal-audit-training";
const ISO_AT_A_GLANCE = [
  ["ISO/IEC 17025:2017", "Testing and calibration laboratories", "iso-17025", "LAB"],
  ["AS9100D", "Aviation, space and defense quality", "as9100", "AS"],
  ["ISO 9001:2015", "Quality management — Amendment 1:2024", "iso-9001-2015", "Q15"],
  ["ISO 9001:2026", "Quality management — 2026 edition", "iso-9001", "Q"],
  ["ISO 14001", "Environmental management", "iso-14001", "E"],
  ["ISO 45001", "Occupational health & safety", "iso-45001", "S"],
  ["ISO 22301", "Business continuity", "iso-22301", "B"],
  ["ISO 27001", "Information security", "iso-27001", "IS"],
  ["ISO 19011:2026", "Management system auditing guidance", "iso-19011", "AUD"],
];
export default function Header({ locale, nav, variant = "default", hideAccountIdentity = false }) {
  const resources = [{ title: "Resources", links: [["Insights", "/insights"], ["Publications", "/publications"], ["Newsletter", "/insights#newsletter"], ["Training", "/pricing#learning"]] }];
  const company = [{ title: "About RPG", links: [["Our story & approach", "/about"], ["Industries", "/industries"], ["Consultancy", "/consultancy"], ["Partners", "/partners"]] }];
  return (
    <>
      <header className={"header " + (variant === "home" ? "homeHeader" : "")}>
        <style>
          {'\n          .isoAtGlance{position:relative;margin:0}\n          .isoAtGlance>summary{display:flex;align-items:center;gap:6px;list-style:none;cursor:pointer;color:inherit;font:inherit;font-weight:800;white-space:nowrap}\n          .isoAtGlance>summary::-webkit-details-marker{display:none}\n          .isoAtGlance>summary:after{content:"⌄";font-size:12px;transition:transform .18s ease}\n          .isoAtGlance[open]>summary:after{transform:rotate(180deg)}\n          .isoAtGlanceMenu{position:absolute;top:calc(100% + 18px);left:50%;width:370px;padding:10px;border:1px solid #d7e2ed;border-radius:14px;background:#fff;color:#0a2342;box-shadow:0 22px 55px rgba(4,31,64,.22);opacity:0;visibility:hidden;transform:translate(-50%,-7px);transition:opacity .16s ease,transform .16s ease,visibility .16s;z-index:80}\n          .isoAtGlance:hover .isoAtGlanceMenu,.isoAtGlance:focus-within .isoAtGlanceMenu,.isoAtGlance[open] .isoAtGlanceMenu{opacity:1;visibility:visible;transform:translate(-50%,0)}\n          .isoAtGlanceMenu:before{content:"";position:absolute;left:0;right:0;top:-20px;height:20px}\n          .isoAtGlanceTitle{display:block;padding:7px 9px 9px;color:#607a95;font-size:10px;font-weight:950;letter-spacing:.14em}\n          .isoAtGlanceMenu>a{display:grid!important;grid-template-columns:38px 1fr 18px;gap:10px;align-items:center;padding:10px!important;border-radius:9px;color:#12385f!important;opacity:1!important}\n          .isoAtGlanceMenu>a:hover,.isoAtGlanceMenu>a:focus{background:#edf4ff;color:#174fbc!important;outline:none}\n          .isoAtGlanceMenu>a>i{display:grid;place-items:center;width:36px;height:36px;border-radius:9px;background:#e7efff;color:#245ee8;font-style:normal;font-size:11px;font-weight:950}\n          .isoAtGlanceMenu>a span{display:grid;gap:2px}\n          .isoAtGlanceMenu>a strong{font-size:13px}\n          .isoAtGlanceMenu>a small{color:#6b8298;font-size:10px;font-weight:600}\n          .isoAtGlanceMenu>a>b{color:#245ee8;font-size:15px}\n          .mobileNav{display:none;position:relative;margin-left:auto}\n          .mobileNav>summary{display:grid;width:44px;height:44px;place-items:center;border:1px solid ' +
            (variant === "home" ? "#6783a5" : "#d2dce7") +
            ";border-radius:11px;background:" +
            (variant === "home" ? "#ffffff12" : "#fff") +
            ';color:inherit;list-style:none;cursor:pointer}\n          .mobileNav>summary::-webkit-details-marker{display:none}\n          .mobileNavIcon,.mobileNavIcon:before,.mobileNavIcon:after{display:block;width:20px;height:2px;border-radius:3px;background:currentColor;content:""}\n          .mobileNavIcon{position:relative}\n          .mobileNavIcon:before{position:absolute;top:-6px}\n          .mobileNavIcon:after{position:absolute;top:6px}\n          .mobileNav[open] .mobileNavIcon{background:transparent}\n          .mobileNav[open] .mobileNavIcon:before{top:0;transform:rotate(45deg)}\n          .mobileNav[open] .mobileNavIcon:after{top:0;transform:rotate(-45deg)}\n          .mobileNavPanel{position:fixed;z-index:200;top:72px;left:12px;right:12px;max-height:calc(100vh - 88px);overflow:auto;padding:12px;border:1px solid #d6e1ec;border-radius:16px;background:#fff;color:#0a2342;box-shadow:0 24px 65px #03152d40}\n          .mobileNavPanel>a,.mobileIso>summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:12px 13px;border-radius:10px;color:#12385f;font-size:14px;font-weight:850;cursor:pointer;list-style:none}\n          .mobileNavPanel>a:after,.mobileIso>summary:after{content:"→";color:#1761e8}\n          .mobileNavPanel>a:hover,.mobileNavPanel>a:focus,.mobileIso>summary:hover{background:#edf4ff;outline:0}\n          .mobileIso>summary::-webkit-details-marker{display:none}\n          .mobileIsoLinks{display:grid;gap:3px;padding:4px 7px 9px 17px;border-left:2px solid #dbe7f4;margin-left:13px}\n          .mobileIsoLinks>a{padding:9px 10px;border-radius:8px;color:#365570;font-size:13px;font-weight:750}\n          .mobileIsoLinks>a:hover{background:#f1f6fc}\n          .mobileNavActions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:9px;padding-top:12px;border-top:1px solid #e2e9f0}\n          .mobileNavActions a{min-height:44px;padding:11px;border-radius:10px;text-align:center;font-size:13px;font-weight:900}\n          .mobileSignIn{border:1px solid #cad7e4;color:#12385f}\n          .mobileStart{background:#1761e8;color:#fff}\n          .mobileYouTube{grid-column:1/-1;background:#fff1f3;color:#c70028}\n          @media(max-width:900px){\n            .isoAtGlanceMenu{left:auto;right:0;transform:translate(0,-7px)}\n            .isoAtGlance:hover .isoAtGlanceMenu,.isoAtGlance:focus-within .isoAtGlanceMenu,.isoAtGlance[open] .isoAtGlanceMenu{transform:translate(0,0)}\n          }\n          @media(min-width:1401px) and (max-width:1500px){\n            .header:not(.homeHeader) .brand,.header:not(.homeHeader) .brand img{width:220px!important}\n          }\n          @media(max-width:1800px){\n            .header .nav{display:none!important}\n            .mobileNav{display:block}\n            .headerActions{display:none!important}\n            .header .brand{width:190px!important;height:60px!important}\n            .header .brand img{width:190px!important;height:60px!important}\n          }\n        '}
        </style>
        <style>{`
          .isoAtGlanceMenu>.isoAtGlanceTraining,.mobileIsoLinks>.isoAtGlanceTraining{margin-top:5px;border-top:1px solid #d7e2ed;background:#f4f8fb}
          @media(max-height:680px){.isoAtGlanceMenu{max-height:calc(100dvh - 100px);overflow:auto}}
          @media(min-width:1280px){
            .header{padding-inline:28px;gap:18px}
            .header .nav{display:flex!important;gap:13px;align-items:center;font-size:12px}
            .header .mobileNav,.header .headerPartnerShortcut{display:none!important}
            .header .brand,.header .brand img{width:170px!important;height:60px!important;max-width:170px!important}
            .header .headerAccount{margin-left:auto;margin-right:0;min-width:0}
            .header .rpgAccountTrigger{max-width:180px}
          }
          @media(min-width:1280px) and (max-width:1599px){.header .headerActions{display:none!important}}
          @media(min-width:1600px){.header .headerActions{display:flex!important}.header .nav{gap:18px;font-size:13px}}
        `}</style>

        <Link
          href={"/" + locale}
          className="brand"
          aria-label="RPG Excellence home"
          style={{
            width: "260px",
            height: "70px",
            display: "flex",
            alignItems: "center",
            flexShrink: 0,
            overflow: "hidden",
            textDecoration: "none",
          }}
        >
          <img
            src="/rpg-excellence-logo.png"
            alt="RPG Excellence"
            style={{
              display: "block",
              width: "260px",
              maxWidth: "260px",
              height: "70px",
              maxHeight: "70px",
              objectFit: "contain",
              objectPosition: "left center",
            }}
          />
        </Link>

        <nav className="nav homeNav">
          <Link href={"/" + locale + "/ai-tools"}>Platform</Link>

          <details className="isoAtGlance">
            <summary>ISO at a Glance</summary>

            <div className="isoAtGlanceMenu" aria-label="ISO standards at a glance">
              <span className="isoAtGlanceTitle">SELECT A STANDARD</span>

              {ISO_AT_A_GLANCE.map(([code, name, slug, icon]) => (
                <Link href={"/" + locale + "/" + slug} key={code}>
                  <i>{icon}</i>

                  <span>
                    <strong>{code}</strong>
                    <small>{name}</small>
                  </span>

                  <b aria-hidden="true">→</b>
                </Link>
              ))}
              <Link className="isoAtGlanceTraining" href={`/${locale}${AUDITOR_TRAINING}`}>
                <i aria-hidden="true">CPD</i>
                <span><strong>ISO 19011 training</strong><small>RPG Internal Auditor Refresher</small></span>
                <b aria-hidden="true">→</b>
              </Link>
            </div>
          </details>

          <WebsiteTopicMenu locale={locale} title="How it works" groups={HOW_IT_WORKS_GROUPS} wide footer={["See real platform workflows", "/how-it-works"]} />
          <WebsiteTopicMenu locale={locale} title="Resources" groups={resources} />
          <Link href={"/" + locale + "/pricing"}>{nav.pricing}</Link>
          <WebsiteTopicMenu locale={locale} title={nav.about} groups={company} />
          <Link href={"/" + locale + "/consultancy"}>Consultancy</Link>
          <Link href={"/" + locale + "/partners"}>Partners</Link>
          <Link href={"/" + locale + "/contact"}>{nav.contact}</Link>
        </nav>

        <Link href={`/${locale}/partners`} className="headerPartnerShortcut">Partners</Link>
        <HeaderBasket />
        <div className="headerAccount">
          {hideAccountIdentity ? <Link className="btn" href="/portal">My platform</Link> : <AccountMenu tone={variant === "home" ? "dark" : "light"}/>}
        </div>
        <style>{`
          .headerPartnerShortcut{display:none;text-decoration:none;font-size:13px;font-weight:850;border:1px solid currentColor;border-radius:8px;padding:9px 13px;flex-shrink:0;color:inherit}
          @media(min-width:1100px) and (max-width:1800px){.headerPartnerShortcut{display:inline-flex;margin-left:auto}.header .headerAccount{margin-left:0}}
          .headerAccount{flex:0 0 auto;margin-left:auto;margin-right:10px}
          .header .mobileNav{margin-left:0}
          @media(min-width:1801px){.headerAccount{margin-left:12px}.header .homeNav{gap:15px}}
          @media(max-width:600px){.header{gap:8px}.headerAccount{margin-right:0}.header .brand,.header .brand img{width:130px!important;height:50px!important}.header .rpgAccountTrigger{max-width:145px}}
          @media(max-width:380px){.header .brand,.header .brand img{width:105px!important}.header .rpgAccountTrigger{max-width:110px}}
        `}</style>
        <details className="mobileNav">
          <summary aria-label="Open website menu">
            <span className="mobileNavIcon" />
          </summary>

          <div className="mobileNavPanel" aria-label="Mobile website navigation">
            <Link href={"/" + locale}>Home</Link>
            <Link href={"/" + locale + "/ai-tools"}>Platform</Link>

            <details className="mobileIso">
              <summary>ISO at a Glance</summary>

              <div className="mobileIsoLinks">
                {ISO_AT_A_GLANCE.map(([code, name, slug]) => (
                  <Link href={"/" + locale + "/" + slug} key={code}>
                    <strong>{code}</strong> · {name}
                  </Link>
                ))}
                <Link className="isoAtGlanceTraining" href={`/${locale}${AUDITOR_TRAINING}`}>
                  <strong>ISO 19011 training</strong> · RPG Internal Auditor Refresher
                </Link>
              </div>
            </details>

            <WebsiteTopicMenu locale={locale} title="How it works" groups={HOW_IT_WORKS_GROUPS} wide mobile footer={["See real platform workflows", "/how-it-works"]} />
            <WebsiteTopicMenu locale={locale} title="Resources" groups={resources} mobile />
            <Link href={"/" + locale + "/pricing"}>{nav.pricing}</Link>
            <WebsiteTopicMenu locale={locale} title={nav.about} groups={company} mobile />
            <Link href={"/" + locale + "/consultancy"}>Consultancy</Link>
            <Link href={"/" + locale + "/partners"}>Partners</Link>
          <Link href={"/" + locale + "/contact"}>{nav.contact}</Link>

            <div className="mobileNavActions">
              <a className="mobileSignIn" href="/portal">
                My platform
              </a>

              <a className="mobileStart" href="/portal">
                Start assessment
              </a>

              <a
                className="mobileYouTube"
                href="https://www.youtube.com/channel/UCZsXSCzL4ebrKafO2515Sow"
                target="_blank"
                rel="noopener noreferrer"
              >
                Watch RPG Excellence on YouTube
              </a>
            </div>
          </div>
        </details>

        <div className="headerActions">
          <a
            className={
              "headerYouTube " + (variant === "home" ? "headerYouTubeHome" : "")
            }
            href="https://www.youtube.com/channel/UCZsXSCzL4ebrKafO2515Sow"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit RPG Excellence on YouTube"
            title="Visit RPG Excellence on YouTube"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                className="youtubeBody"
                d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8Z"
              />

              <path className="youtubePlay" d="m9.6 15.6 6.2-3.6-6.2-3.6v7.2Z" />
            </svg>
          </a>

          <a
            className={
              "button buttonSmall " + (variant === "home" ? "headerPrimary" : "")
            }
            href="/portal"
            aria-label="Start an RPG Excellence assessment"
          >
            Start assessment →
          </a>
        </div>
      </header>

      <ISO9001ReleaseBar locale={locale} />
    </>
  );
}
