import { Marked, type RendererThis, type TokenizerThis, type Tokens } from "marked";

/**
 * Turns what editors write in the CMS rich text boxes into HTML.
 *
 * The CMS stores Markdown. Only a small, safe subset reaches the page:
 * paragraphs, bold, italic, links and lists. Raw HTML typed or pasted into a
 * field is shown as text rather than run, and images and headings are
 * flattened, so one field cannot break the page's own heading order or layout.
 */
const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Web, mail, phone and on-site addresses only. A javascript: link is dropped.
const safeHref = (href: string) => /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(href.trim());

// A colour or size the editor gave some words, kept in the text as
// {red}words{/red}. public/admin/preview.js reads the same marks.
const styled = {
  name: "styled",
  level: "inline" as const,
  start: (src: string) => src.match(/\{(?:red|mark|small|large)\}/)?.index,
  tokenizer(this: TokenizerThis, src: string) {
    const m = /^\{(red|mark|small|large)\}([\s\S]+?)\{\/\1\}/.exec(src);
    if (!m) return undefined;
    return { type: "styled", raw: m[0], look: m[1], tokens: this.lexer.inlineTokens(m[2]) };
  },
  renderer(this: RendererThis, token: Tokens.Generic) {
    return `<span class="tc-${token.look}">${this.parser.parseInline(token.tokens ?? [])}</span>`;
  },
};

const md = new Marked({
  gfm: true,
  // Existing text was written with plain line breaks, so keep them.
  breaks: true,
  renderer: {
    html: ({ text }) => escapeHtml(text),
    image: ({ text }) => escapeHtml(text),
    heading(token) {
      return `<p><strong>${this.parser.parseInline(token.tokens)}</strong></p>\n`;
    },
    link(token) {
      const inner = this.parser.parseInline(token.tokens);
      if (!safeHref(token.href)) return inner;
      const external = /^https?:\/\//i.test(token.href);
      const rel = external ? ' rel="noopener noreferrer"' : "";
      return `<a href="${escapeHtml(token.href)}"${rel}>${inner}</a>`;
    },
  },
});

md.use({ extensions: [styled] });

export function renderMarkdown(text: string | undefined): string {
  if (!text) return "";
  return md.parse(text, { async: false }) as string;
}

/** One line of the same Markdown (bold, italic), with no paragraph around it. */
export function renderInlineMarkdown(text: string | undefined): string {
  if (!text) return "";
  return md.parseInline(text, { async: false }) as string;
}

/** The words only, with the bold and italic marks taken off, for the browser tab, search results and the like. */
export function plainText(text: string | undefined): string {
  if (!text) return "";
  return renderInlineMarkdown(text)
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
