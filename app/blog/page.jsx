import CallBand from "../../components/CallBand";
import { sharedOpenGraph } from "../../lib/seo";
import ArticleCard from "./components/ArticleCard";
import Pagination from "./components/Pagination";
import { BLOG_BASE_PATH } from "./constants";
import { blog } from "./lib/blog-client";
import { paginate, parsePage } from "./pagination";

export const revalidate = 3600;

const description =
  "Chimney, fireplace, and masonry tips from Imperial Chimney & Masonry in Pottstown, PA: maintenance guides, repair advice, and what to expect from the work.";

export const metadata = {
  title: "Blog: Chimney & Masonry Tips",
  description,
  alternates: {
    canonical: BLOG_BASE_PATH
  },
  openGraph: {
    ...sharedOpenGraph,
    title: "Blog | Imperial Chimney & Masonry",
    description,
    url: BLOG_BASE_PATH
  }
};

export default async function BlogIndexPage({ searchParams }) {
  const { page } = await searchParams;
  const articles = await blog.getAllArticles();
  const { items, info } = paginate(articles, parsePage(page));

  return (
    <main>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Imperial Chimney &amp; Masonry Blog</p>
          <h1>Chimney &amp; Masonry Tips for Homeowners</h1>
          <p>
            Maintenance guides, repair advice, and answers to the questions we hear
            most often on jobs around Pottstown and nearby communities.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {items.length === 0 ? (
            <p>No articles have been published yet.</p>
          ) : (
            <div className="grid blog-grid">
              {items.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
          )}

          <Pagination basePath={BLOG_BASE_PATH} info={info} />
        </div>
      </section>

      <CallBand source="blog-band" />
    </main>
  );
}
