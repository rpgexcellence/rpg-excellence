import {createServerClient} from '@supabase/ssr';
import { NextResponse } from "next/server";

export async function middleware(request) {
  const localeMatch = request.nextUrl.pathname.match(/^\/(fr|pl|es|it)(\/.*)?$/);
  if (localeMatch) {
    const englishUrl = request.nextUrl.clone();
    englishUrl.pathname = `/en${localeMatch[2] || ""}`;
    return NextResponse.redirect(englishUrl, 308);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-rpg-pathname", request.nextUrl.pathname);
  requestHeaders.delete("x-rpg-isms-risk");
  if (request.nextUrl.pathname === "/portal/information-security/risk-management") {
    const risk = request.nextUrl.searchParams.get("risk") ?? request.nextUrl.searchParams.get("id");
    if (risk?.length === 36 && /^[\da-f-]+$/i.test(risk)) requestHeaders.set("x-rpg-isms-risk", risk);
  }
  const pathname=request.nextUrl.pathname;
  const changes=[];
  const finish=res=>{
    for(const {name,value,options} of changes)res.cookies.set(name,value,options);
    if(changes.length)res.headers.set('Cache-Control','private, no-store');
    return res;
  };
  const protectedPath=/^\/(portal|api)(\/|$)/.test(pathname)&&!['/portal/login','/portal/forgot-password','/portal/reset-password'].includes(pathname);
  if(protectedPath){
    const bearer=request.headers.get('authorization')?.match(/^Bearer (eyJ[\w-]+\.[\w-]+\.[\w-]+)$/i)?.[1];
    const sessionCookie=request.cookies.getAll().some(c=>/^sb-.*-auth-token(\.\d+)?$/.test(c.name));
    const deny=()=>finish(NextResponse.json({error:'Verification unavailable'},{status:503,headers:{'Cache-Control':'no-store'}}));
    try{
      for(const token of [sessionCookie?null:undefined,bearer]){
        if(token===undefined)continue;
        const auth=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{
          ...(token?{global:{headers:{Authorization:'Bearer '+token}}}:{}),
          cookies:{getAll:()=>token?[]:request.cookies.getAll(),setAll:items=>{
            if(token)return;
            for(const item of items)request.cookies.set(item.name,item.value);
            changes.push(...items);
            requestHeaders.set('cookie',request.cookies.toString());
          }}
        });
        const {data:{user},error:authError}=await auth.auth.getUser(token||undefined);
        if(!user){
          if(authError?.status>=500)return deny();
          continue;
        }
        const {data:state,error}=await auth.rpc('rpg_mfa_state');
        if(error||!['optional','grace','verified','challenge','enrol'].includes(state))return deny();
        if(state==='challenge'||state==='enrol'){
          if(!pathname.startsWith('/portal')||!['GET','HEAD'].includes(request.method))
            return finish(NextResponse.json({error:'MFA required'},{status:403,headers:{'Cache-Control':'no-store'}}));
          const target=new URL('/verify-mfa',request.url);
          target.searchParams.set('next',pathname+request.nextUrl.search);
          return finish(NextResponse.redirect(target,303));
        }
      }
    }catch{return deny()}
  }
  const response = finish(NextResponse.next({ request: { headers: requestHeaders } }));

  const match = request.nextUrl.pathname.match(/^\/audit-actions\/([^/]+)$/);
  if (match) {
    response.cookies.set("audit_action_token", decodeURIComponent(match[1]), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
