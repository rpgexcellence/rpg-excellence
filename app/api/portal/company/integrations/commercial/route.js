import {commercialIntegrationContext} from '../../../../../../lib/commercial-integration-context';
import {commercialIntegrationDiagnostics} from '../../../../../../lib/commercial-integration-diagnostics';
import {portfolioMarketingEvidence} from '../../../../../../lib/commercial-portfolio-evidence';
import {createCommercialIntegrationHandlers} from '../../../../../../lib/commercial-integration-handlers.mjs';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=45;
const handlers=createCommercialIntegrationHandlers({context:commercialIntegrationContext,diagnostics:commercialIntegrationDiagnostics,evidence:portfolioMarketingEvidence});
export const GET=handlers.GET;
