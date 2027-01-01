const fs = require('node:fs');
const file = 'index.html';
let html = fs.readFileSync(file, 'utf8');
const changes = [
  ["const W=1080,H=1920,V3=a=>new THREE.Vector3(...a),AS=JSON.parse($('assets').textContent);",
   "const W=720,H=1280,V3=a=>new THREE.Vector3(...a),AS=JSON.parse($('assets').textContent);"],
  ["new THREE.WebGLRenderer({antialias:true});gl.setSize(W,H,false);gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;",
   "new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});gl.setSize(W,H,false);gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFShadowMap;"],
  ["sun.shadow.mapSize.set(2048,2048);", "sun.shadow.mapSize.set(1024,1024);"],
  ["const vf=new VideoFrame(cv,{timestamp:t*1e6,duration:1e6/30});",
   "const vf=new VideoFrame(cv,{timestamp:t*1e6,duration:1e6/24});"],
  ["bitrate:10e6,framerate:30", "bitrate:5e6,framerate:24"],
  ["N=Math.round(T*30)", "N=Math.round(T*24)"],
  ["const t=f/30;", "const t=f/24;"],
  ["keyFrame:f%60==0", "keyFrame:f%48==0"],
  ["if(f%15==0)", "if(f%12==0)"]
];
let changed = 0;
for (const [before, after] of changes) {
  if (html.includes(before)) { html = html.replace(before, after); changed++; }
  else if (!html.includes(after)) throw new Error('Expected performance setting not found: ' + before.slice(0, 90));
}
if (changed) fs.writeFileSync(file, html);
console.log(changed ? 'Applied ' + changed + ' render optimisations.' : 'Render optimisations already applied.');
