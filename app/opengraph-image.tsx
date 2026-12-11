import { ImageResponse } from "next/og";

// The picture that shows when the site's link is shared in a chat or a post.
export const alt = "Sign my Singer: post 30 seconds of you singing, get signed, and watch your value rise.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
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
          SIDE A · 30 SEC
        </div>
        <div style={{ display: "flex", fontSize: 120, fontWeight: 700, marginTop: 16 }}>
          Sign my Singer
        </div>
        <div style={{ display: "flex", fontSize: 44, marginTop: 24, color: "#F2EDE4" }}>
          Post 30 seconds of you singing. Get signed. Watch your value rise.
        </div>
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
