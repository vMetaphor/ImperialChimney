import Link from "next/link";
import { pageHref } from "../pagination";

export default function Pagination({ basePath, info }) {
  if (info.totalPages <= 1) {
    return null;
  }
  return (
    <nav className="blog-pagination" aria-label="Pagination">
      {info.hasPrev ? (
        <Link href={pageHref(basePath, info.page - 1)} className="btn btn-outline">
          {"← Previous"}
        </Link>
      ) : (
        <span />
      )}
      <span className="blog-pagination-status">
        Page {info.page} of {info.totalPages}
      </span>
      {info.hasNext ? (
        <Link href={pageHref(basePath, info.page + 1)} className="btn btn-outline">
          {"Next →"}
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
