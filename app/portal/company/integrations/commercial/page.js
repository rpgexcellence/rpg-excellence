import {notFound,redirect} from 'next/navigation';
import {commercialIntegrationContext} from '../../../../../lib/commercial-integration-context';
import {COMMERCIAL_INTEGRATIONS_PATH} from '../../../../../lib/commercial-integration-access.mjs';
import CommercialIntegrations from './CommercialIntegrations';
export const dynamic='force-dynamic';
export const metadata={title:'Commercial & AI Integrations | RPG Excellence',robots:{index:false,follow:false}};
export default async function Page(){
 try{await commercialIntegrationContext();}
 catch(e){
  if(e.status===401)redirect('/portal/login?next='+encodeURIComponent(COMMERCIAL_INTEGRATIONS_PATH));
  if(e.status===403)redirect('/verify-mfa?next='+encodeURIComponent(COMMERCIAL_INTEGRATIONS_PATH));
  notFound();
 }
 return <CommercialIntegrations/>;
}
