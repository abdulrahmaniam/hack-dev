# HackDev

HackDev is the event website for a free, one-day, beginner-friendly web-development hackathon in Islamabad for teens aged 13 to 18. It presents the event in the style of Hack Club event pages: a registration form first, then the event explanation, schedule, outcomes, team and sponsorship details, and FAQ. It also hosts application forms for the host team and volunteers. HackTech, the teen tech community behind HackDev, has its own separate site in the sibling `../hacktech/` folder.

**Live site:** https://hackdev.abdulrahman.im/

## Stack

- HTML
- CSS
- Vanilla JavaScript
- Instrument Serif, Geist, Geist Mono, and Geist Pixel Square web fonts (local, in `assets/fonts/`)
- Discord webhook integration for registration, host team, and volunteer submissions, proxied by a Cloudflare Worker

There is no package manager or frontend build step. The Cloudflare Worker in `worker/` serves the static files and handles the `/api/register` and `/api/apply` endpoints.

## Project structure

```text
.
|-- index.html
|-- host/
|   `-- index.html
|-- volunteer/
|   `-- index.html
|-- js/
|   |-- main.js
|   `-- apply.js
|-- styling/
|   `-- style.css
|-- assets/
|   |-- banner.png
|   |-- brand/
|   |   `-- hackdev-wordmark.png
|   |-- icons/
|   |-- og/
|   |   |-- hackdev-og.png
|   |   `-- hackdev-banner.png
|   `-- fonts/
|       |-- InstrumentSerif-Italic-latin.woff2
|       |-- Geist-Variable.woff2
|       |-- GeistMono-Variable.woff2
|       |-- GeistPixel-Square.woff2
|       `-- Excalifont-Regular.woff2
|-- favicon.ico
|-- site.webmanifest
|-- brand/
|   |-- build-icons.py
|   |-- og-card.html
|   `-- social-banner.html
|-- worker/
|   `-- index.js
|-- robots.txt
|-- sitemap.xml
|-- llms.txt
|-- wrangler.jsonc
|-- .assetsignore
|-- .env.example
|-- context.md
|-- proposal.md
|-- outreach.md
`-- .github/
    `-- copilot-instructions.md
```

## Page structure and design

The main page is designed like a Hack Club event page (reference: https://phantom.hackclub.com/):

1. **Hero with registration** - the HackDev banner, title, one-line pitch, key facts, and the registration form, all in the first screen. A scroll cue leads down to the details.
2. **what is HackDev?** - what the event is, what you leave with, what to bring, and four quick facts (when, where, who, cost).
3. **the event day** - the numbered schedule from 10:00 AM to 9:00 PM, plus rules notes.
4. **11 hours** - the big-type hours statement, in the same style as Phantom's "50 hours".
5. **what you leave with** - three cards: a live portfolio, the workshop and guide, a certificate.
6. **join the team** - host team and volunteer cards linking to `/host/` and `/volunteer/`.
7. **sponsorship & collaboration** - the sponsor/collaborator pitch and a WhatsApp button.
8. **questions?** - numbered accordion FAQ built on native `<details>` elements.
9. **Footer** - about, link columns, and a large italic wordmark.

Visual system in `styling/style.css`:

- Dark neutral background (`#0a0a0c`) with a subtle pixel weave and fixed vignette.
- Instrument Serif italic for display headings; Geist for UI and labels; Geist Mono for small labels and numbers; Geist Pixel Square for long-form prose.
- Rounded dark panels and cards with thin borders, light ink buttons, and a mint accent (`#9df2d6` / `#03bd98`).
- Sections fade and rise in on scroll when IntersectionObserver is available; the effect is skipped for `prefers-reduced-motion`.

## Machine-readable content

The site is meant to be quoted by AI assistants when someone pastes the link, so it ships explicit permission and structured facts:

- `robots.txt` allows search and AI agents (GPTBot, ChatGPT-User, ClaudeBot, Claude-User, PerplexityBot, CCBot, and others) and sets `Content-Signal: search=yes, ai-input=yes, ai-train=yes`.
- `llms.txt` is the canonical plain-text summary: what the event is, who organises it and why, schedule, rules, registration, FAQ, sponsorship, and contacts. It is served publicly at `/llms.txt` (it must not be added to `.assetsignore`).
- The page carries JSON-LD (`WebSite`, `Person`, `Event`, `WebPage`, `FAQPage`). The `Event` declares `typicalAgeRange: "13-18"` and a `PeopleAudience` with suggested ages 13 to 18. The organiser is a `Person`, not an `Organization`, on purpose: there is no company behind the event.
- The visible FAQ in `#faq` is mirrored in `FAQPage` JSON-LD and in `llms.txt`. Keep the three copies in sync: a mismatch is worse than no FAQ.
- `sitemap.xml` lists the event page, `llms.txt`, and the two application pages.

## Brand and social preview

The wordmark is derived from a friend's square artwork, kept at `assets/HACKDEV.jpeg` (excluded from deployment). The derived assets:

- `assets/banner.png` - the 2000x2000 HackDev banner used in the hero.
- `assets/brand/hackdev-wordmark.png` - transparent HACK/DEV wordmark.
- `assets/og/hackdev-og.png` - 1200x630 Open Graph and Twitter card.
- `assets/og/hackdev-banner.png` - 1500x500 banner for X and LinkedIn profile headers.
- `assets/icons/` - HD monogram favicon (SVG + PNG), Apple touch icon, 192/512 app icons, and a maskable icon.
- `favicon.ico` - multi-size fallback at the site root.
- `site.webmanifest` - install metadata and icon set.

Every page sets `og:image`/`twitter:image` to the absolute `hackdev-og.png` URL, and icons use paths relative to that page. `brand/` holds the image build scripts; `.assetsignore` keeps the folder out of deployment.

To regenerate the icons, run `python brand/build-icons.py`. To recrop the social images from the source artwork, run `python brand/crop-social.py`.

If a platform in front of the site blocks AI crawlers (Cloudflare AI Crawl Control, bot fight mode, or a WAF rule), the site itself cannot override that; check the zone settings if an AI still cannot fetch the page. A file in the deployment takes precedence over a platform-managed `robots.txt`.

## Local development

Run the site through Wrangler so the `/api/register` and `/api/apply` routes exist:

```powershell
npx wrangler dev
```

Then open the URL Wrangler prints (usually http://localhost:8787). Wrangler reads `.env` automatically, so a filled-in `.env` makes real submissions work locally.

A plain static server (`python -m http.server`) only serves files: it has no Worker routes, so submitting any form always fails. That is expected, not a bug.

## Editing

- Update event content and page structure in `index.html`.
- Update styles in `styling/style.css`.
- Update registration behavior in `js/main.js`.
- Update host team and volunteer applications in `js/apply.js`.
- Keep asset paths relative to their referencing files.
- Preserve keyboard navigation, visible focus styles, semantic landmarks, and form status messages.

## Registration

The sign-up form is at the top of the main page (`#register`). It asks for one thing only: an email address. The button says "Sign up".

**Age policy:** HackDev is only for teens aged 13 to 18 on 6 February 2027. The form does not ask for a date of birth. Participants aged 13 to 17 need consent from a parent or guardian before the event.

Submission state and basic client-side spam protection are handled in `js/main.js`. The browser posts to `/api/register`; that route is implemented in `worker/index.js`, which validates the email address and forwards a Discord embed.

The webhook URL is a Worker secret and never reaches the browser:

```powershell
wrangler secret put DISCORD_WEBHOOK
```

For local development against the real webhook, copy `.env.example` to `.env` and fill it in. `.env` is git-ignored and excluded from uploaded assets by `.assetsignore`. `.env` is **local only** - `wrangler deploy` does not turn it into a secret.

Optional per-IP throttling: create a KV namespace (`wrangler kv namespace create RATE_LIMIT`), add the binding to `wrangler.jsonc`, and the worker limits each IP to 5 submissions a minute.

## Host team and volunteer applications

`/host/` and `/volunteer/` are full application pages, not placeholder notices. Both collect:

- Name
- Email
- WhatsApp number
- City or area (optional)
- Date of birth
- Availability on 6 February 2027
- Best-fit role
- Time before the event (host team only)
- Past experience (optional)
- Link (optional)
- Parent or guardian name, phone, email, and consent (shown only when the date of birth makes the applicant under 18)

**Published age policy:** applications are open to all ages. Applicants under 18 must add a parent or guardian's name, phone, and email, and confirm consent; selection is handled privately.

The guardian section stays hidden until a date of birth is entered that makes the applicant under 18. At 18 or older it stays hidden and its fields are disabled and cleared.

The browser posts to `/api/apply` with `type: "host"` or `type: "volunteer"`. The Worker validates the date of birth, guardian details for applicants under 18, and the same-origin/honeypot rules, then forwards a Discord embed using the same `DISCORD_WEBHOOK` secret as registration. No second webhook is needed.

## HackTech community site

HackTech (the teen tech community behind HackDev) is a separate, independent site in the sibling `../hacktech/` folder: `index.html`, `style.css`, `favicon.svg`, and its own font files in `assets/fonts/`. It does not share files with this project. The HackDev page links to `https://hacktech.abdulrahman.im/` in its footer, and the HackTech page links back to HackDev for the event.

## Community, sponsorship, and collaboration

There is no separate sponsor page. Community and sponsor/collaboration contacts are one-tap WhatsApp actions:

- **Community:** the invite link appears in the footer, in the post-registration success message, and in `llms.txt`.
- **Sponsorship and collaboration:** the "Sponsorship & Collaboration" section on the event page covers both money (sponsor a line or the day) and non-money help (send participants, host the room or a workshop, lend mentors or judges, co-promote), the benefits, the money-handling note, and a single WhatsApp button that opens a pre-filled message about sponsorship or collaboration. No packages, no prices, no form.

Keep sponsor/collaboration as a conversation unless there is a reason to add a real deck. It is meant to start a conversation, not to publish rates.

## Private planning documents

Three files are working documents about the **event**, not the website. They are listed in `.assetsignore`, so they return `404` from the deployed Worker and never appear in `llms.txt` or the sitemap:

- `context.md` - the event brief to paste into an AI assistant when asking for planning help.
- `proposal.md` - an earlier expanded draft of the college proposal. The version actually submitted is `final.pdf`; where they differ, the PDF wins.
- `outreach.md` - venue and sponsor leads, message templates, and the contact tracker.

Do not move these into the deployed root without adding them back to `.assetsignore`. `outreach.md` in particular contains negotiation notes and should never be public. PDF proposals (`*.pdf`) are also excluded, because they name the college and include budget and risk notes.

## Deployment

Deploy with Wrangler:

```powershell
wrangler deploy
```

`wrangler.jsonc` serves the repository root as static assets (with `.env`, this README, and the worker source excluded via `.assetsignore`) and routes `/api/register` and `/api/apply` to `worker/index.js`. Set the secret once per environment:

```powershell
wrangler secret put DISCORD_WEBHOOK
```

If you set variables in the Cloudflare dashboard instead, `DISCORD_WEBHOOK` must be a **runtime secret** (Worker → Settings → Variables and Secrets → type *Secret*), not a build variable and not a `.env` entry. Build values never reach the running Worker, and `.env` is only read by local dev.

## Troubleshooting

**"Registration is not configured yet" or "Applications are not configured yet" in production** - the Worker is running but cannot see `DISCORD_WEBHOOK`. Set it on the deployed Worker, then deploy again:

```powershell
wrangler secret put DISCORD_WEBHOOK
wrangler deploy
wrangler secret list
curl https://hackdev.abdulrahman.im/api/health
```

`/api/health` reports whether the binding exists without ever returning the value:

```json
{ "ok": true, "worker": "hackdev", "webhookConfigured": true, "webhookValid": true, "hint": null }
```

- `webhookConfigured: false` → the secret is not bound to this Worker (wrong Worker, build variable instead of runtime secret, or never set).
- `webhookValid: false` → a value is bound but it is not a Discord webhook URL.

**Secret set in the dashboard but missing from `wrangler secret list`** - it lives on a different Worker. `wrangler.jsonc` deploys a Worker named `hackdev`; either rename it to match the Worker that serves the domain, or add the same secret to that Worker.

**"The registration endpoint is not running here" or "The application endpoint is not running here"** - the page is served by a plain static server with no Worker behind it. Use `npx wrangler dev`.

Preserve these files and paths when deploying:

- `index.html`
- `host/index.html`
- `volunteer/index.html`
- `styling/style.css`
- `js/main.js`
- `js/apply.js`
- `assets/banner.png`
- `assets/fonts/`
- `assets/icons/`
- `assets/og/`
- `favicon.ico`
- `site.webmanifest`
- `robots.txt`
- `sitemap.xml`
- `llms.txt`
- `worker/index.js`
- `wrangler.jsonc`
- `.assetsignore`

Configure the production domain to match the canonical URL in `index.html`.

## Validation

Before publishing:

1. Start the site with `npx wrangler dev`.
2. Check the event page at mobile, tablet, and desktop widths. On mobile the banner image should come after the hero copy and the sign-up form.
3. Check the sign-up form: it has one email field and a "Sign up" button. Submit a valid email, an invalid email, and an empty email (clear error).
4. Verify the success state, duplicate-submission throttle, and error state.
5. Open `/host/` and `/volunteer/`; confirm applications are open to all ages and the guardian block appears only for applicants under 18.
6. Confirm all relative assets and links load, including `assets/banner.png`, fonts, favicon, and `site.webmanifest`.
7. Fetch `/assets/og/hackdev-og.png` and confirm it is exactly 1200x630; check the Open Graph and Twitter tags point at it.
8. Fetch `/robots.txt`, `/sitemap.xml`, and `/llms.txt` and confirm each returns 200, not 404.
9. Check the browser console for JavaScript errors.
