"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Runs when someone presses "Got it" on the outbid notice.
// The database notes the time, so the same news isn't shown twice.
// It can only ever mark the signed-in person's own notice as seen.
export async function dismissOutbidNotice() {
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_outbid_seen");
  if (error) {
    // The notice stays on screen, so the person can see it did not clear;
    // the reason goes to the host's logs.
    console.error("mark_outbid_seen failed:", error.message);
  }
  // The notice sits in the header of every page, so refresh them all.
  revalidatePath("/", "layout");
}
