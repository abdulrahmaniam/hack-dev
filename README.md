# HackDev

HackDev is a single-page event website for FIC's first student web-development hackathon. It presents event information, the schedule, and a waitlist registration form.

**Live site:** https://hackdev.abdulrahman.im/

## Stack

- HTML
- CSS
- Vanilla JavaScript
- Excalifont web font
- Discord webhook integration for waitlist submissions, proxied by a Cloudflare Worker

There is no package manager or frontend build step. The Cloudflare Worker in `worker/` serves the static files and handles the waitlist endpoint.

## Project structure

```text
.
|-- index.html
|-- js/
|   `-- main.js
|-- styling/
|   `-- style.css
|-- assets/
|   |-- favicon.svg
|   `-- fonts/
|       `-- Excalifont-Regular.woff2
|-- worker/
|   `-- index.js
|-- wrangler.jsonc
|-- .assetsignore
|-- .env.example
|-- AGENTS.md
|-- llms.txt
`-- .github/
    `-- copilot-instructions.md
```

## Local development

Run the project from a static HTTP server so browser JavaScript and relative assets behave like they do in deployment.

From the repository root:

```powershell
python -m http.server 8000
```

Then open http://localhost:8000.

You can also open `index.html` directly, but an HTTP server is recommended for consistent testing.

## Editing

- Update event content and page structure in `index.html`.
- Update styles in `styling/style.css`.
- Update waitlist behavior in `js/main.js`.
- Keep asset paths relative to their referencing files.
- Preserve the existing Excalifont, green palette, double-frame layout, and responsive behavior.
- Preserve keyboard navigation, visible focus styles, semantic landmarks, and form status messages.

## Waitlist submissions

The waitlist form collects:

- Name
- Email
- Date of birth
- College ID
- Grade or section

Submission state and basic client-side spam protection are handled in `js/main.js`. The browser posts to `/api/waitlist`; that route is implemented in `worker/index.js`, which validates the input and forwards a Discord embed.

The webhook URL is a Worker secret and never reaches the browser:

```powershell
wrangler secret put DISCORD_WEBHOOK
```

For local development against the real webhook, copy `.env.example` to `.env` and fill it in. `.env` is git-ignored and excluded from uploaded assets by `.assetsignore`. Run the site through Wrangler (`npx wrangler dev`) so the `/api/waitlist` route exists; a plain static server has no endpoint.

Optional per-IP throttling: create a KV namespace (`wrangler kv namespace create RATE_LIMIT`), add the binding to `wrangler.jsonc`, and the worker limits each IP to 5 submissions a minute.

## Deployment

Deploy with Wrangler:

```powershell
wrangler deploy
```

`wrangler.jsonc` serves the repository root as static assets (with `.env`, this README, and the worker source excluded via `.assetsignore`) and routes `/api/waitlist` to `worker/index.js`. Set the secret once per environment:

```powershell
wrangler secret put DISCORD_WEBHOOK
```

If you set variables in the Cloudflare dashboard instead, `DISCORD_WEBHOOK` must be a **secret**, not a build variable — build variables in a static site get inlined into the JavaScript bundle and are public.

Preserve these files and paths when deploying:

- `index.html`
- `styling/style.css`
- `js/main.js`
- `assets/favicon.svg`
- `assets/fonts/Excalifont-Regular.woff2`
- `worker/index.js`
- `wrangler.jsonc`
- `.assetsignore`

Configure the production domain to match the canonical URL in `index.html`.

## Validation

Before publishing:

1. Start a local server.
2. Check the page at mobile, tablet, and desktop widths.
3. Verify the navigation, schedule, register form, success state, and error state.
4. Confirm all relative assets and links load.
5. Test the form with an invalid submission and a valid submission.
6. Check the browser console for JavaScript errors.
