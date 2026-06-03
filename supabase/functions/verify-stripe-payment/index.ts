/**
 * verify-stripe-payment
 *
 * Called after Stripe redirects back to /payment-success?session_id=...
 * Verifies payment completion and updates DB records accordingly.
 *
 * POST body: { session_id: string, type: "consultation" | "subscription" | "document_review" }
 */

import { createClient } from "jsr:@supabase/supabase-js@2";
import Stripe from "npm:stripe@17.7.0";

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
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not configured");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const stripe = new Stripe(stripeKey, { apiVersion: "2024-12-18.acacia" });

    const { session_id, type } = await req.json();
    if (!session_id) throw new Error("Missing session_id");

    const session = await stripe.checkout.sessions.retrieve(session_id, {
      expand: ["subscription"],
    });

    const isPaid = session.payment_status === "paid" || session.status === "complete";
    if (!isPaid) {
      return ok({ verified: false, status: session.payment_status ?? session.status });
    }

    const meta = session.metadata ?? {};

    // ── SUBSCRIPTION ─────────────────────────────────────────────
    if (type === "subscription") {
      const stripeSub = session.subscription as Stripe.Subscription | null;
      if (stripeSub && meta.user_id) {
        await supabase
          .from("subscriptions")
          .update({
            stripe_subscription_id: stripeSub.id,
            stripe_customer_id: typeof session.customer === "string" ? session.customer : null,
            status: "active",
            current_period_end: new Date((stripeSub as unknown as { current_period_end: number }).current_period_end * 1000).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", Number(meta.user_id));
      }
      return ok({
        verified: true,
        type: "subscription",
        stripe_subscription_id: typeof stripeSub === "object" && stripeSub ? stripeSub.id : null,
      });
    }

    // ── CONSULTATION ─────────────────────────────────────────────
    if (type === "consultation") {
      const paymentId = meta.payment_id;
      const appointmentId = meta.appointment_id ? Number(meta.appointment_id) : null;

      if (paymentId) {
        // Guard against double-processing with optimistic lock
        const { error: updateErr } = await supabase
          .from("payments")
          .update({
            status: "held",
            stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
            customer_email: session.customer_details?.email,
            customer_name: session.customer_details?.name,
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", paymentId)
          .eq("status", "pending"); // optimistic lock
        if (updateErr) console.warn("payment update:", updateErr.message);
      }

      // Link payment to appointment and move appointment to 'booked'
      if (appointmentId && paymentId) {
        await supabase
          .from("appointments")
          .update({ payment_id: paymentId, status: "booked", updated_at: new Date().toISOString() })
          .eq("id", appointmentId)
          .eq("status", "pending");
      }

      return ok({ verified: true, type: "consultation", appointment_id: appointmentId, payment_id: paymentId });
    }

    // ── DOCUMENT REVIEW ──────────────────────────────────────────
    if (type === "document_review") {
      const paymentId = meta.payment_id;
      const reviewId = meta.document_review_id;

      if (paymentId) {
        await supabase
          .from("payments")
          .update({
            status: "held",
            stripe_payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
            customer_email: session.customer_details?.email,
            customer_name: session.customer_details?.name,
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", paymentId)
          .eq("status", "pending");
      }

      if (reviewId) {
        await supabase
          .from("document_reviews")
          .update({ review_fee_paid: true, review_status: "in_review", updated_at: new Date().toISOString() })
          .eq("id", reviewId)
          .eq("review_fee_paid", false); // optimistic lock
      }

      return ok({ verified: true, type: "document_review", review_id: reviewId, payment_id: paymentId });
    }

    // Generic fallback — just confirm payment is verified
    return ok({ verified: true, type: type ?? "unknown", session_id });
  } catch (e) {
    console.error("[verify-stripe-payment]", e);
    return fail(e instanceof Error ? e.message : "Verification failed", 500);
  }
});
