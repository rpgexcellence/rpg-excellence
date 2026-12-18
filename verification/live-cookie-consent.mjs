import { chromium } from "playwright";
import assert from "node:assert/strict";
const origin = "https://www.rpgexcellence.com";
const browser = await chromium.launch({headless:true});
const context = await browser.newContext();
const page = await context.newPage();
let requests = [];
const hosts = /(^|\.)(googletagmanager\.com|google-analytics\.com|analytics\.google\.com|clarity\.ms|doubleclick\.net)$/i;
context.on("request", r=> { const h = new URL(r.url()).hostname; if(hosts.test(h)) requests.push(h); });
const state = async (label) => {
  const data = await page.evaluate(() => ({
    localStorageKeys: Object.keys(localStorage), sessionStorageKeys: Object.keys(sessionStorage),
    preference: (()=>{try{const r=JSON.parse(localStorage.getItem("rpg-cookie-consent"));return r?{version:r.version,analytics:r.analytics}:null}catch{return null}})(),
    scripts: Array.from(document.scripts).map(s=>s.src).filter(s=>/googletagmanager|clarity\.ms/.test(s)).map(s=>new URL(s).hostname)
  }));
  const cookies = (await context.cookies()).map(({name,domain,expires,httpOnly,secure,sameSite}) => ({name,domain,expires,httpOnly,secure,sameSite}));
  const result = {label,path:new URL(page.url()).pathname,requests:[...new Set(requests)],...data,cookies};
  console.log(JSON.stringify(result));
  return result;
};
const tick=()=>page.waitForTimeout(2500);
const noTracking = (s) => {assert.deepEqual(s.scripts,[]); assert.deepEqual(s.requests,[]);};
try {
  let ready=false;
  for(let i=0;i<12;i++){
    await page.goto(origin+"/en/cookies",{waitUntil:"domcontentloaded"});
    if((await page.locator("time").first().textContent()).includes("18 December 2026")) {ready=true;break;}
    await page.waitForTimeout(15000);
  }
  assert(ready,"production notice not yet updated");
  requests=[]; await page.reload({waitUntil:"domcontentloaded"}); await tick();
  await page.getByRole("button",{name:"Essential only",exact:true}).waitFor();
  noTracking(await state("No decision"));
  await page.getByRole("button",{name:"Essential only",exact:true}).click();
  await tick(); const refused=await state("Essential only"); noTracking(refused);
  assert.equal(refused.preference.analytics,false);
  await page.getByRole("button",{name:"Cookie settings",exact:true}).click();
  await page.getByRole("button",{name:"Accept analytics",exact:true}).click();
  await page.locator("#rpg-ga-loader").waitFor({state:"attached"});
  await tick();
  const accepted=await state("Analytics accepted");
  assert.equal(accepted.preference.analytics,true);
  assert(accepted.requests.some(h=>h.endsWith("googletagmanager.com")),"Google script not requested");
  assert(!accepted.requests.some(h=>h.endsWith("clarity.ms")),"Clarity unexpectedly requested");
  requests=[]; await page.goto(origin+"/portal/login",{waitUntil:"domcontentloaded"}); await tick();
  noTracking(await state("Login route with accepted analytics"));
  requests=[]; await page.goto(origin+"/en/cookies",{waitUntil:"domcontentloaded"}); await page.locator("#rpg-ga-loader").waitFor({state:"attached"}); await tick();
  await page.getByRole("button",{name:"Cookie settings",exact:true}).click();
  await Promise.all([page.waitForNavigation({waitUntil:"domcontentloaded"}), page.getByRole("button",{name:"Essential only",exact:true}).click()]);
  requests=[]; await tick();
  const withdrawn=await state("Consent withdrawn after reload"); noTracking(withdrawn);
  assert.equal(withdrawn.preference.analytics,false);
  assert(!withdrawn.cookies.some(c=>/^_ga(?:$|_)|^_gid$|^_gat(?:$|_)|^_clck$|^_clsk$/.test(c.name)),"Optional cookies remain");
  requests=[]; await page.goto(origin+"/en/privacy",{waitUntil:"domcontentloaded"}); await tick();
  noTracking(await state("Privacy notice following withdrawal"));
  assert((await page.locator("time").first().textContent()).includes("18 December 2026"));
  console.log("PASS: public consent and withdrawal browser smoke test; no authenticated customer workspace tested.");
} finally {await context.close();await browser.close();}
