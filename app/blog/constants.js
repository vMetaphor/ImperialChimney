import { siteConfig } from "../../lib/seo";

export const BLOG_BASE_PATH = "/blog";

export const PAGE_SIZE = 12;

export const SITE_NAME = siteConfig.name;

// Absolute site origin for canonicals and the blog sitemap. Falls back to the
// production domain so a missing env var never produces relative canonicals.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || siteConfig.url).replace(/\/+$/, "");
