import {notFound, redirect} from 'next/navigation';
import {createClient} from '../../../lib/supabase/server';
import {commercialAccess} from '../../../lib/commercial-access.mjs';
import CommercialHub from './CommercialHub';
import {createAdminClient} from '../../../lib/supabase/admin';
import {loadCommercialProspects} from '../../../lib/commercial-store';

export const dynamic = 'force-dynamic';
export const metadata = {title: 'Commercial Hub | RPG Excellence', robots: {index: false, follow: false}};

export default async function CommercialHubPage({ searchParams }) {
  const query = await searchParams;
  const discovery = query?.view === "publication-discovery";
  const settings = query?.view === "settings";
  const client = await createClient();
  const {data: {user}} = await client.auth.getUser();
  if (!user) {
    const destination = discovery ? '/portal/marketing?view=publication-discovery' : settings ? '/portal/marketing?view=settings' : '/portal/marketing';
    redirect('/portal/login?next=' + encodeURIComponent(destination));
  }
  if (!commercialAccess(user)) notFound();
  let prospects=[],registerError='';
  try{prospects=await loadCommercialProspects({user,admin:createAdminClient()});}catch(e){registerError=e.message;}
  return <CommercialHub initialProspects={prospects} registerError={registerError}
    initialView={discovery ? "publication-discovery" : settings ? "settings" : "overview"} accountId={user.id}/>;
}
