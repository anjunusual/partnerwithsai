// Cloudflare Pages Function: POST /api/optin
// Receives the landing-page form, then forwards the lead to:
//   - GHL inbound webhook   (env.GHL_WEBHOOK_URL)    partners in our GHL
//   - Google Sheet webhook   (env.SHEET_WEBHOOK_URL)  partners with their own CRM
//   - Meta Conversions API   (env.META_PIXEL_ID + env.META_CAPI_TOKEN) server-side "Lead"
// Any destination whose env var is empty is skipped.

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

async function sha256(value) {
  const data = new TextEncoder().encode(value.trim().toLowerCase());
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: "bad_request" }, 400); }

  const email = String(d.email || "").trim().toLowerCase();
  const fullName = String(d.full_name || "").trim().slice(0, 120);
  const firstName = String(d.first_name || fullName.split(/\s+/)[0] || "").trim().slice(0, 80);
  const lastName = String(d.last_name || (fullName.includes(" ") ? fullName.slice(fullName.indexOf(" ") + 1) : "")).trim().slice(0, 80);
  const phone = String(d.phone || "").trim().slice(0, 40);
  const revenue = String(d.revenue || "").trim().slice(0, 80);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !firstName) {
    return json({ ok: false, error: "invalid" }, 400);
  }
  if (d.website) return json({ ok: true }); // honeypot: bots fill the hidden field

  const ip = request.headers.get("CF-Connecting-IP") || "";
  const ua = request.headers.get("User-Agent") || "";
  const eventId = String(d.event_id || crypto.randomUUID());
  const pageUrl = String(d.page_url || request.headers.get("Referer") || "");
  const utm = d.utm && typeof d.utm === "object" ? d.utm : {};

  const lead = {
    first_name: firstName,
    last_name: lastName,
    email,
    phone,
    revenue,
    source: env.SOURCE_NAME || "partner-with-sai",
    page_url: pageUrl,
    utm_source: utm.utm_source || "", utm_medium: utm.utm_medium || "",
    utm_campaign: utm.utm_campaign || "", utm_content: utm.utm_content || "", utm_term: utm.utm_term || "",
    fbclid: d.fbclid || "", gclid: d.gclid || "",
    submitted_at: new Date().toISOString(),
  };

  const jobs = [];
  if (env.GHL_WEBHOOK_URL) jobs.push(["ghl", fetch(env.GHL_WEBHOOK_URL, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(lead) })]);
  if (env.SHEET_WEBHOOK_URL) jobs.push(["sheet", fetch(env.SHEET_WEBHOOK_URL, {
    method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify(lead), redirect: "follow" })]);

  if (env.META_PIXEL_ID && env.META_CAPI_TOKEN) {
    const user_data = { em: [await sha256(email)], fn: [await sha256(firstName)], client_ip_address: ip, client_user_agent: ua };
    if (lastName) user_data.ln = [await sha256(lastName)];
    if (phone.replace(/\D/g, "")) user_data.ph = [await sha256(phone.replace(/\D/g, ""))];
    if (d.fbp) user_data.fbp = String(d.fbp);
    if (d.fbc) user_data.fbc = String(d.fbc);
    const payload = { data: [{ event_name: "Lead", event_time: Math.floor(Date.now() / 1000), event_id: eventId,
      action_source: "website", event_source_url: pageUrl, user_data }] };
    if (env.META_TEST_EVENT_CODE) payload.test_event_code = env.META_TEST_EVENT_CODE;
    jobs.push(["meta", fetch(`https://graph.facebook.com/v21.0/${env.META_PIXEL_ID}/events?access_token=${encodeURIComponent(env.META_CAPI_TOKEN)}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) })]);
  }

  const results = await Promise.allSettled(jobs.map(j => j[1]));
  const status = {};
  results.forEach((r, i) => { status[jobs[i][0]] = r.status === "fulfilled" && r.value.ok; });
  console.log("optin", email, JSON.stringify(status));

  // The lead counts as captured if it reached at least one place it is stored.
  const stored = ["ghl", "sheet"].filter(k => k in status);
  if (stored.length && !stored.some(k => status[k])) return json({ ok: false, error: "delivery_failed" }, 502);
  return json({ ok: true });
}

export const onRequest = () => json({ ok: false, error: "method_not_allowed" }, 405);
