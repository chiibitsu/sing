import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

// For code that runs on the server. It acts as the signed-in visitor (or as
// nobody), never as an admin: there is no admin key anywhere in this app.
export async function createClient() {
  const { url, key } = supabaseEnv();
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a page render, where cookies are read-only.
          // proxy.ts keeps the session fresh, so this is safe to skip.
        }
      },
    },
  });
}

// The signed-in visitor and their profile row, or nulls.
export async function getViewer() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle<Profile>();
  return { supabase, user, profile: profile ?? null };
}

export type Profile = {
  id: string;
  stage_name: string | null;
  location: string | null;
  book_me: string | null;
  coins: number;
  value: number;
  held_by: string | null;
  last_paid: number | null;
  discovered_by: string | null;
  profile_paid: boolean;
  clip_paid: boolean;
  last_signed_at: string | null;
  outbid_seen_at: string;
  created_at: string;
};

export type Clip = {
  id: string;
  owner: string;
  path: string;
  created_at: string;
};
