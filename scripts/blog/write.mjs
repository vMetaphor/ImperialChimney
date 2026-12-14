// Writes a blog article through the Claude API. Optional: the daily articles
// come from a scheduled Claude Code task (see content/blog/_writer/README.md),
// which costs nothing extra. This script bills the API per article (about
// $1 to $3), so use it only when you want an article written on demand.
//
//   npm run blog:write                      the oldest keyword that is due
//   npm run blog:write -- --max 3           catch up on up to three due keywords
//   npm run blog:write -- --keyword "..."   one article on this keyword, now
//   npm run blog:write -- --draft           write the file with "published": false
//
// Needs ANTHROPIC_API_KEY in .env.local. The writing rules are
// content/blog/_writer/brief.md, the same ones the scheduled task follows, and
// the article must pass the same checks (scripts/blog/article-rules.mjs).
import {
  businessContext,
  findProblems,
  readTopics,
  readWriterFile,
  saveArticle,
  siteContext,
  todayEastern
} from "./article-rules.mjs";
import { askClaude, explainApiError, extractTag } from "./claude.mjs";

function parseArgs(argv) {
  const args = { max: 1, draft: false, keyword: "" };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--draft") args.draft = true;
    else if (argv[i] === "--keyword") args.keyword = argv[++i] || "";
    else if (argv[i] === "--max") args.max = Math.max(1, Number.parseInt(argv[++i], 10) || 1);
    else throw new Error(`Unknown option: ${argv[i]}`);
  }
  return args;
}

function buildSystemPrompt() {
  return `You write the blog of a local chimney and masonry company. Follow the brief below exactly.

${readWriterFile("brief.md")}

# The company

${businessContext()}`;
}

function buildRequest(topic) {
  return `Write the article for this keyword: "${topic.keyword}"${topic.local ? "\nThis is a local keyword: the article is about this service in that area, for people there." : ""}

${siteContext()}

Reply with the two blocks below and nothing after them.

<article_meta>
A JSON object with "title", "slug", "meta_description", "keywords" and "hero_photo", as the brief describes.
</article_meta>

<article_markdown>
The article in Markdown, structured as the brief describes.
</article_markdown>`;
}

function parseReply(text) {
  const metaText = extractTag(text, "article_meta");
  const markdown = extractTag(text, "article_markdown");
  if (!metaText || !markdown) {
    return { error: "The reply must contain an <article_meta> block and an <article_markdown> block." };
  }
  try {
    const meta = JSON.parse(metaText.replace(/^```(?:json)?\s*|\s*```$/g, ""));
    return { meta, markdown };
  } catch (error) {
    return { error: `<article_meta> is not valid JSON: ${error.message}` };
  }
}

async function writeArticle(topic, { draft }) {
  const system = buildSystemPrompt();
  const messages = [{ role: "user", content: buildRequest(topic) }];
  const usage = { input_tokens: 0, cached_tokens: 0, output_tokens: 0, searches: 0 };

  // One revision is allowed: Claude gets the list of problems and fixes them.
  for (let attempt = 1; attempt <= 2; attempt++) {
    const reply = await askClaude({ system, messages });
    for (const key of Object.keys(usage)) usage[key] += reply.usage[key];

    const parsed = parseReply(reply.text);
    const problems = parsed.error ? [parsed.error] : await findProblems(parsed);

    if (problems.length === 0) {
      const saved = saveArticle({ keyword: topic.keyword, meta: parsed.meta, markdown: parsed.markdown, draft });
      return { ...saved, usage };
    }

    console.log(`  Attempt ${attempt} had ${problems.length} problem(s):\n${problems.map((p) => `   - ${p}`).join("\n")}`);
    if (attempt === 2) {
      throw new Error(`The article for "${topic.keyword}" still had problems after a revision, so it was not saved.`);
    }
    messages.push({ role: "assistant", content: reply.content });
    messages.push({
      role: "user",
      content: `The article cannot be published yet:\n${problems.map((p) => `- ${p}`).join("\n")}\n\nSend the complete corrected reply, both blocks, with everything else kept as it was.`
    });
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const topics = readTopics();
  const today = todayEastern();

  let queue;
  if (args.keyword) {
    const listed = topics.find((topic) => topic.keyword.toLowerCase() === args.keyword.toLowerCase());
    queue = [listed || { keyword: args.keyword }];
  } else {
    queue = topics
      .filter((topic) => topic.status === "scheduled" && topic.date <= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, args.max);
  }
  if (queue.length === 0) {
    console.log(`No keyword is due on ${today}. Nothing written.`);
    return;
  }

  for (const topic of queue) {
    console.log(`Writing "${topic.keyword}"...`);
    try {
      const result = await writeArticle(topic, args);
      console.log(`  Saved content/blog/${result.slug}.md: "${result.title}", ${result.words} words.`);
      console.log(`  Claude usage: ${result.usage.input_tokens} tokens in, ${result.usage.cached_tokens} read from cache, ${result.usage.output_tokens} out, ${result.usage.searches} web searches.`);
    } catch (error) {
      // The keyword stays "scheduled", so the next run tries it again.
      process.exitCode = 1;
      console.error(`  Failed: ${explainApiError(error)}`);
    }
  }
}

await main();
