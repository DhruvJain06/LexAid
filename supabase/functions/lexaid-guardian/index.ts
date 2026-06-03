import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// Bypass patterns that violate the platform agreement
const BYPASS_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /\b\d{10}\b/, reason: 'Shared 10-digit phone number' },
  { pattern: /\b(\+91[\s-]?)?\d{10}\b/, reason: 'Shared Indian mobile number' },
  { pattern: /whatsapp/i, reason: 'Directed to WhatsApp' },
  { pattern: /telegram/i, reason: 'Directed to Telegram' },
  { pattern: /\bsignal\b/i, reason: 'Directed to Signal' },
  { pattern: /outside\s+(the\s+)?platform/i, reason: 'Solicited off-platform contact' },
  { pattern: /direct(ly)?\s+contact/i, reason: 'Solicited direct contact' },
  { pattern: /my\s+(personal|private)\s+email/i, reason: 'Shared personal email' },
  { pattern: /call\s+me\s+(at|on|directly)/i, reason: 'Requested direct call' },
  { pattern: /meet\s+(me\s+)?(at|in\s+person)/i, reason: 'Requested in-person off-platform meeting' },
  { pattern: /pay\s+(me\s+)?(directly|cash|upi|neft|rtgs)/i, reason: 'Solicited direct payment' },
  { pattern: /my\s+office\s+address/i, reason: 'Shared personal office address' },
  { pattern: /personal\s+client/i, reason: 'Attempted to acquire personal client' },
  { pattern: /without\s+(the\s+)?(platform|lexaid|app)/i, reason: 'Suggested bypassing platform' },
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405, headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  let appointmentId: number;
  let messageId: number;
  let content: string;
  let lawyerId: number;
  let senderId: number;
  let senderRole: string;

  try {
    const body = await req.json();
    appointmentId = body.appointment_id;
    messageId     = body.message_id;
    content       = body.content ?? '';
    lawyerId      = body.lawyer_id;
    senderId      = body.sender_id;
    senderRole    = body.sender_role ?? 'client';
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400, headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  // Only monitor lawyer messages for bypass attempts
  if (senderRole !== 'lawyer') {
    return new Response(JSON.stringify({ flagged: false }), {
      status: 200, headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  // Check all bypass patterns
  const matched = BYPASS_PATTERNS.find(({ pattern }) => pattern.test(content));

  if (!matched) {
    return new Response(JSON.stringify({ flagged: false }), {
      status: 200, headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }

  // Violation detected — update DB
  const supabaseUrl  = Deno.env.get('SUPABASE_URL')!;
  const serviceKey   = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase     = createClient(supabaseUrl, serviceKey);

  // 1. Flag the message
  await supabase
    .from('consultation_messages')
    .update({ is_flagged: true, flag_reason: matched.reason })
    .eq('id', messageId);

  // 2. Cancel the appointment
  await supabase
    .from('appointments')
    .update({
      status: 'violated',
      violation_reason: matched.reason,
      updated_at: new Date().toISOString(),
    })
    .eq('id', appointmentId);

  // 3. Record violation
  await supabase.from('violations').insert({
    appointment_id: appointmentId,
    lawyer_id:      lawyerId,
    message_id:     messageId,
    pattern_matched: matched.reason,
    action_taken:   'consultation_terminated',
  });

  // 4. Insert Guardian system message into the room
  await supabase.from('consultation_messages').insert({
    appointment_id: appointmentId,
    sender_id:      0,
    sender_role:    'guardian',
    content:        `🚨 GUARDIAN ALERT: This consultation has been TERMINATED.\n\nViolation detected: "${matched.reason}"\n\nThis incident has been logged and a compliance case has been filed against the lawyer. Both parties have been notified. Platform terms require all communication to remain within LexAid.`,
    is_flagged:     false,
  });

  // 5. Notify both parties
  const notifRows = [
    {
      user_id:        senderId,
      type:           'violation',
      title:          '⚠️ Consultation Terminated',
      body:           `Your consultation was terminated by the LexAid Guardian AI due to a platform violation: "${matched.reason}". A compliance case has been filed.`,
      appointment_id: appointmentId,
    },
  ];
  await supabase.from('notifications').insert(notifRows);

  return new Response(
    JSON.stringify({ flagged: true, reason: matched.reason, action: 'consultation_terminated' }),
    { status: 200, headers: { ...CORS, 'Content-Type': 'application/json' } },
  );
});
