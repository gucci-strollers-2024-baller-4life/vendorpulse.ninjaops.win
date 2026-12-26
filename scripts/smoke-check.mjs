import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const app = read('../src/App.tsx')
const sql = read('../supabase/migrations/202612260001_vendorpulse_core.sql')
const monitor = read('../supabase/functions/source-watch/index.ts')
const css = read('../src/styles.css')
const readme = read('../README.md')
const pkg = JSON.parse(read('../package.json'))

for (const marker of [
  'ADMINISTRATOR SIGN IN',
  'signInWithPassword',
  'is_vendorpulse_admin',
  "from('vendors')",
  "from('vendor_sources')",
  'verification_status',
  'monitoring_enabled',
  'exportCsv',
  'Check now',
]) {
  assert.ok(app.includes(marker), `Missing app capability: ${marker}`)
}
for (const marker of [
  'enable row level security',
  'is_vendorpulse_admin',
  'vendorpulse_admins',
  'vendor_sources',
  'verification_events',
  'unverified',
]) {
  assert.ok(sql.toLowerCase().includes(marker.toLowerCase()), `Missing database safeguard/schema: ${marker}`)
}
for (const marker of [
  'SOURCE_WATCH_CRON_SECRET',
  'crypto.subtle.digest',
  'change_detected',
  'needs_review',
  'Private, local, and IP-literal hosts are blocked',
]) {
  assert.ok(monitor.includes(marker), `Missing source-monitoring safeguard: ${marker}`)
}
assert.ok(!monitor.includes('verification_status'), 'Source monitor must not mutate vendor verification state')
assert.ok(css.includes('@media'), 'Responsive layout breakpoints are required')
assert.ok(readme.startsWith('# **MIT LICENSE'), 'README must open with the MIT notice')
assert.ok(readme.includes('Hourly polling is not the same as hourly truth verification'), 'README must describe monitoring limits')
assert.ok(pkg.dependencies['@supabase/supabase-js'], 'Supabase client dependency is required')
assert.ok(pkg.scripts['audit:sources'], 'Hourly source check runner script is required')
console.log('VendorPulse security and frontend smoke checks passed.')
