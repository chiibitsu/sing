"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type FormState = { ok: boolean; message: string } | null;

// Where confirmation links should bring people back to: the site they are
// on right now, never a hardcoded address.
async function siteOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { ok: false, message: "Enter your email and a password." };
  }
  if (password.length < 8) {
    return { ok: false, message: "Use a password of at least 8 characters." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback` },
  });
  if (error) {
    console.error("signUp failed:", error.message);
    return { ok: false, message: plainAuthError(error.message) };
  }
  if (data.session) {
    redirect("/onboarding");
  }
  return {
    ok: true,
    message: `Check ${email} for a confirmation link. Open it to finish joining.`,
  };
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    return { ok: false, message: "Enter your email and password." };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("signIn failed:", error.message);
    return { ok: false, message: plainAuthError(error.message) };
  }
  revalidatePath("/", "layout");

  // Coming back: land on your own profile. Still setting up: carry on there.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("profile_paid")
      .eq("id", user.id)
      .maybeSingle<{ profile_paid: boolean }>();
    if (profile?.profile_paid) redirect(`/singer/${user.id}`);
  }
  redirect("/onboarding");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/?signed_out=1");
}

// Saves the profile. The database pays the profile coins, once only.
// Alongside the message it hands back how many coins were just earned
// (0 when already paid), so the page can show the balance growing.
export async function saveProfile(
  _prev: (NonNullable<FormState> & { reward?: number }) | null,
  formData: FormData,
): Promise<(NonNullable<FormState> & { reward?: number }) | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("complete_profile", {
    p_stage_name: String(formData.get("stage_name") ?? ""),
    p_location: String(formData.get("location") ?? ""),
    p_book_me: String(formData.get("book_me") ?? ""),
  });
  if (error) {
    console.error("complete_profile failed:", error.message);
    return { ok: false, message: "That didn't save. Try again." };
  }
  const result = data as { ok: boolean; code?: string; reward?: number };
  if (!result.ok) {
    const why: Record<string, string> = {
      not_signed_in: "Sign in first.",
      missing: "Add a stage name and where you're from.",
      too_long: "That's a bit long. Keep your stage name under 40 characters and your line under 140.",
      no_profile: "We couldn't find your account. Sign out and back in.",
    };
    return { ok: false, message: why[result.code ?? ""] ?? "That didn't save. Try again." };
  }
  revalidatePath("/", "layout");
  return {
    ok: true,
    reward: result.reward ?? 0,
    message: result.reward
      ? `Profile saved. You earned ${result.reward} coins.`
      : "Profile saved.",
  };
}

function plainAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "That email and password don't match.";
  if (m.includes("not confirmed")) return "Confirm your email first. The link is in your inbox.";
  if (m.includes("already registered")) return "That email already has an account. Sign in instead.";
  if (m.includes("security purposes") || m.includes("only request this after"))
    return "You just tried that. Wait half a minute, then try again.";
  if (m.includes("rate limit")) return "Too many tries. Wait a minute and try again.";
  if (m.includes("sending")) return "We couldn't send the confirmation email. Try again in a minute.";
  if (m.includes("password")) return "Use a password of at least 8 characters.";
  if (m.includes("email")) return "That email doesn't look right.";
  return "Something went wrong on our side. Try again.";
}
