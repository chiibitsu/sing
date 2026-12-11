// The clip rules in one place, so the page, the recorder and the player agree.
// The storage bucket enforces the size and type limits on its side (the
// 30-second limit is checked in the browser only);
// checking here first just lets us say no kindly, before a long upload.

export const CLIP_BUCKET = "clips";
export const MAX_CLIP_SECONDS = 30;
export const MAX_CLIP_MEGABYTES = 50;
export const MAX_CLIP_BYTES = MAX_CLIP_MEGABYTES * 1024 * 1024;

// A recording stopped at exactly 30 seconds often measures a hair over
// (30.03 or so). This small allowance stops us refusing an honest clip.
const LENGTH_ALLOWANCE_SECONDS = 0.5;

// The three kinds of video the bucket accepts, and the file ending for each.
const KINDS: { mime: string; ext: string }[] = [
  { mime: "video/mp4", ext: "mp4" },
  { mime: "video/webm", ext: "webm" },
  { mime: "video/quicktime", ext: "mov" },
];

export type ClipKind = { mime: string; ext: string };

// Works out which kind of video this is, or null when it isn't one we take.
// Recordings come labelled like "video/webm;codecs=vp9", so we only look at
// the part before the semicolon. Some phones leave the label empty, so we
// fall back to the file name's ending.
export function clipKind(type: string, name = ""): ClipKind | null {
  const mime = type.split(";")[0].trim().toLowerCase();
  const byMime = KINDS.find((k) => k.mime === mime);
  if (byMime) return byMime;
  if (mime) return null;
  const ending = name.toLowerCase().split(".").pop() ?? "";
  return KINDS.find((k) => k.ext === ending) ?? null;
}

// Says why a clip can't be used, in plain words, or null when it is fine.
// `seconds` is null when the browser couldn't tell us the length.
export function clipProblem(
  kind: ClipKind | null,
  bytes: number,
  seconds: number | null,
): string | null {
  if (!kind) {
    return "That isn't a video we can play. Choose an MP4, WebM or MOV file.";
  }
  if (bytes === 0) {
    return "That file is empty. Choose another one.";
  }
  if (bytes > MAX_CLIP_BYTES) {
    return `That file is ${megabytes(bytes)} MB. Clips can be up to ${MAX_CLIP_MEGABYTES} MB. Try a shorter or smaller one.`;
  }
  if (seconds === null) {
    return "We couldn't read how long that video is. Try a different file, or record one here.";
  }
  if (seconds > MAX_CLIP_SECONDS + LENGTH_ALLOWANCE_SECONDS) {
    return `That clip is ${Math.ceil(seconds)} seconds long. Clips can be up to ${MAX_CLIP_SECONDS} seconds. Trim it and try again.`;
  }
  return null;
}

function megabytes(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1);
}

// Where a singer's file lives: always inside the folder named after them.
// The database refuses any other folder.
export function clipPath(userId: string, ext: string, now = Date.now()): string {
  return `${userId}/${now}.${ext}`;
}

// The public web address of a clip. Clips are public to watch, so this needs
// no sign-in and works the same on the server and in the browser.
export function clipPublicUrl(path: string): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${CLIP_BUCKET}/${safePath}`;
}

// Plain words for each "no" the database can give when saving or removing.
export function clipRefusal(code: string | undefined): string {
  switch (code) {
    case "not_signed_in":
      return "You're signed out. Sign in and try again.";
    case "not_your_file":
    case "no_file":
      return "We couldn't find the file you just sent. Please try again.";
    case "no_profile":
      return "We couldn't load your account. Sign out and back in.";
    case "no_clip":
      return "You have no clip to delete.";
    default:
      return "Something went wrong on our side. Please try again.";
  }
}
