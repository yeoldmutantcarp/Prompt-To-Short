const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'index.html');
let html = fs.readFileSync(file, 'utf8');
const start = html.indexOf('function extractJson(text) {');
const end = html.indexOf('\nfunction validateScene', start);
if (start < 0 || end < 0) throw new Error('Could not locate extractJson() in index.html');
const current = html.slice(start, end);
if (current.includes('Scan balanced objects and accept the first valid scene object.')) {
  console.log('Scene JSON parser is already repaired.');
  process.exit(0);
}
const replacement = String.raw`function extractJson(text) {
  // The small local model can append commentary or a second fragment after JSON.
  // Scan balanced objects and accept the first valid scene object.
  const t = String(text || '')
    .replace(/<\\|im_end\\|>|<\\|endoftext\\|>/g, '')
    .replace(/^\x60\x60\x60(?:json)?\\s*/i, '')
    .replace(/\\s*\x60\x60\x60$/i, '')
    .trim();
  let lastError = null;
  for (let start = 0; start < t.length; start++) {
    if (t[start] !== '{') continue;
    let depth = 0, inString = false, escaped = false;
    for (let i = start; i < t.length; i++) {
      const ch = t[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try {
            const value = JSON.parse(t.slice(start, i + 1));
            if (value && Array.isArray(value.shots)) return value;
          } catch (error) { lastError = error; }
          break;
        }
      }
    }
  }
  const detail = lastError && lastError.message ? ' (' + lastError.message + ')' : '';
  throw new Error('The AI response did not contain a complete valid scene JSON object' + detail + '. Please select Write new scene again.');
}`;
html = html.slice(0, start) + replacement + html.slice(end);
fs.writeFileSync(file, html, 'utf8');
console.log('Repaired scene JSON extraction in index.html.');
