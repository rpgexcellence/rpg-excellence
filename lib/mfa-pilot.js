import 'server-only';
const participants=["f6256d28-4ce3-4a87-8c5c-66c93c5f614a","7980010b-89f9-4f26-a86b-d11f17d79d27"];
export const pilotIds=()=>[...participants];
export const inPilot=user=>!!user?.email_confirmed_at&&participants.includes(user.id);
export const verified=user=>(user?.factors||[]).filter(f=>f.factor_type==='totp'&&f.status==='verified');
export function pilotDestination(user,next){
 if(!inPilot(user)||!verified(user).length||!/^\/portal(?:\/|$|\?)/.test(next)||next.startsWith('/portal/security'))return next;
 return '/portal/security?challenge=1&next='+encodeURIComponent(next);
}
