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
const awardsMigration = read('../supabase/migrations/202612260002_usaspending_awards.sql')
const reviewMigration = read('../supabase/migrations/202612260003_human_review.sql')
const awardsImport = read('../supabase/functions/usaspending-import/index.ts')
const sourceWatch = read('../supabase/functions/source-watch/index.ts')
const handoff = read('../docs/DEPLOYMENT_HANDOFF.md')
const gitignore = read('../.gitignore')
const archiveWorkflow = read('../.github/workflows/archive.yml')
const archiveRunner = read('../archive/run.py')
const archiveClient = read('../archive/wayback.py')
const archiveDoc = read('../docs/ARCHIVE.md')
const vendorConfig = read('../vendors.yaml')

for (const marker of [
  'Vendor directory', 'Research queue', 'Coverage map', 'Data sources',
  'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'createClient',
  'signInWithPassword', 'is_vendorpulse_admin', "supabase.from('vendors')",
  "supabase.from('vendor_sources')", 'exportCsv', 'toggleMonitoring',
  'checkSource', 'addVendor', 'signOut', 'importFederalAwards', 'vendor_awards', 'reviewSource', 'setVendorStatus',
]) {
  assert.ok(app.includes(marker), `Missing expected application feature marker: ${marker}`)
}
assert.ok(entry.includes("import App from './App'"), 'React entry must mount App')
assert.ok(entry.includes("import './styles.css'"), 'React entry must load the stylesheet')
assert.ok(html.includes('/src/main.tsx'), 'Vite HTML entry must load src/main.tsx')
assert.ok(css.includes('@media'), 'Responsive CSS breakpoints are required')
assert.ok(readme.startsWith('# **MIT LICENSE'), 'README must open with prominent MIT notice')
assert.ok(/global/i.test(readme), 'README must describe the global infrastructure direction')
assert.ok(packageJson.scripts.build, 'Build script is required')
assert.ok(packageJson.dependencies['@supabase/supabase-js'], 'Supabase client dependency is required')
assert.ok(migration.includes('create table if not exists public.vendors'), 'Vendor table migration is required')
assert.ok(migration.includes('create table if not exists public.vendor_sources'), 'Source table migration is required')
assert.ok(migration.includes('enable row level security'), 'Database tables must enable RLS')
assert.ok(migration.includes('is_vendorpulse_admin'), 'Admin policy function must exist')
assert.ok(awardsMigration.includes('create table if not exists public.vendor_awards'), 'Federal award records must be stored separately')
assert.ok(awardsImport.includes('api.usaspending.gov/api/v2/search/spending_by_award/'), 'Federal award import must use USAspending public API')
assert.ok(awardsImport.includes('verification_status: "needs_review"'), 'Imported award recipients must never be auto-verified')
assert.ok(reviewMigration.includes('review_vendor_source'), 'Human source review workflow must exist')
assert.ok(reviewMigration.includes('At least one source must be human-reviewed'), 'Vendor verification must require reviewed evidence')
assert.ok(reviewMigration.includes('verification_events'), 'Verification decisions must be audited')
assert.ok(sourceWatch.includes('SUPABASE_SERVICE_ROLE_KEY'), 'Edge Function must use server-side service role')
assert.ok(sourceWatch.includes('SOURCE_WATCH_CRON_SECRET'), 'Scheduled source checks must require their secret')
assert.ok(!/^VITE_SUPABASE_SERVICE_ROLE_KEY\s*=/m.test(envExample), 'Service-role key must never be exposed as a Vite variable')
assert.ok(handoff.includes('vendorpulse-a11l.onrender.com'), 'Deployment handoff must use the verified Render hostname')

assert.ok(!gitignore.split('\\n').some(line => line.trim() === 'data/'), 'Archive ledger directory must not be ignored wholesale')
assert.ok(gitignore.includes('!data/observations.jsonl'), 'Git must explicitly include the observation ledger')
assert.ok(archiveWorkflow.includes('cron: "17 */6 * * *"'), 'Archive workflow must run every six hours')
assert.ok(archiveWorkflow.includes('workflow_dispatch'), 'Archive workflow must support manual runs')
assert.ok(archiveWorkflow.includes('contents: write'), 'Archive workflow needs contents write permission')
assert.ok(archiveWorkflow.includes('git add -A'), 'Archive workflow must commit generated ledger updates')
assert.ok(archiveRunner.includes('append(observation)'), 'Archive runner must append an observation per configured URL')
assert.ok(archiveRunner.includes('return 1 if failures else 0'), 'Archive runner must report unsuccessful or unconfirmed captures')
assert.ok(archiveClient.includes('Authorization"] = f"LOW '), 'Wayback authenticated requests must use LOW auth header')
assert.ok(archiveClient.includes('ANONYMOUS_MIN_INTERVAL_SECONDS'), 'Anonymous Wayback captures must be rate-limited')
assert.ok(archiveClient.includes('outcome_unknown'), 'Unconfirmed archive requests must not be reported as success')
assert.ok(vendorConfig.includes('archive:'), 'At least one vendor archive URL must be configured')
assert.ok(archiveDoc.includes('Evidence limitations'), 'Archive documentation must describe preservation limits')

console.log('VendorPulse smoke checks passed.')
