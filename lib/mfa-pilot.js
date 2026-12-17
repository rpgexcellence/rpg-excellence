import 'server-only';
const participants=["f6256d28-4ce3-4a87-8c5c-66c93c5f614a","7980010b-89f9-4f26-a86b-d11f17d79d27"];
export const pilotIds=()=>[...participants];
export const inPilot=user=>!!user?.email_confirmed_at&&participants.includes(user.id);
export const verified=user=>(user?.factors||[]).filter(f=>f.factor_type==='totp'&&f.status==='verified');
export function safeDestination(value){
 if(typeof value!=='string'||!/^\/(?!\/)/.test(value)||/[\\\r\n]/.test(value))return '/portal';
 const url=new URL(value,'https://rpg.invalid');
 return url.origin==='https://rpg.invalid'&&!url.pathname.startsWith('//')?url.pathname+url.search+url.hash:'/portal';
}
export function pilotDestination(user,value){
 const next=safeDestination(value);
 if(!verified(user).length||!/^\/portal(?:\/|$|\?)/.test(next))return next;
 return '/verify-mfa?next='+encodeURIComponent(next);
}
