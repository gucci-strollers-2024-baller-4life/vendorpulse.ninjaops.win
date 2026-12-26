import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const app = read('../src/App.tsx')
const css = read('../src/styles.css')
const entry = read('../src/main.tsx')
const html = read('../index.html')
const readme = read('../README.md')
const packageJson = JSON.parse(read('../package.json'))

for (const marker of [
  'Vendor directory', 'Research queue', 'Coverage map', 'Data sources',
  'Source pending', 'Illustrative record', 'localStorage', 'exportCsv',
  'addVendor', 'setShowAdd', 'Filter', 'Atlantic corridor',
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
console.log('VendorPulse smoke checks passed.')
