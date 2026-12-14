# Article brief

The writing rules for every blog article. Both writers read this file: the
daily scheduled Claude Code task and `npm run blog:write`. Edit it to change
how articles are written; `npm run blog:check` enforces the structural
rules at the bottom, so keep the two in step.

## Who it is for

Each article targets one search keyword and goes on the company's website
without anyone editing it first, so it has to be right the first time.

The reader is a homeowner in southeastern Pennsylvania who typed the keyword
into Google or asked an AI assistant. They want the answer, what it costs or
involves, and how to tell whether they need a professional. Write the article
a tradesperson who explains things well would write:

- Put the answer in the first two sentences.
- Give specific numbers and conditions instead of generalities.
- Use plain words and short paragraphs, and "we" for the company.

An article like this ranks by being the most useful page on the topic. AI
assistants quote it when its sentences can stand alone as answers.

## Accuracy

Everything the article says about the company must come from
`business-facts.md`. That covers prices, guarantees, certifications, years in
business, staff, equipment and anything else. If it is not in that file,
leave it out: a wrong claim on a contractor's own site is a liability for the
owner.

Facts about the wider world (typical costs, safety standards, how often
something should be done) come from web searches, not from memory. Search
before writing, and link each figure to the page it came from, in the sentence
that uses it.

- Three to six good sources are enough.
- Use primary and reputable sources: NFPA, CSIA, the U.S. Fire
  Administration, government and university pages, and established cost
  guides.
- Do not cite other chimney, masonry, cleaning or pressure-washing
  contractors. They are this company's competitors, and a link sends the
  reader to them.
- Only link to pages a search actually returned.
- Cost figures are someone else's figures, so say whose.

Chimneys, fireplaces, gas appliances and dryer vents are fire and carbon
monoxide risks. Where the topic touches safety, say plainly when the reader
should stop using the appliance and call a professional.

## Metadata

- **title**: the headline, 45 to 65 characters, containing the keyword or a
  close natural form of it.
- **slug**: short, lowercase words joined by hyphens, built from the keyword.
- **meta_description**: 130 to 160 characters, the answer plus a reason to
  click.
- **keywords**: the keyword first, then 2 to 6 close variants people also
  search.
- **hero_photo**: the path of one photo from the photo list that truly shows
  this subject, or null. The photos are real pictures of the company's jobs,
  described by their text. A photo of something else misleads the reader, so
  null is right whenever nothing fits.

## Structure

The article is Markdown, 1,600 to 2,300 words, in this order:

1. Two or three opening paragraphs with no heading, the direct answer first.
2. `## TL;DR` with 4 to 6 bullet points.
3. Five to eight `## ` sections covering what this reader needs. Use `### `
   subsections, lists and tables where they make something easier to scan.
4. `## FAQ` with 4 or 5 `### ` questions people really ask. Answer each in two
   to four sentences that make sense on their own.
5. `## Sources` listing each page cited, as links.

The site depends on these details:

- No `# ` title line, no table of contents and no call-to-action block. The
  site adds those.
- Link to at least three pages from the site page list where they help the
  reader. Use each path exactly as listed, for example
  `[chimney inspection](/chimney-inspection-pottstown-pa)`, and link to no
  other path on this site.
- Up to two photos from the photo list may go in the body as
  `![the photo's text](path)`, only where the photo shows what the
  surrounding text is about.
- Do not repeat an article that is already published. If the keyword
  overlaps one, take the angle that article did not cover, and link to it.
