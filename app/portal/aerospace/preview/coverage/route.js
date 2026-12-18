import {saveCoverage} from "../people-actions";

export async function POST(request) {
  const reply=(error,status)=>Response.json({error},{status,headers:{"Cache-Control":"no-store"}});
  if(request.headers.get("origin")!==new URL(request.url).origin ||
     request.headers.get("x-rpg-coverage")!=="1")
    return reply("Reopen People & Authorisations on the same site before saving.",403);
  if(!request.headers.get("content-type")?.startsWith("multipart/form-data"))
    return reply("Invalid form format.",400);
  if(Number(request.headers.get("content-length"))>4500000)
    return reply("Reduce the size of the evidence files.",413);
  let form;
  try { form=await request.formData(); }
  catch { return reply("The form could not be read. Check your evidence files.",400); }
  try {
    const error=await saveCoverage(form);
    return reply(error,error?422:200);
  } catch(e) {
    if(e.message==="Authentication required")return reply("Sign in again before saving.",401);
    if(e.message==="Access denied")return reply("You need administrator access to People & Authorisations.",403);
    if(e.message==="Organisation unavailable")return reply("Your organisation could not be loaded.",403);
    console.error("Aviation coverage request failed",e?.name);
    return reply("Save could not be verified. Check the register before resubmitting.",500);
  }
}
