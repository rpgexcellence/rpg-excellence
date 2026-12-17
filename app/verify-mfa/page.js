import Workspace from '../portal/security/Workspace';
export const dynamic='force-dynamic';
export default function Verify({searchParams}){
 return <div style={{maxWidth:820,margin:'4vh auto'}}><Workspace searchParams={searchParams} challengeOnly/></div>
}