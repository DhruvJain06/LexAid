/**
 * create-razorpay-order
 *
 * Creates a Razorpay payment entity for one of three modes:
 *   type = "consultation"    → one-time order (escrowed until session ends)
 *   type = "subscription"    → monthly recurring ₹299 plan
 *   type = "document_review" → micro-payment one-time order ₹499
 *
 * Returns everything the client needs to open the Razorpay checkout modal.
 *
 * POST body:
 * {
 *   type: "consultation" | "subscription" | "document_review"
 *   user_id: number
 *   // consultation
 *   appointment_id?: number
 *   lawyer_name?: string
 *   amount_inr?: number        // e.g. 999
 *   // document_review
 *   document_review_id?: string
 *   document_name?: string
 *   review_fee_inr?: number    // e.g. 499
 *   lawyer_name?: string
 * }
 */

import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUBSCRIPTION_PLAN_AMOUNT = 29900; // ₹299 in paise
const SUBSCRIPTION_INTERVAL = "monthly";
const SUBSCRIPTION_INTERVAL_COUNT = 1;
const PLAN_DESCRIPTION = "LexAid Premium — Unlimited AI Chat + 1 free consultation/month";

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

/** Base64 encode key:secret for Razorpay Basic Auth using TextEncoder (safe for all chars). */
function razorpayAuth(keyId: string, keySecret: string): string {
  const raw = `${keyId}:${keySecret}`;
  // btoa works for ASCII; Razorpay keys are always ASCII-safe
  return "Basic " + btoa(raw);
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
  const field = typeof err?.field === "string" ? ` (field: ${err.field})` : "";
  return description
    ? `${description}${field}`
    : code
    ? `Razorpay error: ${code}${field}`
    : `Razorpay error ${status}: ${JSON.stringify(json)}`;
}

async function rzpPost(path: string, body: unknown, auth: string): Promise<unknown> {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: auth },
    body: JSON.stringify(body),
  });
  let json: Record<string, unknown> = {};
  try { json = await res.json() as Record<string, unknown>; } catch (_) { /* empty body */ }
  if (!res.ok) {
    console.error(`[rzpPost] ${path} → ${res.status}`, JSON.stringify(json));
    throw new Error(rzpErrorMessage(res.status, json));
  }
  return json;
}

async function rzpGet(path: string, auth: string): Promise<unknown> {
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    headers: { Authorization: auth },
  });
  let json: Record<string, unknown> = {};
  try { json = await res.json() as Record<string, unknown>; } catch (_) { /* empty body */ }
  if (!res.ok) {
    console.error(`[rzpGet] ${path} → ${res.status}`, JSON.stringify(json));
    throw new Error(rzpErrorMessage(res.status, json));
  }
  return json;
}

/** Create or retrieve the monthly ₹299 plan. */
async function getOrCreatePlan(auth: string, supabase: ReturnType<typeof createClient>): Promise<string> {
  // Check if we already stored the plan_id
  const { data: stored } = await supabase
    .from("subscriptions")
    .select("razorpay_plan_id")
    .not("razorpay_plan_id", "is", null)
    .limit(1)
    .maybeSingle();

  if (stored?.razorpay_plan_id) return stored.razorpay_plan_id as string;

  // Create the plan on Razorpay
  const plan = await rzpPost("/plans", {
    period: SUBSCRIPTION_INTERVAL,
    interval: SUBSCRIPTION_INTERVAL_COUNT,
    item: {
      name: "LexAid Premium",
      amount: SUBSCRIPTION_PLAN_AMOUNT,
      currency: "INR",
      description: PLAN_DESCRIPTION,
    },
  }, auth) as Record<string, unknown>;

  return plan.id as string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return fail("Method not allowed", 405);

  try {
    const keyId = Deno.env.get("RAZORPAY_KEY_ID");
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!keyId || !keySecret) throw new Error("Razorpay credentials are not configured. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in project settings.");

    const auth = razorpayAuth(keyId, keySecret);
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json() as Record<string, unknown>;
    const { type, user_id } = body;
    if (!type || !user_id) throw new Error("Missing required fields: type, user_id");

    // ── SUBSCRIPTION ─────────────────────────────────────────────
    if (type === "subscription") {
      const planId = await getOrCreatePlan(auth, supabase);

      // Create Razorpay subscription
      const rzpSub = await rzpPost("/subscriptions", {
        plan_id: planId,
        total_count: 120, // up to 10 years; cancellable any time
        quantity: 1,
        notify_info: { notify_email: 1 },
      }, auth) as Record<string, unknown>;

      // Upsert stub row in our DB
      await supabase
        .from("subscriptions")
        .upsert(
          {
            user_id: Number(user_id),
            plan: "premium",
            status: "incomplete",
            razorpay_subscription_id: rzpSub.id as string,
            razorpay_plan_id: planId,
          },
          { onConflict: "user_id" },
        );

      return ok({
        type: "subscription",
        razorpay_subscription_id: rzpSub.id,
        key_id: keyId,
      });
    }

    // ── CONSULTATION ─────────────────────────────────────────────
    if (type === "consultation") {
      const appointmentId = body.appointment_id ? Number(body.appointment_id) : null;
      const lawyerName = (body.lawyer_name as string | undefined) ?? "Lawyer";
      const amountInr = Number(body.amount_inr ?? 999);
      const amountPaise = Math.round(amountInr * 100);

      // Create our payment record first
      const { data: payment, error: pErr } = await supabase
        .from("payments")
        .insert({
          user_id: Number(user_id),
          appointment_id: appointmentId,
          amount_inr: amountInr,
          fee_tier: "full",
          status: "pending",
          payment_type: "consultation",
        })
        .select("id")
        .single();
      if (pErr) throw new Error(pErr.message);

      // Create Razorpay order
      const order = await rzpPost("/orders", {
        amount: amountPaise,
        currency: "INR",
        receipt: `pay_${payment.id.slice(0, 20)}`,
        notes: {
          payment_id: payment.id,
          appointment_id: String(appointmentId ?? ""),
          lawyer: lawyerName,
        },
      }, auth) as Record<string, unknown>;

      // Store razorpay_order_id back on our payment row
      await supabase
        .from("payments")
        .update({ razorpay_order_id: order.id as string })
        .eq("id", payment.id);

      return ok({
        type: "consultation",
        key_id: keyId,
        razorpay_order_id: order.id,
        amount: amountPaise,
        currency: "INR",
        payment_id: payment.id,
        appointment_id: appointmentId,
        name: "LexAid Consultation",
        description: `Consultation with ${lawyerName}`,
      });
    }

    // ── DOCUMENT REVIEW ──────────────────────────────────────────
    if (type === "document_review") {
      const reviewId = body.document_review_id as string | undefined;
      const documentName = (body.document_name as string | undefined) ?? "Legal Document";
      const lawyerName = (body.lawyer_name as string | undefined) ?? "Lawyer";
      const reviewFeeInr = Number(body.review_fee_inr ?? 499);
      const amountPaise = Math.round(reviewFeeInr * 100);

      // Create our payment record
      const { data: payment, error: pErr } = await supabase
        .from("payments")
        .insert({
          user_id: Number(user_id),
          amount_inr: reviewFeeInr,
          fee_tier: "full",
          status: "pending",
          payment_type: "document_review",
        })
        .select("id")
        .single();
      if (pErr) throw new Error(pErr.message);

      // Create Razorpay order
      const order = await rzpPost("/orders", {
        amount: amountPaise,
        currency: "INR",
        receipt: `doc_${payment.id.slice(0, 20)}`,
        notes: {
          payment_id: payment.id,
          document_review_id: reviewId ?? "",
          lawyer: lawyerName,
          document: documentName,
        },
      }, auth) as Record<string, unknown>;

      // Link razorpay_order_id to both the payment and the document_review rows
      await supabase
        .from("payments")
        .update({ razorpay_order_id: order.id as string })
        .eq("id", payment.id);

      if (reviewId) {
        await supabase
          .from("document_reviews")
          .update({
            razorpay_order_id: order.id as string,
            payment_id: payment.id,
          })
          .eq("id", reviewId);
      }

      return ok({
        type: "document_review",
        key_id: keyId,
        razorpay_order_id: order.id,
        amount: amountPaise,
        currency: "INR",
        payment_id: payment.id,
        document_review_id: reviewId,
        name: "LexAid Document Review",
        description: `Review of "${documentName}" by ${lawyerName}`,
      });
    }

    return fail(`Unknown payment type: ${type}`);
  } catch (e) {
    console.error("[create-razorpay-order]", e);
    const msg = e instanceof Error ? e.message : "Order creation failed";
    return fail(msg, msg.includes("401") || msg.includes("credentials") ? 400 : 500);
  }
});
