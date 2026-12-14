# Daily blog article: instructions for the scheduled task

A Claude Code cloud scheduled task runs this every morning. Its stored prompt
only says to follow this file, so edits here change what it does from the next
run on. You start with a fresh checkout of the repository and no other context.

## Goal

Write one article on the next keyword that passes `npm run blog:check`, and
open a pull request into `main` with it. Do not push to `main`: the owner reads
each pull request and merges the ones to publish. Merging deploys the site, so
the article goes live then.

## Steps

1. Run `npm ci`, then `npm run blog:context`. Read all of its output: the due
   keywords, the brief, the company facts, and the pages and photos you may
   use. If it says no keyword is due, stop here and report that.
2. Choose the keyword. Each keyword's pull request lives on the branch
   `blog/<keyword slug>`, which `blog:context` names. Run
   `git ls-remote --heads origin "blog/*"` and take the oldest due keyword
   that has no such branch yet: a branch means it is already written and
   waiting for review. If every due keyword has a branch, stop here and report
   that.
3. Create that branch from `main`: `git switch -c blog/<keyword slug>`.
4. Research the keyword with web search before writing, as the brief
   describes. Open each page you intend to cite and confirm it says what you
   will attribute to it. Cite no competitors.
5. Write the draft to `content/blog/_drafts/<slug>.md`. It starts with a JSON
   block between two `---` lines, holding `keyword` (exactly as given by
   `blog:context`), `title`, `slug`, `meta_description`, `keywords` and
   `hero_photo`. The article body in Markdown follows the block.
6. Run `npm run blog:check -- content/blog/_drafts/<slug>.md`. If it lists
   problems, fix every one in the draft and run it again until it prints
   "Published". A passing check moves the article to `content/blog/<slug>.md`,
   marks the keyword in `content/blog/_writer/topics.json`, and deletes the
   draft.
7. Run `npm run build`. If the build fails because of the new article, fix the
   article and build again. Do not change site code to make it pass.
8. If `blog:context` reported fewer than 7 keywords still scheduled, append 21
   new entries to `topics.json`. Follow the format and keyword rules in
   `scripts/blog/plan.mjs`:
   - one keyword per day, continuing after the last date in the file;
   - real searches homeowners make about the company's services, found with
     web search;
   - no repeats of keywords already in the file;
   - about one in six a service-plus-area keyword marked `"local": true`;
   - `"status": "scheduled"`.
9. Commit only `content/blog/` with the message `Blog: <article title>`, push
   the branch, and open a pull request into `main` titled
   `Blog: <article title>`. In its description give the keyword, the URL path
   the article will have (`/blog/<slug>`), its word count, and a short list of
   the sources it cites, so the owner can review it quickly.

## Rules

- Never push to `main`.
- Touch nothing outside `content/blog/`.
- Never edit `scripts/blog/` to make a check pass.
- If you cannot finish (the check keeps failing or the build fails), still
  push the branch and open the pull request, titled `Blog draft: <keyword>`,
  with the draft as it stands and an explanation of what went wrong at the top
  of the description.
- End your run with one line: the pull request's title and link, or why
  nothing was written.
