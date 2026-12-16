import {redirect} from 'next/navigation';
export default async function LegacyInbox({searchParams}){
 const run=(await searchParams)?.run;
 redirect('/portal/tasks'+(typeof run==='string'?'?run='+encodeURIComponent(run):'')+'#alerts');
}