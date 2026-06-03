import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  let fileUrl: string | undefined;
  let language: string | undefined;
  let prompt: string | undefined;

  try {
    const body = await req.json();
    fileUrl  = body.fileUrl;
    language = body.language;   // e.g. 'hindi', 'english' — auto-detected if omitted
    prompt   = body.prompt;     // context hint for proper nouns
    if (!fileUrl) throw new Error('Missing fileUrl');
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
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

  const params: Record<string, string> = {
    file: fileUrl,
    response_format: 'json',
  };
  if (language) params.language = language;
  if (prompt)   params.prompt   = prompt;

  const upstream = await fetch(
    'https://app-bq3s0ss14nb5-api-DY8MNQoqOnMa.gateway.appmedo.com/v1/audio/transcriptions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'X-Gateway-Authorization': `Bearer ${apiKey}`,
      },
      body: new URLSearchParams(params).toString(),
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
