// The quality gate for articles written by hand or by the daily scheduled
// Claude Code task. No API is called.
//
//   npm run blog:context              what a writer needs: the brief, the
//                                     company facts, the next keyword, and the
//                                     site pages and photos to choose from
//   npm run blog:check -- <draft.md>  check a draft; publish it if it passes
//
// A draft lives in content/blog/_drafts/ and looks like this:
//
//   ---
//   {
//     "keyword": "chimney cap replacement",
//     "title": "...",
//     "slug": "...",
//     "meta_description": "...",
//     "keywords": ["chimney cap replacement", "..."],
//     "hero_photo": "/assets/img/chimneycaps.JPEG"
//   }
//   ---
//
//   Opening paragraphs...
//
//   ## TL;DR
//   ...
//
// On a pass the article is written to content/blog/<slug>.md, its keyword is
// marked "published" in topics.json and the draft is deleted. On a fail every
// problem is printed and the exit code is 1: fix the draft and run it again.
import fs from "node:fs";
import path from "node:path";
import { slugify } from "../../lib/blogStore.mjs";
import {
  businessContext,
  findProblems,
  readTopics,
  readWriterFile,
  saveArticle,
  siteContext,
  todayEastern
} from "./article-rules.mjs";

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

function printContext() {
  const today = todayEastern();
  const due = readTopics()
    .filter((topic) => topic.status === "scheduled" && topic.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const next = due[0];
  const left = readTopics().filter((topic) => topic.status === "scheduled").length;

  console.log(`# Next keyword

${next ? `"${next.keyword}" (scheduled ${next.date})${next.local ? ". This is a local keyword: the article is about this service in that area, for people there." : ""}` : `None: no keyword is due on ${today}.`}
Keywords due: ${due.length}. Still scheduled in total: ${left}.
${due.length > 1 ? `All due keywords, oldest first (take the first one that has no blog/ branch yet):\n${due.map((topic) => `- "${topic.keyword}" (${topic.date}), branch blog/${slugify(topic.keyword)}`).join("\n")}` : next ? `Branch for it: blog/${slugify(next.keyword)}` : ""}

# The brief

${readWriterFile("brief.md")}

# The company

${businessContext()}

# What to link to and which photos to use

${siteContext()}`);
}

async function checkDraft(file) {
  const raw = fs.readFileSync(file, "utf8");
  const match = FRONTMATTER.exec(raw);
  if (!match) {
    return { problems: ["The draft must start with a JSON block between two --- lines."] };
  }
  let meta;
  try {
    meta = JSON.parse(match[1]);
  } catch (error) {
    return { problems: [`The block between the --- lines is not valid JSON: ${error.message}`] };
  }
  const markdown = raw.slice(match[0].length).trim();
  const problems = [];
  if (typeof meta.keyword !== "string" || !meta.keyword.trim()) {
    problems.push(`"keyword" is missing: give the keyword from the calendar the article targets.`);
  }
  problems.push(...(await findProblems({ meta, markdown })));
  return { meta, markdown, problems };
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--context") {
    printContext();
    return;
  }
  const file = args.find((arg) => !arg.startsWith("--"));
  if (!file) {
    console.error("Usage: npm run blog:check -- content/blog/_drafts/<slug>.md   (or --context)");
    process.exitCode = 2;
    return;
  }
  if (!fs.existsSync(file)) {
    console.error(`No such file: ${file}`);
    process.exitCode = 2;
    return;
  }

  const { meta, markdown, problems } = await checkDraft(file);
  if (problems.length > 0) {
    console.log(`Not published. Fix these ${problems.length} problem(s) in ${file} and run the check again:`);
    for (const problem of problems) {
      console.log(`- ${problem}`);
    }
    process.exitCode = 1;
    return;
  }

  const saved = saveArticle({ keyword: meta.keyword.trim(), meta, markdown, draft: args.includes("--draft") });
  fs.rmSync(file);
  console.log(`Published content/blog/${saved.slug}.md: "${saved.title}", ${saved.words} words.`);
  console.log(`"${meta.keyword.trim()}" is marked ${args.includes("--draft") ? "draft" : "published"} in topics.json.`);
}

await main();
