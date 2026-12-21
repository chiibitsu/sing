// The cover picture rules in one place: where a cover lives, how big it
// is, and which moment of the clip it shows. No browser code here, so it
// can be tested on its own.

export const COVER_BUCKET = "covers";
export const COVER_MIME = "image/jpeg";
// The longest side of a cover, in pixels. Big enough for a link preview,
// small enough to stay well under the bucket's 1 MB limit.
export const COVER_MAX_SIDE = 1200;
export const COVER_QUALITY = 0.8;

// Said once, when a clip that was already up gets its cover.
export const COVER_ADDED = "Your shared link now shows a picture from your clip.";

// A singer has one cover, always at this one address. The database refuses
// any other.
export function coverPath(userId: string): string {
  return `${userId}/cover.jpg`;
}

// The public web address of a singer's cover. Covers are public to see.
export function coverPublicUrl(userId: string): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${COVER_BUCKET}/${coverPath(userId)}`;
}

// Which moment of the clip to take the picture from. The very first frame
// is often black or blurred, so we go one second in, or to the middle of a
// clip shorter than two seconds. `seconds` is null when the length is unknown.
export function coverMoment(seconds: number | null): number {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.min(1, seconds / 2);
}

// The size of the cover for a video of this size: the same shape, shrunk so
// its longest side fits. Never made bigger. Null when the video has no size.
export function coverSize(
  width: number,
  height: number,
  maxSide = COVER_MAX_SIDE,
): { width: number; height: number } | null {
  if (!(width > 0) || !(height > 0)) return null;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
