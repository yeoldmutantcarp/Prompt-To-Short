// v3: pair the local scene fallback with the hardened JSON parser.
// v2: ensure incomplete AI storyboards never block scene creation.
const fs = require('node:fs');
const file = 'index.html';
let html = fs.readFileSync(file, 'utf8');
const before = String.raw` }catch(e){console.error(e);say('Hugging Face AI could not create the scene: '+(e?.message||'unknown error')+'. Check your internet connection and browser console, then try again.')}finally{busy(false)}};`.slice(1);
const after = String.raw` }catch(e){console.error('Hugging Face storyboard failed; using local scene fallback:',e);try{const fallback=makeLocalScene($('p').value);if(!fallback||!Array.isArray(fallback.shots)||!fallback.shots.length)throw new Error('The local scene builder could not create any shots.');spec={...fallback,cinematic:true};$('v').hidden=true;$('sv').hidden=true;say('The AI storyboard was incomplete, so a local scene was built instead ('+spec.shots.length+' shots). Press Render MP4.');}catch(f){console.error('Local scene fallback failed:',f);say('Scene creation failed: '+(f?.message||e?.message||'unknown error')+'. Please try again.')}}finally{busy(false)}};`.slice(1);
if (html.includes(after)) { console.log('Fallback already installed.'); process.exit(0); }
if (!html.includes(before)) throw new Error('Could not locate the exact Write new scene error handler.');
html = html.replace(before, after);
fs.writeFileSync(file, html, 'utf8');
console.log('Installed local scene fallback for incomplete AI storyboards.');
