const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'index.html');
let html = fs.readFileSync(file, 'utf8');
const start = html.indexOf('function extractJson(text) {');
const end = html.indexOf('\nfunction validateScene', start);
if (start < 0 || end < 0) throw new Error('Could not locate extractJson() in index.html');

const replacement = String.raw\`function extractJson(text) {
  const source = String(text || '')
    .replace(/<\\|im_end\\|>|<\\|endoftext\\|>/g, '')
    .replace(/^\\x60\\x60\\x60(?:json)?\\s*/i, '')
    .replace(/\\s*\\x60\\x60\\x60$/i, '')
    .trim();

  function closeIncompleteJson(input) {
    const stack = [];
    let quoted = false, escaped = false;
    for (const ch of input) {
      if (quoted) {
        if (escaped) escaped = false;
        else if (ch === '\\\\\\\\') escaped = true;
        else if (ch === '"') quoted = false;
      } else if (ch === '"') quoted = true;
      else if (ch === '{' || ch === '[') stack.push(ch);
      else if (ch === '}' || ch === ']') {
        if (stack.length) stack.pop();
      }
    }
    let out = input;
    if (quoted) out += '"';
    while (stack.length) out += stack.pop() === '{' ? '}' : ']';
    return out;
  }

  function repairJson(input) {
    let candidate = input;
    for (let pass = 0; pass < 32; pass++) {
      try { return JSON.parse(candidate); }
      catch (error) {
        const message = String(error && error.message || '');
        const match = message.match(/position\\s+(\\d+)/i);
        const pos = match ? Number(match[1]) : -1;
        if (pos < 0 || pos > candidate.length) {
          const completed = closeIncompleteJson(candidate);
          if (completed !== candidate) { candidate = completed; continue; }
          throw error;
        }
        if (/Expected ',' or ']' after array element/i.test(message) ||
            /Expected ',' or '}' after property value/i.test(message)) {
          candidate = candidate.slice(0, pos) + ',' + candidate.slice(pos);
          continue;
        }
        if (/Expected property name or '}'/i.test(message)) {
          const tail = candidate.slice(pos);
          const key = tail.match(/^([A-Za-z_$][\\w$]*)\\s*:/);
          if (key) {
            candidate = candidate.slice(0, pos) + '"' + key[1] + '"' + tail.slice(key[1].length);
            continue;
          }
        }
        if (/Unexpected token/i.test(message) && candidate[pos] === ',') {
          const next = candidate.slice(pos + 1).match(/^\\s*([}\\]])/);
          if (next) { candidate = candidate.slice(0, pos) + candidate.slice(pos + 1); continue; }
        }
        throw error;
      }
    }
    throw new Error('Could not safely repair the AI scene JSON.');
  }

  let lastError = null;
  for (let start = 0; start < source.length; start++) {
    if (source[start] !== '{') continue;
    const tail = source.slice(start);
    const completed = closeIncompleteJson(tail);
    try {
      const value = repairJson(completed);
      if (value && Array.isArray(value.shots)) return value;
    } catch (error) { lastError = error; }
  }
  const detail = lastError && lastError.message ? ' (' + lastError.message + ')' : '';
  throw new Error('The AI response could not be repaired into a complete scene JSON object' + detail + '.');
}\`;
html = html.slice(0, start) + replacement + html.slice(end);
fs.writeFileSync(file, html, 'utf8');
console.log('Installed tolerant scene JSON parsing with safe comma and truncation repair.');
