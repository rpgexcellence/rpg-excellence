// All paths and asset parameters are fixed and use the existing private download handlers.
const files = (base, assets) => assets.map(([label, parameter, value]) => ({ label, base, parameter, value }));
const guide = ["Download PDF"];
const bundle = [["Download guide PDF","asset","guide"],["Download Excel toolkit","asset","toolkit"],["Download workshop posters","asset","posters"]];
const posters = [["Download guide PDF","asset","guide"],["Download printable posters","asset","posters"]];
const map = {
  "global-iso-9001-2026-guide": files("global-iso-9001-2026-guide", bundle),
  "decoding-iso-14001-2026": files("iso-14001-2026", bundle),
  "decoding-iso-17025-2017": files("iso-17025-2017", [["Download handbook PDF"],["Download Excel toolkit","asset","toolkit"],["Download A3 workshop posters","asset","posters"]]),
  "decoding-iso-45001": files("decoding-iso-45001", bundle.map(([label,,value]) => [label,"file",value])),
  "8d-that-works": files("8d-that-works", [["Download workbook PDF","asset","guide"],["Download printable posters","asset","posters"]]),
  "decoding-iso-19011-2026": files("decoding-iso-19011-2026", [guide]),
  "decoding-environmental-aspects": files("environmental-aspects", posters),
  "iso-9001-2026-technical-insights": files("iso-9001-2026-insights", [guide]),
  "decoding-iso-9001-2026": files("iso-9001-2026", [guide]),
  "decoding-quality-performance": files("quality-performance", [guide]),
  ...Object.fromEntries(Array.from({length:7},(_,i) => [`iso-9001-2026-clause-${i+4}`, files(`iso-9001-2026-clauses/${i+4}`, posters)])),
};
export function guestDownloadLinks(slug, sessionId, { globalPosters = true, iso17025Bundle = true } = {}) {
  if (!Object.hasOwn(map,slug)) return [];
  return map[slug]
    .filter(file => !(slug === "global-iso-9001-2026-guide" && file.value === "posters" && !globalPosters))
    .filter(file => !(slug === "decoding-iso-17025-2017" && file.value && !iso17025Bundle))
    .map(({label,base,parameter,value}) => {
      const query = new URLSearchParams({ guest:"1", session_id:sessionId });
      if (parameter && value) query.set(parameter,value);
      return { label, href: "/api/publications/" + base + "/download?" + query };
    });
}
