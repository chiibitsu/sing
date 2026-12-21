// Takes one still picture out of a video, in the browser.
// Best effort: some phones hand back nothing, and then the answer is null
// and the singer simply has no cover.

import { COVER_MIME, COVER_QUALITY, coverMoment, coverSize } from "@/lib/covers";

const GIVE_UP_AFTER_MS = 8000;

export function grabCover(video: Blob): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(video);
    const player = document.createElement("video");
    let done = false;
    const finish = (cover: Blob | null) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      player.removeAttribute("src");
      player.load();
      URL.revokeObjectURL(url);
      resolve(cover);
    };
    const timer = window.setTimeout(() => finish(null), GIVE_UP_AFTER_MS);

    const draw = () => {
      const size = coverSize(player.videoWidth, player.videoHeight);
      if (!size) return finish(null);
      const canvas = document.createElement("canvas");
      canvas.width = size.width;
      canvas.height = size.height;
      const pen = canvas.getContext("2d");
      if (!pen) return finish(null);
      try {
        pen.drawImage(player, 0, 0, size.width, size.height);
        canvas.toBlob((cover) => finish(cover), COVER_MIME, COVER_QUALITY);
      } catch {
        finish(null);
      }
    };

    player.preload = "auto";
    player.muted = true;
    player.playsInline = true;
    player.onerror = () => finish(null);
    // Once the first frame is ready, jump to the moment we want. The picture
    // is taken when the jump lands.
    player.onloadeddata = () => {
      const moment = coverMoment(Number.isFinite(player.duration) ? player.duration : null);
      player.onseeked = draw;
      if (moment > 0) player.currentTime = moment;
      else draw();
    };
    player.src = url;
  });
}
