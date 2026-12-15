/**
 * Edit the event page where it stands.
 *
 * The editor already redraws the event page beside its form. This script makes
 * that page the editor: click a heading, a line or a paragraph and type right
 * there. The form is still the source of truth. What is typed on the page is
 * copied into the matching box of the form when you click away, so saving,
 * drafts, previews and publishing work exactly as before, and the form stays one
 * click away for the things the page cannot do (pictures, dates, prices,
 * adding and moving sections).
 *
 * It is a plain-script rewrite of src/components/event/*.astro, because the
 * Astro components cannot run in the browser. When a section's layout changes
 * on the site, change it here too. A difference only affects the editor, never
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
  CMS.registerPreviewStyle(
    [
      "body{background:#f8f2e8}",
      "[data-key-path]{cursor:pointer}",
      "[contenteditable]{cursor:text;border-radius:6px;outline:none;transition:box-shadow .15s,background .15s}",
      "[contenteditable]:hover{box-shadow:0 0 0 2px rgba(217,119,6,.4)}",
      "[contenteditable]:focus{box-shadow:0 0 0 2px #c2410c;background:rgba(255,255,255,.7)}",
      "[data-ph]:empty:before{content:attr(data-ph);opacity:.4;font-style:italic}",
      ".oik-bar{position:fixed;left:14px;bottom:14px;z-index:60;display:flex;align-items:center;gap:10px;padding:8px 10px 8px 8px;border-radius:999px;background:#2a1a12;color:#fff;font:600 13px Manrope,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)}",
      ".oik-bar button{cursor:pointer;border:0;border-radius:999px;padding:7px 14px;background:#f59e0b;color:#2a1a12;font:inherit}",
      ".oik-bar span{opacity:.8;font-weight:500}",
      ".oik-tools{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:70;display:none;align-items:center;gap:4px;padding:6px;border-radius:10px;background:#2a1a12;box-shadow:0 6px 20px rgba(0,0,0,.3)}",
      ".oik-tools button{cursor:pointer;min-width:34px;height:32px;border:0;border-radius:7px;background:transparent;color:#fff;font:700 14px Manrope,system-ui,sans-serif}",
      ".oik-tools button:hover{background:rgba(255,255,255,.18)}",
      ".oik-tools input{width:220px;height:32px;border-radius:7px;border:0;padding:0 10px;font:500 13px Manrope,system-ui,sans-serif}",
    ].join(""),
    { raw: true },
  );

  // The form pane becomes a drawer, so the page gets the whole width. While it
  // is closed it is not hidden but parked behind the page, because the editor
  // only draws the boxes of a list item that is on screen, and the page needs
  // those boxes to copy text into.
  var style = document.createElement("style");
  style.textContent = [
    "body.oik-page-mode .content-editor .resizable-pane-group>.resizable-pane:has(.pane[data-mode=edit]){flex:0 0 0!important;width:0!important;min-width:0!important;overflow:visible!important}",
    "body.oik-page-mode .content-editor .resizable-pane-group>.resizable-pane:has(.pane[data-mode=preview]){flex:1 1 100%!important;position:relative;z-index:2}",
    "body.oik-page-mode .content-editor .resizable-pane-group>.resizable-handle{display:none!important}",
    "body.oik-page-mode .content-editor .pane[data-mode=edit]{position:fixed;top:150px;height:calc(100vh - 150px)!important;left:0;width:min(460px,92vw);z-index:1;pointer-events:none;background:var(--sui-primary-background-color,#fff)}",
    "body.oik-page-mode.oik-form-open .content-editor .pane[data-mode=edit]{top:56px;height:calc(100vh - 56px)!important;left:auto;right:0;z-index:40;pointer-events:auto;box-shadow:-10px 0 30px rgba(0,0,0,.3)}",
  ].join("\n");
  document.head.appendChild(style);

  var RICH =
    "[&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_li+li]:mt-1 [&_a]:font-medium [&_a]:text-sindoor-700 [&_a]:underline [&_strong]:font-semibold [&_strong]:text-ink";

  function React() {
    return CMS.React;
  }

  /* ---- copying what is typed on the page into the form ---- */

  function sleep(ms) {
    return new Promise(function (r) {
      setTimeout(r, ms);
    });
  }
  // One at a time, so two quick edits do not fight over focus.
  var queue = Promise.resolve();
  function enqueue(fn) {
    queue = queue.then(fn).catch(function (e) {
      console.error("[oikotaan editor]", e);
    });
  }
  function findField(path) {
    return document.querySelector(
      '.content-editor .pane[data-mode="edit"] .field[data-key-path="' + CSS.escape(path) + '"]',
    );
  }
  // The editor opens collapsed list items and draws their boxes when a
  // data-key-path element is clicked on the page, so ask it the same way.
  function reveal(doc, path) {
    var s = doc.createElement("span");
    s.setAttribute("data-key-path", path);
    doc.body.appendChild(s);
    s.dispatchEvent(new doc.defaultView.MouseEvent("click", { bubbles: true }));
    s.remove();
  }
  // The editor draws a list item's boxes only once they are scrolled into view,
  // so after asking for the item to open, scroll the form until the box shows.
  async function control(doc, path, selector) {
    var lastAsk = 0;
    var end = Date.now() + 15000;
    while (Date.now() < end) {
      var f = findField(path);
      var c = f && f.querySelector(selector);
      if (c) return c;
      // Asking again is harmless and needed: the first ask can come before the
      // list the item lives in has been drawn, and the editor then gives up.
      if (Date.now() - lastAsk > 1500) {
        lastAsk = Date.now();
        reveal(doc, path);
      }
      var sc = document.querySelector('.content-editor .pane[data-mode="edit"] .content');
      if (f) f.scrollIntoView({ block: "center" });
      else if (sc) sc.scrollTop = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2 ? 0 : sc.scrollTop + sc.clientHeight * 0.7;
      await sleep(150);
    }
    return null;
  }
  // Typing goes to the page, then to the form, and the form takes the focus
  // when it draws a box. Hand the focus back to whatever the person clicked
  // next, or drop it, so the next keystroke never lands in a hidden form box.
  async function keepFocus(doc, keep, work) {
    function restore() {
      var inForm = document.activeElement && document.activeElement.closest && document.activeElement.closest(".pane[data-mode=edit]");
      if (keep && keep.isConnected && keep.ownerDocument === doc) {
        if (!inForm) return;
        var sel = doc.getSelection();
        var range = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
        keep.focus({ preventScroll: true });
        if (range && keep.contains(range.startContainer)) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } else if (inForm && !document.body.classList.contains("oik-form-open")) {
        document.activeElement.blur();
      }
    }
    await work();
    restore();
    // The editor focuses the box a moment after drawing it, so check again.
    await sleep(450);
    restore();
  }
  function commitText(doc, keep, path, value) {
    return keepFocus(doc, keep, async function () {
      var input = await control(doc, path, "textarea, input:not([type=checkbox]):not([type=radio]):not([type=date]):not([type=number])");
      if (!input) return;
      var proto = input.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  // Rich text boxes are a different kind of editor. They take pasted HTML the
  // way they take anything pasted from a web page, so replace the whole box by
  // selecting it and pasting what was written on the page.
  function commitRich(doc, keep, path, htmlText) {
    return keepFocus(doc, keep, async function () {
      var box = await control(doc, path, '[contenteditable="true"]');
      if (!box) return;
      box.focus();
      getSelection().selectAllChildren(box);
      await sleep(150);
      var dt = new DataTransfer();
      dt.setData("text/html", htmlText);
      dt.setData("text/plain", htmlText.replace(/<[^>]+>/g, " "));
      box.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
      await sleep(150);
    });
  }

  // Whatever the browser's editing left behind, reduce it to the tags the rich
  // text boxes understand, with every loose line inside a paragraph.
  function cleanRich(raw) {
    var clean = DOMPurify.sanitize(raw, { ALLOWED_TAGS: ["p", "br", "strong", "b", "em", "i", "a", "ul", "ol", "li", "div"], ALLOWED_ATTR: ["href"] });
    var box = document.createElement("div");
    box.innerHTML = clean;
    box.querySelectorAll("b").forEach(function (n) {
      var s = document.createElement("strong");
      s.innerHTML = n.innerHTML;
      n.replaceWith(s);
    });
    box.querySelectorAll("i").forEach(function (n) {
      var s = document.createElement("em");
      s.innerHTML = n.innerHTML;
      n.replaceWith(s);
    });
    box.querySelectorAll("div").forEach(function (n) {
      var p = document.createElement("p");
      p.innerHTML = n.innerHTML;
      n.replaceWith(p);
    });
    var out = document.createElement("div");
    var run = null;
    Array.prototype.slice.call(box.childNodes).forEach(function (n) {
      var block = n.nodeType === 1 && /^(P|UL|OL)$/.test(n.tagName);
      if (block) {
        run = null;
        out.appendChild(n);
      } else {
        if (!run) {
          run = document.createElement("p");
          out.appendChild(run);
        }
        run.appendChild(n);
      }
    });
    out.querySelectorAll("p").forEach(function (p) {
      if (!p.textContent.trim() && !p.querySelector("br")) p.remove();
    });
    return out.innerHTML;
  }

  /* ---- editable pieces of the page ---- */

  function textKey(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      e.currentTarget.textContent = e.currentTarget.getAttribute("data-orig") || "";
      e.currentTarget.blur();
    }
  }
  function textBlur(e) {
    var el = e.currentTarget;
    var value = el.textContent.replace(/\s+/g, " ").trim();
    if (value === (el.getAttribute("data-orig") || "")) return;
    var doc = el.ownerDocument;
    var path = el.getAttribute("data-key-path");
    var keep = e.relatedTarget;
    enqueue(function () {
      return commitText(doc, keep, path, value);
    });
  }
  // A short plain-text value, edited where it stands.
  function t(tag, cls, text, path, ph) {
    if (!text && text !== 0 && !ph) return null;
    return React().createElement(
      tag,
      {
        className: cls,
        "data-key-path": path,
        "data-orig": text ? String(text) : "",
        "data-ph": text ? undefined : ph,
        contentEditable: "plaintext-only",
        suppressContentEditableWarning: true,
        spellCheck: true,
        tabIndex: 0,
        onKeyDown: textKey,
        onBlur: textBlur,
      },
      text ? String(text) : undefined,
    );
  }

  var tools = {};
  function ensureTools(doc) {
    if (tools.doc === doc && tools.el.isConnected) return tools;
    var el = doc.createElement("div");
    el.className = "oik-tools";
    function btn(label, title, run) {
      var b = doc.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.title = title;
      b.addEventListener("mousedown", function (e) {
        e.preventDefault();
      });
      b.addEventListener("click", run);
      el.appendChild(b);
      return b;
    }
    btn("B", "Bold", function () {
      doc.execCommand("bold");
    });
    btn("I", "Italic", function () {
      doc.execCommand("italic");
    });
    btn("•", "Bulleted list", function () {
      doc.execCommand("insertUnorderedList");
    });
    btn("1.", "Numbered list", function () {
      doc.execCommand("insertOrderedList");
    });
    var input = doc.createElement("input");
    input.placeholder = "https://…  then press Enter";
    input.style.display = "none";
    var saved = null;
    btn("Link", "Add or remove a link", function () {
      var sel = doc.getSelection();
      if (sel.rangeCount && sel.anchorNode && sel.anchorNode.parentElement.closest("a")) {
        doc.execCommand("unlink");
        return;
      }
      saved = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
      if (!saved || saved.collapsed) return;
      input.style.display = "";
      input.value = "";
      input.focus();
    });
    input.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      var url = input.value.trim();
      input.style.display = "none";
      if (tools.target) tools.target.focus();
      if (e.key === "Enter" && url && saved) {
        var sel = doc.getSelection();
        sel.removeAllRanges();
        sel.addRange(saved);
        doc.execCommand("createLink", false, /^(https?:|mailto:|tel:|\/|#)/.test(url) ? url : "https://" + url);
      }
    });
    el.appendChild(input);
    doc.body.appendChild(el);
    tools = { doc: doc, el: el, input: input, target: null };
    return tools;
  }
  function richFocus(e) {
    var doc = e.currentTarget.ownerDocument;
    var tl = ensureTools(doc);
    tl.target = e.currentTarget;
    tl.el.style.display = "flex";
    doc.execCommand("defaultParagraphSeparator", false, "p");
  }
  function richBlur(e) {
    var el = e.currentTarget;
    var tl = tools;
    if (tl.el && e.relatedTarget && tl.el.contains(e.relatedTarget)) return;
    if (tl.el) tl.el.style.display = "none";
    if (el.getAttribute("data-dirty") !== "1") return;
    el.removeAttribute("data-dirty");
    var doc = el.ownerDocument;
    var path = el.getAttribute("data-key-path");
    var out = cleanRich(el.innerHTML);
    var keep = e.relatedTarget;
    enqueue(function () {
      return commitRich(doc, keep, path, out);
    });
  }
  function richKey(e) {
    if (e.key === "Enter") e.stopPropagation();
  }
  function richPaste(e) {
    // Pasted web pages carry their own fonts and colours; keep only the words.
    e.preventDefault();
    var text = (e.clipboardData || window.clipboardData).getData("text/plain");
    e.currentTarget.ownerDocument.execCommand("insertText", false, text);
  }
  function richInput(e) {
    e.currentTarget.setAttribute("data-dirty", "1");
  }
  // Markdown from the rich text boxes, sanitised the same way the CMS does it,
  // and then edited where it stands.
  function rich(text, cls, path, ph) {
    if (!text && !ph) return null;
    var out = text ? DOMPurify.sanitize(marked.parse(String(text), { breaks: true })) : "";
    return React().createElement("div", {
      className: RICH + " " + cls,
      "data-key-path": path,
      "data-rich": "1",
      "data-ph": text ? undefined : ph,
      contentEditable: true,
      suppressContentEditableWarning: true,
      spellCheck: true,
      tabIndex: 0,
      onFocus: richFocus,
      onBlur: richBlur,
      onKeyDown: richKey,
      onPaste: richPaste,
      onInput: richInput,
      dangerouslySetInnerHTML: { __html: out },
    });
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
        ${t("h2", "display-heading text-3xl text-ink", heading, p + ".heading", "Section heading")}
        ${intro === "" ? null : rich(intro, "mt-4 text-lg leading-relaxed text-ink-soft", p + (p.indexOf("note") < 0 ? ".intro" : ".note"), "Add a short introduction")}
        <div class="mt-6">${body}</div>
      </div>
    </section>`;
  }

  function EventPreview(props) {
    var R = React();
    var formOpen = R.useState(false);
    // Page mode: the form is a drawer until it is asked for.
    R.useEffect(function () {
      document.body.classList.add("oik-page-mode");
      return function () {
        document.body.classList.remove("oik-page-mode", "oik-form-open");
      };
    }, []);
    R.useEffect(
      function () {
        document.body.classList.toggle("oik-form-open", formOpen[0]);
      },
      [formOpen[0]],
    );
    // Text and paragraphs are edited where they stand. Anything else with a
    // box in the form (pictures, dates, prices) opens the form at that box.
    function onPageClick(e) {
      var el = e.target.closest && e.target.closest("[data-key-path]");
      if (!el) return;
      if (el.isContentEditable) e.stopPropagation();
      else formOpen[1](true);
    }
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
            ${t("h2", "display-heading mt-3 text-3xl text-ink", s.heading, p + ".heading", "Section heading")}
            ${rich(s.body, "mt-5 text-lg leading-relaxed text-ink-soft", p + ".body", "Write the story here")}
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
                    ${t("h3", "mt-1 text-lg font-semibold text-ink", it.title, p + ".items." + j + ".title", "Title")}
                    ${rich(it.description, "mt-2 text-sm leading-relaxed text-ink-soft", p + ".items." + j + ".description", "Add a description")}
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
                  ${t("h3", "text-lg font-bold text-ink", day.label, p + ".days." + j + ".label", "Day")}
                  ${t("p", "mt-1 text-sm text-ink-soft", day.note, p + ".days." + j + ".note")}
                  <ol class="mt-5 space-y-4">
                    ${(day.items || []).map(
                      (it, k) => html`<li key=${k} class="grid grid-cols-[auto_1fr] gap-x-4 border-t border-sindoor-50 pt-4 first:border-0 first:pt-0">
                        ${t("span", "text-sm font-semibold tabular-nums text-sindoor-600", it.time, p + ".days." + j + ".items." + k + ".time", "Time")}
                        <div>
                          ${t("p", "font-medium text-ink", it.title, p + ".days." + j + ".items." + k + ".title", "What happens")}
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
                  ${t("h3", "text-lg font-bold text-sindoor-700", g.label, p + ".groups." + j + ".label", "Group name")}
                  ${t("p", "mt-1 text-sm text-ink-soft", g.note, p + ".groups." + j + ".note")}
                  <div class="mt-4 grid gap-3">
                    ${(g.items || []).map(
                      (it, k) => html`<article key=${k} class="flex items-start gap-4 rounded-xl border border-sindoor-100 bg-white p-4">
                        ${t("p", "w-[4.5rem] shrink-0 text-sm font-semibold tabular-nums text-sindoor-600", it.time, p + ".groups." + j + ".items." + k + ".time")}
                        <div class="min-w-0 flex-1">
                          ${t("h4", "font-semibold text-ink", it.title, p + ".groups." + j + ".items." + k + ".title", "Title")}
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
                  ${t("h3", "text-lg font-bold text-ink", m.name, p + ".meals." + j + ".name", "Meal name")}
                  ${t("p", "mt-1 text-sm font-medium text-sindoor-600", m.time, p + ".meals." + j + ".time")}
                  ${rich(m.note, "mt-2 text-sm leading-relaxed text-ink-soft", p + ".meals." + j + ".note")}
                  <ul class="mt-4 space-y-2 text-ink-soft">
                    ${(m.items || []).map(
                      (it, k) => html`<li key=${k} class="flex items-start gap-2">
                        <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold-500" />
                        <span>
                          ${t("span", "", it.name, p + ".meals." + j + ".items." + k + ".name", "Dish")}${it.note ? html`<span class="text-sm"> (${it.note})</span>` : null}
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
                    ${t("h4", "font-bold text-ink", x.name, p + ".tiers." + j + ".name", "Ticket name")}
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
                  ${t("p", "font-semibold text-ink", q.question, p + ".items." + j + ".question", "Question")}
                  ${rich(q.answer, "mt-2 leading-relaxed text-ink-soft", p + ".items." + j + ".answer", "Answer")}
                </div>`,
              )}
            </div>`,
          )}
        </div>`;
      }
      return null;
    }

    return html`<article onClickCapture=${onPageClick}>
      <header class="alpona-wash overflow-hidden border-b border-sindoor-100 bg-cream">
        <div class="mx-auto w-full max-w-5xl px-5 py-10">
          ${t("h1", "display-heading text-5xl text-ink", d.title, "title", "Event title")}
          ${t("p", "mt-2 text-2xl text-sindoor-700", d.titleBengali, "titleBengali", "Bengali title (optional)")}
          ${t("p", "mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft", d.summary, "summary", "A short introduction")}
          <dl class="mt-8 grid gap-6 sm:grid-cols-3">
            <div>
              <dt class="text-xs font-semibold tracking-wide text-ink-soft uppercase">When</dt>
              <dd class="mt-1 font-medium text-ink" data-key-path="date" tabindex="0">
                ${dateText(d.date, d.endDate)}
                ${t("span", "block font-normal text-ink-soft", d.time, "time", "Time")}
              </dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="text-xs font-semibold tracking-wide text-ink-soft uppercase">Where</dt>
              <dd class="mt-1 font-medium text-ink">
                ${t("span", "", d.venue, "venue", "Venue")}
                ${t("span", "block font-normal text-ink-soft", d.address, "address", "Address")}
              </dd>
            </div>
          </dl>
          ${d.image
            ? html`<img data-key-path="image" src=${img(d.image)} alt=${d.imageAlt || ""} class="mt-8 aspect-[4/3] w-full rounded-[2rem] object-cover shadow-card" />`
            : null}
        </div>
      </header>
      ${sections.map(renderSection)}
      <div class="oik-bar">
        <button type="button" onClick=${function () { formOpen[1](!formOpen[0]); }}>${formOpen[0] ? "Back to the page" : "Open the full form"}</button>
        <span>${formOpen[0] ? "Pictures, dates, prices and sections are in the form." : "Click any text on the page to edit it."}</span>
      </div>
    </article>`;
  }

  CMS.registerPreviewTemplate("events", EventPreview);
})();
