import { siteConfig } from "../../lib/seo";

export const BLOG_BASE_PATH = "/blog";

export const PAGE_SIZE = 12;

export const SITE_NAME = siteConfig.name;

// One hour in production. The API allows 30 requests a minute per key, so
// pages are cached and re-fetched at most this often, never per page view.
export const REVALIDATE_SECONDS = process.env.NODE_ENV === "development" ? 10 : 3600;

// Absolute site origin for canonicals and the blog sitemap. Falls back to the
// production domain so a missing env var never produces relative canonicals.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || siteConfig.url).replace(/\/+$/, "");
