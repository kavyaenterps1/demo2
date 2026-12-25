const LIMITS = { name: 120, company: 160, email: 200, phone: 40, product: 120, message: 4000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Prevent spreadsheet formula injection when values are written to Google Sheets.
function sheetSafe(value) {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export async function POST(req) {
  let webhook = process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim();
  if (!webhook) {
    return Response.json({ error: 'Enquiries are not configured yet.' }, { status: 503 });
  }
  if (!/^https?:\/\//.test(webhook)) webhook = `https://${webhook}`;
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(webhook)) {
    console.error(
      'GOOGLE_SHEET_WEBHOOK_URL must be the Apps Script Web app URL (https://script.google.com/macros/s/.../exec), not the spreadsheet URL.'
    );
    return Response.json({ error: 'Enquiries are not configured yet.' }, { status: 503 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const data = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    const raw = body?.[key];
    if (raw != null && typeof raw !== 'string') {
      return Response.json({ error: `Invalid ${key}.` }, { status: 400 });
    }
    const value = (raw ?? '').trim();
    if (value.length > max) {
      return Response.json({ error: `${key} is too long.` }, { status: 400 });
    }
    data[key] = value;
  }

  if (!data.name || !data.email || !data.message) {
    return Response.json({ error: 'Name, email and requirement are required.' }, { status: 400 });
  }
  if (!EMAIL_RE.test(data.email)) {
    return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const row = { timestamp: new Date().toISOString() };
  for (const [key, value] of Object.entries(data)) row[key] = sheetSafe(value);

  try {
    const res = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(row),
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });
    const text = await res.text();
    if (!res.ok || !text.includes('"ok":true')) {
      console.error('Google Sheet webhook failed:', res.status, text.slice(0, 300));
      return Response.json({ error: 'Could not save your enquiry. Please try again.' }, { status: 502 });
    }
  } catch (err) {
    console.error('Google Sheet webhook error:', err);
    return Response.json({ error: 'Could not save your enquiry. Please try again.' }, { status: 502 });
  }

  return Response.json({ ok: true });
}
