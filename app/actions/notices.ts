"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Runs when someone presses "Got it" on the outbid notice.
// The database notes the time, so the same news isn't shown twice.
// It can only ever mark the signed-in person's own notice as seen.
export async function dismissOutbidNotice() {
  const supabase = await createClient();
  await supabase.rpc("mark_outbid_seen");
  // The notice sits in the header of every page, so refresh them all.
  revalidatePath("/", "layout");
}
