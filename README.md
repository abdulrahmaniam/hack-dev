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

Run the site through Wrangler so the `/api/waitlist` route exists:

```powershell
npx wrangler dev
```

Then open the URL Wrangler prints (usually http://localhost:8787). Wrangler reads `.env` automatically, so a filled-in `.env` makes real submissions work locally.

A plain static server (`python -m http.server`) only serves files: it has no `/api/waitlist` route, so submitting the form always fails. That is expected, not a bug.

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

For local development against the real webhook, copy `.env.example` to `.env` and fill it in. `.env` is git-ignored and excluded from uploaded assets by `.assetsignore`. `.env` is **local only** — `wrangler deploy` does not turn it into a secret.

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

If you set variables in the Cloudflare dashboard instead, `DISCORD_WEBHOOK` must be a **runtime secret** (Worker → Settings → Variables and Secrets → type *Secret*), not a build variable and not a `.env` entry. Build values never reach the running Worker, and `.env` is only read by local dev.

## Troubleshooting

**"Waitlist is not configured yet" in production** — the Worker is running but cannot see `DISCORD_WEBHOOK`. Set it on the deployed Worker, then deploy again:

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

**Secret set in the dashboard but missing from `wrangler secret list`** — it lives on a different Worker. `wrangler.jsonc` deploys a Worker named `hackdev`; either rename it to match the Worker that serves the domain, or add the same secret to that Worker.

**"The waitlist endpoint is not running here"** — the page is served by a plain static server with no Worker behind it. Use `npx wrangler dev`.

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
