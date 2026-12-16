import {inbox} from '../data';
export const dynamic='force-dynamic';
export async function GET(){
 const {rows}=await inbox();
 return Response.json({count:rows.filter(r=>!r.communication_runs.ack_at).length},{headers:{'Cache-Control':'private, no-store'}});
}