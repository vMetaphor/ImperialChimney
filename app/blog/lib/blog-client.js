// The blog reads its articles from the repo (content/blog/*.md) through
// lib/blogStore.mjs. Nothing is fetched from an outside service, so there is
// no API key, no rate limit and nothing to cache: a new article goes live with
// the deploy that adds its file.
import {
  extractFaq,
  readAllArticles,
  renderArticleHtml,
  slugify
} from "../../../lib/blogStore.mjs";
import { siteConfig, telHref } from "../../../lib/seo";
import { SITE_URL } from "../constants";

export { slugify };

// The block a `[[cta]]` line in an article turns into. It is a string, not a
// component, because the article body is rendered from Markdown to HTML.
// Styles: `.blog-cta` in app/blog/blog-content.css.
const ctaHtml = `<aside class="blog-cta">
<p class="blog-cta-title">Want a straight answer about your chimney or masonry?</p>
<p>Call ${siteConfig.name} or send a few details. The estimate is free.</p>
<p class="blog-cta-actions"><a href="${telHref}" class="btn btn-call" data-call-cta="blog-inline">Call ${siteConfig.phoneDisplay}</a> <a href="/contact#estimate-form" class="btn btn-estimate">Request an Estimate</a></p>
</aside>`;

function toSummary(article) {
  const { content_markdown, ...summary } = article;
  return summary;
}

function publishedArticles() {
  // A file with "published": false, or a publish date still in the future, is
  // a draft: it is in the repo but not on the site.
  const now = Date.now();
  return readAllArticles().filter(
    (article) => article.published && new Date(article.published_at).getTime() <= now
  );
}

function tagSlugs(article) {
  return [article.seedKeyword, ...article.keywords].filter(Boolean).map(slugify);
}

// Async on purpose: the pages already await these, and it leaves room to move
// the articles somewhere else later without touching the pages again.
export const blog = {
  async getAllArticles() {
    return publishedArticles().map(toSummary);
  },

  async getArticleBySlug(slug) {
    const article = publishedArticles().find((entry) => entry.slug === slug);
    if (!article) {
      return null;
    }
    return {
      ...article,
      content_html: renderArticleHtml(article.content_markdown, { siteUrl: SITE_URL, ctaHtml }),
      faq: extractFaq(article.content_markdown)
    };
  },

  async getArticlesByTag(tagSlug) {
    const wanted = slugify(tagSlug);
    return publishedArticles()
      .filter((article) => tagSlugs(article).includes(wanted))
      .map(toSummary);
  },

  async getTagSlugs() {
    return [...new Set(publishedArticles().flatMap(tagSlugs))].filter(Boolean);
  }
};
