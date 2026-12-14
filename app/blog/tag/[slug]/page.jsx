import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleCard from "../../components/ArticleCard";
import Pagination from "../../components/Pagination";
import { BLOG_BASE_PATH } from "../../constants";
import { blog } from "../../lib/blog-client";
import { paginate, parsePage } from "../../pagination";

export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await blog.getTagSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return {
    title: `Articles tagged “${slug}”`,
    alternates: { canonical: `${BLOG_BASE_PATH}/tag/${slug}` },
    // Tag listings repeat the main blog index; keep them out of search results
    // but let crawlers follow through to the articles.
    robots: { index: false, follow: true }
  };
}

export default async function TagPage({ params, searchParams }) {
  const { slug } = await params;
  const { page } = await searchParams;
  const articles = await blog.getArticlesByTag(slug);
  if (articles.length === 0) {
    notFound();
  }
  const basePath = `${BLOG_BASE_PATH}/tag/${slug}`;
  const { items, info } = paginate(articles, parsePage(page));

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">
            <Link href={BLOG_BASE_PATH}>{"← All articles"}</Link>
          </p>
          <h1>#{slug}</h1>
          <p>
            {articles.length} {articles.length === 1 ? "article" : "articles"}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid blog-grid">
            {items.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>

          <Pagination basePath={basePath} info={info} />
        </div>
      </section>
    </main>
  );
}
