/**
 * The live preview beside the editor form for event pages.
 *
 * It redraws the event page from what is typed, using the site's own styles,
 * and every piece of text carries data-key-path, so clicking it in the preview
 * jumps to the matching box in the form. That click-to-edit is the closest the
 * editor gets to editing the page in place.
 *
 * This is a plain-script rewrite of src/components/event/*.astro, because the
 * Astro components cannot run in the browser. When a section's layout changes
 * on the site, change it here too. A difference only affects the preview, never
 * the published page.
 *
 * Loaded from src/pages/admin/index.astro after the CMS script. `html`, `marked`
 * and `DOMPurify` are globals that the CMS provides.
 */
(function () {
  if (!window.CMS || !window.html) return;

  var cssUrl = window.OIKOTAAN_PREVIEW_CSS;
  CMS.registerPreviewStyle(
    "https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Manrope:wght@400;500;600;700;800&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@400;600&display=swap",
  );
  if (cssUrl) CMS.registerPreviewStyle(cssUrl);
  // The preview pane is narrower than a phone in landscape, so a few site rules
  // that assume a full page need a nudge.
  CMS.registerPreviewStyle("body{background:#f8f2e8}[data-key-path]{cursor:pointer}", { raw: true });

  var RICH =
    "[&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_li+li]:mt-1 [&_a]:font-medium [&_a]:text-sindoor-700 [&_a]:underline [&_strong]:font-semibold [&_strong]:text-ink";

  // Markdown from the rich text boxes, sanitised the same way the CMS does it.
  function rich(text, cls, path) {
    if (!text) return null;
    var out = DOMPurify.sanitize(marked.parse(String(text), { breaks: true }));
    return html`<div
      class=${RICH + " " + cls}
      data-key-path=${path}
      tabindex="0"
      dangerouslySetInnerHTML=${{ __html: out }}
    />`;
  }
  // A short plain-text value that opens its box when clicked.
  function t(tag, cls, text, path) {
    if (!text && text !== 0) return null;
    return React().createElement(tag, { className: cls, "data-key-path": path, tabIndex: 0 }, text);
  }
  function React() {
    return CMS.React;
  }

  function dateText(date, endDate) {
    if (!date) return "";
    function parse(d) {
      var p = String(d).slice(0, 10).split("-");
      return new Date(+p[0], +p[1] - 1, +p[2]);
    }
    var o = { weekday: "long", month: "long", day: "numeric", year: "numeric" };
    var a = parse(date).toLocaleDateString("en-US", o);
    if (!endDate || String(endDate).slice(0, 10) === String(date).slice(0, 10)) return a;
    return a + " to " + parse(endDate).toLocaleDateString("en-US", o);
  }

  function shell(heading, intro, p, tone, body) {
    return html`<section class=${"border-t border-sindoor-100 py-10 " + (tone === "white" ? "bg-paper" : "")}>
      <div class="mx-auto w-full max-w-5xl px-5">
        ${t("h2", "display-heading text-3xl text-ink", heading, p + ".heading")}
        ${rich(intro, "mt-4 text-lg leading-relaxed text-ink-soft", p + (p.indexOf("note") < 0 ? ".intro" : ".note"))}
        <div class="mt-6">${body}</div>
      </div>
    </section>`;
  }

  function EventPreview(props) {
    var entry = props.entry;
    var getAsset = props.getAsset;
    var d = entry.get("data").toJS();
    var img = function (src) {
      if (!src) return "";
      var a = getAsset(src);
      return (a && a.url) || src;
    };
    var sections = d.sections || [];

    function renderSection(s, i) {
      var p = "sections." + i;
      var key = "s" + i;
      if (s.type === "story") {
        return html`<section key=${key} class="border-t border-sindoor-100 bg-white py-10">
          <div class="mx-auto w-full max-w-5xl px-5">
            <p class="eyebrow">Our story</p>
            ${t("h2", "display-heading mt-3 text-3xl text-ink", s.heading, p + ".heading")}
            ${rich(s.body, "mt-5 text-lg leading-relaxed text-ink-soft", p + ".body")}
            ${s.image
              ? html`<img
                  data-key-path=${p + ".image"}
                  src=${img(s.image)}
                  alt=${s.imageAlt || ""}
                  class="mt-6 aspect-[4/3] w-full rounded-[2rem] object-cover shadow-card"
                />`
              : null}
          </div>
        </section>`;
      }
      if (s.type === "highlights") {
        return html`<div key=${key}>
          ${shell(
            s.heading,
            s.intro,
            p,
            "white",
            html`<div class="grid gap-5 sm:grid-cols-2">
              ${(s.items || []).map(
                (it, j) => html`<article
                  key=${j}
                  class="flex flex-col overflow-hidden rounded-2xl border border-sindoor-100 bg-cream"
                >
                  ${it.image
                    ? html`<img
                        data-key-path=${p + ".items." + j + ".image"}
                        src=${img(it.image)}
                        alt=${it.imageAlt || ""}
                        class="aspect-[16/10] w-full object-cover"
                      />`
                    : null}
                  <div class="p-5">
                    <span class="font-serif text-xl text-marigold-600">${String(j + 1).padStart(2, "0")}</span>
                    ${t("p", "mt-2 text-xs font-semibold tracking-wide text-sindoor-600 uppercase", it.kicker, p + ".items." + j + ".kicker")}
                    ${t("h3", "mt-1 text-lg font-semibold text-ink", it.title, p + ".items." + j + ".title")}
                    ${rich(it.description, "mt-2 text-sm leading-relaxed text-ink-soft", p + ".items." + j + ".description")}
                  </div>
                </article>`,
              )}
            </div>`,
          )}
        </div>`;
      }
      if (s.type === "schedule") {
        return html`<div key=${key}>
          ${shell(
            s.heading,
            s.note,
            p + ".note",
            "cream",
            html`<div class="grid gap-6">
              ${(s.days || []).map(
                (day, j) => html`<div key=${j} class="rounded-2xl border border-sindoor-100 bg-white p-6">
                  ${t("h3", "text-lg font-bold text-ink", day.label, p + ".days." + j + ".label")}
                  ${t("p", "mt-1 text-sm text-ink-soft", day.note, p + ".days." + j + ".note")}
                  <ol class="mt-5 space-y-4">
                    ${(day.items || []).map(
                      (it, k) => html`<li key=${k} class="grid grid-cols-[auto_1fr] gap-x-4 border-t border-sindoor-50 pt-4 first:border-0 first:pt-0">
                        ${t("span", "text-sm font-semibold tabular-nums text-sindoor-600", it.time, p + ".days." + j + ".items." + k + ".time")}
                        <div>
                          ${t("p", "font-medium text-ink", it.title, p + ".days." + j + ".items." + k + ".title")}
                          ${rich(it.description, "mt-1 text-sm leading-relaxed text-ink-soft", p + ".days." + j + ".items." + k + ".description")}
                        </div>
                      </li>`,
                    )}
                  </ol>
                </div>`,
              )}
            </div>`,
          )}
        </div>`;
      }
      if (s.type === "programs") {
        return html`<div key=${key}>
          ${shell(
            s.heading,
            s.intro,
            p,
            "cream",
            html`<div class="space-y-8">
              ${(s.groups || []).map(
                (g, j) => html`<div key=${j}>
                  ${t("h3", "text-lg font-bold text-sindoor-700", g.label, p + ".groups." + j + ".label")}
                  ${t("p", "mt-1 text-sm text-ink-soft", g.note, p + ".groups." + j + ".note")}
                  <div class="mt-4 grid gap-3">
                    ${(g.items || []).map(
                      (it, k) => html`<article key=${k} class="flex items-start gap-4 rounded-xl border border-sindoor-100 bg-white p-4">
                        ${t("p", "w-[4.5rem] shrink-0 text-sm font-semibold tabular-nums text-sindoor-600", it.time, p + ".groups." + j + ".items." + k + ".time")}
                        <div class="min-w-0 flex-1">
                          ${t("h4", "font-semibold text-ink", it.title, p + ".groups." + j + ".items." + k + ".title")}
                          ${t("p", "mt-0.5 text-sm font-medium text-ink-soft", it.performer, p + ".groups." + j + ".items." + k + ".performer")}
                          ${rich(it.description, "mt-1 text-sm leading-relaxed text-ink-soft", p + ".groups." + j + ".items." + k + ".description")}
                        </div>
                        ${it.image
                          ? html`<img src=${img(it.image)} alt=${it.imageAlt || ""} class="h-16 w-16 shrink-0 rounded-lg object-cover" />`
                          : null}
                      </article>`,
                    )}
                  </div>
                </div>`,
              )}
            </div>`,
          )}
        </div>`;
      }
      if (s.type === "menu") {
        return html`<div key=${key}>
          ${shell(
            s.heading,
            s.note,
            p + ".note",
            "white",
            html`<div class="grid gap-6 sm:grid-cols-2">
              ${(s.meals || []).map(
                (m, j) => html`<div key=${j} class="flex flex-col rounded-2xl border border-sindoor-100 bg-cream p-6">
                  ${t("h3", "text-lg font-bold text-ink", m.name, p + ".meals." + j + ".name")}
                  ${t("p", "mt-1 text-sm font-medium text-sindoor-600", m.time, p + ".meals." + j + ".time")}
                  ${rich(m.note, "mt-2 text-sm leading-relaxed text-ink-soft", p + ".meals." + j + ".note")}
                  <ul class="mt-4 space-y-2 text-ink-soft">
                    ${(m.items || []).map(
                      (it, k) => html`<li key=${k} class="flex items-start gap-2" data-key-path=${p + ".meals." + j + ".items." + k + ".name"} tabindex="0">
                        <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold-500" />
                        <span>
                          ${it.name}${it.note ? html`<span class="text-sm"> (${it.note})</span>` : null}
                          ${it.nonVeg
                            ? html`<span class="ml-1.5 rounded bg-sindoor-50 px-1.5 py-0.5 text-xs font-semibold text-sindoor-700">non-veg</span>`
                            : null}
                        </span>
                      </li>`,
                    )}
                  </ul>
                </div>`,
              )}
            </div>`,
          )}
        </div>`;
      }
      if (s.type === "registration") {
        var price = function (x) {
          return (x.price && x.price.trim()) || (x.amount === undefined || x.amount === null || x.amount === "" ? "" : x.amount === 0 ? "Free" : "$" + x.amount);
        };
        return html`<div key=${key}>
          ${shell(
            s.heading,
            s.intro,
            p,
            "white",
            html`<div>
              ${t("p", "mb-6 rounded-xl border border-marigold-400 bg-marigold-300/30 px-5 py-3 font-medium text-ink", s.deadline, p + ".deadline")}
              <div class="grid gap-4 sm:grid-cols-2">
                ${(s.tiers || []).map(
                  (x, j) => html`<div key=${j} class=${"flex flex-col rounded-2xl border bg-cream p-5 " + (x.highlight ? "border-sindoor-400 ring-2 ring-sindoor-200" : "border-sindoor-100")}>
                    ${t("h4", "font-bold text-ink", x.name, p + ".tiers." + j + ".name")}
                    <p class="mt-3 flex flex-wrap items-baseline gap-x-1.5">
                      <span class="text-3xl font-bold text-sindoor-700" data-key-path=${p + ".tiers." + j + ".amount"} tabindex="0">${price(x)}</span>
                      ${t("span", "text-sm text-ink-soft", x.unit, p + ".tiers." + j + ".unit")}
                    </p>
                    ${rich(x.description, "mt-3 text-sm leading-relaxed text-ink-soft", p + ".tiers." + j + ".description")}
                  </div>`,
                )}
              </div>
              ${s.url
                ? html`<a class="mt-6 inline-block rounded-md bg-sindoor-600 px-6 py-3 font-semibold text-white" data-key-path=${p + ".urlLabel"}>${s.urlLabel || "Register"}</a>`
                : null}
              ${rich(s.note, "mt-5 text-sm leading-relaxed text-ink-soft", p + ".note")}
              ${s.qrImage || s.zelleEmail
                ? html`<div class="mt-6 rounded-2xl border border-sindoor-100 bg-cream p-6 text-center">
                    ${t("h3", "text-xl font-bold text-ink", s.paymentHeading, p + ".paymentHeading")}
                    ${s.qrImage ? html`<img src=${img(s.qrImage)} alt=${s.qrAlt || ""} class="mx-auto mt-3 aspect-square w-full max-w-[220px] rounded-lg object-contain" />` : null}
                    ${t("p", "mt-3 text-sm text-ink-soft", s.qrCaption, p + ".qrCaption")}
                  </div>`
                : null}
            </div>`,
          )}
        </div>`;
      }
      if (s.type === "payment") {
        return html`<div key=${key}>
          ${shell(
            s.heading,
            s.intro,
            p,
            "cream",
            html`<div>
              ${s.qrImage ? html`<img src=${img(s.qrImage)} alt=${s.qrAlt || ""} class="mx-auto mb-4 aspect-square w-full max-w-[220px] rounded-lg object-contain" />` : null}
              <dl class="divide-y divide-sindoor-100 overflow-hidden rounded-2xl border border-sindoor-100 bg-white">
                ${(s.methods || []).map(
                  (m, j) => html`<div key=${j} class="grid gap-1 p-5">
                    ${t("dt", "text-sm font-semibold tracking-wide text-ink-soft uppercase", m.label, p + ".methods." + j + ".label")}
                    ${t("dd", "font-medium break-words text-ink", m.value, p + ".methods." + j + ".value")}
                  </div>`,
                )}
              </dl>
              ${rich(s.note, "mt-4 text-sm leading-relaxed text-ink-soft", p + ".note")}
            </div>`,
          )}
        </div>`;
      }
      if (s.type === "gallery") {
        return html`<div key=${key}>
          ${shell(
            s.heading,
            s.intro,
            p,
            "white",
            html`<div class="grid grid-cols-2 gap-3">
              ${(s.photos || []).map(
                (ph, j) => html`<img key=${j} data-key-path=${p + ".photos." + j + ".image"} src=${img(ph.image)} alt=${ph.alt || ""} class="aspect-[4/3] w-full rounded-2xl object-cover" />`,
              )}
            </div>`,
          )}
        </div>`;
      }
      if (s.type === "faq") {
        return html`<div key=${key}>
          ${shell(
            s.heading,
            "",
            p,
            "cream",
            html`<div class="divide-y divide-sindoor-100 border-y border-sindoor-100">
              ${(s.items || []).map(
                (q, j) => html`<div key=${j} class="py-4">
                  ${t("p", "font-semibold text-ink", q.question, p + ".items." + j + ".question")}
                  ${rich(q.answer, "mt-2 leading-relaxed text-ink-soft", p + ".items." + j + ".answer")}
                </div>`,
              )}
            </div>`,
          )}
        </div>`;
      }
      return null;
    }

    return html`<article>
      <header class="alpona-wash overflow-hidden border-b border-sindoor-100 bg-cream">
        <div class="mx-auto w-full max-w-5xl px-5 py-10">
          ${t("h1", "display-heading text-5xl text-ink", d.title || "Event title", "title")}
          ${t("p", "mt-2 text-2xl text-sindoor-700", d.titleBengali, "titleBengali")}
          ${t("p", "mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft", d.summary, "summary")}
          <dl class="mt-8 grid gap-6 sm:grid-cols-3">
            <div>
              <dt class="text-xs font-semibold tracking-wide text-ink-soft uppercase">When</dt>
              <dd class="mt-1 font-medium text-ink" data-key-path="date" tabindex="0">
                ${dateText(d.date, d.endDate)}
                ${d.time ? html`<span class="block font-normal text-ink-soft" data-key-path="time">${d.time}</span>` : null}
              </dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="text-xs font-semibold tracking-wide text-ink-soft uppercase">Where</dt>
              <dd class="mt-1 font-medium text-ink">
                ${t("span", "", d.venue, "venue")}
                ${t("span", "block font-normal text-ink-soft", d.address, "address")}
              </dd>
            </div>
          </dl>
          ${d.image
            ? html`<img data-key-path="image" src=${img(d.image)} alt=${d.imageAlt || ""} class="mt-8 aspect-[4/3] w-full rounded-[2rem] object-cover shadow-card" />`
            : null}
        </div>
      </header>
      ${sections.map(renderSection)}
    </article>`;
  }

  CMS.registerPreviewTemplate("events", EventPreview);
})();
