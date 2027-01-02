/**
 * Edit the site's pages where they stand: events, the homepage, About and
 * Community Impact.
 *
 * The editor already redraws the event page beside its form. This script makes
 * that page the editor: click a heading, a line or a paragraph and type right
 * there. The form is still the source of truth. What is typed on the page is
 * copied into the matching box of the form when you click away, so saving,
 * drafts, previews and publishing work exactly as before. Prices, dates, a
 * picture's description, the meat-or-fish mark and whole sections (add, move,
 * remove) are changed on the page too, by driving the form's own controls. The
 * form stays one click away for choosing a different picture and anything else.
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
      "body{padding-top:54px}",
      ".oik-bar{position:fixed;left:0;right:0;top:0;z-index:70;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px 10px;background:#2a1a12;color:#fff;font:600 13px Manrope,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)}",
      ".oik-bar button{cursor:pointer;min-width:34px;height:32px;padding:0 10px;border:0;border-radius:7px;background:rgba(255,255,255,.12);color:#fff;font:700 13px Manrope,system-ui,sans-serif}",
      ".oik-bar button:hover:not(:disabled){background:rgba(255,255,255,.3)}",
      ".oik-bar button:disabled{opacity:.3;cursor:default}",
      ".oik-bar button[aria-pressed=true]{background:#fff;color:#2a1a12}",
      ".oik-sec{scroll-margin-top:70px}",
      ".oik-bar .oik-main{background:#f59e0b;color:#2a1a12}",
      ".oik-bar .oik-hint{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.8;font-weight:500}",
      ".oik-sep{width:1px;height:20px;background:rgba(255,255,255,.25)}",
      ".oik-tools{display:flex;flex-wrap:wrap;align-items:center;gap:4px}",
      ".oik-slot{max-width:100%}",
      ".oik-tools:not([data-on]) button{opacity:.3;pointer-events:none}",
      ".oik-sec{position:relative}",
      ".oik-sbar{position:absolute;top:10px;right:12px;z-index:30;display:none;align-items:center;gap:4px;padding:4px 4px 4px 12px;border-radius:10px;background:#2a1a12;color:#fff;font:600 12px Manrope,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)}",
      ".oik-sec:hover>.oik-sbar,.oik-sbar.open{display:flex}",
      ".oik-sbar button,.oik-panel button{cursor:pointer;min-width:30px;height:28px;padding:0 8px;border:0;border-radius:7px;background:rgba(255,255,255,.14);color:#fff;font:700 13px Manrope,system-ui,sans-serif}",
      ".oik-sbar button:hover:not(:disabled),.oik-panel button:hover{background:rgba(255,255,255,.3)}",
      ".oik-sbar button:disabled{opacity:.3;cursor:default}",
      ".oik-sbar .oik-danger{background:#b91c1c}",
      ".oik-row{position:relative}",
      ".oik-rowbar{position:absolute;top:4px;right:4px;z-index:20;display:none;align-items:center;gap:3px;padding:3px;border-radius:8px;background:#2a1a12;color:#fff;font:600 11px Manrope,system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3)}",
      ".oik-row:hover:not(:has(.oik-row:hover))>.oik-rowbar,.oik-rowbar.open{display:flex}",
      "li.oik-row>.oik-rowbar{top:-26px;right:0}",
      ".oik-rowbar button{cursor:pointer;min-width:24px;height:24px;padding:0 6px;border:0;border-radius:6px;background:rgba(255,255,255,.14);color:#fff;font:700 12px Manrope,system-ui,sans-serif}",
      ".oik-rowbar button:hover:not(:disabled){background:rgba(255,255,255,.3)}",
      ".oik-rowbar button:disabled{opacity:.3;cursor:default}",
      ".oik-rowbar .oik-danger{background:#b91c1c}",
      ".oik-rowbar[data-hid],.oik-sbar[data-hid]{display:flex}",
      ".oik-row:has(>.oik-rowbar[data-hid])>*:not(.oik-rowbar),.oik-sec:has(>.oik-sbar[data-hid])>*:not(.oik-sbar){opacity:.35;filter:grayscale(1)}",
      ".oik-hidtag{padding:0 6px;font:700 11px Manrope,system-ui,sans-serif;color:#fbbf24}",
      ".oik-addrow{cursor:pointer;align-self:flex-start;margin-top:10px;border:1.5px dashed #c2410c;border-radius:10px;background:transparent;color:#9a3412;padding:6px 14px;font:700 12px Manrope,system-ui,sans-serif;opacity:.65}",
      ".oik-addrow:hover{opacity:1;background:rgba(194,65,12,.08)}",
      ".oik-add{position:relative;height:28px;margin:-14px 0;z-index:25;display:flex;justify-content:center;align-items:center}",
      ".oik-add>button{cursor:pointer;opacity:0;transition:opacity .15s;border:0;border-radius:999px;padding:5px 14px;background:#2a1a12;color:#fff;font:700 12px Manrope,system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25)}",
      ".oik-add:hover>button,.oik-add.open>button{opacity:1}",
      ".oik-panel{position:absolute;top:26px;left:50%;transform:translateX(-50%);z-index:40;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;width:min(560px,92vw);padding:10px;border-radius:12px;background:#2a1a12;box-shadow:0 10px 30px rgba(0,0,0,.35)}",
      ".oik-panel button{height:32px;padding:0 12px;font-weight:600}",
      ".oik-busy:after{content:'Working on it…';position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:90;padding:8px 16px;border-radius:999px;background:#f59e0b;color:#2a1a12;font:700 13px Manrope,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3)}",
      ".oik-part{position:relative}",
      ".oik-part.absolute{position:absolute}",
      ".oik-eye{position:absolute;top:-12px;right:0;z-index:35;opacity:0;cursor:pointer;border:0;border-radius:999px;padding:3px 10px;background:#2a1a12;color:#fff;font:700 11px Manrope,system-ui,sans-serif;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.25)}",
      ".oik-part:hover:not(:has(.oik-part:hover))>.oik-eye,.oik-part[data-hid]>.oik-eye,.oik-eye:focus{opacity:1}",
      ".oik-part[data-hid]>*:not(.oik-eye){opacity:.3;filter:grayscale(1)}",
      ".oik-pic{position:relative}",
      ".oik-picbar{position:absolute;left:10px;right:10px;bottom:10px;z-index:20;display:none;align-items:center;gap:8px;padding:6px;border-radius:12px;background:rgba(42,26,18,.93);color:#fff;font:600 12px Manrope,system-ui,sans-serif}",
      ".oik-pic:hover>.oik-picbar,.oik-picbar:focus-within{display:flex}",
      ".oik-picbar button{cursor:pointer;flex:none;height:28px;padding:0 12px;border:0;border-radius:8px;background:#f59e0b;color:#2a1a12;font:700 12px Manrope,system-ui,sans-serif}",
      ".oik-picbar label{flex:none;opacity:.75}",
      ".oik-alt{flex:1;min-width:0;padding:5px 8px;border-radius:6px;background:rgba(255,255,255,.14);color:#fff;font:500 12px Manrope,system-ui,sans-serif;white-space:nowrap;overflow:hidden}",
      ".oik-alt:focus{background:#fff;color:#2a1a12;white-space:normal}",
      ".oik-chip{cursor:pointer;border:0;font:inherit}",
      ".oik-icon{cursor:pointer;border:1px dashed #c2410c;border-radius:6px;background:transparent;color:#9a3412;padding:0 6px;font:600 11px Manrope,system-ui,sans-serif;opacity:0}",
      ".oik-icon.on{border-style:solid;background:#fde7cf}",
      ".oik-row:hover .oik-icon{opacity:1}",
      ".oik-vegbtn{cursor:pointer;margin-left:6px;border:1px dashed #c2410c;border-radius:6px;background:transparent;color:#9a3412;padding:0 6px;font:600 11px Manrope,system-ui,sans-serif;opacity:0}",
      "li:hover>span>.oik-vegbtn{opacity:1}",
      // The event hero clips its overflow, which cut the date box off at its bottom edge.
      ".alpona-wash:has(.oik-datebox){overflow:visible}",
      ".oik-datebox{position:absolute;z-index:40;margin-top:8px;padding:12px;border-radius:12px;background:#2a1a12;color:#fff;font:600 12px Manrope,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);display:grid;gap:8px}",
      ".oik-datebox input{height:32px;border-radius:7px;border:0;padding:0 8px;font:500 13px Manrope,system-ui,sans-serif}",
      ".oik-datebox button{cursor:pointer;height:30px;border:0;border-radius:8px;background:#f59e0b;color:#2a1a12;font:700 12px Manrope,system-ui,sans-serif}",
      ".oik-tools[data-inline] button:nth-child(n+3):not(.oik-clear){opacity:.3;pointer-events:none}",
      ".oik-tools .oik-look-red{color:#fca5a5}",
      ".oik-tools .oik-look-mark{background:#e8b75b;color:#2a1a12}",
      ".oik-bar select{height:32px;max-width:150px;border:0;border-radius:7px;background:#4a372e;color:#fff;font:700 13px Manrope,system-ui,sans-serif}",
      "@media (max-width:600px){.oik-bar .oik-hint{display:none}}",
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

  // Colours and sizes are kept in the text as {red}words{/red}. The site reads
  // the same marks in src/lib/markdown.ts.
  var LOOKS = { red: "colour", mark: "colour", small: "size", large: "size" };
  marked.use({
    extensions: [
      {
        name: "styled",
        level: "inline",
        start: function (src) {
          var m = src.match(/\{(?:red|mark|small|large)\}/);
          return m ? m.index : undefined;
        },
        tokenizer: function (src) {
          var m = /^\{(red|mark|small|large)\}([\s\S]+?)\{\/\1\}/.exec(src);
          if (m) return { type: "styled", raw: m[0], look: m[1], tokens: this.lexer.inlineTokens(m[2]) };
        },
        renderer: function (token) {
          return '<span class="tc-' + token.look + '">' + this.parser.parseInline(token.tokens) + "</span>";
        },
      },
    ],
  });

  /* ---- copying what is typed on the page into the form ---- */

  function sleep(ms) {
    return new Promise(function (r) {
      setTimeout(r, ms);
    });
  }
  // One at a time, so two quick edits do not fight over focus.
  var queue = Promise.resolve();
  function enqueue(fn, doc) {
    // Section changes take a moment, so say so on the page while they run.
    if (doc) doc.body.classList.add("oik-busy");
    queue = queue
      .then(fn)
      .catch(function (e) {
        console.error("[oikotaan editor]", e);
      })
      .then(function () {
        if (doc) doc.body.classList.remove("oik-busy");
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
  // `find` returns what is wanted, `ask` opens it on the page's behalf, `near`
  // returns the element to scroll to once the editor has started drawing it.
  async function until(doc, find, ask, near) {
    var lastAsk = 0;
    var end = Date.now() + 15000;
    while (Date.now() < end) {
      var found = find();
      if (found) return found;
      // Asking again is harmless and needed: the first ask can come before the
      // list the item lives in has been drawn, and the editor then gives up.
      if (Date.now() - lastAsk > 1500) {
        lastAsk = Date.now();
        ask();
      }
      var n = near && near();
      var sc = document.querySelector('.content-editor .pane[data-mode="edit"] .content');
      if (n) n.scrollIntoView({ block: "center" });
      else if (sc) sc.scrollTop = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2 ? 0 : sc.scrollTop + sc.clientHeight * 0.7;
      await sleep(150);
    }
    return null;
  }
  function control(doc, path, selector) {
    return until(
      doc,
      function () {
        var f = findField(path);
        return f && f.querySelector(selector);
      },
      function () {
        reveal(doc, path);
      },
      function () {
        var f = findField(path);
        if (f) return f;
        // The first box of a row or a group can sit above the part of the form
        // on screen, and the editor only draws what is on screen, so show the
        // top of whichever holds it.
        var m = path.match(/^(.*)\.(\d+)\.[^.]+$/);
        var l = m && listOf(m[1]);
        var row = l ? l.children[+m[2]] : findField(path.replace(/\.[^.]+$/, ""));
        return row && { scrollIntoView: function () { row.scrollIntoView({ block: "start" }); } };
      },
    );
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
      // Pasting over words keeps their list or link, so empty the box first.
      // The box takes Backspace as a key press: once for the words, again for
      // a bullet or number left behind.
      for (var n = 0; n < 4 && (n === 0 || box.querySelector("ul, ol, a, strong, em")); n++) {
        box.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", code: "Backspace", keyCode: 8, bubbles: true, cancelable: true }));
        await sleep(200);
      }
      if (!htmlText) return;
      var dt = new DataTransfer();
      dt.setData("text/html", htmlText);
      dt.setData("text/plain", htmlText.replace(/<[^>]+>/g, " "));
      box.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
      await sleep(150);
    });
  }

  function commitDate(doc, keep, path, value) {
    return keepFocus(doc, keep, async function () {
      var input = await control(doc, path, "input[type=date]");
      if (!input) return;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  // The yes/no switch of a box in the form is clicked, not typed into.
  function commitToggle(doc, keep, path, want) {
    return keepFocus(doc, keep, async function () {
      var sw = await control(doc, path, "[role=switch], input[type=checkbox]");
      if (!sw) return;
      var on = sw.getAttribute("aria-checked") === "true" || sw.checked === true;
      if (on !== want) sw.click();
    });
  }

  // A short list of choices is drawn in the form as radio buttons.
  function commitChoice(doc, path, value) {
    return keepFocus(doc, null, async function () {
      var r = await control(doc, path, "[role=radio], input[type=radio]");
      if (!r) return;
      var all = Array.prototype.slice.call(findField(path).querySelectorAll("[role=radio], input[type=radio]"));
      var want = all.filter(function (x) {
        return (x.value || x.getAttribute("data-value") || x.textContent || "").trim() === value;
      })[0];
      if (want) want.click();
    });
  }

  // The picture picker belongs to the form's picture box, so ask that box to
  // open it. The picker is a dialog that sits over the page, and the chosen
  // picture comes back to the page on its own.
  function openPicker(doc, path) {
    return keepFocus(doc, null, async function () {
      var b = await control(doc, path, 'button[aria-label^="Replace"], button[aria-label^="Select"], button[aria-label^="Choose"]');
      if (b) b.click();
    });
  }

  // Puts a picture back by its address, the way a person would type it into
  // the picker, or takes it away when there was none before.
  function commitImage(doc, path, value) {
    return keepFocus(doc, null, async function () {
      if (!value) {
        var gone = await control(doc, path, 'button[aria-label^="Remove"]');
        if (gone) gone.click();
        return;
      }
      await openPicker(doc, path);
      var find = async function (test) {
        for (var n = 0; n < 50; n++) {
          var hit = Array.prototype.slice.call(document.querySelectorAll("dialog[open] *, [role=dialog] *")).filter(test)[0];
          if (hit) return hit;
          await sleep(100);
        }
      };
      var labelled = function (re) {
        return function (e) {
          return /^(BUTTON)$/.test(e.tagName) && !e.disabled && re.test((e.getAttribute("aria-label") || e.textContent).trim());
        };
      };
      var tab = await find(function (e) {
        return /^(option|tab|button|radio)$/.test(e.getAttribute("role") || e.tagName.toLowerCase()) && /enter url/i.test(e.textContent);
      });
      if (!tab) return;
      tab.click();
      var input = await find(function (e) {
        return e.tagName === "INPUT" && (e.type === "url" || e.type === "text");
      });
      if (!input) return;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await sleep(200);
      var insert = await find(labelled(/^(insert|select|ok|choose)$/i));
      if (insert) insert.click();
      await sleep(400);
    });
  }

  /* ---- undo and redo ---- */

  // The form has no undo of its own, so each change made from the page is kept
  // here with the way to reverse it. Anything that cannot be reversed empties
  // the list: rows are found by position, so a gap would undo the wrong one.
  var past = [];
  var future = [];
  var changed = function () {};
  function record(op) {
    past.push(op);
    future = [];
    changed();
  }
  function forget() {
    past = [];
    future = [];
    changed();
  }
  function step(doc, back) {
    enqueue(async function () {
      var op = (back ? past : future).pop();
      if (!op) return;
      if ((await (back ? op.undo(doc) : op.redo(doc))) === false) return forget();
      (back ? future : past).push(op);
      changed();
    }, doc);
  }
  function setValue(doc, keep, kind, path, value) {
    if (kind === "rich") return commitRich(doc, keep, path, value);
    if (kind === "date") return commitDate(doc, keep, path, value);
    if (kind === "toggle") return commitToggle(doc, keep, path, value);
    if (kind === "choice") return commitChoice(doc, path, value);
    if (kind === "image") return commitImage(doc, path, value);
    return commitText(doc, keep, path, value);
  }
  function valueOp(kind, path, before, after) {
    return {
      undo: function (doc) {
        return setValue(doc, null, kind, path, before);
      },
      redo: function (doc) {
        return setValue(doc, null, kind, path, after);
      },
    };
  }
  // Every change of one box goes through here, so it can be taken back.
  function change(doc, keep, kind, path, before, after) {
    enqueue(async function () {
      await setValue(doc, keep, kind, path, after);
      record(valueOp(kind, path, before, after));
    }, doc);
  }

  // Changes typed or clicked straight into the form are not on the list, and
  // could move the rows the list points at.
  function handMade(e) {
    if (!e.isTrusted || !e.target.closest) return;
    var inForm = e.type !== "click" && e.target.closest(".content-editor .pane[data-mode=edit]");
    var item = e.type === "click" && e.target.closest("[role=menuitem]");
    var restore = e.type === "click" && e.target.closest("button");
    if (inForm || (item && /revert/i.test(item.textContent)) || (restore && restore.textContent.trim() === "Restore")) forget();
  }
  document.addEventListener("keydown", handMade, true);
  document.addEventListener("pointerdown", handMade, true);
  document.addEventListener("click", handMade, true);
  window.addEventListener("hashchange", forget);

  var SECTION_TYPES = [
    ["story", "Text and image"],
    ["highlights", "Highlights"],
    ["schedule", "Schedule"],
    ["programs", "Performers and programs"],
    ["menu", "Food and menu"],
    ["registration", "Registration and pricing"],
    ["payment", "Payment details"],
    ["gallery", "Photo gallery"],
    ["faq", "Questions and answers"],
  ];
  function typeLabel(type) {
    for (var i = 0; i < SECTION_TYPES.length; i++) if (SECTION_TYPES[i][0] === type) return SECTION_TYPES[i][1];
    return "Section";
  }
  // Sections, and every other list in the form (dishes, schedule times,
  // questions and so on), have the same rows with the same buttons.
  function listOf(path) {
    var f = findField(path);
    return f && f.querySelector(".item-list");
  }
  // The row of a list in the form, once the editor has drawn it.
  function listItem(doc, path, i) {
    return until(
      doc,
      function () {
        var l = listOf(path);
        var w = l && l.children[i];
        return w && w.querySelector(":scope > .item > .header") ? w : null;
      },
      function () {
        reveal(doc, path + "." + i);
      },
      function () {
        var l = listOf(path);
        return (l && l.children[i]) || findField(path);
      },
    );
  }
  async function pressItem(doc, path, i, selector) {
    var w = await listItem(doc, path, i);
    var b = w && w.querySelector(":scope > .item > .header " + selector);
    if (b && !b.disabled) b.click();
    await sleep(250);
  }
  async function pickMenu(label) {
    for (var n = 0; n < 30; n++) {
      var it = Array.prototype.slice.call(document.querySelectorAll("[role=menuitem]")).filter(function (e) {
        return e.getClientRects().length && e.textContent.trim().replace(/\s+/g, " ") === label;
      })[0];
      if (it) {
        it.click();
        return true;
      }
      await sleep(100);
    }
    return false;
  }
  async function removeItem(doc, path, i) {
    await pressItem(doc, path, i, "[aria-label=Remove]");
    // The editor may ask whether to remove it.
    for (var n = 0; n < 8; n++) {
      var ok = Array.prototype.slice.call(document.querySelectorAll("[role=dialog] button, [role=alertdialog] button, dialog[open] button")).filter(function (b) {
        return b.offsetParent !== null && /^(remove|delete|ok|confirm|yes)/i.test(b.textContent.trim());
      })[0];
      if (ok) {
        ok.click();
        return;
      }
      await sleep(100);
    }
  }
  // The editor's own Copy and Paste keep everything in a row, pictures and
  // nested rows included. The clipboard is swapped out while they run, so
  // whatever the person had copied stays where it was.
  async function withClipboard(name, stand, work) {
    var clip = navigator.clipboard;
    clip[name] = stand;
    try {
      return await work();
    } finally {
      delete clip[name];
    }
  }
  async function copyRow(doc, path, i) {
    var copied = null;
    await withClipboard(
      "writeText",
      async function (text) {
        copied = text;
      },
      async function () {
        await pressItem(doc, path, i, '[aria-label="List Item Options"]');
        if (!(await pickMenu("Copy"))) return;
        for (var n = 0; n < 20 && !copied; n++) await sleep(100);
      },
    );
    return copied;
  }
  async function pasteRow(doc, path, i, copied) {
    var button = await until(
      doc,
      function () {
        var l = listOf(path);
        return l && l.parentElement.querySelector(':scope > .toolbar button[aria-label="Paste Item"]');
      },
      function () {
        reveal(doc, path);
      },
      function () {
        return findField(path);
      },
    );
    if (!button) return false;
    var count = listOf(path).children.length;
    // The editor prefers the row it copied last unless this one looks newer.
    var data = JSON.parse(copied);
    data.id = "oik-" + Date.now();
    data.copiedAt = Date.now();
    var ok = await withClipboard(
      "readText",
      async function () {
        return JSON.stringify(data);
      },
      async function () {
        button.click();
        for (var n = 0; n < 40; n++) {
          await sleep(100);
          var l = listOf(path);
          if (l && l.children.length > count) return true;
        }
        return false;
      },
    );
    if (!ok) return false;
    for (var k = count; k > i; k--) await pressItem(doc, path, k, "[data-action=move-up]");
    return true;
  }
  // Taking an added row out again needs no copy (the editor cannot copy a row
  // that is still empty), and Redo simply adds it again. Anything typed in it
  // since is on the list after this and is redone after it.
  function addOp(path, i, again) {
    return {
      undo: function (doc) {
        return removeItem(doc, path, i);
      },
      redo: again,
    };
  }
  // Putting a removed row back pastes the copy taken before it went.
  function removeOp(path, i, copied) {
    return {
      undo: function (doc) {
        return pasteRow(doc, path, i, copied);
      },
      redo: async function (doc) {
        copied = await copyRow(doc, path, i);
        if (!copied) return false;
        await removeItem(doc, path, i);
      },
    };
  }
  async function deleteRow(doc, path, i) {
    var copied = await copyRow(doc, path, i);
    await removeItem(doc, path, i);
    if (copied) record(removeOp(path, i, copied));
    else forget();
  }
  async function moveRow(doc, path, i, by) {
    var arrow = function (n) {
      return "[data-action=move-" + (n < 0 ? "up" : "down") + "]";
    };
    await pressItem(doc, path, i, arrow(by));
    record({
      undo: function (d) {
        return pressItem(d, path, i + by, arrow(-by));
      },
      redo: function (d) {
        return pressItem(d, path, i, arrow(by));
      },
    });
  }

  // New sections can only be added at the end of the list, so add one there
  // and move it up to where it was asked for.
  async function addSection(doc, at, type, count) {
    if ((await putSection(doc, at, type, count)) === false) return;
    record(addOp("sections", at, function (d) {
      return putSection(d, at, type, count);
    }));
  }
  async function putSection(doc, at, type, count) {
    // The Add button sits in the toolbar above the rows, or below them once
    // the rows are open, so look at both.
    var add = await until(
      doc,
      function () {
        var l = listOf("sections");
        return l && l.parentElement.querySelector(":scope > .toolbar button[data-label^=Add]");
      },
      function () {},
      function () {
        return findField("sections");
      },
    );
    if (!add) return false;
    add.click();
    if (!(await pickMenu(typeLabel(type)))) return false;
    await sleep(400);
    for (var k = count; k > at; k--) await pressItem(doc, "sections", k, "[data-action=move-up]");
    var el = doc.querySelector('[data-oik-section="' + at + '"]');
    if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  // A new row goes at the end of its list. A list that offers several kinds of
  // row (sections) asks which; every other list just adds one.
  async function addRow(doc, path) {
    var at = await putRow(doc, path);
    if (at === false) return;
    record(addOp(path, at, function (d) {
      return putRow(d, path);
    }));
  }
  async function putRow(doc, path) {
    var add = await until(
      doc,
      function () {
        var l = listOf(path);
        return l && l.parentElement.querySelector(":scope > .toolbar button[data-label^=Add]");
      },
      function () {
        reveal(doc, path);
      },
      function () {
        return findField(path);
      },
    );
    if (!add) return false;
    var count = listOf(path).children.length;
    add.click();
    await sleep(500);
    return count;
  }

  // Whatever the browser's editing left behind, reduce it to the tags the rich
  // text boxes understand, with every loose line inside a paragraph.
  function cleanRich(raw) {
    var clean = DOMPurify.sanitize(raw, { ALLOWED_TAGS: ["p", "br", "strong", "b", "em", "i", "a", "ul", "ol", "li", "div", "span"], ALLOWED_ATTR: ["href", "class"] });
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
    // Coloured and sized words go to the form as marks around them.
    box.querySelectorAll("span").forEach(function (n) {
      var look = (n.className.match(/(?:^| )tc-(red|mark|small|large)(?: |$)/) || [])[1];
      if (look) {
        n.prepend("{" + look + "}");
        n.append("{/" + look + "}");
      }
      n.replaceWith.apply(n, Array.prototype.slice.call(n.childNodes));
    });
    box.querySelectorAll("[class]").forEach(function (n) {
      n.removeAttribute("class");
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
    return out.innerHTML.replace(/\{\/(red|mark|small|large)\}\{\1\}/g, "").replace(/\{(red|mark|small|large)\}\{\/\1\}/g, "");
  }

  // Gives the selected words a colour or size, or takes it off again. With no
  // name it clears everything: bold, italic, links, colour and size.
  function restyle(doc, box, name) {
    var sel = doc.getSelection();
    if (!box || !sel.rangeCount) return;
    var range = sel.getRangeAt(0);
    if (range.collapsed || !box.contains(range.commonAncestorContainer)) return;
    if (!name) {
      doc.execCommand("removeFormat");
      doc.execCommand("unlink");
      range = sel.getRangeAt(0);
    }
    var same = Object.keys(LOOKS)
      .filter(function (k) {
        return !name || LOOKS[k] === LOOKS[name];
      })
      .map(function (k) {
        return "span.tc-" + k;
      })
      .join(",");
    // Note the selected text before anything moves.
    var pieces = [];
    var walker = doc.createTreeWalker(box, 4);
    for (var node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!range.intersectsNode(node)) continue;
      var from = node === range.startContainer ? range.startOffset : 0;
      var to = node === range.endContainer ? range.endOffset : node.length;
      if (to > from) pieces.push({ node: node, from: from, to: to });
    }
    if (!pieces.length) return;
    var first = pieces[0].node.parentElement.closest(same);
    var off = !name || !!(first && first.classList.contains("tc-" + name));
    box.querySelectorAll(same).forEach(function (span) {
      var touched = pieces.some(function (p) {
        return span.contains(p.node);
      });
      if (touched) span.replaceWith.apply(span, Array.prototype.slice.call(span.childNodes));
    });
    var chosen = pieces.map(function (p) {
      var text = p.node;
      if (p.to < text.length) text.splitText(p.to);
      if (p.from > 0) text = text.splitText(p.from);
      if (!off) {
        var span = doc.createElement("span");
        span.className = "tc-" + name;
        text.replaceWith(span);
        span.appendChild(text);
      }
      return text;
    });
    sel.removeAllRanges();
    var again = doc.createRange();
    again.setStart(chosen[0], 0);
    again.setEnd(chosen[chosen.length - 1], chosen[chosen.length - 1].length);
    sel.addRange(again);
    box.setAttribute("data-dirty", "1");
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
    change(doc, keep, "text", path, el.getAttribute("data-orig") || "", value);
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

  // A price is typed as people say it: $40, 40 or Free. It goes to the form as
  // a plain number, or to the text override when the ticket has one.
  function moneyBlur(e) {
    var el = e.currentTarget;
    var v = el.textContent.replace(/\s+/g, " ").trim();
    var orig = el.getAttribute("data-orig") || "";
    if (v === orig) return;
    var num = /^free$/i.test(v) ? "0" : v.replace(/[$,\s]/g, "");
    if (el.getAttribute("data-mode") === "amount" && !/^\d+(\.\d+)?$/.test(num)) {
      el.textContent = orig;
      return;
    }
    var doc = el.ownerDocument;
    var path = el.getAttribute("data-key-path");
    var keep = e.relatedTarget;
    var amount = el.getAttribute("data-mode") === "amount";
    var value = amount ? num : v;
    var before = !amount ? orig : /^free$/i.test(orig) ? "0" : orig.replace(/[$,\s]/g, "");
    change(doc, keep, "text", path, before, value);
  }
  function money(text, path, mode, cls) {
    return React().createElement(
      "span",
      {
        className: cls || "text-3xl font-bold text-sindoor-700",
        "data-key-path": path,
        "data-mode": mode,
        "data-orig": text,
        "data-ph": text ? undefined : "Price",
        contentEditable: "plaintext-only",
        suppressContentEditableWarning: true,
        tabIndex: 0,
        onKeyDown: textKey,
        onBlur: moneyBlur,
      },
      text || undefined,
    );
  }
  var tools = {};
  function ensureTools(doc) {
    var slot = doc.querySelector(".oik-slot");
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
    [
      ["Red", "Red text (click again to take it off)", "red"],
      ["Highlight", "Marigold highlight (click again to take it off)", "mark"],
      ["A−", "Smaller words", "small"],
      ["A+", "Larger words", "large"],
      ["Clear", "Clear formatting: bold, italic, links, colour and size", null],
    ].forEach(function (x) {
      var b = btn(x[0], x[1], function () {
        restyle(doc, tools.target, x[2]);
      });
      b.className = x[2] ? "oik-look-" + x[2] : "oik-clear";
    });
    (slot || doc.body).appendChild(el);
    tools = { doc: doc, el: el, input: input, target: null };
    return tools;
  }
  function richFocus(e) {
    var doc = e.currentTarget.ownerDocument;
    var tl = ensureTools(doc);
    tl.target = e.currentTarget;
    if (e.currentTarget.getAttribute("data-dirty") !== "1") e.currentTarget.setAttribute("data-before", cleanRich(e.currentTarget.innerHTML));
    // A one-line piece of text only gets bold and italic.
    if (e.currentTarget.hasAttribute("data-inline")) tl.el.setAttribute("data-inline", "1");
    else tl.el.removeAttribute("data-inline");
    tl.el.setAttribute("data-on", "1");
    doc.execCommand("defaultParagraphSeparator", false, "p");
  }
  function richBlur(e) {
    var el = e.currentTarget;
    var tl = tools;
    if (tl.el && e.relatedTarget && tl.el.contains(e.relatedTarget)) return;
    if (tl.el) {
      tl.el.removeAttribute("data-on");
      tl.el.removeAttribute("data-inline");
    }
    if (el.getAttribute("data-dirty") !== "1") return;
    el.removeAttribute("data-dirty");
    var doc = el.ownerDocument;
    var path = el.getAttribute("data-key-path");
    var out = cleanRich(el.innerHTML);
    var keep = e.relatedTarget;
    change(doc, keep, "rich", path, el.getAttribute("data-before") || "", out);
  }
  function richKey(e) {
    if (e.key === "Enter") {
      e.stopPropagation();
      if (e.currentTarget.hasAttribute("data-inline")) {
        e.preventDefault();
        e.currentTarget.blur();
      }
    }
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

  // One line with bold and italic, for headings, names and the like. Same
  // editing as rich(), but without the paragraph around it and with Enter
  // ending the edit. Times, addresses, prices and links stay plain (t()).
  function line(tag, cls, text, path, ph) {
    if (!text && !ph) return null;
    return React().createElement(tag, {
      className: cls,
      "data-key-path": path,
      "data-rich": "1",
      "data-inline": "1",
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
      dangerouslySetInnerHTML: { __html: text ? DOMPurify.sanitize(marked.parseInline(String(text))) : "" },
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

  // `introKey` is what the section calls its opening words: intro, note or none.
  function shell(page, s, p, introKey, tone, body, embedded) {
    var head = page.part(p + ".hideHeading", s.hideHeading, "heading", line("h2", embedded ? "display-heading text-2xl text-ink sm:text-3xl" : "display-heading text-3xl text-ink sm:text-4xl", s.heading, p + ".heading", "Section heading"));
    var intro = introKey
      ? page.part(p + ".hideIntro", s.hideIntro, "introduction", rich(s[introKey], embedded ? "mt-3 leading-relaxed text-ink-soft" : "mt-4 text-lg leading-relaxed text-ink-soft", p + "." + introKey, "Add a short introduction"))
      : null;
    var inner = html`${head}${intro}<div class=${embedded ? "mt-6" : "mt-8"}>${body}</div>`;
    if (embedded) return html`<div class="scroll-mt-24">${inner}</div>`;
    return html`<section class=${"scroll-mt-24 border-t border-sindoor-100 py-12 sm:py-14 " + (tone === "white" ? "bg-paper" : "")}>
      <div class="mx-auto w-full max-w-5xl px-5 sm:px-8">${inner}</div>
    </section>`;
  }

  // What every editable page shares: the form drawer, the pictures, the rows of
  // a list, the date box and the bar at the bottom.
  function usePage(props) {
    var R = React();
    var formOpen = R.useState(false);
    var addAt = R.useState(null);
    var delAt = R.useState(null);
    var dateOpen = R.useState(false);
    var phone = R.useState(false);
    var picked = R.useRef(null);
    var drawn = R.useState(0);
    changed = function () {
      drawn[1](function (n) {
        return n + 1;
      });
    };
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
    // The date box closes on a click anywhere else, as people expect of a popup.
    // The "When" line itself is left out, because it toggles the box on its own.
    function awayFromDate(e) {
      if (!dateOpen[0]) return;
      if (e.target.closest && e.target.closest(".oik-datebox,[data-oik-when]")) return;
      dateOpen[1](false);
    }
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

    var at = function (path) {
      return path.split(".").reduce(function (o, k) {
        return o && o[k];
      }, d) || "";
    };
    R.useEffect(function () {
      var p = picked.current;
      if (!p || at(p.path) === p.before) return;
      picked.current = null;
      record(valueOp("image", p.path, p.before, at(p.path)));
    });

    // Open the form at one box. Used where a thing cannot be typed on the page.
    function choosePicture(path) {
      return function (e) {
        var doc = e.currentTarget.ownerDocument;
        picked.current = { path: path, before: at(path) };
        enqueue(function () {
          return openPicker(doc, path);
        }, doc);
      };
    }
    // A picture. Its description is typed right under it, and the button opens
    // the picture picker without leaving the page.
    function pic(path, src, altPath, alt, cls, key, wrapCls, bar) {
      // A row just added to the gallery has no picture yet; show where it goes.
      if (!src && bar)
        return html`<div key=${key} class="oik-row flex aspect-[4/3] w-full items-center justify-center rounded-2xl border-2 border-dashed border-sindoor-200 bg-cream">
          ${bar}
          <button type="button" class="oik-addrow" onClick=${choosePicture(path)}>Choose a picture</button>
        </div>`;
      if (!src) return null;
      return html`<div key=${key} class=${"oik-pic " + (bar ? "oik-row " : "") + (wrapCls || "")}>
        ${bar}
        <img src=${img(src)} alt=${alt || ""} class=${cls} />
        <div class="oik-picbar">
          <button type="button" onClick=${choosePicture(path)}>Replace picture</button>
          ${t("span", "oik-alt", alt, altPath, "Describe the picture for people who cannot see it")}
        </div>
      </div>`;
    }
    function toggleHidden(path, want) {
      return function (e) {
        var doc = e.currentTarget.ownerDocument;
        change(doc, null, "toggle", path, !want, want);
      };
    }
    function dateField(path, label, value, allowEmpty) {
      return html`<label class="grid gap-1">${label}
        <input type="date" data-was=${value ? String(value).slice(0, 10) : ""} defaultValue=${value ? String(value).slice(0, 10) : ""} onChange=${function (e) {
          var v = e.target.value;
          var doc = e.target.ownerDocument;
          var keep = e.target;
          if (!v && !allowEmpty) return;
          var before = e.target.getAttribute("data-was") || "";
          e.target.setAttribute("data-was", v);
          change(doc, keep, "date", path, before, v);
        }} />
      </label>`;
    }
    // The small bar on a row of a list (a dish, a time, a question): move it up
    // or down, or remove it. A row is removed only after a second click.
    function rowBar(path, i, list) {
      var count = (list || []).length;
      var hid = !!(list && list[i] && list[i].hidden);
      var key = path + "#" + i;
      var asking = delAt[0] === key;
      function run(fn) {
        return function (e) {
          var doc = e.currentTarget.ownerDocument;
          delAt[1](null);
          enqueue(function () {
            return fn(doc);
          }, doc);
        };
      }
      return html`<div class=${"oik-rowbar" + (asking ? " open" : "")} data-hid=${hid ? "1" : null}>
        ${hid ? html`<span class="oik-hidtag">Hidden</span>` : null}
        ${asking
          ? html`<span>Remove?</span>
              <button type="button" class="oik-danger" onClick=${run(function (doc) { return deleteRow(doc, path, i); })}>Yes</button>
              <button type="button" onClick=${function () { delAt[1](null); }}>No</button>`
          : html`<button type="button" title="Move up" disabled=${i === 0} onClick=${run(function (doc) { return moveRow(doc, path, i, -1); })}>↑</button>
              <button type="button" title="Move down" disabled=${i === count - 1} onClick=${run(function (doc) { return moveRow(doc, path, i, 1); })}>↓</button>
              <button type="button" title=${hid ? "Show on the website" : "Hide from the website"} onClick=${toggleHidden(path + "." + i + ".hidden", !hid)}>${hid ? "Show" : "Hide"}</button>
              <button type="button" title="Remove" onClick=${function () { delAt[1](key); addAt[1](null); }}>✕</button>`}
      </div>`;
    }
    function addBtn(path, label) {
      return html`<button type="button" class="oik-addrow" onClick=${function (e) {
        var doc = e.currentTarget.ownerDocument;
        enqueue(function () {
          return addRow(doc, path);
        }, doc);
      }}>+ ${label}</button>`;
    }

    // Any part of a page that can be left off the site: hover it for Hide.
    function part(path, hid, what, body, cls) {
      return html`<div class=${"oik-part " + (cls || "")} data-hid=${hid ? "1" : null}>
        <button type="button" class="oik-eye" onClick=${toggleHidden(path, !hid)}>${(hid ? "Show " : "Hide ") + what}</button>
        ${body}
      </div>`;
    }
    // The date as the page shows it, with its own small box for changing it.
    function when(d) {
      return html`<span data-oik-when="1" class="cursor-pointer rounded-md hover:bg-white/60" tabindex="0" title="Click to change the date" onClick=${function () { dateOpen[1](!dateOpen[0]); }}>${dateText(d.date, d.endDate) || "Pick a date"}</span>
        ${dateOpen[0]
          ? html`<div class="oik-datebox">
              ${dateField("date", "Start date", d.date, false)}
              ${dateField("endDate", "End date (leave empty for a one-day event)", d.endDate, true)}
              <button type="button" onClick=${function () { dateOpen[1](false); }}>Done</button>
            </div>`
          : null}`;
    }
    // Narrowing the preview is what a phone does to the page.
    function showPhone(doc, on) {
      var frame = doc.defaultView.frameElement;
      if (frame) {
        frame.style.width = on ? "390px" : "";
        frame.style.display = on ? "block" : "";
        frame.style.margin = on ? "0 auto" : "";
        // Cover the parked form, which would otherwise show down both sides.
        frame.style.boxShadow = on ? "0 0 0 100vmax #1e2125" : "";
      }
      phone[1](on);
    }
    function keys(e) {
      if (!(e.metaKey || e.ctrlKey) || String(e.key).toLowerCase() !== "z") return;
      // Inside a box the browser's own undo takes back the typing.
      if (e.target.isContentEditable || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      e.preventDefault();
      step(e.target.ownerDocument, !e.shiftKey);
    }
    function mounted(el) {
      if (!el) return;
      var doc = el.ownerDocument;
      ensureTools(doc);
      doc.onkeydown = keys;
      // The bar wraps on a narrow screen, so make room for however tall it is.
      var whole = el.parentElement;
      if (!whole.oikSized) {
        whole.oikSized = new doc.defaultView.ResizeObserver(function () {
          doc.body.style.paddingTop = whole.offsetHeight + "px";
        });
        whole.oikSized.observe(whole);
      }
    }
    function bar(hint, extra) {
      var go = function (back) {
        return function (e) {
          step(e.currentTarget.ownerDocument, back);
        };
      };
      return html`<div class="oik-bar">
        <button type="button" class="oik-main" onClick=${function () { formOpen[1](!formOpen[0]); }}>${formOpen[0] ? "Back to the page" : "Open the full form"}</button>
        <span class="oik-sep"></span>
        <button type="button" title="Undo (Ctrl or Cmd + Z)" disabled=${!past.length} onClick=${go(true)}>↶ Undo</button>
        <button type="button" title="Redo (Ctrl or Cmd + Shift + Z)" disabled=${!future.length} onClick=${go(false)}>↷ Redo</button>
        <span class="oik-sep"></span>
        <div class="oik-slot" ref=${mounted}></div>
        <span class="oik-sep"></span>
        ${extra || null}
        <button type="button" aria-pressed=${phone[0]} onClick=${function (e) { showPhone(e.currentTarget.ownerDocument, !phone[0]); }}>Phone view</button>
        <span class="oik-hint">${formOpen[0] ? "Everything on the page is also here in the form." : hint}</span>
      </div>`;
    }
    return { d: d, part: part, addAt: addAt, delAt: delAt, onPageClick: onPageClick, awayFromDate: awayFromDate, pic: pic, choosePicture: choosePicture, toggleHidden: toggleHidden, rowBar: rowBar, addBtn: addBtn, when: when, bar: bar };
  }

  function EventPreview(props) {
    var page = usePage(props);
    var d = page.d;
    var sections = d.sections || [];
    var off = d.hide || {};
    function top(key, what, body) {
      return page.part("hide." + key, !!off[key], what, body);
    }
    var addAt = page.addAt;
    var delAt = page.delAt;
    var onPageClick = page.onPageClick;
    var awayFromDate = page.awayFromDate;
    var pic = page.pic;
    var toggleHidden = page.toggleHidden;
    var rowBar = page.rowBar;
    var addBtn = page.addBtn;
    function toggleVeg(path, want) {
      return function (e) {
        var doc = e.currentTarget.ownerDocument;
        change(doc, null, "toggle", path, !want, want);
      };
    }
    var SECTION_CHIPS = SECTION_TYPES;
    // In the top bar: add a section where the screen is, or go to one.
    function addHere(e) {
      var doc = e.currentTarget.ownerDocument;
      var all = Array.prototype.slice.call(doc.querySelectorAll("[data-oik-section]"));
      var at = all.findIndex(function (x) {
        return x.getBoundingClientRect().top > doc.defaultView.innerHeight / 2;
      });
      if (at < 0) at = all.length;
      addAt[1](at);
      delAt[1](null);
      var strip = doc.querySelectorAll(".oik-add")[at];
      if (strip) strip.scrollIntoView({ block: "center" });
    }
    function jump(e) {
      var el = e.target.ownerDocument.querySelector('[data-oik-section="' + e.target.value + '"]');
      e.target.value = "";
      if (el) el.scrollIntoView({ block: "start" });
    }
    function sectionTools() {
      return html`<button type="button" onClick=${addHere}>+ Section</button>
        <select aria-label="Jump to a section" value="" onChange=${jump}>
          <option value="">Jump to…</option>
          ${sections.map(function (s, i) {
            var name = String(s.heading || typeLabel(s.type)).replace(/[*_]|\{\/?\w+\}/g, "");
            return html`<option key=${i} value=${i}>${name}</option>`;
          })}
        </select>`;
    }
    function addStrip(i) {
      var open = addAt[0] === i;
      return html`<div key=${"a" + i} class=${"oik-add" + (open ? " open" : "")}>
        <button type="button" onClick=${function () { addAt[1](open ? null : i); delAt[1](null); }}>+ Add a section here</button>
        ${open
          ? html`<div class="oik-panel">
              ${SECTION_CHIPS.map(
                (c) => html`<button key=${c[0]} type="button" onClick=${function (e) {
                  var doc = e.currentTarget.ownerDocument;
                  var count = sections.length;
                  addAt[1](null);
                  enqueue(function () {
                    return addSection(doc, i, c[0], count);
                  }, doc);
                }}>${c[1]}</button>`,
              )}
            </div>`
          : null}
      </div>`;
    }
    function sectionBar(s, i) {
      var asking = delAt[0] === i;
      function run(fn) {
        return function (e) {
          var doc = e.currentTarget.ownerDocument;
          delAt[1](null);
          enqueue(function () {
            return fn(doc);
          }, doc);
        };
      }
      return html`<div class=${"oik-sbar" + (asking ? " open" : "")} data-hid=${s.hidden ? "1" : null}>
        <span>${typeLabel(s.type)}</span>
        ${s.hidden ? html`<span class="oik-hidtag">Hidden</span>` : null}
        ${asking
          ? html`<span>Remove this section?</span>
              <button type="button" class="oik-danger" onClick=${run(function (doc) { return deleteRow(doc, "sections", i); })}>Yes, remove</button>
              <button type="button" onClick=${function () { delAt[1](null); }}>Keep</button>`
          : html`<button type="button" title="Move up" disabled=${i === 0} onClick=${run(function (doc) { return moveRow(doc, "sections", i, -1); })}>↑</button>
              <button type="button" title="Move down" disabled=${i === sections.length - 1} onClick=${run(function (doc) { return moveRow(doc, "sections", i, 1); })}>↓</button>
              <button type="button" title=${s.hidden ? "Show on the website" : "Hide from the website"} onClick=${toggleHidden("sections." + i + ".hidden", !s.hidden)}>${s.hidden ? "Show" : "Hide"}</button>
              <button type="button" title="Remove this section" onClick=${function () { delAt[1](i); }}>✕</button>`}
      </div>`;
    }

    // Drawn the way the live page draws it: a schedule and a programme list that
    // sit side by side share one row, and `embedded` is that narrower drawing.
    function renderSection(s, i, embedded) {
      var p = "sections." + i;
      var key = "s" + i;
      if (s.type === "story") {
        return html`<section key=${key} class="border-t border-sindoor-100 bg-white py-12 sm:py-14">
          <div class="mx-auto grid w-full max-w-5xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
            <div class=${s.image ? "" : "lg:col-span-2 lg:max-w-3xl"}>
              ${page.part(p + ".hideEyebrow", s.hideEyebrow, "small line", t("p", "eyebrow", s.eyebrow === undefined ? "Our story" : s.eyebrow, p + ".eyebrow", "Small line"))}
              ${page.part(p + ".hideHeading", s.hideHeading, "heading", line("h2", "display-heading mt-3 text-3xl text-ink sm:text-4xl", s.heading, p + ".heading", "Section heading"))}
              ${rich(s.body, "mt-5 text-lg leading-relaxed text-ink-soft", p + ".body", "Write the story here")}
            </div>
            ${s.image
              ? page.part(p + ".hideImage", s.hideImage, "photo", pic(p + ".image", s.image, p + ".imageAlt", s.imageAlt, "aspect-[4/3] w-full rounded-[2rem] object-cover shadow-card", null, ""), "lg:order-first")
              : null}
          </div>
        </section>`;
      }
      if (s.type === "highlights") {
        var many = (s.items || []).length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4";
        return html`<div key=${key}>
          ${shell(
            page,
            s,
            p,
            "intro",
            "white",
            html`<div class=${"grid gap-5 sm:grid-cols-2 " + many}>
              ${(s.items || []).map(
                (it, j) => html`<article
                  key=${j}
                  class="oik-row flex flex-col overflow-hidden rounded-2xl border border-sindoor-100 bg-cream"
                >
                  ${rowBar(p + ".items", j, s.items)}
                  ${pic(p + ".items." + j + ".image", it.image, p + ".items." + j + ".imageAlt", it.imageAlt, "aspect-[16/10] w-full object-cover")}
                  <div class="flex flex-1 flex-col p-5">
                    <span class="font-serif text-xl text-marigold-600">${String(j + 1).padStart(2, "0")}</span>
                    ${line("p", "mt-2 text-xs font-semibold tracking-wide text-sindoor-600 uppercase", it.kicker, p + ".items." + j + ".kicker", "Small label (optional)")}
                    ${line("h3", "mt-1 text-lg font-semibold text-ink", it.title, p + ".items." + j + ".title", "Title")}
                    ${rich(it.description, "mt-2 text-sm leading-relaxed text-ink-soft", p + ".items." + j + ".description", "Add a description")}
                  </div>
                </article>`,
              )}
              ${addBtn(p + ".items", "Add a highlight")}
            </div>`,
            embedded,
          )}
        </div>`;
      }
      if (s.type === "schedule") {
        var oneDay = (s.days || []).length === 1;
        return html`<div key=${key}>
          ${shell(
            page,
            s,
            p,
            "note",
            "cream",
            html`<div class=${"grid gap-8 " + (embedded ? "" : oneDay ? "max-w-2xl" : "lg:grid-cols-2")}>
              ${(s.days || []).map(
                (day, j) => html`<div key=${j} class="oik-row rounded-2xl border border-sindoor-100 bg-white p-6 sm:p-8">
                  ${rowBar(p + ".days", j, s.days)}
                  ${line("h3", "text-lg font-bold text-ink", day.label, p + ".days." + j + ".label", "Day")}
                  ${line("p", "mt-1 text-sm text-ink-soft", day.note, p + ".days." + j + ".note", "A note for the day (optional)")}
                  <ol class="mt-5 space-y-4">
                    ${(day.items || []).map(
                      (it, k) => html`<li key=${k} class="oik-row grid grid-cols-[auto_1fr] gap-x-4 border-t border-sindoor-50 pt-4 first:border-0 first:pt-0">
                        ${rowBar(p + ".days." + j + ".items", k, day.items)}
                        ${t("span", "text-sm font-semibold tabular-nums text-sindoor-600", it.time, p + ".days." + j + ".items." + k + ".time", "Time")}
                        <div>
                          ${line("p", "font-medium text-ink", it.title, p + ".days." + j + ".items." + k + ".title", "What happens")}
                          ${rich(it.description, "mt-1 text-sm leading-relaxed text-ink-soft", p + ".days." + j + ".items." + k + ".description", "More detail (optional)")}
                        </div>
                      </li>`,
                    )}
                    ${addBtn(p + ".days." + j + ".items", "Add a time")}
                  </ol>
                </div>`,
              )}
              ${addBtn(p + ".days", "Add a day")}
            </div>`,
            embedded,
          )}
        </div>`;
      }
      if (s.type === "programs") {
        return html`<div key=${key}>
          ${shell(
            page,
            s,
            p,
            "intro",
            "cream",
            html`<div class=${embedded ? "space-y-8" : "space-y-12"}>
              ${(s.groups || []).map(
                (g, j) => html`<div key=${j} class="oik-row">
                  ${rowBar(p + ".groups", j, s.groups)}
                  ${line("h3", "text-lg font-bold text-sindoor-700", g.label, p + ".groups." + j + ".label", "Group name")}
                  ${line("p", "mt-1 text-sm text-ink-soft", g.note, p + ".groups." + j + ".note", "A note for the group (optional)")}
                  <div class=${"mt-5 grid " + (embedded ? "gap-3" : "gap-6 sm:grid-cols-2 " + ((g.items || []).length > 2 ? "lg:grid-cols-3" : ""))}>
                    ${(g.items || []).map(function (it, k) {
                      var ip = p + ".groups." + j + ".items." + k;
                      return embedded
                        ? html`<article key=${k} class="oik-row flex items-start gap-4 rounded-xl border border-sindoor-100 bg-white p-4">
                            ${rowBar(p + ".groups." + j + ".items", k, g.items)}
                            ${t("p", "w-[4.5rem] shrink-0 text-sm font-semibold tabular-nums text-sindoor-600", it.time, ip + ".time", "Time")}
                            <div class="min-w-0 flex-1">
                              ${line("h4", "font-semibold text-ink", it.title, ip + ".title", "Title")}
                              ${line("p", "mt-0.5 text-sm font-medium text-ink-soft", it.performer, ip + ".performer", "Who performs (optional)")}
                              ${rich(it.description, "mt-1 text-sm leading-relaxed text-ink-soft", ip + ".description", "More detail (optional)")}
                            </div>
                            ${it.image
                              ? html`<img src=${img(it.image)} alt=${it.imageAlt || ""} class="h-16 w-16 shrink-0 rounded-lg object-cover" />`
                              : null}
                          </article>`
                        : html`<article key=${k} class="oik-row flex flex-col overflow-hidden rounded-2xl border border-sindoor-100 bg-white">
                            ${rowBar(p + ".groups." + j + ".items", k, g.items)}
                            ${it.image
                              ? html`<img src=${img(it.image)} alt=${it.imageAlt || ""} class="aspect-[16/9] w-full object-cover" />`
                              : null}
                            <div class="flex flex-1 flex-col p-5">
                              ${t("p", "text-sm font-semibold tabular-nums text-sindoor-600", it.time, ip + ".time", "Time")}
                              ${line("h4", "mt-1 font-semibold text-ink", it.title, ip + ".title", "Title")}
                              ${line("p", "mt-0.5 text-sm font-medium text-ink-soft", it.performer, ip + ".performer", "Who performs (optional)")}
                              ${rich(it.description, "mt-3 text-sm leading-relaxed text-ink-soft", ip + ".description", "More detail (optional)")}
                            </div>
                          </article>`;
                    })}
                    ${addBtn(p + ".groups." + j + ".items", "Add a performance")}
                  </div>
                </div>`,
              )}
              ${addBtn(p + ".groups", "Add a group")}
            </div>`,
            embedded,
          )}
        </div>`;
      }
      if (s.type === "menu") {
        var anyNonVeg = (s.meals || []).some(function (m) {
          return (m.items || []).some(function (x) { return x.nonVeg; });
        });
        return html`<div key=${key}>
          ${shell(
            page,
            s,
            p,
            "note",
            "white",
            html`<div>
              <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                ${(s.meals || []).map(
                  (m, j) => html`<div key=${j} class="oik-row flex flex-col rounded-2xl border border-sindoor-100 bg-cream p-6">
                    ${rowBar(p + ".meals", j, s.meals)}
                    ${line("h3", "text-lg font-bold text-ink", m.name, p + ".meals." + j + ".name", "Meal name")}
                    ${t("p", "mt-1 text-sm font-medium text-sindoor-600", m.time, p + ".meals." + j + ".time", "Time (optional)")}
                    ${rich(m.note, "mt-2 text-sm leading-relaxed text-ink-soft", p + ".meals." + j + ".note", "A note about the meal (optional)")}
                    <ul class="mt-4 space-y-2 text-ink-soft">
                      ${(m.items || []).map(
                        (it, k) => html`<li key=${k} class="oik-row flex items-start gap-2">
                          ${rowBar(p + ".meals." + j + ".items", k, m.items)}
                          <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold-500" />
                          <span>
                            ${line("span", "", it.name, p + ".meals." + j + ".items." + k + ".name", "Dish")}${it.note ? html`<span class="text-sm"> (${it.note})</span>` : null}
                            ${it.nonVeg
                              ? html`<button type="button" class="oik-chip ml-1.5 rounded bg-sindoor-50 px-1.5 py-0.5 text-xs font-semibold text-sindoor-700" title="Click to mark as vegetarian" onClick=${toggleVeg(p + ".meals." + j + ".items." + k + ".nonVeg", false)}>non-veg</button>`
                              : html`<button type="button" class="oik-vegbtn" title="Mark as meat or fish" onClick=${toggleVeg(p + ".meals." + j + ".items." + k + ".nonVeg", true)}>+ non-veg</button>`}
                          </span>
                        </li>`,
                      )}
                    </ul>
                    ${addBtn(p + ".meals." + j + ".items", "Add a dish")}
                  </div>`,
                )}
                ${addBtn(p + ".meals", "Add a meal")}
              </div>
              ${anyNonVeg
                ? html`<p class="mt-6 text-sm text-ink-soft">Everything is vegetarian unless marked <span class="font-semibold text-sindoor-700">non-veg</span>.</p>`
                : null}
            </div>`,
            embedded,
          )}
        </div>`;
      }
      if (s.type === "registration") {
        var price = function (x) {
          return (x.price && x.price.trim()) || (x.amount === undefined || x.amount === null || x.amount === "" ? "" : x.amount === 0 ? "Free" : "$" + x.amount);
        };
        // Member amounts are charged but never shown on the website.
        var amountText = function (x) { return price({ amount: x.amount }); };
        var tiers = s.tiers || [];
        var all = tiers.map(function (x, j) { return j; });
        var isMember = function (j) { return /^member/.test(tiers[j].group || ""); };
        // Once any ticket is a member price the page labels the two audiences.
        var tierGroups = all.some(isMember)
          ? [
              { label: "Non-members", at: all.filter(function (j) { return !isMember(j); }) },
              { label: "Members (not shown on the event page, used by the sign-up form)", at: all.filter(isMember) },
            ].filter(function (g) { return g.at.length > 0; })
          : [{ label: null, at: all }];
        var hasPay = !!(s.qrImage || s.zelleEmail);
        return html`<div key=${key}>
          ${shell(
            page,
            s,
            p,
            "intro",
            "white",
            html`<div class=${"grid gap-8 " + (hasPay ? "lg:grid-cols-5 lg:items-start" : "")}>
              <div class=${hasPay ? "lg:col-span-3" : ""}>
                ${page.part(p + ".hideDeadline", s.hideDeadline, "deadline note", line("p", "mb-6 rounded-xl border border-marigold-400 bg-marigold-300/30 px-5 py-3 font-medium text-ink", s.deadline, p + ".deadline", "A deadline note (optional)"))}
                ${tierGroups.map(
                  (g, n) => html`<div key=${n} class="mb-6 last:mb-0">
                    ${g.label ? html`<h3 class="mb-3 text-sm font-semibold tracking-wide text-ink-soft uppercase">${g.label}</h3>` : null}
                    <div class=${"grid gap-4 " + (g.at.length === 3 ? "sm:grid-cols-3" : g.at.length >= 2 ? "sm:grid-cols-2" : "")}>
                      ${g.at.map(function (j) {
                        var x = tiers[j];
                        return html`<div key=${j} class=${"oik-row flex flex-col rounded-2xl border bg-cream p-5 " + (x.highlight ? "border-sindoor-400 ring-2 ring-sindoor-200" : "border-sindoor-100")}>
                          ${rowBar(p + ".tiers", j, tiers)}
                          ${line("h4", "font-bold text-ink", x.name, p + ".tiers." + j + ".name", "Ticket name")}
                          <p class="mt-3 flex flex-wrap items-baseline gap-x-1.5">
                            ${x.price && x.price.trim()
                              ? money(price(x), p + ".tiers." + j + ".price", "text")
                              : isMember(j) ? null : money(price(x), p + ".tiers." + j + ".amount", "amount")}
                            ${line("span", "text-sm text-ink-soft", x.unit, p + ".tiers." + j + ".unit", "per person (optional)")}
                          </p>
                          ${isMember(j)
                            ? html`<p class="mt-2 rounded-md border border-dashed border-sindoor-300 px-2 py-1 text-xs text-ink-soft">
                                Not shown on the website. The form charges ${money(amountText(x), p + ".tiers." + j + ".amount", "amount", "font-bold text-ink")}
                              </p>`
                            : null}
                          ${rich(x.description, "mt-3 text-sm leading-relaxed text-ink-soft", p + ".tiers." + j + ".description", "What the ticket includes (optional)")}
                          ${(x.includes || []).length
                            ? html`<ul class="mt-4 space-y-2 text-sm text-ink-soft">
                                ${x.includes.map((inc, m) => html`<li key=${m} class="flex items-start gap-2"><span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold-500" /><span>${inc}</span></li>`)}
                              </ul>`
                            : null}
                        </div>`;
                      })}
                    </div>
                  </div>`,
                )}
                ${addBtn(p + ".tiers", "Add a ticket")}
                ${s.url
                  ? page.part(p + ".hideButton", s.hideButton, "button", html`<div class="mt-6">${t("span", "inline-block rounded-md bg-sindoor-600 px-6 py-3 font-semibold text-white", s.urlLabel, p + ".urlLabel", "Button text")}</div>`)
                  : null}
                ${page.part(p + ".hideNote", s.hideNote, "closing note", rich(s.note, "mt-5 text-sm leading-relaxed text-ink-soft", p + ".note", "A note (optional)"))}
              </div>
              ${hasPay
                ? html`<div class="rounded-2xl border border-sindoor-100 bg-cream p-6 text-center lg:col-span-2">
                    ${line("h3", "text-xl font-bold text-ink", s.paymentHeading, p + ".paymentHeading", "Payment heading (optional)")}
                    ${page.part(p + ".hideQr", s.hideQr, "QR code", html`<div>
                      ${pic(p + ".qrImage", s.qrImage, p + ".qrAlt", s.qrAlt, "aspect-square w-full rounded-lg bg-white object-contain p-2", null, "mx-auto mt-4 max-w-[200px]")}
                      ${line("p", "mx-auto mt-3 max-w-[240px] text-sm text-ink-soft", s.qrCaption, p + ".qrCaption", "Caption under the code (optional)")}
                    </div>`)}
                    ${s.zelleEmail
                      ? html`<div class="mt-4">
                          <p class="text-sm font-semibold tracking-wide text-ink-soft uppercase">Zelle email</p>
                          ${t("p", "mt-1 text-base font-medium break-words text-ink sm:text-lg lg:text-base", s.zelleEmail, p + ".zelleEmail", "Zelle email")}
                          <p class="mx-auto mt-3 max-w-[260px] text-sm leading-relaxed text-ink-soft">Scan the QR code or send to this email, and put your family name in the memo.</p>
                        </div>`
                      : null}
                  </div>`
                : null}
            </div>`,
            embedded,
          )}
        </div>`;
      }
      if (s.type === "payment") {
        return html`<div key=${key}>
          ${shell(
            page,
            s,
            p,
            "intro",
            "cream",
            html`<div>
              <div class="grid gap-8 lg:grid-cols-5">
                ${s.qrImage
                  ? html`<div class="lg:col-span-2">
                      ${page.part(p + ".hideQr", s.hideQr, "QR code", html`<div class="rounded-2xl border border-sindoor-100 bg-white p-6 text-center">
                        ${pic(p + ".qrImage", s.qrImage, p + ".qrAlt", s.qrAlt, "aspect-square w-full rounded-lg object-contain", null, "mx-auto max-w-[260px]")}
                        ${line("p", "mt-3 text-sm text-ink-soft", s.qrCaption, p + ".qrCaption", "Caption under the code (optional)")}
                      </div>`)}
                    </div>`
                  : null}
                <div class=${s.qrImage ? "lg:col-span-3" : "lg:col-span-5"}>
                  <dl class="divide-y divide-sindoor-100 overflow-hidden rounded-2xl border border-sindoor-100 bg-white">
                    ${(s.methods || []).map(
                      (m, j) => html`<div key=${j} class="oik-row grid gap-1 p-5 sm:grid-cols-3 sm:gap-4">
                        ${rowBar(p + ".methods", j, s.methods)}
                        ${line("dt", "text-sm font-semibold tracking-wide text-ink-soft uppercase", m.label, p + ".methods." + j + ".label", "Label")}
                        ${t("dd", "font-medium break-words text-ink sm:col-span-2", m.value, p + ".methods." + j + ".value", "Value")}
                      </div>`,
                    )}
                  </dl>
                  ${addBtn(p + ".methods", "Add a payment method")}
                </div>
              </div>
              ${page.part(p + ".hideNote", s.hideNote, "closing note", rich(s.note, "mt-6 text-sm leading-relaxed text-ink-soft", p + ".note", "A note (optional)"))}
            </div>`,
            embedded,
          )}
        </div>`;
      }
      if (s.type === "gallery") {
        return html`<div key=${key}>
          ${shell(
            page,
            s,
            p,
            "intro",
            "white",
            html`<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              ${(s.photos || []).map(
                (ph, j) => pic(p + ".photos." + j + ".image", ph.image, p + ".photos." + j + ".alt", ph.alt, "aspect-[4/3] w-full rounded-2xl object-cover", j, "", rowBar(p + ".photos", j, s.photos)),
              )}
              ${addBtn(p + ".photos", "Add a photo")}
            </div>`,
            embedded,
          )}
        </div>`;
      }
      if (s.type === "faq") {
        var qs = s.items || [];
        var half = Math.ceil(qs.length / 2);
        return html`<div key=${key}>
          ${shell(
            page,
            s,
            p,
            null,
            "cream",
            html`<div>
              <div class="grid items-start gap-x-8 lg:grid-cols-2">
                ${[[0, half], [half, qs.length]]
                  .filter(function (r) { return r[1] > r[0]; })
                  .map(
                    (r, c) => html`<div key=${c} class="divide-y divide-sindoor-100 border-y border-sindoor-100 max-lg:last:border-t-0">
                      ${qs.slice(r[0], r[1]).map(function (q, n) {
                        var j = r[0] + n;
                        return html`<div key=${j} class="oik-row py-4">
                          ${rowBar(p + ".items", j, qs)}
                          ${line("p", "font-semibold text-ink", q.question, p + ".items." + j + ".question", "Question")}
                          ${rich(q.answer, "mt-2 leading-relaxed text-ink-soft", p + ".items." + j + ".answer", "Answer")}
                        </div>`;
                      })}
                    </div>`,
                  )}
              </div>
              ${addBtn(p + ".items", "Add a question")}
            </div>`,
            embedded,
          )}
        </div>`;
      }
      return null;
    }

    // Does this section sit next to the one after it in a shared row?
    function pairs(i) {
      var a = sections[i] && sections[i].type;
      var b = sections[i + 1] && sections[i + 1].type;
      return (a === "schedule" && b === "programs") || (a === "programs" && b === "schedule");
    }
    function sec(i, embedded) {
      var s = sections[i];
      return html`<div key=${"w" + i} class="oik-sec" data-oik-section=${i}>${sectionBar(s, i)}${renderSection(s, i, embedded)}</div>`;
    }

    return html`<article onClickCapture=${onPageClick} onMouseDownCapture=${awayFromDate}>
      <header class="alpona-wash overflow-hidden border-b border-sindoor-100 bg-cream">
        <div class=${"mx-auto grid w-full max-w-5xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 " + (d.image ? "lg:grid-cols-[1.05fr_.95fr] lg:py-20" : "")}>
          <div>
            <span class="eyebrow">← All events</span>
            ${line("h1", "display-heading mt-6 text-5xl text-ink sm:text-6xl", d.title, "title", "Event title")}
            ${top("titleBengali", "Bengali title", line("p", "mt-2 text-2xl text-sindoor-700", d.titleBengali, "titleBengali", "Bengali title (optional)"))}
            ${top("summary", "introduction", line("p", "mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft", d.summary, "summary", "A short introduction"))}
            <dl class="mt-8 grid gap-6 sm:grid-cols-3">
              <div>
                <dt class="text-xs font-semibold tracking-wide text-ink-soft uppercase">When</dt>
                <dd class="relative mt-1 font-medium text-ink">
                  ${page.when(d)}
                  ${top("time", "time", t("span", "block font-normal text-ink-soft", d.time, "time", "Time"))}
                </dd>
              </div>
              <div class="sm:col-span-2">
                <dt class="text-xs font-semibold tracking-wide text-ink-soft uppercase">Where</dt>
                <dd class="mt-1 font-medium text-ink">
                  ${top("venue", "venue", line("span", "", d.venue, "venue", "Venue"))}
                  ${top("address", "address", t("span", "block font-normal text-ink-soft", d.address, "address", "Address"))}
                </dd>
              </div>
            </dl>
          </div>
          ${d.image
            ? top("image", "main picture", html`<div class="relative">
                <div class="absolute -top-5 -right-5 h-full w-full rounded-[2rem] bg-marigold-300/55" aria-hidden="true"></div>
                ${pic("image", d.image, "imageAlt", d.imageAlt, "relative aspect-[4/3] w-full rounded-[2rem] object-cover shadow-card", null, "relative")}
              </div>`)
            : null}
        </div>
      </header>
      <div class="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        <div class="prose prose-lg max-w-3xl prose-headings:font-serif prose-headings:font-normal prose-headings:text-ink prose-a:text-sindoor-700">
          ${plainEnough(d.body)
            ? rich(d.body, "", "body", "Write about the event here")
            : html`<div data-key-path="body" title="Click to edit in the form" dangerouslySetInnerHTML=${{ __html: DOMPurify.sanitize(marked.parse(String(d.body))) }}></div>`}
        </div>
      </div>
      ${(function () {
        var out = [];
        for (var i = 0; i < sections.length; i++) {
          out.push(addStrip(i));
          if (pairs(i)) {
            out.push(html`<section key=${"pair" + i} class="border-t border-sindoor-100 py-12 sm:py-14">
              <div class="mx-auto grid w-full max-w-5xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-14">${sec(i, true)}${sec(i + 1, true)}</div>
            </section>`);
            i++;
          } else {
            out.push(sec(i, false));
          }
        }
        out.push(addStrip(sections.length));
        return out;
      })()}
      ${page.bar("Click any text to edit it. Hover a picture, a section or a dish for more.", sectionTools())}
    </article>`;
  }

  /* ---- the homepage, the About page and Community Impact ---- */

  // Text that lives in code, such as the legal details, is drawn greyed.
  function frame(page, body) {
    return html`<div onClickCapture=${page.onPageClick} onMouseDownCapture=${page.awayFromDate}>
      ${body}
      ${page.bar("Click any text to edit it. Hover any part for Hide, a picture or a box for more.")}
    </div>`;
  }
  var FIXED = "opacity-60";
  // The headings and hide switches of a page, and two ways of drawing with them.
  function words(page) {
    var h = page.d.headings || {};
    var off = page.d.hide || {};
    return {
      text: function (key, tag, cls, ph) {
        return t(tag, cls, h[key], "headings." + key, ph);
      },
      part: function (key, what, body, cls) {
        return page.part("hide." + key, !!off[key], what, body, cls);
      },
    };
  }

  var ICONS = {
    flame: '<path d="M12 2c1.5 2.5 2 4 2 5.5a2 2 0 1 1-4 0C10 5.5 10.5 4.5 12 2Z"/><path d="M5 14c0-3.5 3-5 7-5s7 1.5 7 5c0 4-3 7-7 7s-7-3-7-7Z"/>',
    book: '<path d="M4 5.5C4 4.67 4.67 4 5.5 4H12v16H5.5A1.5 1.5 0 0 1 4 18.5v-13Z"/><path d="M20 5.5c0-.83-.67-1.5-1.5-1.5H12v16h6.5c.83 0 1.5-.67 1.5-1.5v-13Z"/>',
    heart: '<path d="M12 20s-7-4.35-9.5-8.8C1 8.3 2.4 5 5.6 5c1.9 0 3.3 1 4.4 2.6C11.1 6 12.5 5 14.4 5 17.6 5 19 8.3 17.5 11.2 15 15.65 12 20 12 20Z"/>',
  };

  function HomePreview(props) {
    var page = usePage(props);
    var d = page.d;
    var hero = d.hero || {};
    var contact = d.contact || {};
    var programs = d.programs || [];
    var gallery = d.gallery || [];
    function setIcon(path, value) {
      return function (e) {
        var doc = e.currentTarget.ownerDocument;
        var before = path.split(".").reduce(function (o, k) {
          return o && o[k];
        }, d);
        change(doc, null, "choice", path, before, value);
      };
    }
    var w = words(page);
    return frame(
      page,
      html`<section class="alpona-wash overflow-hidden border-b border-sindoor-100 bg-cream">
          <div class="mx-auto grid min-h-[680px] w-full max-w-5xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-20 lg:py-24">
            <div class="relative z-10">
              ${w.part("eyebrow", "small line", w.text("eyebrow", "p", "eyebrow", "Small line"))}
              ${w.part("kicker", "Bengali name", line("p", "mt-3 text-xl text-sindoor-700", hero.kicker, "hero.kicker", "Bengali name"))}
              ${line("h1", "display-heading mt-3 max-w-3xl text-5xl text-ink sm:text-6xl lg:text-7xl", hero.heading, "hero.heading", "Headline")}
              ${w.part("description", "introduction", line("p", "mt-7 max-w-xl text-lg leading-relaxed text-ink-soft", hero.description, "hero.description", "Introduction"))}
              <div class="mt-9 flex flex-wrap gap-3">
                ${w.part("primaryButton", "button", w.text("primaryButton", "span", "inline-block rounded-full bg-sindoor-600 px-6 py-3.5 font-semibold text-white", "Button text"))}
                ${w.part("secondaryButton", "button", w.text("secondaryButton", "span", "inline-block rounded-full border border-sindoor-200 bg-paper px-6 py-3.5 font-semibold text-sindoor-700", "Button text"))}
              </div>
            </div>
            <div class="relative mx-auto w-full max-w-lg pb-10 lg:pb-0">
              ${w.part("image", "main photo", html`<div>
                <div class="absolute -top-6 -right-6 h-48 w-48 rounded-full border border-marigold-400/50" aria-hidden="true"></div>
                <div class="absolute -top-10 -right-10 h-56 w-56 rounded-full border border-sindoor-300/40" aria-hidden="true"></div>
                ${page.pic("hero.image", hero.image, "hero.imageAlt", hero.imageAlt, "relative aspect-[4/5] w-full rounded-[2.5rem] object-cover shadow-card")}
              </div>`)}
              ${w.part("featured", "featured event card", html`<div class="rounded-2xl border border-dashed border-sindoor-200 bg-paper/95 p-5 shadow-card">
                ${w.text("nextGathering", "p", "eyebrow", "Label")}
                <p class="mt-2 text-sm text-ink-soft">The featured event appears here on its own, from Events.</p>
              </div>`, "absolute -bottom-2 left-4 right-4 sm:right-auto sm:left-[-2rem] sm:w-[22rem]")}
            </div>
          </div>
        </section>
        ${w.part("programs", "boxes section", html`<section class="bg-paper py-16 sm:py-20">
          <div class="mx-auto w-full max-w-5xl px-5 sm:px-8">
            ${w.part("programsTitle", "title", html`<div class="max-w-2xl">
              ${w.text("programsEyebrow", "p", "eyebrow", "Small line")}
              ${w.text("programsHeading", "h2", "display-heading mt-3 text-4xl text-ink sm:text-5xl", "Heading")}
            </div>`)}
            <div class="mt-12 grid gap-px overflow-hidden rounded-[2rem] border border-sindoor-100 bg-sindoor-100 sm:grid-cols-3">
              ${programs.map(
                (p, i) => html`<article key=${i} class="oik-row bg-paper p-7 sm:p-8">
                  ${page.rowBar("programs", i, programs)}
                  <div class="flex items-start justify-between gap-4">
                    <span class="inline-flex h-12 w-12 items-center justify-center rounded-full bg-sindoor-50 text-sindoor-600">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="h-6 w-6" dangerouslySetInnerHTML=${{ __html: ICONS[p.icon] || "" }}></svg>
                    </span>
                    <span class="font-serif text-3xl text-marigold-500/70">0${i + 1}</span>
                    
                  </div>
                  <span class="absolute right-3 bottom-3 flex gap-1">
                      ${Object.keys(ICONS).map(
                        (k) => html`<button key=${k} type="button" class=${"oik-icon" + (p.icon === k ? " on" : "")} title=${"Use the " + k + " icon"} onClick=${setIcon("programs." + i + ".icon", k)}>${k}</button>`,
                      )}
                    </span>
                  ${line("h3", "display-heading mt-8 text-2xl text-ink", p.title, "programs." + i + ".title", "Title")}
                  ${line("p", "mt-3 text-sm leading-relaxed text-ink-soft", p.description, "programs." + i + ".description", "Description")}
                </article>`,
              )}
            </div>
            ${page.addBtn("programs", "Add a box")}
          </div>
        </section>`)}
        ${w.part("events", "events section", html`<section class="py-16 sm:py-20">
          <div class="mx-auto w-full max-w-5xl px-5 sm:px-8">
            <div class="flex items-end justify-between gap-4">
              <div>
                ${w.part("eventsTitle", "small line", w.text("eventsEyebrow", "p", "eyebrow", "Small line"))}
                ${w.text("eventsHeading", "h2", "display-heading mt-3 text-4xl text-ink sm:text-5xl", "Heading")}
              </div>
              ${w.text("eventsLink", "span", "hidden font-semibold text-sindoor-700 sm:block", "Link text")}
            </div>
            <p class="mt-9 rounded-2xl border border-dashed border-sindoor-200 bg-paper p-8 text-ink-soft">Upcoming events appear here on their own, from Events.</p>
          </div>
        </section>`)}
        ${w.part("gallery", "photos section", html`<section class="bg-leaf py-16 text-paper sm:py-20">
          <div class="mx-auto w-full max-w-5xl px-5 sm:px-8">
            ${w.part("galleryTitle", "title", html`<div>
              ${w.text("galleryEyebrow", "p", "text-xs font-extrabold tracking-[.14em] text-marigold-300 uppercase", "Small line")}
              <div class="mt-3 flex items-end justify-between gap-6">
                ${w.text("galleryHeading", "h2", "display-heading text-4xl sm:text-5xl", "Heading")}
                ${w.text("galleryIntro", "p", "hidden max-w-md text-sm leading-relaxed text-cream/70 md:block", "A sentence about the photos")}
              </div>
            </div>`)}
            <div class="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              ${gallery.map((g, i) =>
                page.pic("gallery." + i + ".image", g.image, "gallery." + i + ".alt", g.alt, "aspect-square w-full rounded-2xl object-cover", "g" + i, i === 0 ? "col-span-2 row-span-2" : "", page.rowBar("gallery", i, gallery)),
              )}
            </div>
            ${page.addBtn("gallery", "Add a photo")}
            <p class="mt-3 text-sm opacity-70">The homepage shows the first five photos that are not hidden.</p>
          </div>
        </section>`)}
        ${w.part("contact", "contact invitation", html`<div class="pt-16">
          <div class="mx-auto w-full max-w-5xl px-5 pb-16 sm:px-8">
            <div class="rounded-2xl border border-sindoor-100 bg-white p-8 sm:p-10">
              ${line("h2", "text-2xl font-bold text-ink", contact.heading, "contact.heading", "Heading")}
              <span class="mt-2 block h-1 w-12 rounded-full bg-marigold-500" aria-hidden="true"></span>
              ${line("p", "mt-4 leading-relaxed text-ink-soft", contact.body, "contact.body", "Message")}
              <span class=${"mt-6 inline-block rounded-md bg-sindoor-600 px-6 py-3 font-semibold text-white " + FIXED}>Email us</span>
              <p class=${"mt-4 text-sm text-ink-soft " + FIXED}>Or write directly to the committee email.</p>
            </div>
          </div>
        </div>`)}`,
    );
  }

  function AboutPreview(props) {
    var page = usePage(props);
    var mission = page.d.mission || {};
    var w = words(page);
    return frame(
      page,
      html`<div class="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        ${w.part("eyebrow", "small line", w.text("eyebrow", "p", "eyebrow", "Small line"))}
        ${w.text("title", "h1", "display-heading mt-3 text-5xl text-ink sm:text-6xl", "Page title")}
        ${w.part("mission", "mission", html`<section class="mt-10">
          ${line("h2", "display-heading text-3xl text-ink", mission.heading, "mission.heading", "Heading")}
          ${line("p", "mt-4 text-lg leading-relaxed text-ink-soft", mission.body, "mission.body", "Mission statement")}
        </section>`)}
        ${w.part("status", "nonprofit box", html`<section class="mt-14 rounded-[2rem] border border-sindoor-100 bg-paper p-8 shadow-card sm:p-10">
          ${w.text("statusHeading", "h2", "text-xl font-bold text-ink", "Heading")}
          <p class=${"mt-2 text-sm text-ink-soft " + FIXED}>The charity's tax-exempt status. The legal name, EIN, dates and address below are not edited here.</p>
          <dl class=${"mt-6 grid gap-6 sm:grid-cols-2 " + FIXED}>
            ${["Legal name", "EIN", "Incorporated", "Tax-exempt status"].map((x) => html`<div key=${x}><dt class="text-xs font-semibold tracking-wide text-ink-soft uppercase">${x}</dt><dd class="mt-1 font-medium text-ink">Shown on the live page</dd></div>`)}
            <div class="sm:col-span-2"><dt class="text-xs font-semibold tracking-wide text-ink-soft uppercase">Registered address</dt><dd class="mt-1 font-medium text-ink">Shown on the live page</dd></div>
          </dl>
        </section>`)}
        ${w.part("contact", "email line", html`<div class="mt-10 text-ink-soft">
          ${w.text("question", "p", "", "Question")}
          <p class=${FIXED}>The email address follows.</p>
        </div>`)}
      </div>`,
    );
  }

  function impactHeader(w) {
    return html`<div>
      ${w.part("eyebrow", "small line", w.text("eyebrow", "p", "eyebrow", "Small line"))}
      ${w.text("title", "h1", "display-heading mt-3 text-5xl text-ink sm:text-6xl", "Page title")}
      ${w.part("intro", "introduction", w.text("intro", "p", "mt-4 text-lg leading-relaxed text-ink-soft", "Introduction"))}
    </div>`;
  }
  function ImpactPagePreview(props) {
    var page = usePage(props);
    return frame(
      page,
      html`<div class="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        ${impactHeader(words(page))}
        <p class="mt-12 rounded-2xl border border-dashed border-sindoor-200 bg-paper p-8 text-ink-soft">The entries appear here, newest first. Edit them under Community Impact.</p>
      </div>`,
    );
  }

  // Only the writing this page can put back unharmed is typed on it. Headings,
  // quotes, pictures and the like would be flattened, so those stay in the form.
  function plainEnough(md) {
    return !/^\s*(#|>|```|\||!\[|---|\*\*\*)|!\[|<[a-z]/im.test(md || "");
  }

  function ImpactPreview(props) {
    var page = usePage(props);
    var d = page.d;
    var gallery = d.gallery || [];
    return frame(
      page,
      html`<div class="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <p class=${"text-sm text-ink-soft " + FIXED}>The page's own title and introduction are under Pages, Community Impact page.</p>
        ${d.draft ? html`<p class="mt-4 rounded-xl bg-marigold-300/40 px-5 py-3 font-medium text-ink">This entry is hidden from the website. Turn that off in the full form to publish it.</p>` : null}
        <article class="mt-12 overflow-hidden rounded-[2rem] border border-sindoor-100 bg-paper shadow-card">
          ${d.image
            ? page.pic("image", d.image, "imageAlt", d.imageAlt, "aspect-[16/9] w-full object-cover")
            : html`<div class="p-6"><button type="button" class="oik-addrow" onClick=${page.choosePicture("image")}>Choose a main photo</button></div>`}
          <div class="p-6 sm:p-8">
            <div class="relative text-sm font-semibold text-sindoor-600">${page.when(d)}</div>
            ${line("h2", "display-heading mt-2 text-3xl text-ink", d.title, "title", "Title")}
            ${line("p", "text-sm text-ink-soft", d.titleBengali, "titleBengali", "Bengali title (optional)")}
            ${line("p", "mt-3 text-ink-soft", d.summary, "summary", "A short introduction")}
            <div class="mt-3 flex gap-1 text-sm text-ink-soft">
              <span>In partnership with</span>
              ${line("span", "font-medium text-ink", d.partner, "partner", "Partner (optional)")}
            </div>
            <div class="prose prose-sm mt-4 max-w-none text-ink-soft prose-headings:text-ink prose-a:text-sindoor-700">
              ${plainEnough(d.body)
                ? rich(d.body, "", "body", "Tell what happened")
                : html`<div data-key-path="body" title="Click to edit in the form" dangerouslySetInnerHTML=${{ __html: DOMPurify.sanitize(marked.parse(String(d.body))) }}></div>`}
            </div>
            <div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              ${gallery.map((g, i) =>
                page.pic("gallery." + i + ".image", g.image, "gallery." + i + ".alt", g.alt, "aspect-square w-full rounded-lg object-cover", "g" + i, "", page.rowBar("gallery", i, gallery)),
              )}
            </div>
            ${page.addBtn("gallery", "Add a photo")}
          </div>
        </article>
      </div>`,
    );
  }

  CMS.registerPreviewTemplate("events", EventPreview);
  CMS.registerPreviewTemplate("home", HomePreview);
  CMS.registerPreviewTemplate("about", AboutPreview);
  CMS.registerPreviewTemplate("impact", ImpactPreview);
  CMS.registerPreviewTemplate("impactPage", ImpactPagePreview);
})();
