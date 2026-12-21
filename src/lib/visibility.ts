/**
 * Leaves out whatever the committee hid in the editor. Sections and the rows
 * inside them (a dish, a time, a question) each have a `hidden` switch; the
 * block stays in the file so it can be shown again, and the published page
 * never sees it.
 *
 * The event page, homepage and Community Impact use this. The registration prices are read from the
 * raw data on purpose: hiding a ticket box must not stop the form charging it.
 */
export function withoutHidden<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((x) => !(x && typeof x === "object" && (x as { hidden?: unknown }).hidden === true))
      .map(withoutHidden) as unknown as T;
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = withoutHidden(v);
    return out as T;
  }
  return value;
}

/** Blanks the parts of a section that were switched off, so it draws without them. */
export function withoutHiddenParts<T extends { type: string }>(section: T): T {
  const s = { ...section } as Record<string, unknown>;
  if (s.hideHeading) s.heading = "";
  if (s.hideIntro) s[s.type === "schedule" || s.type === "menu" ? "note" : "intro"] = undefined;
  if (s.hideImage) s.image = undefined;
  if (s.hideDeadline) s.deadline = undefined;
  if (s.hideButton) s.url = undefined;
  if (s.hideNote) s.note = undefined;
  if (s.hideQr) s.qrImage = s.qrCaption = undefined;
  return s as T;
}
