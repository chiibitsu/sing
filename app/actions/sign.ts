"use server";

// The one server step behind the sign button.
// It passes on who is signing (from their session) and the price their
// browser saw. The database decides everything else: the real price, who
// gets which coins, and whether the signing is allowed at all.

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { signMessage, type SignAnswer } from "@/lib/sign-messages";

export type SignResult = {
  ok: boolean;
  message: string;
  // The singer's current price, when the database told us one.
  price?: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function signSinger(singerId: string, seenPrice: number): Promise<SignResult> {
  // Coins are whole numbers. Anything else never reaches the database.
  if (typeof singerId !== "string" || !UUID.test(singerId)) {
    return { ok: false, message: signMessage({ ok: false, code: "no_singer" }) };
  }
  if (!Number.isSafeInteger(seenPrice) || seenPrice < 0) {
    return { ok: false, message: signMessage({ ok: false }) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("sign_singer", {
    p_singer: singerId,
    p_seen_price: seenPrice,
  });

  if (error || !data || typeof data !== "object") {
    // A real fault, not a refusal: this goes to the host's logs.
    console.error("sign_singer failed", { singerId, error });
    return { ok: false, message: signMessage({ ok: false }) };
  }

  const answer = data as SignAnswer;
  // Values and coins changed (or the price moved): redraw every page.
  revalidatePath("/", "layout");

  return {
    ok: answer.ok === true,
    message: signMessage(answer),
    price: answer.ok ? answer.new_value : answer.price,
  };
}
