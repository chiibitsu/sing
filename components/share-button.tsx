"use client";

// The share button on a singer's page. On a phone it opens the phone's own
// share sheet. Elsewhere it copies the link. If neither works, it shows the
// link so it can be copied by hand.

import { useState } from "react";
import {
  COPY_IT_YOURSELF,
  LINK_COPIED,
  nextMethod,
  profileUrl,
  shareButtonLabel,
  shareMethod,
  type ShareMethod,
} from "@/lib/share";

export type ShareButtonProps = {
  singerId: string;
  title: string;
  line: string;
  isSelf: boolean;
};

export function ShareButton({ singerId, title, line, isSelf }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [shownLink, setShownLink] = useState<string | null>(null);

  async function share() {
    const url = profileUrl(window.location.origin, singerId);
    const device = {
      hasShareSheet: typeof navigator.share === "function",
      canCopy: typeof navigator.clipboard?.writeText === "function",
    };
    setCopied(false);
    setShownLink(null);

    let method: ShareMethod | null = shareMethod(device);
    while (method) {
      try {
        if (method === "sheet") {
          await navigator.share({ title, text: line, url });
        } else if (method === "copy") {
          await navigator.clipboard.writeText(url);
          setCopied(true);
        } else {
          setShownLink(url);
        }
        return;
      } catch (error) {
        // Closing the share sheet without sharing is fine. Say nothing.
        if (method === "sheet" && error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        method = nextMethod(method, device);
      }
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" className="btn" onClick={share}>
        {shareButtonLabel(isSelf)}
      </button>
      {copied ? (
        <p role="status" className="notice-ok">
          {LINK_COPIED}
        </p>
      ) : null}
      {shownLink ? (
        <label className="flex w-full flex-col gap-1 text-sm font-semibold">
          {COPY_IT_YOURSELF}
          <input
            className="field"
            readOnly
            value={shownLink}
            onFocus={(event) => event.currentTarget.select()}
          />
        </label>
      ) : null}
    </div>
  );
}
