import {intelligenceContext,loadStudio,saveStudio} from '../../../../../lib/commercial-intelligence-store';
import {summarizeProspects} from '../../../../../lib/commercial-intelligence.mjs';
import {loadCommercialProspects} from '../../../../../lib/commercial-store';
import {commercialIntegrationDiagnostics} from '../../../../../lib/commercial-integration-diagnostics';
import {portfolioDatabaseSnapshot} from '../../../../../lib/commercial-portfolio-store';
import {portfolioMarketingEvidence} from '../../../../../lib/commercial-portfolio-evidence';
import {publicationMarketingEvidence} from '../../../../../lib/publication-marketing-evidence';
import {PUBLICATIONS} from '../../../../../lib/publications.mjs';
import {createIntelligenceHandlers} from '../../../../../lib/commercial-intelligence-handlers.mjs';

export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=45;
async function attempt(work,fallback){try{return await work();}catch{return fallback;}}
async function diagnostics(ctx){
  const [prospects,providers,portfolio]=await Promise.all([
    attempt(async()=>summarizeProspects(await loadCommercialProspects(ctx)),{state:'unavailable'}),
    commercialIntegrationDiagnostics(ctx),
    attempt(()=>portfolioDatabaseSnapshot(ctx),{asOf:null}),
  ]);
  return {prospects,...providers,portfolio};
}
const handlers=createIntelligenceHandlers({intelligenceContext,loadStudio,saveStudio,diagnostics,portfolioMarketingEvidence,publicationMarketingEvidence,publicationSlugs:new Set(Object.values(PUBLICATIONS).map(p=>p.slug))});
export const GET=handlers.GET;
export const POST=handlers.POST;
