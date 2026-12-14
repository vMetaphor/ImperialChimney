// The blog's content store: every article is one Markdown file in
// content/blog/<slug>.md, with a JSON block between two `---` lines on top.
//
// This file is shared by the site (app/blog) and by the article writer
// (scripts/blog), so it only depends on Node built-ins and `marked`. `.mjs`
// keeps it importable from plain Node scripts as well as from Next.
import fs from "node:fs";
import path from "node:path";
import { Marked } from "marked";

export const CONTENT_DIR = path.join(process.cwd(), "content", "blog");

/** A line holding only this marker becomes the site's call-to-action block. */
export const CTA_MARKER = "[[cta]]";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export function slugify(input) {
  return String(input)
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Anchor id for a heading: "What You'll Pay" -> "what-youll-pay". */
export function headingId(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]/g, "")
    .replace(/\s+/g, "-");
}

/** Markdown (or HTML) reduced to the words a reader sees. */
export function stripToText(content) {
  return String(content)
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[\[[a-z]+\]\]/g, " ")
    .replace(/[#>*_~`]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function wordCount(markdown) {
  const text = stripToText(markdown);
  return text ? text.split(" ").length : 0;
}

export function parseArticleFile(raw, slug) {
  const match = FRONTMATTER.exec(raw);
  if (!match) {
    throw new Error(`content/blog/${slug}.md: missing the JSON block between --- lines`);
  }
  let meta;
  try {
    meta = JSON.parse(match[1]);
  } catch (error) {
    throw new Error(`content/blog/${slug}.md: the top block is not valid JSON (${error.message})`);
  }
  const markdown = raw.slice(match[0].length).trim();
  for (const field of ["title", "meta_description", "published_at"]) {
    if (!meta[field]) {
      throw new Error(`content/blog/${slug}.md: "${field}" is required`);
    }
  }
  return {
    id: slug,
    slug,
    title: meta.title,
    meta_description: meta.meta_description,
    excerpt: meta.excerpt || meta.meta_description,
    published_at: meta.published_at,
    updated_at: meta.updated_at || meta.published_at,
    published: meta.published !== false,
    seedKeyword: meta.seedKeyword || null,
    keywords: Array.isArray(meta.keywords) ? meta.keywords : [],
    hero_image_url: meta.hero_image_url || "",
    hero_image_alt: meta.hero_image_alt || "",
    content_markdown: markdown
  };
}

export function serializeArticle(meta, markdown) {
  return `---\n${JSON.stringify(meta, null, 2)}\n---\n\n${markdown.trim()}\n`;
}

let cache = null;

/** Every article, drafts included, newest first. */
export function readAllArticles() {
  // Files cannot change under a production build, so read them once. In
  // development they are re-read so an edit shows on the next refresh.
  if (cache && process.env.NODE_ENV === "production") {
    return cache;
  }
  const files = fs.existsSync(CONTENT_DIR)
    ? fs.readdirSync(CONTENT_DIR).filter((name) => name.endsWith(".md"))
    : [];
  const articles = files.map((name) => {
    const slug = name.slice(0, -3);
    return parseArticleFile(fs.readFileSync(path.join(CONTENT_DIR, name), "utf8"), slug);
  });
  articles.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
  cache = articles;
  return articles;
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Markdown to HTML for the article body.
 *
 * - h2/h3 get anchor ids, so a table of contents can link to them.
 * - Links to this site become relative; links elsewhere open in a new tab and
 *   are nofollow, since they are citations rather than endorsements.
 * - A `[[cta]]` line is replaced by `ctaHtml`.
 */
export function renderArticleHtml(markdown, { siteUrl = "", ctaHtml = "" } = {}) {
  const origin = siteUrl.replace(/\/+$/, "");
  const usedIds = new Map();
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }) {
        const inner = this.parser.parseInline(tokens);
        let id = headingId(stripToText(text));
        const seen = usedIds.get(id) || 0;
        usedIds.set(id, seen + 1);
        if (seen > 0) {
          id = `${id}-${seen + 1}`;
        }
        return id ? `<h${depth} id="${id}">${inner}</h${depth}>\n` : `<h${depth}>${inner}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const inner = this.parser.parseInline(tokens);
        let url = href || "";
        if (origin && (url === origin || url.startsWith(`${origin}/`))) {
          url = url.slice(origin.length) || "/";
        }
        const titleAttr = title ? ` title="${escapeAttr(title)}"` : "";
        const external = /^https?:\/\//i.test(url);
        const rel = external ? ' target="_blank" rel="nofollow noopener noreferrer"' : "";
        return `<a href="${escapeAttr(url)}"${titleAttr}${rel}>${inner}</a>`;
      },
      image({ href, title, text }) {
        const titleAttr = title ? ` title="${escapeAttr(title)}"` : "";
        return `<img src="${escapeAttr(href || "")}" alt="${escapeAttr(text || "")}"${titleAttr} loading="lazy" decoding="async">`;
      }
    }
  });

  const source = markdown
    .split(/\r?\n/)
    .map((line) => (line.trim() === CTA_MARKER ? `\n${ctaHtml}\n` : line))
    .join("\n");
  return marked.parse(source);
}

/** The h2 headings of an article, in order, as `{ text, id }`. */
export function listSections(markdown) {
  const sections = [];
  let inFence = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^(```|~~~)/.test(line.trim())) {
      inFence = !inFence;
    }
    const match = !inFence && /^##\s+(.+?)\s*#*$/.exec(line);
    if (match) {
      const text = stripToText(match[1]);
      sections.push({ text, id: headingId(text) });
    }
  }
  return sections;
}

/**
 * Questions and answers under the article's "FAQ" heading, for FAQPage
 * structured data. Each h3 is a question; the text up to the next heading is
 * its answer.
 */
export function extractFaq(markdown) {
  const lines = markdown.split(/\r?\n/);
  const items = [];
  let inFaq = false;
  let current = null;
  const flush = () => {
    if (current) {
      const answer = stripToText(current.answer.join(" "));
      if (answer) {
        items.push({ question: current.question, answer });
      }
    }
    current = null;
  };
  for (const line of lines) {
    const h2 = /^##\s+(.+?)\s*$/.exec(line);
    if (h2) {
      flush();
      inFaq = /^(faq|faqs|frequently asked questions)$/i.test(stripToText(h2[1]));
      continue;
    }
    if (!inFaq) {
      continue;
    }
    const h3 = /^###\s+(.+?)\s*$/.exec(line);
    if (h3) {
      flush();
      current = { question: stripToText(h3[1]), answer: [] };
    } else if (current && line.trim() !== CTA_MARKER) {
      current.answer.push(line);
    }
  }
  flush();
  return items;
}

/** Every link and image target in an article: `{ url, kind: "link" | "image" }`. */
export function extractLinks(markdown) {
  const found = [];
  const pattern = /(!?)\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
  let match;
  while ((match = pattern.exec(markdown))) {
    found.push({ url: match[2], kind: match[1] ? "image" : "link" });
  }
  return found;
}
