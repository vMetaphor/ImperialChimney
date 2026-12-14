# How the blog gets its articles

Articles are Markdown files in `content/blog/`. A new file goes live with the
next deploy of `main`. This folder holds what the writer works from:

| File | What it is |
| --- | --- |
| `topics.json` | The keyword calendar: one keyword per day, `scheduled` until written, then `published` with the article's slug. |
| `brief.md` | The writing rules every article follows. |
| `business-facts.md` | The only facts the writer may state about the company. Keep it current. |
| `photos.json` | The real job photos an article may use, with their alt text. |
| `daily-task.md` | The instructions the daily scheduled task follows. |

## The daily article

A Claude Code cloud scheduled task runs each morning on your Claude
subscription, so there is no per-article bill. It follows `daily-task.md`:

1. runs `npm run blog:context`, which prints the brief, the facts, the due
   keywords, and the pages and photos to choose from;
2. takes the oldest due keyword that isn't already waiting in a pull request;
3. researches the keyword and writes a draft to `content/blog/_drafts/`;
4. runs `npm run blog:check -- <draft>` until it passes;
5. builds the site, then opens a pull request titled `Blog: <title>` on the
   branch `blog/<keyword>`;
6. adds more keywords to `topics.json` when fewer than 7 are left.

Nothing goes live until you merge the pull request. Read the article in the
pull request's "Files changed" tab, or open the Vercel preview link the pull
request gets. Merge to publish it. To reject it, close the pull request: the
keyword is then skipped. To have it written again, also delete its `blog/`
branch.

`npm run blog:check` will not publish an article that is too short, is
missing its TL;DR, FAQ or Sources, links to a page the site doesn't have,
uses a photo not in `photos.json`, or cites a page that doesn't open.

## Changing things

- **Different keywords:** edit `topics.json`. Order and dates are yours to
  change. The writer takes the oldest `scheduled` keyword whose date has
  arrived.
- **Pause the blog:** turn the scheduled task off at https://claude.ai/code/routines.
- **Take an article down:** set `"published": false` in its file, or delete the
  file.
- **Write one on demand through the API instead:** `npm run blog:write`. It
  needs `ANTHROPIC_API_KEY` in `.env.local` and costs about $1 to $3 an
  article.
