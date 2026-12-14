// What makes a blog article publishable, shared by both writers:
// scripts/blog/check.mjs (the daily scheduled Claude Code task) and
// scripts/blog/write.mjs (the Claude API). Neither can save an article that
// fails these checks.
import fs from "node:fs";
import path from "node:path";
import {
  CONTENT_DIR,
  CTA_MARKER,
  extractFaq,
  extractLinks,
  listSections,
  readAllArticles,
  serializeArticle,
  slugify,
  wordCount
} from "../../lib/blogStore.mjs";
import { getProjectPath, projectPosts } from "../../lib/projects.js";
import { featuredServicePages, siteConfig } from "../../lib/seo.js";

export const WRITER_DIR = path.join(CONTENT_DIR, "_writer");
export const DRAFTS_DIR = path.join(CONTENT_DIR, "_drafts");
export const TOPICS_FILE = path.join(WRITER_DIR, "topics.json");
const MIN_WORDS = 1200;

/** Today's date where the business is, as YYYY-MM-DD. */
export function todayEastern() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}

export function readTopics() {
  return JSON.parse(fs.readFileSync(TOPICS_FILE, "utf8"));
}

export function saveTopics(topics) {
  fs.writeFileSync(TOPICS_FILE, `${JSON.stringify(topics, null, 2)}\n`);
}

export function readPhotos() {
  return JSON.parse(fs.readFileSync(path.join(WRITER_DIR, "photos.json"), "utf8"));
}

export function readWriterFile(name) {
  return fs.readFileSync(path.join(WRITER_DIR, name), "utf8");
}

/** Every page of the site an article may link to, with a title where one is known. */
export function listSitePages(articles) {
  const pages = new Map();
  const appDir = path.join(process.cwd(), "app");
  const skip = new Set(["api", "privacy", "terms", "blog"]);
  for (const entry of fs.readdirSync(appDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !skip.has(entry.name) && !entry.name.startsWith("[")) {
      if (fs.existsSync(path.join(appDir, entry.name, "page.jsx"))) {
        pages.set(`/${entry.name}`, "");
      }
    }
  }
  pages.set("/", "Home page");
  pages.set("/blog", "Blog index");
  pages.set("/contact", "Contact and free estimate form");
  pages.set("/services", "All services");
  pages.set("/service-areas", "Service areas");
  pages.set("/projects", "Recent projects");
  pages.set("/about", "About the company");
  for (const page of featuredServicePages) {
    pages.set(page.href, `${page.title}. ${page.description}`);
  }
  for (const project of projectPosts) {
    pages.set(getProjectPath(project), `Project: ${project.title}`);
  }
  for (const article of articles) {
    pages.set(`/blog/${article.slug}`, `Blog article: ${article.title}`);
  }
  return pages;
}

/** The company, its facts, services and areas, as one block of text. */
export function businessContext() {
  const { address } = siteConfig;
  return `${siteConfig.name} is a chimney and masonry contractor at ${address.streetAddress}, ${address.addressLocality}, ${address.addressRegion} ${address.postalCode} (phone ${siteConfig.phoneDisplay}).

${readWriterFile("business-facts.md")}

Services offered: ${siteConfig.coreServices.join(", ")}.

Service areas: ${siteConfig.serviceAreas.join("; ")}.`;
}

/** The lists a writer chooses links and photos from, in tagged blocks. */
export function siteContext({ articles = readAllArticles(), photos = readPhotos() } = {}) {
  const pages = listSitePages(articles);
  const pageList = [...pages].map(([href, title]) => (title ? `${href} - ${title}` : href)).join("\n");
  const articleList = articles.map((article) => `- ${article.title} (${article.seedKeyword || "no keyword"})`).join("\n");
  const photoList = photos.map((photo) => `${photo.src} - ${photo.alt}`).join("\n");
  return `<site_pages>
${pageList}
</site_pages>

<articles_already_published>
${articleList || "(none)"}
</articles_already_published>

<photos>
${photoList}
</photos>`;
}

async function pageExists(url) {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(20000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; link-check)", Accept: "text/html,*/*" }
    });
    // 401/403/429 mean "a page is here but it will not serve a script", which
    // is common on news and government sites and is not a broken link.
    return response.ok || [401, 403, 429].includes(response.status);
  } catch {
    return false;
  }
}

/**
 * Problems that make an article unpublishable, as sentences a writer can act on.
 *
 * @param meta `{ title, slug, meta_description, keywords, hero_photo }`
 * @param markdown the article body, without the site's own blocks
 *
 * Every outside link is opened, including ones a web search returned: a search
 * result can point at a page that has since been taken down.
 */
export async function findProblems({ meta, markdown }) {
  const articles = readAllArticles();
  const pages = listSitePages(articles);
  const photos = readPhotos();
  const existingSlugs = new Set(articles.map((article) => article.slug));
  const problems = [];
  const photoBySrc = new Map(photos.map((photo) => [photo.src, photo]));

  if (typeof meta.title !== "string" || meta.title.length < 25 || meta.title.length > 75) {
    problems.push(`"title" must be 45 to 65 characters; it is ${meta.title?.length ?? 0}.`);
  }
  if (typeof meta.meta_description !== "string" || meta.meta_description.length < 110 || meta.meta_description.length > 165) {
    problems.push(`"meta_description" must be 130 to 160 characters; it is ${meta.meta_description?.length ?? 0}.`);
  }
  if (!Array.isArray(meta.keywords) || meta.keywords.length === 0 || meta.keywords.some((k) => typeof k !== "string")) {
    problems.push(`"keywords" must be a list of strings.`);
  }
  const slug = slugify(meta.slug || "");
  if (!slug) {
    problems.push(`"slug" is missing.`);
  } else if (existingSlugs.has(slug)) {
    problems.push(`The slug "${slug}" is already used by another article; choose a different one.`);
  }
  if (meta.hero_photo != null && !photoBySrc.has(meta.hero_photo)) {
    problems.push(`"hero_photo" must be a path from <photos> or null; "${meta.hero_photo}" is not in the list.`);
  }

  const words = wordCount(markdown);
  if (words < MIN_WORDS) {
    problems.push(`The article is ${words} words; it needs at least ${MIN_WORDS} (aim for 1,600 to 2,300).`);
  }
  if (/^#\s/m.test(markdown)) {
    problems.push(`Remove the "# " title line; the site prints the title.`);
  }
  if (markdown.includes("[[")) {
    problems.push(`Remove the "[[...]]" marker; the site adds those itself.`);
  }
  const sections = listSections(markdown).map((section) => section.text.toLowerCase());
  if (sections[0] !== "tl;dr") {
    problems.push(`The first "## " section must be "## TL;DR".`);
  }
  if (sections.some((text) => text === "table of contents" || text === "contents")) {
    problems.push(`Remove the table of contents; the site builds it.`);
  }
  if (!sections.includes("sources")) {
    problems.push(`Add a "## Sources" section that links each page you cited.`);
  }
  if (extractFaq(markdown).length < 3) {
    problems.push(`Add a "## FAQ" section with 4 or 5 "### " questions, each followed by its answer.`);
  }

  const origin = siteConfig.url;
  let internal = 0;
  const external = new Set();
  for (const { url, kind } of extractLinks(markdown)) {
    if (kind === "image") {
      if (!photoBySrc.has(url)) {
        problems.push(`The image "${url}" is not in <photos>. Use only those photos, or none.`);
      }
      continue;
    }
    if (url.startsWith("#") || url.startsWith("tel:") || url.startsWith("sms:") || url.startsWith("mailto:")) {
      continue;
    }
    const local = url.startsWith("/") ? url : url.startsWith(origin) ? url.slice(origin.length) || "/" : null;
    if (local !== null) {
      const pathOnly = local.split(/[?#]/)[0].replace(/(.)\/$/, "$1");
      if (pages.has(pathOnly)) {
        internal += 1;
      } else {
        problems.push(`"${url}" is not a page on the site. Link only to paths listed in <site_pages>.`);
      }
    } else if (/^https?:\/\//i.test(url)) {
      external.add(url);
    } else {
      problems.push(`"${url}" is not a usable link.`);
    }
  }
  if (internal < 3) {
    problems.push(`The article links to ${internal} pages of the site; it needs at least three from <site_pages>.`);
  }
  if (external.size < 2) {
    problems.push(`The article cites ${external.size} outside sources; cite at least two pages from your searches.`);
  }

  const dead = (await Promise.all([...external].map(async (url) => ((await pageExists(url)) ? null : url)))).filter(Boolean);
  for (const url of dead) {
    problems.push(`The link ${url} could not be opened. Replace it with a page your searches returned, or remove the claim it supports.`);
  }

  return problems;
}

/** Adds what the site owns: the call-to-action and the table of contents, after TL;DR. */
function addSiteBlocks(markdown) {
  const sections = listSections(markdown).filter((section) => section.text.toLowerCase() !== "tl;dr");
  const toc = sections.map((section) => `- [${section.text}](#${section.id})`).join("\n");
  const lines = markdown.split(/\r?\n/);
  // findProblems guarantees "## TL;DR" is the first section, so the second
  // "## " line is where the article proper starts.
  const headings = lines.flatMap((line, index) => (/^##\s/.test(line) ? [index] : []));
  lines.splice(headings[1], 0, CTA_MARKER, "", "## Table of Contents", "", toc, "");
  return lines.join("\n");
}

/**
 * Writes a checked article to content/blog/<slug>.md and marks its keyword
 * on the calendar. Call only after findProblems returned no problems.
 */
export function saveArticle({ keyword, meta, markdown, draft = false }) {
  const slug = slugify(meta.slug);
  const hero = readPhotos().find((photo) => photo.src === meta.hero_photo);
  const now = new Date().toISOString();
  const frontmatter = {
    title: meta.title.trim(),
    meta_description: meta.meta_description.trim(),
    published_at: now,
    updated_at: now,
    published: !draft,
    seedKeyword: keyword,
    keywords: [...new Set([keyword, ...meta.keywords.map((k) => k.trim().toLowerCase())])],
    hero_image_url: hero?.src || "",
    hero_image_alt: hero?.alt || ""
  };
  fs.writeFileSync(path.join(CONTENT_DIR, `${slug}.md`), serializeArticle(frontmatter, addSiteBlocks(markdown)));

  const topics = readTopics();
  let topic = topics.find((entry) => entry.keyword.toLowerCase() === keyword.toLowerCase());
  if (!topic) {
    topic = { date: todayEastern(), keyword };
    topics.push(topic);
  }
  topic.status = draft ? "draft" : "published";
  topic.slug = slug;
  saveTopics(topics);

  return { slug, title: frontmatter.title, words: wordCount(markdown) };
}
