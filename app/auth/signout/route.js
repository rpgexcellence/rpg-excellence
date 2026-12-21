import { WORKSPACE_COOKIE } from '../../../lib/company-workspace-selection.mjs';
import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

export async function POST(request) {
  const supabase = await createClient();

  await supabase.auth.signOut();

  const response = NextResponse.redirect(
    new URL("/portal/login", request.url),
    303
  );
  response.cookies.set(WORKSPACE_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
