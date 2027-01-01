const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync('index.html', 'utf8');
const start = html.indexOf('function extractJson(text) {');
const end = html.indexOf('function validateScene', start);
if (start < 0 || end < 0) throw new Error('Scene JSON parser was not installed.');
const parserSource = html.slice(start, end);
const sandbox = { module: { exports: {} }, JSON, String, Error, console };
vm.runInNewContext(parserSource + '\nmodule.exports = extractJson;', sandbox);
const extractJson = sandbox.module.exports;

const cases = [
  '{"shots":[{"say":"first","props":[]} {"say":"second","props":[]}]}',
  '{"shots":[{"say":"first","props":[] "party":false}]}',
  'Here is the scene: {"shots":[{"say":"complete","props":[]}]} done.',
  '{"shots":[{"say":"truncated","props":[]'
];
for (const sample of cases) {
  const parsed = extractJson(sample);
  assert.ok(Array.isArray(parsed.shots) && parsed.shots.length > 0);
}
console.log('Scene JSON repair tests passed (missing commas, wrapped output, truncated output).');
