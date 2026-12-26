import {notFound,redirect} from 'next/navigation';
import {intelligenceContext} from '../../../../lib/commercial-intelligence-store';
import {PUBLICATIONS} from '../../../../lib/publications.mjs';
import IntelligenceStudio from './IntelligenceStudio';

export const dynamic='force-dynamic';
export const metadata={title:'Commercial Intelligence Studio | RPG Excellence',robots:{index:false,follow:false}};
export default async function Page(){
  try{await intelligenceContext();}
  catch(e){
    if(e.status===401)redirect('/portal/login?next='+encodeURIComponent('/portal/marketing/intelligence'));
    if(e.status===403)redirect('/verify-mfa?next='+encodeURIComponent('/portal/marketing/intelligence'));
    notFound();
  }
  return <IntelligenceStudio publications={Object.values(PUBLICATIONS).map(p=>({slug:p.slug,name:p.name}))}/>;
}
