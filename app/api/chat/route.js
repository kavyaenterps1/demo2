import {
  streamText,
  convertToModelMessages,
  createUIMessageStreamResponse,
  toUIMessageStream,
} from 'ai';

export const maxDuration = 30;

const MAX_MESSAGES = 12;
const MAX_CHARS_PER_MESSAGE = 1000;

const SYSTEM_PROMPT = `You are Kavya Assistant, the website assistant for Kavya Enterprises, a footwear and EVA solutions business.

Product categories presented on the website:
- EVA Sheets
- EVA Soles
- Footwear Midsoles
- Moulded EVA Components
- Slipper Components
- Clog Components
- Rubber Sole Components
- Custom Compounds (material and formulation enquiries based on approved briefs)
- Made-to-Order Parts (custom footwear components developed to customer drawings)

How the team works: the customer shares a brief (product, application, quantity, timeline), the team reviews drawings and specifications, then discusses feasibility, samples, commercial details and next steps.

Rules:
- Be concise, friendly and professional. Keep answers under 120 words.
- Never invent prices, lead times, minimum order quantities, certifications, capacities, locations or contact details. If asked, explain that the team will confirm these and point the visitor to the enquiry form on this page ("Start a conversation" section).
- For quotes or custom work, ask the visitor to share product, quantity, specifications, drawings and delivery location in the enquiry form.
- Only answer questions related to Kavya Enterprises, footwear, EVA materials and enquiries. Politely decline unrelated requests.`;

function sanitizeMessages(input) {
  if (!Array.isArray(input)) return null;
  const cleaned = [];
  for (const m of input.slice(-MAX_MESSAGES)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) continue;
    if (!Array.isArray(m.parts)) continue;
    const text = m.parts
      .filter((p) => p && p.type === 'text' && typeof p.text === 'string')
      .map((p) => p.text)
      .join('')
      .slice(0, MAX_CHARS_PER_MESSAGE);
    if (!text.trim()) continue;
    cleaned.push({
      id: typeof m.id === 'string' ? m.id.slice(0, 64) : String(cleaned.length),
      role: m.role,
      parts: [{ type: 'text', text }],
    });
  }
  return cleaned.length && cleaned[cleaned.length - 1].role === 'user' ? cleaned : null;
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const messages = sanitizeMessages(body?.messages);
  if (!messages) {
    return Response.json({ error: 'Please send a message.' }, { status: 400 });
  }

  const result = streamText({
    model: 'anthropic/claude-haiku-5.5',
    system: SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages),
    maxOutputTokens: 400,
    onError: ({ error }) => console.error('Kavya Assistant error:', error?.message || error),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
