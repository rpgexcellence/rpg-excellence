import Workspace from '../portal/security/Workspace';
export const dynamic='force-dynamic';
export default function Verify({searchParams}){
 return <Workspace searchParams={searchParams} challengeOnly/>
}