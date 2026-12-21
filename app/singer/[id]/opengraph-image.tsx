import { ImageResponse } from "next/og";
import { createClient, type Profile } from "@/lib/supabase/server";
import { shareLine } from "@/lib/share";

// The picture that shows when a singer's link is shared in a chat or a post.
// Same look as the site's own picture, with the singer's name on the label.
export const alt = "A singer on Sign my Singer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Shown = Pick<Profile, "stage_name" | "location" | "value">;

export default async function SingerImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let singer: Shown | null = null;
  if (ID_SHAPE.test(id)) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("stage_name, location, value")
      .eq("id", id)
      .maybeSingle<Shown>();
    singer = data;
  }

  const name = singer?.stage_name?.trim() || "Sign my Singer";
  const line = singer
    ? shareLine({ stageName: singer.stage_name, location: singer.location, value: singer.value })
    : "Post 30 seconds of you singing. Get signed. Watch your value rise.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#22252B",
          color: "#F2EDE4",
        }}
      >
        <div style={{ display: "flex", fontSize: 40, color: "#EA580C", letterSpacing: 6 }}>
          SIGN MY SINGER · 30 SEC
        </div>
        <div
          style={{
            display: "flex",
            fontSize: name.length > 18 ? 84 : 120,
            fontWeight: 700,
            marginTop: 16,
          }}
        >
          {name}
        </div>
        <div style={{ display: "flex", fontSize: 44, marginTop: 24, color: "#F2EDE4" }}>{line}</div>
        <div style={{ display: "flex", marginTop: 56, gap: 28 }}>
          {["#FDE047", "#CFFAFE", "#F472B6"].map((fill) => (
            <div
              key={fill}
              style={{ width: 150, height: 64, borderRadius: 32, background: fill, border: "6px solid #26215C" }}
            />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
