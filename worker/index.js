/**
 * HackDev worker.
 *
 * Serves the static site and proxies waitlist submissions to Discord.
 * The webhook URL lives in the Worker secret `DISCORD_WEBHOOK` and never
 * reaches the browser.
 *
 *   wrangler secret put DISCORD_WEBHOOK
 */

const MAX_BODY_BYTES = 16 * 1024;
const RATE_WINDOW_SECONDS = 60;
const RATE_MAX_PER_WINDOW = 5;
const DISCORD_TIMEOUT_MS = 8000;

const WEBHOOK_PREFIXES = [
  'https://discord.com/api/webhooks/',
  'https://discordapp.com/api/webhooks/'
];

const FIELDS = [
  { key: 'name', label: 'Name', max: 80, required: true, inline: true },
  { key: 'email', label: 'Email', max: 120, required: true, inline: true },
  { key: 'dob', label: 'Date of birth', max: 10, required: true, inline: true, type: 'date' },
  { key: 'affiliation', label: 'School / college / workplace', max: 80, required: false, inline: true },
  { key: 'grade', label: 'Grade / year / role', max: 40, required: false, inline: true }
];

const APPLY_TYPES = {
  host: {
    title: 'New HackDev host team application',
    footer: 'hackdev.abdulrahman.im/host'
  },
  volunteer: {
    title: 'New HackDev volunteer application',
    footer: 'hackdev.abdulrahman.im/volunteer'
  }
};

const APPLY_MIN_AGE = 13;
const APPLY_MAX_AGE = 18;
const APPLY_ADULT_AGE = 18;

const APPLY_FIELDS = [
  { key: 'name', label: 'Name', max: 80, required: true, inline: true },
  { key: 'email', label: 'Email', max: 120, required: true, inline: true },
  { key: 'phone', label: 'WhatsApp', max: 30, required: true, inline: true },
  { key: 'city', label: 'City / area', max: 60, required: false, inline: true },
  { key: 'dob', label: 'Date of birth', max: 10, required: true, inline: true, type: 'date' },
  { key: 'availability', label: 'On 6 Feb 2027', max: 40, required: false, inline: true },
  { key: 'fit', label: 'Best fit', max: 60, required: true, inline: true },
  { key: 'hours', label: 'Time before the event', max: 40, required: false, inline: true },
  { key: 'experience', label: 'Experience', max: 600, required: false, inline: false },
  { key: 'link', label: 'Link', max: 160, required: false, inline: false },
  { key: 'guardianName', label: 'Guardian name', max: 80, required: false, inline: true },
  { key: 'guardianPhone', label: 'Guardian phone', max: 30, required: false, inline: true },
  { key: 'guardianEmail', label: 'Guardian email', max: 120, required: false, inline: true }
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const URL_RE = /^https?:\/\/[^\s]+$/i;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return handleHealth(request, env);
    }

    if (url.pathname === '/api/waitlist') {
      return handleWaitlist(request, env, ctx);
    }

    if (url.pathname === '/api/apply') {
      return handleApply(request, env, ctx);
    }

    if (url.pathname.startsWith('/api/')) {
      return json({ ok: false, error: 'Not found.' }, 404);
    }

    if (!env.ASSETS) {
      return json({ ok: false, error: 'Static assets binding missing.' }, 500);
    }
    return env.ASSETS.fetch(request);
  }
};

/** Reports whether the Worker can see its Discord secret. Never echoes it. */
function handleHealth(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return json({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'GET, HEAD' });
  }

  const webhook = webhookUrl(env);
  const configured = Boolean(String(env.DISCORD_WEBHOOK || '').trim());
  return json(
    {
      ok: true,
      worker: 'hackdev',
      webhookConfigured: configured,
      webhookValid: Boolean(webhook),
      hint: webhook
        ? null
        : configured
          ? 'DISCORD_WEBHOOK is bound but is not a Discord webhook URL. Re-run: wrangler secret put DISCORD_WEBHOOK'
          : 'DISCORD_WEBHOOK is not bound to this Worker. Set it with `wrangler secret put DISCORD_WEBHOOK`, then redeploy.'
    },
    200
  );
}

/** Returns the webhook URL from the environment, or null if missing/invalid. */
function webhookUrl(env) {
  const raw = String(env.DISCORD_WEBHOOK || '').trim();
  if (!raw) {
    return null;
  }
  return WEBHOOK_PREFIXES.some((prefix) => raw.startsWith(prefix)) ? raw : null;
}

async function handleWaitlist(request, env, ctx) {
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }

  const webhook = webhookUrl(env);
  if (!webhook) {
    console.error(
      env.DISCORD_WEBHOOK
        ? 'DISCORD_WEBHOOK is set but is not a Discord webhook URL.'
        : 'DISCORD_WEBHOOK is not bound to this Worker. Run: wrangler secret put DISCORD_WEBHOOK'
    );
    return json({ ok: false, error: 'Waitlist is not configured yet.' }, 500);
  }

  // Same-origin only: blocks other sites from spamming the form on our behalf.
  const origin = request.headers.get('Origin');
  const selfOrigin = new URL(request.url).origin;
  if (origin && origin !== selfOrigin) {
    return json({ ok: false, error: 'Forbidden.' }, 403);
  }

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return json({ ok: false, error: 'Expected JSON.' }, 415);
  }

  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Payload too large.' }, 413);
  }

  let raw;
  try {
    raw = await request.text();
  } catch {
    return json({ ok: false, error: 'Unreadable body.' }, 400);
  }
  if (raw.length > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Payload too large.' }, 413);
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'Malformed JSON.' }, 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ ok: false, error: 'Malformed JSON.' }, 400);
  }

  // Honeypot: real users never fill this hidden field.
  if (string(body.website).length > 0) {
    return json({ ok: true }, 200);
  }

  const values = {};
  for (const field of FIELDS) {
    const value = string(body[field.key]).trim();
    if (field.required && !value) {
      return json({ ok: false, error: 'Please add your name and email.' }, 422);
    }
    if (value.length > field.max) {
      return json({ ok: false, error: 'One of the fields is too long.' }, 422);
    }
    values[field.key] = value;
  }

  if (!EMAIL_RE.test(values.email)) {
    return json({ ok: false, error: 'That email address does not look right.' }, 422);
  }

  if (!isValidDob(values.dob)) {
    return json({ ok: false, error: 'That date of birth does not look right.' }, 422);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const limited = await isRateLimited(env, ip, ctx);
  if (limited) {
    return json({ ok: false, error: 'Too many submissions. Try again in a minute.' }, 429, {
      'Retry-After': String(RATE_WINDOW_SECONDS)
    });
  }

  const payload = {
    username: 'HackDev Waitlist',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: 'New HackDev waitlist entry',
        color: 0x03bd98,
        fields: FIELDS.map((field) => ({
          name: field.label,
          value: clean(field.type === 'date' ? formatDate(values[field.key]) : values[field.key]),
          inline: field.inline
        })),
        timestamp: new Date().toISOString(),
        footer: { text: 'hackdev.abdulrahman.im' }
      }
    ]
  };

  try {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(DISCORD_TIMEOUT_MS)
    });

    if (!response.ok) {
      console.error('Discord rejected waitlist entry:', response.status, await response.text());
      return json({ ok: false, error: 'Could not save your details. Please try again.' }, 502);
    }
  } catch (error) {
    console.error('Discord webhook request failed:', error);
    return json({ ok: false, error: 'Could not save your details. Please try again.' }, 502);
  }

  return json({ ok: true }, 200);
}

async function handleApply(request, env, ctx) {
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }

  const webhook = webhookUrl(env);
  if (!webhook) {
    console.error(
      env.DISCORD_WEBHOOK
        ? 'DISCORD_WEBHOOK is set but is not a Discord webhook URL.'
        : 'DISCORD_WEBHOOK is not bound to this Worker. Run: wrangler secret put DISCORD_WEBHOOK'
    );
    return json({ ok: false, error: 'Applications are not configured yet.' }, 500);
  }

  const origin = request.headers.get('Origin');
  const selfOrigin = new URL(request.url).origin;
  if (origin && origin !== selfOrigin) {
    return json({ ok: false, error: 'Forbidden.' }, 403);
  }

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return json({ ok: false, error: 'Expected JSON.' }, 415);
  }

  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Payload too large.' }, 413);
  }

  let raw;
  try {
    raw = await request.text();
  } catch {
    return json({ ok: false, error: 'Unreadable body.' }, 400);
  }
  if (raw.length > MAX_BODY_BYTES) {
    return json({ ok: false, error: 'Payload too large.' }, 413);
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: 'Malformed JSON.' }, 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ ok: false, error: 'Malformed JSON.' }, 400);
  }

  if (string(body.website).length > 0) {
    return json({ ok: true }, 200);
  }

  const type = string(body.type).trim();
  const typeConfig = APPLY_TYPES[type];
  if (!typeConfig) {
    return json({ ok: false, error: 'Unknown application type.' }, 422);
  }

  const values = {};
  for (const field of APPLY_FIELDS) {
    const value = string(body[field.key]).trim();
    if (field.required && !value) {
      if (field.key === 'dob') {
        return json({ ok: false, error: 'Please add your date of birth.' }, 422);
      }
      if (field.key === 'fit') {
        return json({ ok: false, error: 'Please pick a role.' }, 422);
      }
      return json({ ok: false, error: 'Please add your name, email, and WhatsApp number.' }, 422);
    }
    if (value.length > field.max) {
      return json({ ok: false, error: 'One of the fields is too long.' }, 422);
    }
    values[field.key] = value;
  }

  if (!EMAIL_RE.test(values.email)) {
    return json({ ok: false, error: 'That email address does not look right.' }, 422);
  }

  if (!isValidDob(values.dob)) {
    return json({ ok: false, error: 'That date of birth does not look right.' }, 422);
  }

  const age = ageFromDob(values.dob);
  if (age === null || age < APPLY_MIN_AGE || age > APPLY_MAX_AGE) {
    return json({ ok: false, error: 'Applications are open to ages 13 to 18.' }, 422);
  }

  if (values.link && !URL_RE.test(values.link)) {
    return json({ ok: false, error: 'That link does not look right.' }, 422);
  }

  const isMinor = age < APPLY_ADULT_AGE;
  if (isMinor) {
    if (!values.guardianName || !values.guardianPhone || !values.guardianEmail) {
      return json(
        {
          ok: false,
          error: 'Please add your parent or guardian\u2019s name, phone number, and email.'
        },
        422
      );
    }
    if (!EMAIL_RE.test(values.guardianEmail)) {
      return json({ ok: false, error: 'That guardian email does not look right.' }, 422);
    }
    if (body.consent !== true) {
      return json({ ok: false, error: 'Please confirm that your parent or guardian agrees.' }, 422);
    }
  } else {
    values.guardianName = '';
    values.guardianPhone = '';
    values.guardianEmail = '';
  }

  if (type === 'volunteer') {
    values.hours = '';
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const limited = await isRateLimited(env, ip, ctx, 'apply');
  if (limited) {
    return json({ ok: false, error: 'Too many submissions. Try again in a minute.' }, 429, {
      'Retry-After': String(RATE_WINDOW_SECONDS)
    });
  }

  const fields = [
    { name: 'Name', value: clean(values.name), inline: true },
    { name: 'Email', value: clean(values.email), inline: true },
    { name: 'WhatsApp', value: clean(values.phone), inline: true },
    { name: 'Age', value: String(age), inline: true },
    { name: 'Date of birth', value: clean(formatDate(values.dob)), inline: true },
    { name: 'City / area', value: clean(values.city), inline: true },
    { name: 'On 6 Feb 2027', value: clean(values.availability), inline: true },
    { name: 'Best fit', value: clean(values.fit), inline: true }
  ];

  if (type === 'host') {
    fields.push({ name: 'Time before the event', value: clean(values.hours), inline: true });
  }

  fields.push({ name: 'Experience', value: clean(values.experience), inline: false });
  fields.push({ name: 'Link', value: clean(values.link), inline: false });

  if (isMinor) {
    fields.push({ name: 'Guardian name', value: clean(values.guardianName), inline: true });
    fields.push({ name: 'Guardian phone', value: clean(values.guardianPhone), inline: true });
    fields.push({ name: 'Guardian email', value: clean(values.guardianEmail), inline: true });
    fields.push({ name: 'Guardian consent', value: 'Yes', inline: true });
  }

  const payload = {
    username: 'HackDev Applications',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: typeConfig.title,
        color: 0x03bd98,
        fields,
        timestamp: new Date().toISOString(),
        footer: { text: typeConfig.footer }
      }
    ]
  };

  try {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(DISCORD_TIMEOUT_MS)
    });

    if (!response.ok) {
      console.error('Discord rejected application:', response.status, await response.text());
      return json({ ok: false, error: 'Could not save your application. Please try again.' }, 502);
    }
  } catch (error) {
    console.error('Discord webhook request failed:', error);
    return json({ ok: false, error: 'Could not save your application. Please try again.' }, 502);
  }

  return json({ ok: true }, 200);
}

/** Best-effort per-IP throttle. Add a RATE_LIMIT KV namespace to enable it. */
async function isRateLimited(env, ip, ctx, prefix = 'waitlist') {
  const kv = env.RATE_LIMIT;
  if (!kv) {
    return false;
  }

  const bucket = Math.floor(Date.now() / (RATE_WINDOW_SECONDS * 1000));
  const key = `${prefix}:${bucket}:${ip}`;

  try {
    const current = Number((await kv.get(key)) || 0);
    if (current >= RATE_MAX_PER_WINDOW) {
      return true;
    }
    ctx.waitUntil(kv.put(key, String(current + 1), { expirationTtl: RATE_WINDOW_SECONDS * 2 }));
  } catch (error) {
    console.error('Rate limit check failed:', error);
  }
  return false;
}

function string(value) {
  return typeof value === 'string' ? value : '';
}

function isValidDob(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return false;
  }
  if (year < 1900) {
    return false;
  }
  const today = new Date();
  const todayIso = `${today.getUTCFullYear()}-${String(today.getUTCMonth() + 1).padStart(2, '0')}-${String(
    today.getUTCDate()
  ).padStart(2, '0')}`;
  return value <= todayIso;
}

function ageFromDob(value) {
  if (!isValidDob(value)) {
    return null;
  }
  const [year, month, day] = value.split('-').map(Number);
  const now = new Date();
  let age = now.getUTCFullYear() - year;
  const monthDiff = now.getUTCMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < day)) {
    age -= 1;
  }
  return age;
}

function clean(value) {
  const text = String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) {
    return 'Not provided';
  }
  const trimmed = text.length > 1024 ? text.slice(0, 1021) + '...' : text;
  return trimmed.replace(/([*_~`|>\\])/g, '\\$1');
}

function formatDate(value) {
  const parts = String(value || '').split('-');
  if (parts.length !== 3) {
    return value;
  }
  const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  if (isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function json(payload, status, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}
