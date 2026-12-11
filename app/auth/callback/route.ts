import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// The confirmation link in the email lands here.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const supabase = await createClient();
  // Where to go once the link checks out. Only one other place is allowed:
  // the new-password page, for a "forgot password" link.
  const landing = url.searchParams.get("next") === "/reset-password" ? "/reset-password" : "/onboarding";

  // An expired or broken link arrives with an error and nothing to check.
  // Say so, rather than telling them their email is confirmed.
  if (url.searchParams.get("error") || url.searchParams.get("error_code") || (!code && !tokenHash)) {
    return NextResponse.redirect(new URL("/sign-in?link=expired", url.origin));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(landing, url.origin));
    console.error("exchangeCodeForSession failed:", error.message);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "email" | "signup",
    });
    if (!error) return NextResponse.redirect(new URL(landing, url.origin));
    console.error("verifyOtp failed:", error.message);
  }

  // The link was opened on another device or browser: the email is confirmed,
  // but this browser has no session yet. Send them to sign in.
  return NextResponse.redirect(new URL("/sign-in?confirmed=1", url.origin));
}
