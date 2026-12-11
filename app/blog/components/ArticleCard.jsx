import Link from "next/link";
import { BLOG_BASE_PATH } from "../constants";
import { formatDate } from "../format";

// Plain <img>: hero images live on the article host, so this avoids opening
// the Next image optimizer to every remote hostname.
export default function ArticleCard({ article }) {
  const href = `${BLOG_BASE_PATH}/${article.slug}`;
  return (
    <article className="card blog-card">
      {article.hero_image_url ? (
        <Link href={href} className="blog-card-image" tabIndex={-1} aria-hidden="true">
          <img src={article.hero_image_url} alt="" loading="lazy" decoding="async" />
        </Link>
      ) : null}
      <div className="blog-card-body">
        <time dateTime={article.published_at} className="project-card-meta">
          {formatDate(article.published_at)}
        </time>
        <h3>
          <Link href={href}>{article.title}</Link>
        </h3>
        <p>{article.excerpt || article.meta_description}</p>
      </div>
    </article>
  );
}
