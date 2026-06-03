import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  let q: string;
  let target: string;
  let source: string | undefined;

  try {
    const body = await req.json();
    q      = body.q;
    target = body.target;
    source = body.source;
    if (!q)      throw new Error('Missing q');
    if (!target) throw new Error('Missing target');
  } catch {
    return new Response(JSON.stringify({ error: 'Provide q and target' }), {
      status: 400,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  const apiKey = Deno.env.get('INTEGRATIONS_API_KEY');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Server configuration error' }), {
      status: 500,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  const reqBody: Record<string, string> = { q, target };
  if (source) reqBody.source = source;

  const upstream = await fetch(
    'https://app-bq3s0ss14nb5-api-GaDwZ8DX7jPY.gateway.appmedo.com/language/translate/v2',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Gateway-Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(reqBody),
    },
  );

  if (upstream.status === 429 || upstream.status === 402) {
    const txt = await upstream.text();
    return new Response(txt, { status: upstream.status, headers: { ...CORS, 'Content-Type': 'application/json' } });
  }
  if (!upstream.ok) {
    return new Response(
      JSON.stringify({ error: `Upstream error: ${upstream.status}` }),
      { status: 502, headers: { ...CORS, 'Content-Type': 'application/json' } },
    );
  }

  const data = await upstream.json();
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
});
