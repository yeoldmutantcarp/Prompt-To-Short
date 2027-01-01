const fs = require('node:fs');
const file = 'index.html';
let html = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

function replaceOnce(before, after, label) {
  if (html.includes(after)) return;
  const at = html.indexOf(before);
  if (at < 0) throw new Error('Missing quality-upgrade anchor: ' + label);
  html = html.slice(0, at) + after + html.slice(at + before.length);
}
function replaceRange(startText, endText, replacement, label) {
  const start = html.indexOf(startText);
  const end = html.indexOf(endText, start < 0 ? 0 : start + startText.length);
  if (start < 0 || end < 0 || end <= start) throw new Error('Missing quality-upgrade range: ' + label);
  html = html.slice(0, start) + replacement + html.slice(end);
}
function validateInlineScripts() {
  const vm = require('node:vm');
  let checkedScripts = 0;
  let scanAt = 0;
  while (true) {
    const open = html.indexOf('<script', scanAt);
    if (open < 0) break;
    const tagEnd = html.indexOf('>', open);
    const close = html.indexOf('</script>', tagEnd + 1);
    if (tagEnd < 0 || close < 0) break;
    const attrs = html.slice(open + 7, tagEnd);
    const js = html.slice(tagEnd + 1, close);
    const isModule = attrs.includes('type="module"') || attrs.includes("type='module'");
    const isJson = attrs.includes('type="application/json"') || attrs.includes("type='application/json'");
    if (!isModule && !isJson && js.trim()) {
      try { new vm.Script(js, { filename: 'index-inline-' + checkedScripts + '.js' }); }
      catch (error) { throw new Error('Inline script ' + checkedScripts + ' failed to parse: ' + error.stack); }
      checkedScripts++;
    }
    scanAt = close + 9;
  }
  if (checkedScripts < 2) throw new Error('Inline JavaScript syntax check did not find the app scripts.');
  return checkedScripts;
}
if (html.includes('propMeshSets') && html.includes('musicBus')) {
  const duplicateRender = 'gl.render(world,cam)}gl.render(world,cam)}';
  if (html.includes(duplicateRender)) {
    html = html.replace(duplicateRender, 'gl.render(world,cam)}');
    fs.writeFileSync(file, html, 'utf8');
  }
  const count = validateInlineScripts();
  console.log('Animation and audio quality upgrades already present; validated ' + count + ' inline scripts.');
  process.exit(0);
}

// Retain a middle waypoint, rotation and controlled secondary motion.
replaceOnce(
  "return {shape:p.shape,size,color,from:vec(p.from,[0,0,0.12]),to:vec(p.to,p.from && Array.isArray(p.from) ? p.from : [0,0,0.12]),rotation:Array.isArray(p.rotation)&&p.rotation.length===3?p.rotation.map(x=>clamp(Number(x),-6.28,6.28)):[0,0,0],rotateTo:Array.isArray(p.rotateTo)&&p.rotateTo.length===3?p.rotateTo.map(x=>clamp(Number(x),-6.28,6.28)):(Array.isArray(p.rotation)?p.rotation:[0,0,0])};",
  "const from=vec(p.from,[0,0,0.12]),to=vec(p.to,p.from && Array.isArray(p.from) ? p.from : [0,0,0.12]),via=Array.isArray(p.via)&&p.via.length===3?vec(p.via,null):null,rotation=Array.isArray(p.rotation)&&p.rotation.length===3?p.rotation.map(x=>clamp(Number(x),-6.28,6.28)):[0,0,0],rotateTo=Array.isArray(p.rotateTo)&&p.rotateTo.length===3?p.rotateTo.map(x=>clamp(Number(x),-6.28,6.28)):(Array.isArray(p.rotation)?p.rotation:[0,0,0]);return {shape:p.shape,size,color,from,to,via,rotation,rotateTo,spin:clamp(Number(p.spin||0),-2,2),bob:clamp(p.bob===undefined?0.012:Number(p.bob),0,0.035)};",
  'keep curved motion data'
);

// Make the local AI director output clear actions and curved motion paths.
const promptStart = html.indexOf('  const system = "');
const promptEnd = html.indexOf(';\n  const makeMessages', promptStart);
if (promptStart < 0 || promptEnd < 0) throw new Error('Could not locate the AI director prompt.');
const directorPrompt = [
  'You are a cinematic 3D director and animation choreographer.',
  'Create a coherent, visually rich, prompt-specific vertical 3D explainer. It must show the requested action, not a slideshow.',
  'Return only compact valid JSON: {"shots":[{"say":"one natural narration sentence","cam":"front","props":[{"shape":"box","size":[0.2,0.2,0.06],"color":"#e5a23a","from":[0,0,0.1],"via":[0.1,0,0.2],"to":[0.2,0,0.1],"rotation":[0,0,0],"rotateTo":[0,0,1.2],"spin":0.15}],"party":false}]}',
  'Every shot must advance the exact action in the user prompt. Use a clear beginning, setup, several cause-and-effect action beats, close-up detail, payoff, and final result.',
  'Use 3 to 5 relevant layered props per shot, not random primitives. Shapes allowed: box, ball, rod, cylinder, cone, torus.',
  'For every moving prop give different from, via, and to coordinates. The via point is the visible middle of a curved motion path. Do not leave all props static.',
  'Use meaningful rotation and rotateTo values for turning, tipping, opening, folding, assembling, or spinning objects. Optional spin is between -1 and 1.',
  'Give important objects a clear entrance, action, and settle. Use small natural follow-through instead of violent bouncing.',
  'Keep positions within -0.5 to 0.5 and sizes within 0.02 to 0.5. Keep all important objects inside the camera frame.',
  'Vary framing between front, side, top, near, orbit, low, and detail. Do not repeat the same camera angle in adjacent shots.',
  'Maintain the same object colours and identity across the whole story. Each narration sentence should be concise and specific.',
  'The final shot must use cam party and party true. No generic filler. No markdown.'
].join(' ');
html = html.slice(0, promptStart) + '  const system = ' + JSON.stringify(directorPrompt) + html.slice(promptEnd + 1);

// Cache meshes so they are not destroyed and recreated on every frame.
replaceOnce(
  'const mat=c=>mats[c]||(mats[c]=std({color:lin(c),roughness:.6,side:THREE.DoubleSide}));',
  'const mat=c=>mats[c]||(mats[c]=std({color:lin(c),roughness:.42,metalness:.08,emissive:lin(c),emissiveIntensity:.025,side:THREE.DoubleSide}));const propMeshSets=new WeakMap(),topMarkerSets=new WeakMap(),confettiSets=new WeakMap();',
  'improve 3D material and mesh caching'
);
replaceOnce(
  'function draw(s,u,t){for(const o of dyn.children){if(o.geometry.own)o.geometry.dispose();if(o.material&&o.material.dispose)o.material.dispose()}dyn.clear();const cinematic=!!spec.cinematic;',
  'function draw(s,u,t){for(const o of dyn.children)o.visible=false;const cinematic=!!spec.cinematic;',
  'stop recreating meshes every frame'
);
replaceOnce(
  "const c=CAM[s.cam]||CAM.front,pov=!cinematic&&['hands','near','top','crease'].includes(s.cam),z=1.06-.06*sm(u),drift=Math.sin(u*Math.PI*2)*.025;\ncam.position.set(lerp(c[3],c[0],z)+drift,lerp(c[4],c[1],z)+Math.cos(u*Math.PI)*.018,lerp(c[5],c[2],z)+Math.sin(u*Math.PI)*.012);cam.lookAt(c[3],c[4],c[5]);cam.fov=c[6]*(1+.07*Math.max(0,1-u*8)**2-.035*Math.sin(Math.PI*u));",
  "const c=CAM[s.cam]||CAM.front,pov=!cinematic&&['hands','near','top','crease'].includes(s.cam),dx=c[0]-c[3],dy=c[1]-c[4],radius=Math.hypot(dx,dy),baseAngle=Math.atan2(dy,dx),arc=(s.cam==='orbit'?0.42:0.13)*Math.sin(Math.PI*u),zoom=1-0.045*Math.sin(Math.PI*u);\ncam.position.set(c[3]+Math.cos(baseAngle+arc)*radius*zoom,c[4]+Math.sin(baseAngle+arc)*radius*zoom,c[2]+0.035*Math.sin(Math.PI*u));cam.lookAt(c[3]+0.018*Math.sin(Math.PI*u),c[4],c[5]);cam.fov=c[6]*(1-0.045*Math.sin(Math.PI*u)+0.012*Math.sin(Math.PI*2*u));",
  'camera arc and dolly'
);

if (!html.includes('let meshes=propMeshSets.get(s);')) {
  const propCode = [
    'let meshes=propMeshSets.get(s);',
    "if(!meshes){meshes=(s.props||[]).slice(0,16).map(p=>{const g=p.shape=='ball'?new THREE.SphereGeometry(.5,40,32):p.shape=='rod'||p.shape=='cylinder'?new THREE.CylinderGeometry(.5,.5,1,40):p.shape=='cone'?new THREE.ConeGeometry(.5,1,40):p.shape=='torus'?new THREE.TorusGeometry(.36,.12,20,48):new THREE.BoxGeometry(1,1,1);if(p.shape=='rod'||p.shape=='cylinder'||p.shape=='cone')g.rotateX(Math.PI/2);const color=/^#[0-9a-f]{6}$/i.test(p.color)?p.color:'#e5a23a';const m=std({color:lin(color),roughness:.38,metalness:.1,emissive:lin(color),emissiveIntensity:.018});const o=add(g,m,dyn);o.frustumCulled=false;return o});propMeshSets.set(s,meshes)}",
    "for(const [pi,p] of(s.props||[]).slice(0,16).entries()){const o=meshes[pi];if(!o)continue;o.visible=true;const e=sm(u),a=p.from||[0,0,.12],b=p.to||a,dist=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),mid=p.via||[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2+(dist>.025?.035:0)],m=1-e,q=[0,1,2].map(j=>m*m*a[j]+2*m*e*mid[j]+e*e*b[j]),v=p.size.map(Number),rot=mix([p.rotation||[0,0,0],p.rotateTo||p.rotation||[0,0,0]],e),bob=(Number.isFinite(Number(p.bob))?Number(p.bob):.012)*Math.sin(e*Math.PI*2+pi*1.7)*(.2+.8*Math.sin(Math.PI*e)),spin=Number(p.spin)||0,pop=1+.035*Math.sin(Math.PI*e);o.position.set(q[0],q[1],q[2]+bob);o.rotation.set(rot[0],rot[1],rot[2]+spin*Math.PI*2*e);o.scale.set(v[0]*pop,v[1]*pop,v[2]*pop)}"
  ].join('\n');
  replaceRange(
    'for(const [pi,p] of(s.props||[]).slice(0,16).entries()){',
    "\nif(s.cam=='top'&&u>.55)",
    propCode,
    'curved prop motion'
  );
}

if (!html.includes('let marks=topMarkerSets.get(s)')) {
  replaceRange(
    "if(s.cam=='top'&&u>.55)",
    'if(s.party)for(let i=1;i<=160;i++){',
    "if(s.cam=='top'&&u>.55){let marks=topMarkerSets.get(s);if(!marks){marks=[-.12,.12].map(()=>{const g=new THREE.TorusGeometry(.017,.002,12,48);return add(g,mat('#28d860'),dyn)});topMarkerSets.set(s,marks)}for(let i=0;i<2;i++){marks[i].visible=true;marks[i].position.set(i===0?-.12:.12,-.16,.025);marks[i].rotation.z=.035*Math.sin(u*Math.PI*2)}}",
    'reusable top detail markers'
  );
}

if (!html.includes('let pieces=confettiSets.get(s)')) {
  replaceRange(
    'if(s.party)for(let i=1;i<=160;i++){',
    'gl.render(world,cam)}',
    "if(s.party){let pieces=confettiSets.get(s);if(!pieces){const colours=['#ff465a','#ffc41e','#28c878','#3296ff','#be5af0'];pieces=Array.from({length:160},(_,i)=>{const o=add(CF,mat(colours[i%5]),dyn);o.castShadow=false;o.receiveShadow=false;return o});confettiSets.set(s,pieces)}for(let i=1;i<=160;i++){const r=n=>rnd(i*n),d=(1-Math.exp(-3.4*u*4))/3.4,e=i%2?1:-1,v=[-e*(.1+r(2)*1.3),r(3)*1.1-.65,1.2+r(4)*2],p0=[e*.36,.12+r(5)*.34,.1],vt=[0,0,-.24],o=pieces[i-1];o.visible=true;o.position.set(...p0.map((x,j)=>x+vt[j]*u*4+(v[j]-vt[j])*d));o.rotation.set(u*22+i,u*15+i,i)}}",
    'reusable confetti particles'
  );
}

// Improve narration, remove the harsh repeating beeps, and add a balanced soft soundtrack.
const audioStart = html.indexOf('function speak(text){');
const pcmMarker = html.indexOf('const pcm=(await off.startRendering()).getChannelData(0);', audioStart);
if (audioStart < 0 || pcmMarker < 0) throw new Error('Could not locate the audio renderer.');
const audioCode = [
"function speak(text){return new Uint8Array(meSpeak.speak(text,{rawdata:'array',speed:150,pitch:49,amplitude:98,wordgap:2,voice:'en/en-us'})).buffer}",
'async function render(){',
"if(!window.VideoEncoder||!window.AudioEncoder)return say('This browser can’t make MP4s. Try a recent Chrome or Edge on a computer.');",
"say('Building the narration and soundtrack…');const SR=48000,ac=new OfflineAudioContext(1,SR,SR),list=spec.shots.slice(0,12),voices=[];",
'for(const s of list)voices.push(await ac.decodeAudioData(speak(String(s.say))));',
"const T=Number($('duration')?.value)||30,totalVoice=voices.reduce((n,v)=>n+v.duration,0),speechBudget=Math.max(1,T-list.length*.65),rate=Math.max(.92,Math.min(1.22,totalVoice/speechBudget)),gap=Math.max(.08,(T-totalVoice/rate)/list.length);let cursor=0;const at=voices.map(v=>{const a=cursor;cursor+=v.duration/rate+gap;return a});const end=T;",
'const off=new OfflineAudioContext(1,Math.ceil(T*SR),SR),master=off.createDynamicsCompressor();master.threshold.value=-19;master.knee.value=16;master.ratio.value=3.2;master.attack.value=.006;master.release.value=.2;master.connect(off.destination);',
'const voiceBus=off.createGain();voiceBus.gain.value=.88;const voiceEQ=off.createBiquadFilter();voiceEQ.type=\'highpass\';voiceEQ.frequency.value=78;voiceBus.connect(voiceEQ);voiceEQ.connect(master);',
'const reverb=off.createConvolver(),impulse=off.createBuffer(1,Math.floor(SR*.24),SR),ir=impulse.getChannelData(0);for(let i=0;i<ir.length;i++)ir[i]=(Math.random()*2-1)*Math.pow(1-i/ir.length,2.6)*.22;reverb.buffer=impulse;const wet=off.createGain();wet.gain.value=.11;voiceEQ.connect(reverb);reverb.connect(wet);wet.connect(master);',
'const musicBus=off.createGain();musicBus.gain.value=.72;const musicFilter=off.createBiquadFilter();musicFilter.type=\'lowpass\';musicFilter.frequency.value=1450;musicFilter.Q.value=.45;musicBus.connect(musicFilter);musicFilter.connect(master);',
'const play=(node,t,g,bus=voiceBus)=>{const v=off.createGain();v.gain.value=g;node.connect(v);v.connect(bus);node.start(t)};',
'voices.forEach((b,i)=>{const n=off.createBufferSource();n.buffer=b;n.playbackRate.value=rate;play(n,at[i]+.12,.94)});',
'const chords=[[130.81,164.81,196,261.63],[98,146.83,196,246.94],[110,164.81,220,261.63],[87.31,130.81,174.61,220]];',
'for(let start=0,bar=0;start<T;start+=4,bar++){const stop=Math.min(T,start+4.05),chord=chords[bar%chords.length];for(let k=0;k<chord.length;k++){const osc=off.createOscillator(),amp=off.createGain();osc.type=k===0?\'triangle\':\'sine\';osc.frequency.value=chord[k];amp.gain.setValueAtTime(.0001,start);amp.gain.linearRampToValueAtTime(k===0?.013:.006,start+Math.min(.55,Math.max(.08,(stop-start)*.3)));amp.gain.setTargetAtTime(.0001,Math.max(start+.7,stop-.52),.42);osc.connect(amp);amp.connect(musicBus);osc.start(start);osc.stop(stop)}}',
'const noise=off.createBuffer(1,Math.floor(SR*.34),SR),noiseData=noise.getChannelData(0);for(let i=0;i<noiseData.length;i++)noiseData[i]=(Math.random()*2-1)*(1-i/noiseData.length);',
'for(let i=1;i<at.length;i++){const start=at[i],stop=Math.min(T,start+.34);if(stop<=start+.04)continue;const src=off.createBufferSource(),filter=off.createBiquadFilter(),gain=off.createGain();src.buffer=noise;filter.type=\'bandpass\';filter.frequency.setValueAtTime(420,start);filter.frequency.exponentialRampToValueAtTime(1900,Math.min(stop,start+.2));filter.Q.value=.55;gain.gain.setValueAtTime(.0001,start);gain.gain.linearRampToValueAtTime(.012,Math.min(stop,start+.12));gain.gain.exponentialRampToValueAtTime(.0001,stop);src.connect(filter);filter.connect(gain);gain.connect(musicBus);src.start(start);src.stop(stop)}',
'const pcm=(await off.startRendering()).getChannelData(0);'
].join('\n');
html = html.slice(0, audioStart) + audioCode + html.slice(pcmMarker + 'const pcm=(await off.startRendering()).getChannelData(0);'.length);

if (html.includes('for(let t=0,i=0;t<T-.3;t+=.28,i++)')) throw new Error('Old beep soundtrack remains.');
if (!html.includes('propMeshSets') || !html.includes('musicBus') || !html.includes('via')) throw new Error('Quality-upgrade verification failed.');
validateInlineScripts();
fs.writeFileSync(file, html, 'utf8');
console.log('Applied pooled 3D meshes, curved prop motion, smoother camera moves and balanced audio.');
// Trigger the matching Pages repair workflow whenever this patch changes.