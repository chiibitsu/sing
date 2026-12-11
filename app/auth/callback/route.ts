import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// The confirmation link in the email lands here.
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/onboarding", url.origin));
    console.error("exchangeCodeForSession failed:", error.message);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "email" | "signup",
    });
    if (!error) return NextResponse.redirect(new URL("/onboarding", url.origin));
    console.error("verifyOtp failed:", error.message);
  }

  // The link was opened on another device or browser: the email is confirmed,
  // but this browser has no session yet. Send them to sign in.
  return NextResponse.redirect(new URL("/sign-in?confirmed=1", url.origin));
}
