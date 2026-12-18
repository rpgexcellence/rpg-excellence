import {randomBytes,randomInt,randomUUID,createHmac,timingSafeEqual} from 'node:crypto';
import {getRpgPlatformAdministratorEmails} from '../../../lib/subscription';
const table='rpg_recovery';
const fail=error=>({error});
async function mail(to,text){
 const result=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(9000),
 headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},
 body:JSON.stringify({from:'RPG Excellence <enquiries@rpgexcellence.com>',to:[to],subject:'RPG Excellence | Account recovery',text})});
 if(!result.ok||!(await result.json()).id)throw Error('Delivery unavailable');
}
export async function recover({client,user,db,strong,factors,admin},input){
 const {op,target}=input;
 const review=['approve','decline'].includes(op);
 if(review&&(!strong||!admin||!target||target===user.id))return fail('Another verified administrator must review this request.');
 const account=review?target:user.id;
 const {data,error}=await db.from(table).select('*').eq('account',account).maybeSingle();
 if(error)throw error;
 let row=data;
 if(!row){
  if(op!=='setup'||!strong||!factors.length)return fail('Set up recovery while signed in with MFA first.');
  const created=await db.from(table).insert({account}).select().single();
  if(created.error)throw created.error;
  row=created.data;
 }
 async function save(action,patch){
  const result=await db.from(table).update({...patch,action,revision:randomUUID()}).eq('account',account).eq('revision',row.revision).select().single();
  if(result.error)throw result.error;
  row=result.data;
 }
 const now=Date.now(),until=ms=>new Date(now+ms).toISOString();
 const clear={pending:null,proof:null,purpose:null,expires:null,attempts:0,session_id:null,device:null,reviewer:null,phase:'idle'};
 if(review){
  if(row.phase!=='review'||row.revision!==input.revision)return fail('Refresh the request list.');
  if(op==='approve'&&Date.parse(row.expires)<=now)return fail('Request expired. Decline it and ask the user to restart.');
  await save(op==='approve'?'Recovery approved':'Recovery declined',op==='approve'?{phase:'approved',reviewer:user.id}:{...clear,reviewer:user.id});
  return {refresh:true};
 }
 if(op==='stop'&&['ready','review','approved'].includes(row.phase)){
  await save('Recovery cancelled',clear);
  return {refresh:true};
 }
 const {data:claims}=await client.auth.getClaims();
 const sid=claims?.claims?.session_id;
 if(!sid||claims.claims.sub!==account||!user.email)return fail('Please sign in again.');
 const privileged=getRpgPlatformAdministratorEmails().has(user.email.trim().toLowerCase());
 const hash=(kind,value)=>createHmac('sha256',process.env.SUPABASE_SERVICE_ROLE_KEY).update(JSON.stringify(['rpg-recovery-v1',account,kind,value])).digest('hex');
 const valid=(kind,value,expected)=>!!expected&&timingSafeEqual(Buffer.from(hash(kind,value)),Buffer.from(expected));
 if(op==='setup'||op==='send'){
  const setup=op==='setup';
  if(row.phase!=='idle')return fail('Cancel the previous recovery request first.');
  if(setup&&(!strong||!factors.length))return fail('Verify your authenticator first.');
  if(!setup&&(!row.address||!row.emergency||factors.length!==1))return fail('Use a verified backup or contact your administrator.');
  const address=setup?String(input.address||'').trim().toLowerCase():row.address;
  if(address.length>254||!/^[-a-z0-9._+]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address)||address===user.email.toLowerCase())return fail('Use a different, private email address.');
  const recent=Date.parse(row.window_start)>now-3600000;
  if(Date.parse(row.sent)>now-60000||(recent&&row.sends>=5))return fail('Wait a minute between emails. Limit five per hour.');
  const code=String(randomInt(10000000,100000000));
  await save(setup?'Address verification initiated':'Recovery verification initiated',{...clear,purpose:op,pending:address,session_id:sid,device:setup?null:factors[0].id,proof:hash(op,code),expires:until(600000),sent:until(0),window_start:recent?row.window_start:until(0),sends:recent?row.sends+1:1});
  await mail(address,'Your RPG Excellence '+(setup?'address verification':'lost device recovery')+' code is '+code+'. It expires in 10 minutes. Never share this code. If you did not request it, ignore this message.');
  return {sent:true};
 }
 if(!row.expires||Date.parse(row.expires)<=now||sid!==row.session_id)return fail('Expired or different session. Cancel and start again.');
 if(op==='confirm'){
  if(!row.proof||row.attempts>=5||row.phase!=='idle')return fail('Request a new email code.');
  const setup=row.purpose==='setup';
  if(setup&&(!strong||!factors.length))return fail('Verify your authenticator first.');
  if(!valid(row.purpose,String(input.pin).trim(),row.proof)||(!setup&&!valid('offline',String(input.key).replace(/[-\s]/g,'').toLowerCase(),row.emergency))){
   await save('Verification unsuccessful',{attempts:row.attempts+1});
   return fail('Check the code and any required emergency key. Five attempts per email.');
  }
  if(setup){
   const key=randomBytes(16).toString('hex');
   await mail(user.email,'Your RPG Excellence recovery settings are being updated. If this was not you, contact your administrator immediately.');
   await save('Recovery email verified and emergency code issued',{...clear,address:row.pending,emergency:hash('offline',key)});
   return {key:key.match(/.{4}/g).join('-')};
  }
  await save(privileged?'Recovery submitted':'Recovery checks passed',{proof:null,phase:privileged?'review':'ready',expires:until(privileged?3600000:600000)});
  return {refresh:true};
 }
 if(op!=='finish'||!['approved','ready'].includes(row.phase)||(privileged&&(!row.reviewer||row.phase!=='approved'))||factors.length!==1||row.device!==factors[0].id||row.address===user.email.toLowerCase())return fail('Check the request status and your registered device.');
 await mail(user.email,'Your RPG Excellence authenticator reset is starting. If this was not you, contact your administrator immediately.');
 const signed=await client.auth.signOut({scope:'others'});
 if(signed.error)throw signed.error;
 await save('Recovery code consumed',{phase:'resetting',emergency:null});
 const result=await db.auth.admin.mfa.deleteFactor({userId:account,id:row.device});
 if(result.error)return fail('Reset could not be confirmed. Contact your administrator.');
 await save('Device reset complete',{...clear,reviewer:row.reviewer});
 return {reset:true};
}