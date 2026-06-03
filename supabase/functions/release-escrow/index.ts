/**
 * release-escrow
 *
 * Called when a consultation ends successfully (status → completed).
 * Moves payment status from 'held' → 'released'.
 *
 * POST body: { appointment_id: number, user_id: number }
 */

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function ok(data: unknown): Response {
  return new Response(JSON.stringify({ code: "SUCCESS", data }), {
    status: 200,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}
function fail(msg: string, code = 400): Response {
  return new Response(JSON.stringify({ code: "FAIL", message: msg }), {
    status: code,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { appointment_id } = await req.json();
    if (!appointment_id) throw new Error("Missing appointment_id");

    // Fetch the payment linked to this appointment
    const { data: payment, error: fetchErr } = await supabase
      .from("payments")
      .select("id, status")
      .eq("appointment_id", appointment_id)
      .eq("payment_type", "consultation")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!payment) return ok({ released: false, reason: "No payment found for this appointment" });
    if (payment.status === "released") return ok({ released: true, already_released: true });
    if (payment.status !== "held") return ok({ released: false, reason: `Payment status is '${payment.status}', expected 'held'` });

    // Optimistic lock: only update if still 'held'
    const { error: updateErr } = await supabase
      .from("payments")
      .update({ status: "released", updated_at: new Date().toISOString() })
      .eq("id", payment.id)
      .eq("status", "held");

    if (updateErr) throw new Error(updateErr.message);

    return ok({ released: true, payment_id: payment.id });
  } catch (e) {
    console.error("[release-escrow]", e);
    return fail(e instanceof Error ? e.message : "Release failed", 500);
  }
});
