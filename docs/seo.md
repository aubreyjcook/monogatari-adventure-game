# SEO Guide

How search engine optimization is set up for this site, and what to do before
and after launch. The site is a browser game (single page) plus two static
pages (`contact.html`, `privacy.html`) deployed on Netlify.

## Target keyword

**"free adventure fantasy game"** — used in the page title, meta description,
meta keywords, Open Graph/Twitter tags, the visible-to-crawlers `<noscript>`
content, the screen-reader-only `<h1>`, and the structured data description.

Secondary keywords: *adventure game, fantasy game, free fantasy game, browser
game, visual novel*.

## What is already in place

| Element | Where | Notes |
| --- | --- | --- |
| Title tag | `index.html` | "Free Adventure Fantasy Game \| Monogatari Adventure Game" — keyword first, ~58 characters |
| Meta description | `index.html` | Keyword near the front, under 155 characters |
| Meta keywords + robots | `index.html` | `index, follow` (default, explicit) |
| Structured data | `index.html` | JSON-LD `VideoGame` schema (see below) |
| Open Graph + Twitter cards | `index.html` | Titles/descriptions filled; images/URLs are placeholders |
| Crawler-visible content | `index.html` | `<h1>` (visually hidden) + a keyword-rich `<noscript>` block, since the game itself renders via JavaScript |
| `robots.txt` | repo root | Allows all crawlers, points at the sitemap |
| `sitemap.xml` | repo root | `/`, `/contact.html`, `/privacy.html` |

`robots.txt` and `sitemap.xml` ship in web builds (`build-web.ts`) and deploy
with `netlify.toml`.

## Structured data (VideoGame)

`index.html` contains an inline JSON-LD `VideoGame` block: name, description,
genres (Adventure, Fantasy), single-player play mode, free `Offer` (price 0)
and web platform. This helps Google understand the page as a free game.

Important: the site's Content-Security-Policy blocks inline scripts, so the
JSON-LD block is allowed **only** through its `sha256-...` hash in the CSP.
If you edit the JSON-LD content, you must recompute the hash and update the
CSP meta tag:

```sh
node -e "const fs=require('fs'),crypto=require('crypto');const h=fs.readFileSync('index.html','utf8');const m=h.match(/<script type=\"application\/ld\+json\">([\s\S]*?)<\/script>/)[1];console.log('sha256-'+crypto.createHash('sha256').update(m).digest('base64'))"
```

## Crawl infrastructure

- `robots.txt` — `Allow: /` and the sitemap URL.
- `sitemap.xml` — the game page plus the contact and privacy pages.

Both currently use `https://example.com` placeholders. **Replace the domain
with the production URL before launch**, and update `lastmod` dates when
pages change meaningfully.

## Placeholders to fill before launch

1. `robots.txt` and `sitemap.xml` — production domain.
2. `index.html` Open Graph: `og:url`, `og:site_name`, `og:image` (a 1200x630
   social image), plus `twitter:image:src`, `twitter:domain`, and the author
   tags. Social images matter for link shares and backlinks.
3. `<link rel="canonical">` — currently commented out; uncomment with the
   production URL once the domain exists.
4. `manifest.json` has no icons (the template art was removed) — add game
   icons; some surfaces use them for installability and branding.

## How crawlers see this site

- **The game is JavaScript-rendered.** Crawlers will primarily index the
  static HTML: title, description, structured data, headings and the
  `<noscript>` text. That is why those elements carry the keyword content.
- **Only three URLs exist.** A single-page game produces thin content by
  nature; the contact and privacy pages help, but for deeper keyword coverage
  consider adding content pages later (about page, how-to-play, lore/story
  pages, changelog) — each becomes a crawlable, keyword-targeted URL and
  another sitemap entry.
- **Performance is a ranking factor.** The game engine bundle is large; keep
  an eye on Core Web Vitals via Netlify's Real User Monitoring (already CSP-
  compatible). Consider lazy-loading/deferring the engine scripts for faster
  LCP if needed.

## Post-launch checklist

- [ ] Deploy on Netlify with a custom domain; replace all `example.com`
      placeholders (`robots.txt`, `sitemap.xml`, OG tags, canonical).
- [ ] Verify the site in **Google Search Console** (domain property).
- [ ] Submit `https://<domain>/sitemap.xml` in Search Console.
- [ ] Validate the structured data with Google's Rich Results test.
- [ ] Check `https://<domain>/robots.txt` resolves and the sitemap is
      reachable.
- [ ] Test social sharing (og/twitter cards) with the official debuggers.
- [ ] Add the game to directories and platforms (itch.io, game sites) and
      earn backlinks — the strongest lever for a keyword like this.
- [ ] Monitor search queries in Search Console and expand the content pages
      around the keywords that already bring impressions.
