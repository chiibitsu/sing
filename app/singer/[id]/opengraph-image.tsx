import { ImageResponse } from "next/og";
import { createClient, type Profile } from "@/lib/supabase/server";
import { coverPublicUrl } from "@/lib/covers";
import { shareLine } from "@/lib/share";

// The picture that shows when a singer's link is shared in a chat or a post.
// Same look as the site's own picture, with the singer's name on the label,
// over a still from their clip when they have one.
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
  const cover = singer ? await coverFor(id) : null;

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
          position: "relative",
        }}
      >
        {cover ? (
          // The still fills the picture; a dark wash keeps the words readable.
          <img
            src={cover}
            alt=""
            width={size.width}
            height={size.height}
            style={{ position: "absolute", top: 0, left: 0, objectFit: "cover" }}
          />
        ) : null}
        {cover ? (
          <div
            style={{
              display: "flex",
              position: "absolute",
              top: 0,
              left: 0,
              width: size.width,
              height: size.height,
              background: "linear-gradient(90deg, rgba(34,37,43,0.92) 0%, rgba(34,37,43,0.55) 100%)",
            }}
          />
        ) : null}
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

// The singer's cover as a picture the image maker can draw, or null.
// Only while they have a clip: a cover left behind by a deleted clip is
// never shown. Any trouble fetching it means the plain picture.
async function coverFor(id: string): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data: clip } = await supabase.from("clips").select("owner").eq("owner", id).maybeSingle();
    if (!clip) return null;
    const url = coverPublicUrl(id);
    if (!url) return null;
    const answer = await fetch(url, { cache: "no-store" });
    if (!answer.ok || !(answer.headers.get("content-type") ?? "").startsWith("image/jpeg")) return null;
    const bytes = Buffer.from(await answer.arrayBuffer());
    if (bytes.length === 0 || bytes.length > 1048576) return null;
    return `data:image/jpeg;base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}
