"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ClipPlayer } from "@/components/clip-player";
import { ClipRecorder } from "@/components/clip-recorder";
import {
  CLIP_BUCKET,
  MAX_CLIP_MEGABYTES,
  MAX_CLIP_SECONDS,
  clipKind,
  clipPath as newClipPath,
  clipProblem,
  clipPublicUrl,
  clipRefusal,
  type ClipKind,
} from "@/lib/clips";
import { grabCover } from "@/lib/cover-frame";
import { COVER_ADDED, COVER_BUCKET, COVER_MIME, coverPath } from "@/lib/covers";

type Notice = { ok: boolean; text: string } | null;

// Everything a singer can do with their clip: add one, watch it, delete it.
// One clip per singer. To change it, they delete it and add a new one, so
// the "add" form only shows when there is no clip.
export function ClipManager({
  userId,
  clipPath,
}: {
  userId: string;
  clipPath: string | null;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"checking" | "sending" | "deleting" | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  // A clip that went up before covers existed has none. The first time its
  // owner opens this page, make one from the clip that is already up, so
  // they never have to delete and add it again. Runs once per clip.
  const coverCheckedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!clipPath || coverCheckedFor.current === clipPath) return;
    coverCheckedFor.current = clipPath;
    const address = clipPublicUrl(clipPath);
    if (!address) return;
    void (async () => {
      try {
        const supabase = createClient();
        const { data: mine, error } = await supabase.storage.from(COVER_BUCKET).list(userId);
        // Only when we are sure there is none: never replace a cover here.
        if (error || !mine || mine.length > 0) return;
        const saved = await saveCover(supabase, userId, address);
        if (saved) {
          setNotice((current) => current ?? { ok: true, text: COVER_ADDED });
        }
      } catch (err) {
        console.error("Could not check for a cover", err);
      }
    })();
  }, [clipPath, userId]);

  // Sends a checked video to storage, then tells the database about it.
  // The database is what pays the first-clip coins, never this page.
  async function sendClip(video: Blob, kind: ClipKind) {
    setBusy("sending");
    setNotice(null);
    try {
      const supabase = createClient();
      const path = newClipPath(userId, kind.ext);

      // A folder holds one file at a time. If an earlier delete left a file
      // behind, clear it first so this upload is not refused.
      const { data: leftovers } = await supabase.storage.from(CLIP_BUCKET).list(userId);
      if (leftovers && leftovers.length > 0) {
        await supabase.storage
          .from(CLIP_BUCKET)
          .remove(leftovers.map((file) => `${userId}/${file.name}`));
      }

      const { error: uploadError } = await supabase.storage
        .from(CLIP_BUCKET)
        .upload(path, video, { contentType: kind.mime, upsert: false });
      if (uploadError) {
        console.error("Clip upload failed", uploadError);
        setNotice({
          ok: false,
          text: "Your clip didn't upload. Check your connection and that you're signed in, then try again.",
        });
        return;
      }

      const { data, error } = await supabase.rpc("register_clip", { p_path: path });
      const result = data as { ok: boolean; code?: string; reward?: number } | null;
      if (error || !result?.ok) {
        console.error("Saving the clip failed", error ?? result);
        // Don't leave a file behind that no clip points to.
        const { error: tidyError } = await supabase.storage.from(CLIP_BUCKET).remove([path]);
        if (tidyError) console.error("Could not tidy up the unused file", tidyError);
        setNotice({ ok: false, text: clipRefusal(result?.code) });
        return;
      }

      // The clip is safely up. Now its cover picture, for shared links.
      await saveCover(supabase, userId, video);

      const reward = result.reward ?? 0;
      setNotice({
        ok: true,
        text:
          reward > 0
            ? `Your clip is up. You earned ${reward} coins.`
            : "Your clip is up.",
      });
      // Reload the page's data so the clip and the coin count are current.
      router.refresh();
    } catch (err) {
      console.error("Clip upload failed", err);
      setNotice({ ok: false, text: "Your clip didn't upload. Please try again." });
    } finally {
      setBusy(null);
    }
  }

  // Runs when a file is chosen: check it here first, then send it.
  async function onFileChosen(file: File) {
    setBusy("checking");
    setNotice(null);
    const kind = clipKind(file.type, file.name);
    // Only measure the length when the type and size are already fine.
    const early = clipProblem(kind, file.size, 0);
    const seconds = early ? 0 : await readSeconds(file);
    const problem = early ?? clipProblem(kind, file.size, seconds);
    if (problem || !kind) {
      setBusy(null);
      setNotice({ ok: false, text: problem ?? "That file can't be used. Choose another one." });
      // Clear the picker so choosing the same file again still counts.
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    await sendClip(file, kind);
    if (fileInput.current) fileInput.current.value = "";
  }

  // Takes the clip down: first the database row, then the file itself.
  async function deleteClip() {
    if (!window.confirm("Delete your clip? People won't be able to watch it anymore.")) return;
    setBusy("deleting");
    setNotice(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("delete_clip");
      const result = data as { ok: boolean; code?: string; path?: string } | null;
      if (error || !result?.ok) {
        console.error("Deleting the clip failed", error ?? result);
        setNotice({ ok: false, text: clipRefusal(result?.code) });
        if (result?.code === "no_clip") router.refresh();
        return;
      }
      if (result.path) {
        const { error: removeError } = await supabase.storage
          .from(CLIP_BUCKET)
          .remove([result.path]);
        // The clip is already off the site; only the stored file lingers.
        if (removeError) console.error("Could not remove the clip file", removeError);
      }
      // The cover goes with the clip it was taken from.
      const { error: coverError } = await supabase.storage
        .from(COVER_BUCKET)
        .remove([coverPath(userId)]);
      if (coverError) console.error("Could not remove the cover", coverError);
      setNotice({ ok: true, text: "Your clip is deleted. You can add a new one any time." });
      router.refresh();
    } catch (err) {
      console.error("Deleting the clip failed", err);
      setNotice({ ok: false, text: "We couldn't delete your clip. Please try again." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {clipPath ? (
        <section className="card flex flex-col gap-3">
          <ClipPlayer path={clipPath} />
          <p className="text-sm opacity-70">
            Want a different clip? Delete this one, then add a new one.
          </p>
          <button
            type="button"
            onClick={deleteClip}
            disabled={busy !== null}
            className="btn"
          >
            {busy === "deleting" ? "Deleting…" : "Delete clip"}
          </button>
        </section>
      ) : (
        <section className="card flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-semibold">Choose a video</span>
            <span className="text-sm opacity-70">
              MP4, WebM or MOV. Up to {MAX_CLIP_SECONDS} seconds and {MAX_CLIP_MEGABYTES} MB.
            </span>
            <input
              ref={fileInput}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
              disabled={busy !== null}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void onFileChosen(file);
              }}
              className="field"
            />
          </label>
          {busy === "checking" ? <p className="text-sm">Checking your video…</p> : null}
          {busy === "sending" ? (
            <p className="text-sm">Uploading your clip… keep this page open.</p>
          ) : null}
          <hr className="border-black/10" />
          <ClipRecorder disabled={busy !== null} onUse={(video, kind) => void sendClip(video, kind)} />
        </section>
      )}

      {notice ? (
        <p role="status" className={notice.ok ? "notice-ok" : "notice-bad"}>
          {notice.text}
        </p>
      ) : null}
    </div>
  );
}

// Takes a still picture from the clip and stores it as the singer's cover.
// The clip is a file just chosen or recorded, or the address of one that is
// already up. Never gets in the way: if any step fails, the clip is still up
// and shared links show the plain picture. Says whether a cover was saved.
async function saveCover(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  video: Blob | string,
): Promise<boolean> {
  try {
    const path = coverPath(userId);
    // One cover at one address. Clear the old one first, whether or not a
    // new one can be made: a cover from an earlier clip must never stand in
    // for this one.
    await supabase.storage.from(COVER_BUCKET).remove([path]);
    const cover = await grabCover(video);
    if (!cover) return false;
    const { error } = await supabase.storage
      .from(COVER_BUCKET)
      .upload(path, cover, { contentType: COVER_MIME, upsert: false });
    if (error) {
      console.error("Could not save the cover", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Could not make the cover", err);
    return false;
  }
}

// Asks the browser how long a video is, in seconds, without uploading it.
// Gives null when the browser can't tell (a broken file, or a kind of video
// this browser can't open).
function readSeconds(file: Blob): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let done = false;
    const finish = (seconds: number | null) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    // Don't leave the singer waiting forever on a file that never loads.
    const timer = window.setTimeout(() => finish(null), 10000);

    const report = () => {
      if (Number.isFinite(video.duration)) finish(video.duration);
    };
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => {
      if (Number.isFinite(video.duration)) {
        finish(video.duration);
      } else {
        // Some recordings don't carry their length up front. Jumping to the
        // far end makes the browser work it out.
        video.currentTime = Number.MAX_SAFE_INTEGER;
      }
    };
    video.ondurationchange = report;
    video.ontimeupdate = report;
    video.onerror = () => finish(null);
    video.src = url;
  });
}
