import { clipPublicUrl } from "@/lib/clips";

// Plays a singer's clip, or says there isn't one yet.
// It has no browser-only code, so any page can use it, on the server or not.
// preload="metadata" fetches only the first frame and the length until the
// visitor presses play, which keeps a board full of clips light.
export function ClipPlayer({ path }: { path: string | null }) {
  if (!path) return <p className="text-sm opacity-70">No clip yet.</p>;
  const url = clipPublicUrl(path);
  if (!url) {
    return <p className="text-sm opacity-70">This clip can&apos;t be played right now.</p>;
  }
  return (
    <video
      // A new clip gets a new address; the key makes the player start fresh.
      key={url}
      src={url}
      controls
      playsInline
      preload="metadata"
      className="aspect-video w-full rounded-md bg-black"
    >
      Your browser can&apos;t play this clip.
    </video>
  );
}
