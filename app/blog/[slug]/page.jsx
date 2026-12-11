import Link from "next/link";
import { notFound } from "next/navigation";
import CallBand from "../../../components/CallBand";
import { sharedOpenGraph } from "../../../lib/seo";
import TagList from "../components/TagList";
import { BLOG_BASE_PATH, SITE_URL } from "../constants";
import { formatDate } from "../format";
import { blog } from "../lib/blog-client";

export const revalidate = 3600;

// Nothing is prebuilt: fetching every article at build time would exceed the
// API rate limit. Each article renders on first visit and stays cached.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = await blog.getArticleBySlug(slug);
  if (!article || !article.published) {
    return {};
  }
  const canonical = `${SITE_URL}${BLOG_BASE_PATH}/${article.slug}`;
  const images = article.hero_image_url
    ? [{ url: article.hero_image_url, alt: article.title }]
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
  if (!article || !article.published) {
    notFound();
  }

  // content_html already carries the article's <h1> and its JSON-LD <script>
  // tags, so this page adds neither.
  return (
    <main>
      <section className="section">
        <div className="container blog-article">
          <Link href={BLOG_BASE_PATH} className="blog-back-link">
            {"← All articles"}
          </Link>

          <article>
            <time dateTime={article.published_at} className="blog-article-date">
              {formatDate(article.published_at)}
            </time>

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
