import Link from "next/link";
import { notFound } from "next/navigation";
import CallBand from "../../../components/CallBand";
import SeoJsonLd from "../../../components/SeoJsonLd";
import {
  buildArticleSchema,
  buildBreadcrumbSchema,
  buildFaqSchema,
  sharedOpenGraph
} from "../../../lib/seo";
import TagList from "../components/TagList";
import { BLOG_BASE_PATH, SITE_URL } from "../constants";
import { formatDate } from "../format";
import { blog } from "../lib/blog-client";

// Articles are files in the repo, so every one is prebuilt. The hourly
// revalidate only matters for an article committed with a publish date in the
// future: it appears once that time has passed.
export const revalidate = 3600;

export async function generateStaticParams() {
  const articles = await blog.getAllArticles();
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = await blog.getArticleBySlug(slug);
  if (!article) {
    return {};
  }
  const canonical = `${SITE_URL}${BLOG_BASE_PATH}/${article.slug}`;
  const images = article.hero_image_url
    ? [{ url: article.hero_image_url, alt: article.hero_image_alt || article.title }]
    : sharedOpenGraph.images;
  return {
    title: { absolute: article.title },
    description: article.meta_description,
    alternates: { canonical },
    openGraph: {
      ...sharedOpenGraph,
      type: "article",
      title: article.title,
      description: article.meta_description,
      url: canonical,
      images,
      publishedTime: article.published_at,
      modifiedTime: article.updated_at
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.meta_description,
      images: images.map((image) => image.url)
    }
  };
}

export default async function ArticlePage({ params }) {
  const { slug } = await params;
  const article = await blog.getArticleBySlug(slug);
  if (!article) {
    notFound();
  }

  const pagePath = `${BLOG_BASE_PATH}/${article.slug}`;
  const structuredData = [
    buildArticleSchema({
      pagePath,
      headline: article.title,
      description: article.meta_description,
      image: article.hero_image_url || undefined,
      datePublished: article.published_at,
      dateModified: article.updated_at,
      keywords: article.keywords
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Blog", path: BLOG_BASE_PATH },
      { name: article.title, path: pagePath }
    ]),
    article.faq.length > 0 ? buildFaqSchema(article.faq) : null
  ];

  return (
    <main>
      <SeoJsonLd data={structuredData} />
      <section className="section">
        <div className="container blog-article">
          <Link href={BLOG_BASE_PATH} className="blog-back-link">
            {"← All articles"}
          </Link>

          <article>
            <time dateTime={article.published_at} className="blog-article-date">
              {formatDate(article.published_at)}
            </time>

            <div className="blog-content">
              <h1>{article.title}</h1>
              {article.hero_image_url ? (
                <p>
                  <img
                    src={article.hero_image_url}
                    alt={article.hero_image_alt || ""}
                    decoding="async"
                    fetchPriority="high"
                  />
                </p>
              ) : null}
            </div>

            <div
              className="blog-content"
              dangerouslySetInnerHTML={{ __html: article.content_html }}
            />

            <footer className="blog-article-footer">
              <TagList keywords={[article.seedKeyword ?? "", ...(article.keywords || [])]} />
            </footer>
          </article>
        </div>
      </section>

      <CallBand source="blog-article-band" />
    </main>
  );
}
