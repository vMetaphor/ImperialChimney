// Server-only: this reads BABYLOVEGROWTH_BLOG_API_KEY. Never import it from a
// "use client" file, and never expose the key with a NEXT_PUBLIC_ prefix.
import { BlogClient } from "babylovegrowth-next-js-blog";
import { REVALIDATE_SECONDS } from "../constants";

export const blog = new BlogClient({
  apiKey: process.env.BABYLOVEGROWTH_BLOG_API_KEY,
  // Defaults to the production API when unset.
  baseUrl: process.env.BABYLOVEGROWTH_BLOG_API_URL,
  revalidate: REVALIDATE_SECONDS
});
