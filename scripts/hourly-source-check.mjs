const base = process.env.SUPABASE_URL;
const secret = process.env.SOURCE_WATCH_CRON_SECRET;
if (!base || !secret) {
  console.error("Missing SUPABASE_URL or SOURCE_WATCH_CRON_SECRET.");
  process.exit(1);
}
const endpoint = base.replace(/\/$/, "") + "/functions/v1/source-watch";
const response = await fetch(endpoint, {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-cron-secret": secret },
  body: JSON.stringify({ scheduled: true }),
  signal: AbortSignal.timeout(55000)
});
const body = await response.text();
if (!response.ok) {
  console.error(`Source watch failed with HTTP ${response.status}: ${body.slice(0,1500)}`);
  process.exit(1);
}
console.log(body);
