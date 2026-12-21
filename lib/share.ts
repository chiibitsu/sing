// Everything the "share my profile" button says and builds, kept free of
// the browser so it can be tested on its own.

const SITE_NAME = "Sign my Singer";

// The address of a singer's page, without the site in front.
export function profilePath(id: string): string {
  return `/singer/${id}`;
}

// The full link to paste. `origin` is the site the visitor is on right now,
// so a link shared from the live site points at the live site.
export function profileUrl(origin: string, id: string): string {
  return `${origin.replace(/\/+$/, "")}${profilePath(id)}`;
}

type Shared = {
  stageName: string | null | undefined;
  location: string | null | undefined;
  value: number;
};

const clean = (text: string | null | undefined) => (text ?? "").trim();

// The heading of a shared link. A profile with no stage name yet gets the
// site's name only, never a placeholder.
export function shareTitle(stageName: string | null | undefined): string {
  const name = clean(stageName);
  return name ? `${name} · ${SITE_NAME}` : SITE_NAME;
}

// The one line under the heading of a shared link.
export function shareLine({ stageName, location, value }: Shared): string {
  const name = clean(stageName);
  const place = clean(location);
  const who = name ? `Hear ${name} sing` : "A new singer";
  const from = place ? `, from ${place}` : "";
  return `${who}${from}. Worth ${value} coins on ${SITE_NAME}.`;
}

export function shareButtonLabel(isSelf: boolean): string {
  return isSelf ? "Share my profile" : "Share this singer";
}

export const LINK_COPIED = "Link copied. Paste it anywhere.";
export const COPY_IT_YOURSELF = "Copy this link to share:";

// How this device can share, best first: its own share sheet (phones),
// then copying the link, then just showing the link to copy by hand.
export type ShareMethod = "sheet" | "copy" | "show";

export function shareMethod(device: { hasShareSheet: boolean; canCopy: boolean }): ShareMethod {
  if (device.hasShareSheet) return "sheet";
  if (device.canCopy) return "copy";
  return "show";
}

// What to try next when a way of sharing fails. Closing the share sheet is
// a choice, not a failure, so nothing else is tried.
export function nextMethod(failed: ShareMethod, device: { canCopy: boolean }): ShareMethod | null {
  if (failed === "sheet") return device.canCopy ? "copy" : "show";
  if (failed === "copy") return "show";
  return null;
}
