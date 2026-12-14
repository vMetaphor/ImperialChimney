// Refills the keyword calendar (content/blog/_writer/topics.json).
//
//   npm run blog:plan                 add keywords if fewer than 7 are left
//   npm run blog:plan -- --days 30    add 30 more days of keywords now
//
// Claude researches what homeowners search for around the company's services
// and returns one keyword per day, continuing from the last scheduled date.
// It has no keyword-volume database, so new entries carry no volume or
// difficulty numbers; edit the file by hand to add, drop or reorder keywords.
import fs from "node:fs";
import path from "node:path";
import { CONTENT_DIR, readAllArticles } from "../../lib/blogStore.mjs";
import { siteConfig } from "../../lib/seo.js";
import { askClaude, explainApiError, extractTag } from "./claude.mjs";

const TOPICS_FILE = path.join(CONTENT_DIR, "_writer", "topics.json");
const REFILL_BELOW = 7;
const DEFAULT_DAYS = 21;

function addDays(date, days) {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

async function main() {
  const argv = process.argv.slice(2);
  const forced = argv.includes("--days");
  const days = forced ? Math.max(1, Number.parseInt(argv[argv.indexOf("--days") + 1], 10) || DEFAULT_DAYS) : DEFAULT_DAYS;

  const topics = JSON.parse(fs.readFileSync(TOPICS_FILE, "utf8"));
  const left = topics.filter((topic) => topic.status === "scheduled").length;
  if (!forced && left >= REFILL_BELOW) {
    console.log(`${left} keywords still scheduled. Calendar not changed.`);
    return;
  }

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const lastDate = topics.map((topic) => topic.date).sort().at(-1) || today;
  const startAfter = lastDate > today ? lastDate : today;
  const taken = [
    ...topics.map((topic) => topic.keyword),
    ...readAllArticles().flatMap((article) => [article.seedKeyword, ...article.keywords])
  ].filter(Boolean);

  const system = `You plan the blog of ${siteConfig.name}, a chimney and masonry contractor in ${siteConfig.address.addressLocality}, ${siteConfig.address.addressRegion}. Each day one article is published on one search keyword. The aim is customers: homeowners in the service area who have a problem the company fixes and are searching for what it is, what it costs, or who does it nearby.`;
  const request = `Choose the next ${days} keywords.

Services: ${siteConfig.coreServices.join(", ")}.
Service areas: ${siteConfig.serviceAreas.join("; ")}.

Keywords already used or scheduled, which the new ones must not repeat or closely paraphrase:
${[...new Set(taken)].map((keyword) => `- ${keyword}`).join("\n")}

Use web search to see what people actually ask about these services (search suggestions, "people also ask" questions, forum threads, competitor blogs) so the keywords are real queries. A good keyword is specific enough for a small local site to rank for, matches a service the company sells, and comes from someone close to hiring: costs, symptoms ("dryer burning smell"), repair-or-replace decisions, how often, and service-plus-area phrases for the towns and counties above. Spread them across the services, and make roughly one in six a local service-plus-area keyword.

Reply with only this block:
<keywords>
A JSON array of ${days} objects, each {"keyword": "lowercase search phrase", "local": true or false}.
</keywords>`;

  const reply = await askClaude({ system, messages: [{ role: "user", content: request }], maxSearches: 10 });
  const block = extractTag(reply.text, "keywords");
  if (!block) {
    throw new Error("Claude's reply had no <keywords> block.");
  }
  const proposed = JSON.parse(block.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  if (!Array.isArray(proposed)) {
    throw new Error("<keywords> was not a JSON array.");
  }

  const seen = new Set(taken.map((keyword) => keyword.toLowerCase()));
  let added = 0;
  for (const entry of proposed) {
    const keyword = typeof entry?.keyword === "string" ? entry.keyword.trim().toLowerCase() : "";
    if (!keyword || keyword.length > 80 || seen.has(keyword)) {
      continue;
    }
    seen.add(keyword);
    added += 1;
    topics.push({
      date: addDays(startAfter, added),
      keyword,
      ...(entry.local === true ? { local: true } : {}),
      status: "scheduled"
    });
  }
  fs.writeFileSync(TOPICS_FILE, `${JSON.stringify(topics, null, 2)}\n`);
  console.log(`Added ${added} keywords, ${addDays(startAfter, 1)} to ${addDays(startAfter, added)}.`);
}

try {
  await main();
} catch (error) {
  console.error(`Failed: ${explainApiError(error)}`);
  process.exitCode = 1;
}
