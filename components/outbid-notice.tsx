import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { dismissOutbidNotice } from "@/app/actions/notices";
import { OUTBID_DISMISS, OUTBID_SIGN_BACK, nameOf, outbidMessage } from "@/lib/messages";

type RiseShare = { singer_id: string | null; amount: number };

// "You were outbid on Maya and made 12 coins. Sign back?"
// Shown the next time a signed-in person opens any page. It reads the ledger
// for coins they earned from being outbid since they last pressed "Got it".
// Outbid is an invitation, never a punishment, so it leads with the earnings.
export async function OutbidNotice({
  userId,
  seenAt,
}: {
  userId: string;
  seenAt: string;
}) {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("ledger")
    .select("singer_id, amount")
    .eq("to_id", userId)
    .eq("kind", "rise_share")
    .gt("created_at", seenAt)
    .order("created_at", { ascending: false })
    .limit(50)
    .returns<RiseShare[]>();

  if (!rows || rows.length === 0) return null;

  // Add up what was made per singer (whole coins), newest singer first.
  const madeBySinger = new Map<string, number>();
  for (const row of rows) {
    if (!row.singer_id) continue;
    madeBySinger.set(row.singer_id, (madeBySinger.get(row.singer_id) ?? 0) + row.amount);
  }
  if (madeBySinger.size === 0) return null;

  const { data: singers } = await supabase
    .from("profiles")
    .select("id, stage_name")
    .in("id", [...madeBySinger.keys()])
    .returns<{ id: string; stage_name: string | null }[]>();
  const names = new Map((singers ?? []).map((s) => [s.id, s.stage_name]));

  return (
    <div className="outbid-notice" role="status">
      <div className="flex flex-col gap-1">
        {[...madeBySinger.entries()].slice(0, 3).map(([singerId, made]) => (
          <p key={singerId} className="outbid-row">
            <span>{outbidMessage(nameOf(names.get(singerId)), made)}</span>
            <Link href={`/singer/${singerId}`} className="font-semibold underline">
              {OUTBID_SIGN_BACK}
            </Link>
          </p>
        ))}
      </div>
      <form action={dismissOutbidNotice}>
        <button type="submit" className="outbid-dismiss">
          {OUTBID_DISMISS}
        </button>
      </form>
    </div>
  );
}
