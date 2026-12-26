import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const STATES = ["ME","NH","MA","RI","CT","NY","NJ","DE","MD","VA","NC","SC","GA","FL"];
const FIELDS = [
  "Award ID", "Recipient Name", "Recipient UEI", "recipient_id", "Recipient Location",
  "Awarding Agency", "Awarding Sub Agency", "Start Date", "End Date", "Award Amount",
  "Award Type", "NAICS", "Last Modified Date"
];

function locationParts(value: unknown): { city: string | null; state: string | null } {
  if (value && typeof value === "object") {
    const item = value as Record<string, unknown>;
    const city = item.city_name || item.city || item.city_name;
    const state = item.state_code || item.state || item.state_abbreviation;
    return {
      city: typeof city === "string" ? city : null,
      state: typeof state === "string" && /^[A-Z]{2}$/.test(state) ? state : null
    };
  }
  if (typeof value === "string") {
    const match = value.match(/,\s*([A-Z]{2})(?:\s|$|,)/);
    return { city: value.split(",")[0]?.trim() || null, state: match?.[1] || null };
  }
  return { city: null, state: null };
}

function naicsLabel(value: unknown): string {
  if (typeof value === "string" && value.trim()) return `Federal contractor · NAICS ${value.trim()}`;
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    const code = v.code || v.naics_code;
    if (code) return `Federal contractor · NAICS ${String(code)}`;
  }
  return "Federal contractor";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const auth = req.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!supabaseUrl || !serviceKey) return json({ error: "Server configuration incomplete." }, 500);
  if (!token) return json({ error: "Administrator sign-in required." }, 401);

  const adminDb = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: { user }, error: authError } = await adminDb.auth.getUser(token);
  if (authError || !user?.email || !user.email_confirmed_at) return json({ error: "Verified sign-in required." }, 401);
  const { data: admin } = await adminDb.from("vendorpulse_admins").select("email").eq("email", user.email.toLowerCase()).maybeSingle();
  if (!admin) return json({ error: "Administrator access required." }, 403);

  const today = new Date().toISOString().slice(0, 10);
  const startDate = `${new Date().getUTCFullYear() - 5}-01-01`;
  const requestBody = {
    filters: {
      award_type_codes: ["A","B","C","D"],
      recipient_scope: "domestic",
      recipient_locations: STATES.map(state => ({ country: "USA", state })),
      time_period: [{ start_date: startDate, end_date: today, date_type: "last_modified_date" }]
    },
    fields: FIELDS,
    limit: 100,
    page: 1,
    sort: "Award Amount",
    order: "desc"
  };

  let response: Response;
  try {
    response = await fetch("https://api.usaspending.gov/api/v2/search/spending_by_award/", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "VendorPulse/1.0 public-data-import" },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(45000)
    });
  } catch (error) {
    return json({ error: `USAspending API request failed: ${error instanceof Error ? error.message : "network error"}` }, 502);
  }
  if (!response.ok) return json({ error: `USAspending API returned HTTP ${response.status}` }, 502);
  const payload = await response.json();
  const rows = Array.isArray(payload?.results) ? payload.results : [];
  if (!rows.length) return json({ message: "USAspending returned no award records for the requested filter.", importedVendors: 0, awardsUpserted: 0 });

  const uniqueRecipients = new Map<string, Record<string, unknown>>();
  for (const row of rows as Record<string, unknown>[]) {
    const name = String(row["Recipient Name"] || "").trim();
    const recipientId = row.recipient_id ? String(row.recipient_id) : "";
    const uei = row["Recipient UEI"] ? String(row["Recipient UEI"]).trim().toUpperCase() : "";
    if (!name || (!recipientId && !uei)) continue;
    const key = uei || recipientId;
    if (!uniqueRecipients.has(key)) uniqueRecipients.set(key, row);
  }

  let imported = 0;
  let awardsUpserted = 0;
  const problems: string[] = [];
  const retrievedAt = new Date().toISOString();

  for (const row of uniqueRecipients.values()) {
    const name = String(row["Recipient Name"]).trim();
    const recipientId = row.recipient_id ? String(row.recipient_id) : null;
    const uei = row["Recipient UEI"] ? String(row["Recipient UEI"]).trim().toUpperCase() : null;
    const location = locationParts(row["Recipient Location"]);
    const awardId = row["Award ID"] ? String(row["Award ID"]) : null;
    if (!awardId) continue;
    const awardUrl = `https://api.usaspending.gov/api/v2/awards/${encodeURIComponent(awardId)}/`;

    const vendorData = {
      name,
      trade: naicsLabel(row.NAICS),
      city: location.city,
      state: location.state,
      uei,
      usaspending_recipient_id: recipientId,
      verification_status: "needs_review",
    };

    let existing: Record<string, unknown> | null = null;
    if (uei) {
      const found = await adminDb.from("vendors").select("id").eq("uei", uei).maybeSingle();
      if (found.error) { problems.push(`lookup ${name}: ${found.error.message}`); continue; }
      existing = found.data;
    }
    if (!existing && recipientId) {
      const found = await adminDb.from("vendors").select("id").eq("usaspending_recipient_id", recipientId).maybeSingle();
      if (found.error) { problems.push(`lookup ${name}: ${found.error.message}`); continue; }
      existing = found.data;
    }

    let vendorId: string;
    if (existing?.id) {
      const updated = await adminDb.from("vendors").update(vendorData).eq("id", existing.id).select("id").single();
      if (updated.error) { problems.push(`update ${name}: ${updated.error.message}`); continue; }
      vendorId = updated.data.id;
    } else {
      const created = await adminDb.from("vendors").insert({ ...vendorData, created_by: user.id }).select("id").single();
      if (created.error) { problems.push(`insert ${name}: ${created.error.message}`); continue; }
      vendorId = created.data.id;
      imported++;
    }

    const amount = Number(row["Award Amount"]);
    const awardRecord = {
      award_id: awardId,
      vendor_id: vendorId,
      award_amount: Number.isFinite(amount) ? amount : null,
      award_type: row["Award Type"] ? String(row["Award Type"]) : null,
      awarding_agency: row["Awarding Agency"] ? String(row["Awarding Agency"]) : null,
      awarding_sub_agency: row["Awarding Sub Agency"] ? String(row["Awarding Sub Agency"]) : null,
      naics: row.NAICS ? (typeof row.NAICS === "string" ? row.NAICS : JSON.stringify(row.NAICS)) : null,
      start_date: row["Start Date"] ? String(row["Start Date"]).slice(0,10) : null,
      end_date: row["End Date"] ? String(row["End Date"]).slice(0,10) : null,
      last_modified_date: row["Last Modified Date"] ? String(row["Last Modified Date"]).slice(0,10) : null,
      source_url: awardUrl,
      retrieved_at: retrievedAt,
      raw_public_fields: {
        recipient_name: name,
        recipient_uei: uei,
        recipient_id: recipientId,
        recipient_location: row["Recipient Location"] || null,
        award_id: awardId
      }
    };
    const awardWrite = await adminDb.from("vendor_awards").upsert(awardRecord, { onConflict: "award_id" });
    if (awardWrite.error) problems.push(`award ${awardId}: ${awardWrite.error.message}`);
    else awardsUpserted++;

    const sourceWrite = await adminDb.from("vendor_sources").upsert({
      vendor_id: vendorId,
      source_url: awardUrl,
      title: `USAspending federal award ${awardId}`,
      source_type: "usaspending_api",
      review_status: "pending",
      monitoring_enabled: false
    }, { onConflict: "vendor_id,source_url" });
    if (sourceWrite.error) problems.push(`source ${awardId}: ${sourceWrite.error.message}`);
  }

  await adminDb.from("verification_events").insert({
    entity_type: "system",
    entity_id: null,
    event_type: "usaspending_import_completed",
    actor_id: user.id,
    event_data: {
      retrieved_at: retrievedAt,
      states: STATES,
      date_range: { start: startDate, end: today },
      returned_awards: rows.length,
      unique_recipients: uniqueRecipients.size,
      imported_vendors: imported,
      awards_upserted: awardsUpserted,
      api_has_next_page: Boolean(payload?.page_metadata?.hasNext)
    }
  });

  return json({
    message: "Imported public federal-award recipient records from USAspending. Every new/updated vendor remains needs_review; this feed is not a complete vendor directory.",
    returnedAwards: rows.length,
    uniqueRecipients: uniqueRecipients.size,
    importedVendors: imported,
    awardsUpserted,
    moreAvailable: Boolean(payload?.page_metadata?.hasNext),
    problems: problems.slice(0, 20)
  });
});
