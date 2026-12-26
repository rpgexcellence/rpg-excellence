const activeStatuses=new Set(['active','trialing']);
const planNames={starter:'Starter',professional:'Professional',consultant:'Consultant'};
export const PORTFOLIO_PRODUCTS=Object.freeze([
 ['membership','Platform membership','Starter, Professional and Consultant subscriptions'],
 ['aerospace','Aerospace, aviation & defence','Assurance Hub and specialist regulatory workspaces'],
 ['assessment','Assessments and compliance tools','Single assessments, standalone SoA and related products'],
 ['training','Training and scenario practice','Courses, competency training and scenario practice'],
 ['publications','Publications','Direct digital store, guest basket and external KDP'],
 ['consultancy','Consultancy and implementation','Qualified opportunities, audits, gap analysis and proposal preparation'],
 ['partnership','Certification partnerships','Commercial opportunities; certification decisions remain independent'],
]);
export function aggregateMembership(rows,now=new Date()){
 const timestamp=now.getTime(), activeOwners=new Set(), trialOwners=new Set();
 const plans=new Map();let active=0,trialing=0,stale=0,cancelAtEnd=0;
 for(const row of rows){
  const plan=Object.hasOwn(planNames,row.plan)?planNames[row.plan]:'Other';
  const entry=plans.get(plan)||{plan,records:0,currentActive:0,currentTrialing:0,expiredActiveStatus:0};
  entry.records++;
  const expiry=row.current_period_end||row.trial_end;
  const valid=!expiry||Date.parse(expiry)>timestamp;
  if(activeStatuses.has(row.status)&&!valid){stale++;entry.expiredActiveStatus++;}
  if(valid&&row.status==='active'){active++;entry.currentActive++;if(row.owner_id)activeOwners.add(row.owner_id);}
  if(valid&&row.status==='trialing'){trialing++;entry.currentTrialing++;if(row.owner_id)trialOwners.add(row.owner_id);}
  if(valid&&activeStatuses.has(row.status)&&row.cancel_at_period_end)cancelAtEnd++;
  plans.set(plan,entry);
 }
 return {state:'available',records:rows.length,active,trialing,currentOwners:new Set([...activeOwners,...trialOwners]).size,stale,cancelAtEnd,plans:[...plans.values()]};
}
export function aggregateAccounts(users,now=new Date()){
 const cutoff=now.getTime()-30*86400000,records=users.filter(u=>!u.deleted_at&&!u.is_anonymous);
 return {state:'available',registered:records.length,confirmed:records.filter(u=>Boolean(u.email_confirmed_at)).length,new30d:records.filter(u=>Date.parse(u.created_at)>=cutoff).length};
}
export function classifyCheckout(s){
 if(s.mode==='subscription')return 'membership';
 switch(s.metadata?.purchase_type){
 case 'digital_publication':case 'publication_basket':case 'guest_publication_basket':return 'publications';
 case 'training_course':case 'scenario_training':return 'training';
 case 'single_assessment':case 'standalone_soa':return 'assessment';
 default:return 'other';
 }
}
const validMoney=(value)=>Number.isSafeInteger(value)&&value>=0;
const validCurrency=value=>typeof value==='string'&&/^[a-z]{3}$/.test(value);
export function aggregateCheckouts(rows){
 const groups=new Map();let count=0,guest=0,subscriptionStarts=0;
 for(const s of rows){
  if(!s.livemode||s.status!=='complete')continue;
  // Free trials and no-payment-required checkouts are not paid orders.
  if(s.mode==='subscription')subscriptionStarts++;
  if(s.payment_status!=='paid'||!validMoney(s.amount_total)||s.amount_total===0||!validCurrency(s.currency))continue;
  const category=classifyCheckout(s),key=category+':'+s.currency;
  const group=groups.get(key)||{category,currency:s.currency,orders:0,grossMinor:0};
  group.orders++;group.grossMinor+=s.amount_total;groups.set(key,group);count++;
  if(s.metadata?.purchase_type==='guest_publication_basket')guest++;
 }
 return {state:'available',paidOrders:count,guestPublicationOrders:guest,completedSubscriptionCheckouts:subscriptionStarts,groups:[...groups.values()]};
}
export function aggregateInvoices(rows){
 const groups=new Map();let count=0;
 for(const invoice of rows){
  if(!invoice.livemode||invoice.status!=='paid'||!validMoney(invoice.amount_paid)||invoice.amount_paid===0||!validCurrency(invoice.currency))continue;
  const key=invoice.currency,group=groups.get(key)||{currency:key,invoices:0,paidMinor:0};group.invoices++;group.paidMinor+=invoice.amount_paid;groups.set(key,group);count++;
 }
 return {state:'available',paidInvoices:count,groups:[...groups.values()]};
}
export function connectionDiagnostic({configured,stored,expired=false,storageReady=true}){
 if(!storageReady)return {state:'storage_required'};
 if(stored&&!configured)return {state:'authorised_configuration_required',stored:true,configured:false,expired};
 if(!configured)return {state:'configuration_required',stored:false,configured:false};
 if(!stored)return {state:'disconnected',stored:false,configured:true};
 return {state:expired?'expired':'connected',stored:true,configured:true,expired};
}
