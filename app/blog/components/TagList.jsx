import Link from "next/link";
import { slugify } from "babylovegrowth-next-js-blog";
import { BLOG_BASE_PATH } from "../constants";

export default function TagList({ keywords }) {
  const unique = Array.from(
    new Map(
      keywords
        .map((keyword) => (keyword || "").trim())
        .filter(Boolean)
        .map((keyword) => [slugify(keyword), keyword])
    ).entries()
  ).filter(([slug]) => slug.length > 0);

  if (unique.length === 0) {
    return null;
  }

  return (
    <ul className="blog-tags">
      {unique.map(([slug, label]) => (
        <li key={slug}>
          <Link href={`${BLOG_BASE_PATH}/tag/${slug}`}>{label}</Link>
        </li>
      ))}
    </ul>
  );
}
