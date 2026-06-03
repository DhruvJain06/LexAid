/**
 * create-stripe-checkout
 *
 * Handles three payment modes for LexAid:
 *   type = "consultation"    → one-time payment, held in escrow
 *   type = "subscription"    → monthly ₹299 recurring plan
 *   type = "document_review" → micro-payment for lawyer document review
 *
 * Request body:
 * {
 *   type: "consultation" | "subscription" | "document_review"
 *   user_id: number
 *   // consultation:
 *   appointment_id?: number
 *   lawyer_name?: string
 *   amount_inr?: number
 *   // document_review:
 *   document_review_id?: string
 *   document_name?: string
 *   review_fee_inr?: number
 *   lawyer_name?: string
 *   origin: string
 * }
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
  if (req.method !== "POST") return fail("Method not allowed", 405);

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not configured");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const stripe = new Stripe(stripeKey, { apiVersion: "2024-12-18.acacia" });

    const body = await req.json();
    const { type, user_id, origin } = body;
    if (!type || !user_id || !origin) throw new Error("Missing required fields: type, user_id, origin");

    // ── SUBSCRIPTION ─────────────────────────────────────────────
    if (type === "subscription") {
      // Upsert a stub subscription row so we can track it
      const { data: sub } = await supabase
        .from("subscriptions")
        .upsert({ user_id, plan: "premium", status: "incomplete" }, { onConflict: "user_id" })
        .select("id")
        .single();

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        line_items: [{
          price_data: {
            currency: "inr",
            product_data: { name: "LexAid Premium", description: "Unlimited AI chat + 1 video consultation/month" },
            unit_amount: 29900, // ₹299 in paise
            recurring: { interval: "month" },
          },
          quantity: 1,
        }],
        success_url: `${origin}/payment-success?session_id={CHECKOUT_SESSION_ID}&type=subscription`,
        cancel_url: `${origin}/subscribe`,
        metadata: { user_id: String(user_id), subscription_db_id: sub?.id ?? "" },
      });

      // Store session_id on subscription row
      if (sub?.id) {
        await supabase.from("subscriptions").update({ stripe_session_id: session.id }).eq("id", sub.id);
      }

      return ok({ url: session.url, session_id: session.id });
    }

    // ── PAY-PER-CONSULTATION ─────────────────────────────────────
    if (type === "consultation") {
      const { appointment_id, lawyer_name, amount_inr } = body;
      if (!appointment_id || !amount_inr) throw new Error("Missing appointment_id or amount_inr");

      // Create payment row in pending state
      const { data: payment, error: payErr } = await supabase
        .from("payments")
        .insert({
          user_id,
          appointment_id,
          amount_inr,
          fee_tier: "full",
          status: "pending",
          payment_type: "consultation",
        })
        .select("id")
        .single();
      if (payErr) throw new Error(`DB insert failed: ${payErr.message}`);

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{
          price_data: {
            currency: "inr",
            product_data: {
              name: `Legal Consultation — ${lawyer_name ?? "Lawyer"}`,
              description: "Fee held in escrow until consultation completes",
            },
            unit_amount: Math.round(amount_inr * 100),
          },
          quantity: 1,
        }],
        success_url: `${origin}/payment-success?session_id={CHECKOUT_SESSION_ID}&type=consultation&appointment_id=${appointment_id}`,
        cancel_url: `${origin}/consult/results`,
        metadata: {
          user_id: String(user_id),
          appointment_id: String(appointment_id),
          payment_id: payment!.id,
        },
      });

      // Persist session_id
      await supabase.from("payments").update({ stripe_session_id: session.id }).eq("id", payment!.id);

      return ok({ url: session.url, session_id: session.id, payment_id: payment!.id });
    }

    // ── DOCUMENT REVIEW MICRO-PAYMENT ────────────────────────────
    if (type === "document_review") {
      const { document_review_id, document_name, review_fee_inr, lawyer_name } = body;
      if (!document_review_id || !review_fee_inr) throw new Error("Missing document_review_id or review_fee_inr");

      // Create payment row
      const { data: payment, error: payErr } = await supabase
        .from("payments")
        .insert({
          user_id,
          amount_inr: review_fee_inr,
          fee_tier: "full",
          status: "pending",
          payment_type: "document_review",
        })
        .select("id")
        .single();
      if (payErr) throw new Error(`DB insert failed: ${payErr.message}`);

      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [{
          price_data: {
            currency: "inr",
            product_data: {
              name: `Document Review — ${document_name ?? "Legal Document"}`,
              description: `Reviewed by ${lawyer_name ?? "assigned lawyer"}`,
            },
            unit_amount: Math.round(review_fee_inr * 100),
          },
          quantity: 1,
        }],
        success_url: `${origin}/payment-success?session_id={CHECKOUT_SESSION_ID}&type=document_review&review_id=${document_review_id}`,
        cancel_url: `${origin}/documents/review`,
        metadata: {
          user_id: String(user_id),
          document_review_id,
          payment_id: payment!.id,
        },
      });

      // Persist session_id on both payment and document_review rows
      await supabase.from("payments").update({ stripe_session_id: session.id }).eq("id", payment!.id);
      await supabase
        .from("document_reviews")
        .update({ stripe_session_id: session.id, payment_id: payment!.id })
        .eq("id", document_review_id);

      return ok({ url: session.url, session_id: session.id, payment_id: payment!.id });
    }

    return fail(`Unknown payment type: ${type}`);
  } catch (e) {
    console.error("[create-stripe-checkout]", e);
    return fail(e instanceof Error ? e.message : "Checkout creation failed", 500);
  }
});
