/**
 * The editor preview has to be laid out like the live page.
 *
 * public/admin/preview.js draws each editable page by hand, so it can fall
 * behind the Astro files that draw the real page: a section gets a second
 * column, a heading gets a bigger size on wide screens, and the preview keeps
 * showing the old shape. People then edit a page that looks different from
 * the one visitors see.
 *
 * This reads the layout classes (grid columns, widths, gaps, padding, text
 * sizes, and their sm:/md:/lg: forms) out of every site file the preview
 * stands in for, and fails when preview.js never uses one of them. It cannot
 * tell whether a class sits in the right place, only that it was not
 * forgotten, which is the mistake that actually happens. A new page or section
 * joins by adding its file to SITE below.
 */
import { readFileSync, readdirSync } from "node:fs";

const LAYOUT =
  /^((sm|md|lg|xl):)?(grid-cols-.+|grid|max-w-.+|gap-.+|py-.+|px-.+|pt-.+|pb-.+|text-(xs|sm|base|lg|[2-9]xl)|flex-col|flex|col-span-.+|space-y-.+|items-.+|order-.+|aspect-.+|divide-y|border-[tby])$/;

// The files whose pages have a preview in the editor.
const SITE = [
  "src/pages/events/[...slug].astro",
  "src/pages/about.astro",
  "src/pages/impact/index.astro",
  ...readdirSync("src/components/event").map((f) => `src/components/event/${f}`),
  ...readdirSync("src/components/home").map((f) => `src/components/home/${f}`),
];

// Layout the preview leaves out on purpose, with the reason. Keep it short.
const SKIPPED = new Set([
  // The homepage's event cards come from the Events collection, so the preview
  // shows a note in their place rather than a grid of them.
  "gap-7",
]);

const SPLIT = /[\s"'`=<>${}()+?,;]+/;
// Class names inside the quoted strings of a site file.
const siteClasses = (text) => {
  const found = new Set();
  for (const lit of text.match(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g) ?? []) {
    for (const t of lit.split(SPLIT)) if (LAYOUT.test(t)) found.add(t);
  }
  return found;
};
// preview.js writes its classes inside html templates, where quotes pair up
// unpredictably, so every word of it counts.
const previewClasses = (text) => new Set(text.split(SPLIT).filter((t) => LAYOUT.test(t)));

const preview = previewClasses(readFileSync("public/admin/preview.js", "utf8"));
const missing = [];
for (const file of SITE) {
  for (const cls of siteClasses(readFileSync(file, "utf8"))) {
    if (!preview.has(cls) && !SKIPPED.has(cls)) missing.push(`${file}: ${cls}`);
  }
}

if (missing.length === 0) {
  console.log("check-preview-layout: ok, the preview uses every layout class of the pages it stands in for");
} else {
  console.error("check-preview-layout: the editor preview is missing layout the live page has.\n");
  for (const m of missing) console.error("  " + m);
  console.error("\nAdd the class where public/admin/preview.js draws that part, so the preview matches the page.");
  process.exit(1);
}
