# Daily blog article: instructions for the scheduled task

A Claude Code cloud scheduled task runs this every morning. Its stored prompt
only says to follow this file, so edits here change what it does from the next
run on. You start with a fresh checkout of the repository and no other context.

## Goal

Publish one article on today's keyword that passes `npm run blog:check`, and
push it to `main`. Every push to `main` deploys the site, so the article goes
live.

## Steps

1. Run `npm ci`, then `npm run blog:context`. Read all of its output: the
   next keyword, the brief, the company facts, and the pages and photos you may
   use. The output's first lines name the keyword. If they say no keyword is
   due, stop here and report that.
2. Research the keyword with web search before writing, as the brief
   describes. Open each page you intend to cite and confirm it says what you
   will attribute to it. Cite no competitors.
3. Write the draft to `content/blog/_drafts/<slug>.md`. It starts with a JSON
   block between two `---` lines, holding `keyword` (exactly as given by
   `blog:context`), `title`, `slug`, `meta_description`, `keywords` and
   `hero_photo`. The article body in Markdown follows the block.
4. Run `npm run blog:check -- content/blog/_drafts/<slug>.md`. If it lists
   problems, fix every one in the draft and run it again until it prints
   "Published". A passing check moves the article to `content/blog/<slug>.md`,
   marks the keyword in `content/blog/_writer/topics.json`, and deletes the
   draft.
5. Run `npm run build`. If the build fails because of the new article, fix the
   article and build again. Do not change site code to make it pass.
6. If `blog:context` reported fewer than 7 keywords still scheduled, append 21
   new entries to `topics.json`. Follow the format and keyword rules in
   `scripts/blog/plan.mjs`:
   - one keyword per day, continuing after the last date in the file;
   - real searches homeowners make about the company's services, found with
     web search;
   - no repeats of keywords already in the file;
   - about one in six a service-plus-area keyword marked `"local": true`;
   - `"status": "scheduled"`.
7. Commit only `content/blog/` with the message `Blog: <article title>`, and
   push to `main`.

## Rules

- Touch nothing outside `content/blog/`.
- Never publish an article that has not passed `blog:check`, and never edit
  `scripts/blog/` to make a check pass.
- If you cannot finish (the check keeps failing, the build fails, or the push
  is refused), do not push anything to `main`. Instead push the work to a new
  branch, open a pull request into `main` titled `Blog draft: <keyword>` that
  explains what went wrong, and end with that explanation.
- End your run with one line: the article's title and URL path, or why nothing
  was published.
