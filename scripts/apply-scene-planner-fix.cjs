const fs = require('fs');
const path = require('path');

const file = path.join(process.cwd(), 'index.html');
let html = fs.readFileSync(file, 'utf8');
const startMarker = 'window.hfPlanScene = async function(prompt, onStatus) {';
const endMarker = '\nwindow.hfModelInfo';
const start = html.indexOf(startMarker);
const end = html.indexOf(endMarker, start);

if (start < 0 || end < 0) {
  throw new Error('Could not locate the AI scene planner boundaries. No file was changed.');
}

const replacement = String.raw`window.hfPlanScene = async function(prompt, onStatus) {
  const idea = String(prompt || '').replace(/[<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,420);
  if (idea.length < 3) throw new Error('Please describe what the Short should show.');
  const model = await loadModel(onStatus);
  const system = \`You are the 3D director for Prompt To Short. Make a storyboard for the user's exact idea. Output ONLY one compact valid JSON object: {"shots":[{"say":"visible action","cam":"front","props":[{"shape":"box","size":[0.2,0.2,0.06],"color":"#e5a23a","from":[0,0,0.1],"to":[0,0,0.1]}],"party":false}]}. Return exactly 5 complete shots. Every shot needs a short narration sentence and 1-3 relevant 3D props. Shapes: box, ball, rod. Cameras: front, hands, near, side, top, party. Use chronological variety: establish the subject, show action, show a close detail, show transformation, finish with the result. Coordinates -0.5 to 0.5; sizes 0.02 to 0.5. Keep JSON compact. Do not add explanations or markdown. The fifth shot must use cam "party" and party true. Objects must represent the user's idea, not generic filler.\`;
  const makeMessages = (retry) => [
    {role:'system',content:system},
    {role:'user',content:'Create the five-shot 3D Short for this exact idea: '+idea+(retry ? ' Your previous attempt was incomplete. Start again and return all five complete shot objects in one valid JSON object. Do not stop early.' : '')}
  ];
  const readGenerated = (result) => {
    let generated = result?.[0]?.generated_text;
    if (Array.isArray(generated)) generated = generated.map(x => x.content || '').join('\n');
    if (typeof generated !== 'string') generated = String(generated || '');
    const matches = [...generated.matchAll(/\{\s*"shots"\s*:/g)];
    if (matches.length) generated = generated.slice(matches[matches.length - 1].index);
    return generated;
  };
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    onStatus?.(attempt === 0 ? 'Hugging Face AI is planning five 3D shots…' : 'The first plan was incomplete. Asking the AI to create all five shots again…');
    try {
      const result = await model(makeMessages(attempt === 1), {
        max_new_tokens: attempt === 0 ? 1600 : 1900,
        temperature: attempt === 0 ? 0.25 : 0.15,
        do_sample: attempt === 0
      });
      const scene = validateScene(extractJson(readGenerated(result)));
      onStatus?.('Validating the AI storyboard and preparing the 3D scene…');
      return scene;
    } catch (error) {
      lastError = error;
      console.warn('Storyboard attempt ' + (attempt + 1) + ' failed:', error);
    }
  }
  throw new Error('The AI could not produce a complete storyboard after two attempts. Try a shorter, more specific idea. ' + (lastError?.message || ''));
};`;

const fixedReplacement = replacement.replaceAll(String.fromCharCode(92) + String.fromCharCode(96), String.fromCharCode(96));
html = html.slice(0, start) + fixedReplacement + html.slice(end);
fs.writeFileSync(file, html, 'utf8');
console.log('Updated the browser AI planner with a larger output budget and one automatic retry.');

// Rebuild the Windows app from the final repaired index.html.
