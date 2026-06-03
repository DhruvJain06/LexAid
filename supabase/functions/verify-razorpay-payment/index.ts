/**
 * verify-razorpay-payment
 *
 * Verifies a completed Razorpay payment by checking the HMAC-SHA256 signature
 * and then updates the corresponding DB records.
 *
 * POST body:
 * {
 *   type: "consultation" | "subscription" | "document_review"
 *   razorpay_payment_id: string
 *   // for one-time orders:
 *   razorpay_order_id?: string
 *   razorpay_signature?: string
 *   payment_id?: string          // our DB payments.id
 *   appointment_id?: number
 *   document_review_id?: string
 *   // for subscriptions:
 *   razorpay_subscription_id?: string
 *   user_id?: number
 * }
 */

import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function ok(data: unknown): Response {
  return new Response(JSON.stringify({ code: "SUCCESS", data }), {
    status: 200,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}
function fail(msg: string, code = 400): Response {
  return new Response(JSON.stringify({ code: "FAIL", message: msg }), {
    status: code,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

/**
 * Compute HMAC-SHA256 signature using the Web Crypto API (available in Deno).
 * Razorpay signature = HMAC_SHA256(key_secret, message)
 * - Orders:        message = razorpay_order_id + "|" + razorpay_payment_id
 * - Subscriptions: message = razorpay_payment_id + "|" + razorpay_subscription_id
 */
async function computeHmac(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Extract the most useful error message from a Razorpay error response body. */
function rzpErrorMessage(status: number, json: Record<string, unknown>): string {
  if (status === 401) {
    return (
      "Invalid Razorpay credentials (401 Unauthorized). " +
      "Please verify that RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are correctly set in project settings. " +
      "Keys should start with 'rzp_test_' (test mode) or 'rzp_live_' (production)."
    );
  }
  const err = json.error as Record<string, unknown> | undefined;
  const description = typeof err?.description === "string" ? err.description : undefined;
  const code = typeof err?.code === "string" ? err.code : undefined;
  return description ?? (code ? `Razorpay error: ${code}` : `Razorpay error ${status}`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return fail("Method not allowed", 405);

  try {
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!keySecret) throw new Error("RAZORPAY_KEY_SECRET is not configured.");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json() as Record<string, unknown>;
    const {
      type,
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      razorpay_subscription_id,
      payment_id,
      appointment_id,
      document_review_id,
      user_id,
    } = body;

    if (!type || !razorpay_payment_id) {
      throw new Error("Missing required fields: type, razorpay_payment_id");
    }

    // ── SUBSCRIPTION ─────────────────────────────────────────────
    if (type === "subscription") {
      if (!razorpay_subscription_id) throw new Error("Missing razorpay_subscription_id");

      // Verify HMAC
      const message = `${razorpay_payment_id}|${razorpay_subscription_id}`;
      const expected = await computeHmac(keySecret, message);
      if (razorpay_signature !== expected) {
        return fail("Signature verification failed", 400);
      }

      // Activate the subscription in our DB (optimistic lock: only if incomplete)
      const { error } = await supabase
        .from("subscriptions")
        .update({
          status: "active",
          razorpay_subscription_id: String(razorpay_subscription_id),
          // current_period_end: set via webhook or 30 days from now as fallback
          current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("razorpay_subscription_id", String(razorpay_subscription_id))
        .eq("status", "incomplete"); // optimistic lock
      if (error) console.warn("subscription update:", error.message);

      return ok({
        verified: true,
        type: "subscription",
        razorpay_subscription_id,
        razorpay_payment_id,
      });
    }

    // ── ONE-TIME ORDERS (consultation + document_review) ─────────
    if (!razorpay_order_id || !razorpay_signature) {
      throw new Error("Missing razorpay_order_id or razorpay_signature");
    }

    // Verify HMAC
    const message = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expected = await computeHmac(keySecret, message);
    if (razorpay_signature !== expected) {
      return fail("Signature verification failed", 400);
    }

    // ── CONSULTATION ─────────────────────────────────────────────
    if (type === "consultation") {
      if (payment_id) {
        await supabase
          .from("payments")
          .update({
            status: "held",
            razorpay_payment_id: String(razorpay_payment_id),
            razorpay_order_id: String(razorpay_order_id),
            razorpay_signature: String(razorpay_signature),
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", String(payment_id))
          .eq("status", "pending"); // optimistic lock
      }

      if (appointment_id && payment_id) {
        await supabase
          .from("appointments")
          .update({
            payment_id: String(payment_id),
            status: "booked",
            updated_at: new Date().toISOString(),
          })
          .eq("id", Number(appointment_id))
          .eq("status", "pending");
      }

      return ok({
        verified: true,
        type: "consultation",
        payment_id,
        appointment_id: appointment_id ?? null,
        razorpay_payment_id,
      });
    }

    // ── DOCUMENT REVIEW ──────────────────────────────────────────
    if (type === "document_review") {
      if (payment_id) {
        await supabase
          .from("payments")
          .update({
            status: "held",
            razorpay_payment_id: String(razorpay_payment_id),
            razorpay_order_id: String(razorpay_order_id),
            razorpay_signature: String(razorpay_signature),
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", String(payment_id))
          .eq("status", "pending");
      }

      if (document_review_id) {
        await supabase
          .from("document_reviews")
          .update({
            review_fee_paid: true,
            review_status: "in_review",
            razorpay_payment_id: String(razorpay_payment_id),
            updated_at: new Date().toISOString(),
          })
          .eq("id", String(document_review_id))
          .eq("review_fee_paid", false); // optimistic lock
      }

      return ok({
        verified: true,
        type: "document_review",
        payment_id,
        document_review_id: document_review_id ?? null,
        razorpay_payment_id,
      });
    }

    return fail(`Unknown payment type: ${type}`);
  } catch (e) {
    console.error("[verify-razorpay-payment]", e);
    const msg = e instanceof Error ? e.message : "Verification failed";
    return fail(msg, msg.includes("401") || msg.includes("credentials") ? 400 : 500);
  }
});
