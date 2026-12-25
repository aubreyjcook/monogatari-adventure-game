# Monetization, Ads, Analytics & Configuration

This document covers everything needed to run the monetization (Google
AdSense), analytics (Netlify), legal pages and deployment configuration.
Game systems (inventory, spells, HUD, etc.) are documented separately in
[systems.md](systems.md), and search engine optimization in
[seo.md](seo.md).

---

## 1. Google AdSense

### What is already in place

| Piece | Where |
| --- | --- |
| Two unobtrusive ad placeholders (main menu + game screen) | `index.html` (`<ins class="adsbygoogle">` blocks with `data-ad-slot` placeholders) |
| Publisher id constant, loader injection, desktop-app guard | `js/main.js` (`AD_CLIENT`, `setupAds()`) |
| CSP allows the AdSense script and frame domains | `index.html` |
| Sellers declaration file with placeholder | `ads.txt` (repo root, copied to web builds) |
| Privacy policy with a third-party advertising section | `privacy.html` |
| Small, quiet ad styling (max 20rem wide, 6rem tall) | `style/main.css` (`.ad-placeholder`) |
| Toggle API for the in-game slot | `monogatari.ads.hideGameAd()` / `showGameAd()` |

### Setup checklist

1. **Create an AdSense account** and get your site approved (Google's review
   requires a live site with real content and a reachable privacy policy —
   see section 3).
2. **Set your publisher id** in one place: `AD_CLIENT` in `js/main.js`
   (replace `ca-pub-XXXXXXXXXXXXXXXX`). It is applied to every slot at
   runtime.
3. **Create ad units** in the AdSense dashboard and replace each
   `data-ad-slot="0000000000"` in `index.html` with your ad unit ids.
4. **Update `ads.txt`** with your publisher id (same value as `AD_CLIENT`):
   ```
   google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
   ```
   The file must be reachable at `https://<your-domain>/ads.txt`. It ships
   automatically in web builds (`build-web.ts` includes it) and deploys with
   `netlify.toml`.
5. **Verify the CSP** — already done. The policy allows
   `pagead2.googlesyndication.com`, `*.googlesyndication.com` and
   `googleads.g.doubleclick.net` for scripts and ad frames. If you later
   tighten the CSP, keep those hosts.

### Behavior notes

- The AdSense loader script is injected at startup **only in the web build**;
  the desktop app (Electron/Electrobun) removes the placeholders and never
  makes an ad request.
- Ad pushes are wrapped in try/catch — a failing ad never breaks the game.
- The slots stay blank until the real publisher id and ad unit ids are set;
  during development this is expected.
- The in-game slot can be hidden during important scenes:
  `monogatari.ads.hideGameAd()` (and `showGameAd()` to bring it back).

### Consent (to do before EU launch)

AdSense requires user consent for personalized ads in the EEA/UK. You will
need a Google-certified Consent Management Platform (CMP) and its consent
message integrated before serving personalized ads there. This is not wired
up yet — plan for it before a public EU launch (or use non-personalized ads).

---

## 2. Netlify analytics

Both products are enabled from the Netlify dashboard (site → Analytics &
metrics) — no code changes are needed beyond what is already in place.

### Web Analytics (server-side)

- Collected from CDN logs; **no client-side code** and nothing to allow in
  the CSP. Immune to ad blockers and JavaScript-disabled visitors.
- Counts responses with `Content-Type: text/html` and status 200/201/304.
  Practical consequence: the game is a single-page app, so **one pageview
  per game load**; `contact.html` and `privacy.html` count as their own
  pages.
- The service worker does not interfere: navigations are network-first, so
  every load reaches the CDN and is logged.

### Real User Monitoring (RUM)

- Netlify injects a small async snippet into the HTML of production deploys
  to collect Core Web Vitals (LCP, INP, CLS, FCP).
- **CSP requirement (already handled):** the CSPs in `index.html`,
  `contact.html` and `privacy.html` allow `https://netlify-rum.netlify.app`
  in `script-src`/`script-src-elem`. If you edit the CSP, keep that host.
- Production traffic only; charts populate hourly after real visits.

### Deployment config

`netlify.toml` (repo root) already contains:

- `command = "bun build-web.ts"`, `publish = "build/web"` — when deploying
  from Git, select the **Bun** runtime in the Netlify site settings.
- SPA fallback `/* → /index.html` (200). Real files are served first, so the
  standalone pages keep their URLs (`/contact.html`, `/privacy.html`,
  `/ads.txt`).

---

## 3. Legal pages (contact & privacy)

Standalone pages with placeholder content, linked from the game's main menu
(top-left corner) and from each other:

| Page | Placeholders to replace |
| --- | --- |
| `contact.html` | `contact@example.com`, `business@example.com`, `support@example.com`, social handles |
| `privacy.html` | `[Your Name / Studio Name]`, `privacy@example.com`, `[DATE]`, and review the whole policy |

The privacy policy includes a third-party advertising section referencing
Google AdSense, which AdSense requires. Have the final policy reviewed by a
qualified professional before release.

---

## 4. Other configuration notes

- **Custom domain:** after deploying, add your domain in Netlify and update
  the DNS records Netlify shows. `ads.txt` and the privacy policy must then
  be reachable on that domain for AdSense approval.
- **Manifest / PWA:** `manifest.json` has no icons (the template art was
  removed). Add your own icons before requesting PWA installability.
- **Service worker:** `service-worker.js` caches the game for offline play;
  it does not affect ads (cross-origin requests are untouched) or Netlify
  analytics (navigations are network-first).
- **Desktop builds:** ads and analytics are web-only concerns. The packaged
  desktop app never loads the AdSense script; Netlify products only apply to
  the hosted site.

---

## 5. File reference

| File | Role |
| --- | --- |
| `js/main.js` | `AD_CLIENT`, `setupAds()`, ad toggle API, legal links, desktop detection |
| `index.html` | Ad placeholders, CSP (AdSense + RUM hosts) |
| `ads.txt` | AdSense sellers declaration (placeholder publisher id) |
| `netlify.toml` | Build command, publish dir, SPA fallback |
| `build-web.ts` | Web build contents (includes pages + `ads.txt`) |
| `contact.html`, `privacy.html` | Legal pages with placeholder content |
| `style/main.css` | `.ad-placeholder` styling, legal links styling |

---

## 6. Pre-release checklist

- [ ] `AD_CLIENT` set to your real publisher id (`js/main.js`)
- [ ] `data-ad-slot` values set in `index.html`
- [ ] `ads.txt` publisher id set
- [ ] Privacy policy reviewed, placeholders replaced
- [ ] Contact details replaced
- [ ] CMP/consent integrated for EEA visitors (or non-personalized ads)
- [ ] Netlify: Bun runtime selected, Web Analytics + RUM enabled
- [ ] Custom domain configured, `ads.txt` reachable
- [ ] AdSense site review passed
