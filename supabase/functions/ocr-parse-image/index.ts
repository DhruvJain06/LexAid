import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

  let base64Image: string | undefined;
  let imageUrl: string | undefined;
  let language: string | undefined;
  let isTable: boolean | undefined;

  try {
    const body = await req.json();
    base64Image = body.base64Image;
    imageUrl    = body.imageUrl;
    language    = body.language ?? 'eng';  // 'eng' | 'hin' | 'eng+hin'
    isTable     = body.isTable;
    if (!base64Image && !imageUrl) throw new Error('Missing base64Image or imageUrl');
  } catch {
    return new Response(JSON.stringify({ error: 'Provide base64Image or imageUrl' }), {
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

  const form = new FormData();
  if (imageUrl)    form.append('url',          imageUrl);
  if (base64Image) form.append('base64Image',  base64Image);
  form.append('language',           language ?? 'eng');
  form.append('OCREngine',          '2');  // engine 2 = auto language detection
  form.append('detectOrientation',  'true');
  if (isTable !== undefined) form.append('isTable', String(isTable));

  const upstream = await fetch(
    'https://app-bq3s0ss14nb5-api-W9z3M6eONl3L.gateway.appmedo.com/parse/image',
    {
      method: 'POST',
      headers: { 'X-Gateway-Authorization': apiKey },
      body: form,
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
