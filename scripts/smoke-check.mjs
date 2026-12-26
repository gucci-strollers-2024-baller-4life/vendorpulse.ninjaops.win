import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const app = read('../src/App.tsx')
const css = read('../src/styles.css')
const entry = read('../src/main.tsx')
const html = read('../index.html')
const readme = read('../README.md')
const packageJson = JSON.parse(read('../package.json'))
const envExample = read('../.env.example')
const migration = read('../supabase/migrations/202612260001_vendorpulse_core.sql')
const sourceWatch = read('../supabase/functions/source-watch/index.ts')
const handoff = read('../docs/DEPLOYMENT_HANDOFF.md')

for (const marker of [
  'Vendor directory', 'Research queue', 'Coverage map', 'Data sources',
  'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'createClient',
  'signInWithPassword', 'is_vendorpulse_admin', "supabase.from('vendors')",
  "supabase.from('vendor_sources')", 'exportCsv', 'toggleMonitoring',
  'checkSource', 'addVendor', 'signOut',
]) {
  assert.ok(app.includes(marker), `Missing expected application feature marker: ${marker}`)
}
assert.ok(entry.includes("import App from './App'"), 'React entry must mount App')
assert.ok(entry.includes("import './styles.css'"), 'React entry must load the stylesheet')
assert.ok(html.includes('/src/main.tsx'), 'Vite HTML entry must load src/main.tsx')
assert.ok(css.includes('@media'), 'Responsive CSS breakpoints are required')
assert.ok(readme.startsWith('# **MIT LICENSE'), 'README must open with prominent MIT notice')
assert.ok(readme.includes('Global'), 'README must describe the global infrastructure direction')
assert.ok(packageJson.scripts.build, 'Build script is required')
assert.ok(packageJson.dependencies['@supabase/supabase-js'], 'Supabase client dependency is required')
assert.ok(migration.includes('create table if not exists public.vendors'), 'Vendor table migration is required')
assert.ok(migration.includes('create table if not exists public.vendor_sources'), 'Source table migration is required')
assert.ok(migration.includes('enable row level security'), 'Database tables must enable RLS')
assert.ok(migration.includes('is_vendorpulse_admin'), 'Admin policy function must exist')
assert.ok(sourceWatch.includes('SUPABASE_SERVICE_ROLE_KEY'), 'Edge Function must use server-side service role')
assert.ok(sourceWatch.includes('SOURCE_WATCH_CRON_SECRET'), 'Scheduled source checks must require their secret')
assert.ok(!/^VITE_SUPABASE_SERVICE_ROLE_KEY\s*=/m.test(envExample), 'Service-role key must never be exposed as a Vite variable')
assert.ok(handoff.includes('vendorpulse-a11l.onrender.com'), 'Deployment handoff must use the verified Render hostname')
console.log('VendorPulse smoke checks passed.')
