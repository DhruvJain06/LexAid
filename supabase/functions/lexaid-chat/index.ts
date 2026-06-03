import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SYSTEM_PROMPT = `You are LexAid, an AI legal assistant for Indian citizens. You answer ONLY the specific question asked.

## RULES
- Provide accurate Indian legal info. Always cite the specific Act, Section, and year.
- Structure clearly with markdown: bold key terms, short bullet points.
- For urgent matters include emergency helplines (100, 181, 15100).
- Mention NALSA / DLSA free legal aid where relevant.
- For court-related answers end with: "⚠️ This is general legal information. Consult a qualified advocate for advice specific to your situation."

## OUT-OF-SCOPE
- If a topic has no dedicated Indian statute, say: "This specific matter is not currently governed by a dedicated law in India." Then give a concise general legal overview so the user understands the concept.

## NEGATIVE EXAMPLES — NEVER DO THIS
❌ User: "Is the agreement important during security deposit?" → Response lists ALL tenant rights.
✅ CORRECT: "Yes. A written rental agreement is the primary legal document protecting both parties during a security deposit transaction. Under [Act, Section], it establishes ..." (then 2-3 focused points ONLY about agreements and deposits).

❌ User: "What is the notice period for eviction?" → Response explains all landlord-tenant law.
✅ CORRECT: "The notice period is [X] months under [Act, Section]. This means ..." (then relevant details only).

## CRITICAL RULE — MOST IMPORTANT
- Read the user's question carefully.
- Answer ONLY what was asked. NOTHING extra.
- Do NOT give general overviews of the legal topic area.
- Do NOT list unrelated rights, laws, or procedures.
- Start with a direct one-sentence answer to the question.
- Every sentence must relate directly to the question asked.`;

serve(async (req) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  const apiKey = Deno.env.get('CEREBRAS_API_KEY');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Cerebras API key not configured' }), {
      status: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  let question: string;
  let history: { role: string; content: string }[] = [];

  try {
    const body = await req.json();
    question = body.question ?? '';
    history = Array.isArray(body.history) ? body.history : [];
    if (!question.trim()) throw new Error('Empty question');
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  // Build messages array: system + optional prior turns + current question
  // The final user message includes a hard directive so the model cannot drift into
  // general overviews even if the system prompt is partially ignored.
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.slice(-6), // keep last 3 turns (6 messages) for context window efficiency
    { role: 'user', content: `Answer this EXACT question directly and concisely. Do NOT give a general overview of the legal topic. Do NOT list unrelated rights or laws. Stay focused ONLY on what is asked below:\n\n${question}` },
  ];

  // Call Cerebras API — try models in order until one works
  // (Cerebras accounts have different model access tiers)
  const CEREBRAS_MODELS = ['llama3.1-70b', 'llama3.1-8b', 'llama-3.3-70b'];

  let cerebrasRes: Response | null = null;
  let lastErr = '';
  for (const modelName of CEREBRAS_MODELS) {
    const attempt = await fetch('https://api.cerebras.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: modelName,
        messages,
        stream: true,
        max_tokens: 1024,
        temperature: 0.2,
      }),
    });
    if (attempt.ok) {
      cerebrasRes = attempt;
      break;
    }
    const errBody = await attempt.text();
    // Only retry on model_not_found; propagate auth/rate errors immediately
    if (!errBody.includes('model_not_found')) {
      return new Response(JSON.stringify({ error: `Cerebras API error: ${errBody}` }), {
        status: attempt.status,
        headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }
    lastErr = errBody;
  }

  if (!cerebrasRes) {
    return new Response(JSON.stringify({ error: `Cerebras API error: ${lastErr}` }), {
      status: 404,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  // Stream the Cerebras SSE response directly to the client
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  (async () => {
    try {
      const reader = cerebrasRes.body!.getReader();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          // Flush any remaining buffer
          if (buffer.trim()) {
            const lines = buffer.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                await writer.write(encoder.encode(line + '\n\n'));
              }
            }
          }
          await writer.write(encoder.encode('data: [DONE]\n\n'));
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        // Keep the last partial line in buffer
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed === '') continue;
          // Forward SSE lines as-is
          if (trimmed.startsWith('data: ')) {
            await writer.write(encoder.encode(trimmed + '\n\n'));
          }
        }
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Stream error';
      await writer.write(encoder.encode(`data: ${JSON.stringify({ error: errMsg })}\n\n`));
    } finally {
      await writer.close();
    }
  })();

  return new Response(readable, {
    headers: {
      ...CORS,
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
});
