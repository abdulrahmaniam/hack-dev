# HackDev

HackDev is a single-page event website for FIC's first student web-development hackathon. It presents event information, the schedule, and a waitlist registration form.

**Live site:** https://hackdev.abdulrahman.im/

## Stack

- HTML
- CSS
- Vanilla JavaScript
- Excalifont web font
- Discord webhook integration for waitlist submissions

There is no package manager, build step, or framework.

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

Submission state and basic client-side spam protection are handled in `js/main.js`. The current implementation sends a Discord embed directly from the browser.

For a public deployment, move the webhook behind a server-side proxy or serverless function so the webhook URL is not exposed. Browser clients should never contain secrets or receive privileged credentials. The public form may keep a private-field trap and submit throttling, but both must also be supplemented by server-side validation and rate limiting.

## Deployment

Deploy the repository as a static site. Preserve these files and paths:

- `index.html`
- `styling/style.css`
- `js/main.js`
- `assets/favicon.svg`
- `assets/fonts/Excalifont-Regular.woff2`

Configure the production domain to match the canonical URL in `index.html`. There are no environment variables or generated assets.

## Validation

Before publishing:

1. Start a local server.
2. Check the page at mobile, tablet, and desktop widths.
3. Verify the navigation, schedule, register form, success state, and error state.
4. Confirm all relative assets and links load.
5. Test the form with an invalid submission and a valid submission.
6. Check the browser console for JavaScript errors.
