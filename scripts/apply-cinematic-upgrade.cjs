const fs = require('node:fs');
const file = 'index.html';
let html = fs.readFileSync(file, 'utf8');
function replaceOnce(before, after, label) {
  if (html.includes(after)) return;
  const at = html.indexOf(before);
  if (at < 0) throw new Error('Could not find patch anchor: ' + label);
  html = html.slice(0, at) + after + html.slice(at + before.length);
}
replaceOnce(
  '<textarea id="p" rows="2">How to fold a piece of paper in half</textarea>\n<button id="go">',
  '<textarea id="p" rows="2">How to fold a piece of paper in half</textarea>\n<label for="duration">Video length</label><select id="duration"><option value="15">15 seconds</option><option value="30" selected>30 seconds</option><option value="45">45 seconds</option><option value="60">60 seconds</option></select>\n<button id="go">',
  'duration selector'
);
replaceOnce('const shots = raw.shots.slice(0, 7).map((s, i) => {','const shots = raw.shots.slice(0, 12).map((s, i) => {','allow up to 12 shots');
replaceOnce(
  'return {shape:p.shape,size,color,from:vec(p.from,[0,0,0.12]),to:vec(p.to,p.from && Array.isArray(p.from) ? p.from : [0,0,0.12])};',
  'return {shape:p.shape,size,color,from:vec(p.from,[0,0,0.12]),to:vec(p.to,p.from && Array.isArray(p.from) ? p.from : [0,0,0.12]),rotation:Array.isArray(p.rotation)&&p.rotation.length===3?p.rotation.map(x=>clamp(Number(x),-6.28,6.28)):[0,0,0],rotateTo:Array.isArray(p.rotateTo)&&p.rotateTo.length===3?p.rotateTo.map(x=>clamp(Number(x),-6.28,6.28)):(Array.isArray(p.rotation)?p.rotation:[0,0,0])};',
  'preserve animated rotations'
);
replaceOnce('window.hfPlanScene = async function(prompt, onStatus) {','window.hfPlanScene = async function(prompt, onStatus, requestedDuration) {','planner duration argument');
replaceOnce(
  "  if (idea.length < 3) throw new Error('Please describe what the Short should show.');\n  const model = await loadModel(onStatus);",
  "  if (idea.length < 3) throw new Error('Please describe what the Short should show.');\n  const duration = [15,30,45,60].includes(Number(requestedDuration)) ? Number(requestedDuration) : 30;\n  const shotCount = ({15:6,30:7,45:9,60:12})[duration];\n  const model = await loadModel(onStatus);",
  'planner duration and shot count'
);
const sysStart = html.indexOf('  const system = ' + String.fromCharCode(96) + 'You are the 3D director');
const sysEnd = html.indexOf(';\n  const makeMessages', sysStart);
if (sysStart >= 0 && sysEnd >= 0) {
  const systemText = [
    'You are a cinematic 3D director and animation choreographer.',
    'Create a visually rich, prompt-specific vertical 3D explainer, not a slideshow.',
    'The user message specifies the exact number of chronological shots and video duration.',
    'Output ONLY compact valid JSON such as {"shots":[{"say":"narration","cam":"front","props":[{"shape":"box","size":[0.2,0.2,0.06],"color":"#e5a23a","from":[0,0,0.1],"to":[0,0,0.1],"rotation":[0,0,0],"rotateTo":[0,0,1.5]}],"party":false}]}.',
    'Every shot must advance the exact action in the user prompt.',
    'Use a clear beginning, setup, multiple action beats, close-up details, visible cause-and-effect, a payoff, and a final result.',
    'Each shot needs one natural narration sentence of about 8-14 words and 3-5 relevant 3D props.',
    'Use only box, ball, rod shapes, but combine them into recognizable layered objects, not random primitives.',
    'Make objects visibly travel, rotate, tilt, rise, fall, assemble, open, unfold, or transform as appropriate.',
    'Give moving props different from/to coordinates and meaningful rotation/rotateTo values.',
    'Keep objects within coordinates -0.5 to 0.5 and sizes 0.02 to 0.5.',
    'Cameras: front, hands, near, side, top, party; vary camera angles and close-ups between adjacent shots.',
    'Use contrasting coherent colours and consistent object identity across shots.',
    'No generic filler, no repeated static shot.',
    'The final shot must use cam party and party true.',
    'Keep JSON compact and do not add markdown.'
  ].join(' ');
  html = html.slice(0, sysStart) + '  const system = ' + JSON.stringify(systemText) + ';' + html.slice(sysEnd + 1);
} else if (!html.includes('You are a cinematic 3D director and animation choreographer.')) {
  throw new Error('Could not locate the old AI director prompt.');
}
replaceOnce(
  "content:'Create the five-shot 3D Short for this exact idea: '+idea+(retry ? ' Your previous attempt was incomplete. Start again and return all five complete shot objects in one valid JSON object. Do not stop early.' : '')",
  "content:'Create exactly '+shotCount+' cinematic shots for a '+duration+' second video. This is the exact idea: '+idea+(retry ? ' Your previous attempt was incomplete. Return all '+shotCount+' complete shot objects in one valid JSON object.' : '')",
  'duration-aware storyboard request'
);
replaceOnce(
  "attempt === 0 ? 'Hugging Face AI is planning five 3D shots…' : 'The first plan was incomplete. Asking the AI to create all five shots again…'",
  "attempt === 0 ? 'Hugging Face AI is directing '+shotCount+' cinematic shots…' : 'The first storyboard was incomplete. Rebuilding all '+shotCount+' shots…'",
  'planner progress messages'
);
replaceOnce(
  'max_new_tokens: attempt === 0 ? 1600 : 1900,',
  'max_new_tokens: attempt === 0 ? (duration===15?1800:duration===30?2200:duration===45?2800:3400) : (duration===15?2200:duration===30?2700:duration===45?3300:4000),',
  'longer storyboard token budget'
);
replaceOnce(
  "const c=CAM[s.cam]||CAM.front,pov=['hands','near','top','crease'].includes(s.cam),z=1.06-.06*sm(u);\ncam.position.set(lerp(c[3],c[0],z),lerp(c[4],c[1],z),lerp(c[5],c[2],z));cam.lookAt(c[3],c[4],c[5]);cam.fov=c[6]*(1+.07*Math.max(0,1-u*8)**2);cam.updateProjectionMatrix();",
  "const c=CAM[s.cam]||CAM.front,pov=['hands','near','top','crease'].includes(s.cam),z=1.06-.06*sm(u),drift=Math.sin(u*Math.PI*2)*.025;\ncam.position.set(lerp(c[3],c[0],z)+drift,lerp(c[4],c[1],z)+Math.cos(u*Math.PI)*.018,lerp(c[5],c[2],z)+Math.sin(u*Math.PI)*.012);cam.lookAt(c[3],c[4],c[5]);cam.fov=c[6]*(1+.07*Math.max(0,1-u*8)**2-.035*Math.sin(Math.PI*u));cam.updateProjectionMatrix();",
  'cinematic camera drift'
);
replaceOnce(
  "for(const p of(s.props||[]).slice(0,30)){const q=mix([p.from,p.to||p.from],sm(u)),v=p.size.map(Number),o=add(p.shape=='ball'?SG:p.shape=='rod'?CG:BG,mat(/^#[0-9a-f]{6}$/i.test(p.color)?p.color:'#e2483c'),dyn);o.position.set(...q);o.scale.set(...(p.shape=='box'?v:[v[0]/2,v[1]/2,p.shape=='ball'?v[2]/2:v[2]]))}",
  "for(const [pi,p] of(s.props||[]).slice(0,30).entries()){const e=sm(u),q=mix([p.from,p.to||p.from],e),v=p.size.map(Number),o=add(p.shape=='ball'?SG:p.shape=='rod'?CG:BG,mat(/^#[0-9a-f]{6}$/i.test(p.color)?p.color:'#e2483c'),dyn),rot=mix([p.rotation||[0,0,0],p.rotateTo||p.rotation||[0,0,0]],e),bob=Math.sin(u*Math.PI*2+pi*1.7)*.006;o.position.set(q[0],q[1],q[2]+bob);o.rotation.set(...rot);const pop=1+.055*Math.sin(Math.PI*u);o.scale.set(...(p.shape=='box'?v.map(x=>x*pop):[v[0]/2*pop,v[1]/2*pop,(p.shape=='ball'?v[2]/2:v[2])*pop]))}",
  'prop choreography'
);
replaceOnce(
  'const SR=48000,ac=new OfflineAudioContext(1,SR,SR),list=spec.shots.slice(0,8),voices=[];',
  'const SR=48000,ac=new OfflineAudioContext(1,SR,SR),list=spec.shots.slice(0,12),voices=[];',
  'render all storyboard shots'
);
replaceOnce(
  'let T=0;const at=voices.map(v=>{const a=T;T+=v.duration+.5;return a});const end=T;T=Math.max(T+1,15.5);',
  "const T=Number($('duration')?.value)||30,totalVoice=voices.reduce((n,v)=>n+v.duration,0),rate=Math.max(.8,Math.min(1.55,totalVoice/Math.max(1,T-list.length*.35))),gap=Math.max(.08,(T-totalVoice/rate)/list.length);let cursor=0;const at=voices.map(v=>{const a=cursor;cursor+=v.duration/rate+gap;return a});const end=T;",
  'exact selected render duration'
);
replaceOnce(
  'voices.forEach((b,i)=>{const n=off.createBufferSource();n.buffer=b;play(n,at[i]+.15,1)});',
  'voices.forEach((b,i)=>{const n=off.createBufferSource();n.buffer=b;n.playbackRate.value=rate;play(n,at[i]+.15,1)});',
  'narration fit'
);
replaceOnce(
  "const words=String(list[i].say).toUpperCase().split(' '),n=Math.min(words.length-1,Math.max(0,Math.floor((t-at[i]-.15)/voices[i].duration*words.length)));",
  "const words=String(list[i].say).toUpperCase().split(' '),n=Math.min(words.length-1,Math.max(0,Math.floor((t-at[i]-.15)/(voices[i].duration/rate)*words.length)));",
  'subtitle rate timing'
);
replaceOnce(
  "spec=await window.hfPlanScene($('p').value,(m)=>say(m));",
  "spec=await window.hfPlanScene($('p').value,(m)=>say(m),Number($('duration').value));",
  'pass duration to AI'
);
const tick=String.fromCharCode(96), dollar=String.fromCharCode(36);
const oldCompletion = 'say('+tick+'Hugging Face AI created a scene with '+dollar+'{spec.shots.length} shots. The model ran locally in your browser. Press Render MP4.'+tick+')';
const newCompletion = 'say('+tick+'Hugging Face AI created '+dollar+'{spec.shots.length} cinematic shots for a '+dollar+'{$("duration").value}-second video. Press Render MP4.'+tick+')';
replaceOnce(oldCompletion,newCompletion,'completion status');

fs.writeFileSync(file, html, 'utf8');
console.log('Applied cinematic shot planning, animated prop rotation/bounce, camera motion, and exact 15/30/45/60-second output.');
