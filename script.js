/* Smart Irrigation 3D prototype – three.js r128, no build step */
const $ = id => document.getElementById(id);
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe9f6);
scene.fog = new THREE.Fog(0xcfe9f6, 30, 70);
const camera = new THREE.PerspectiveCamera(45, 1, .1, 200);

/* ---------- simple orbit controls ---------- */
const orbit = {theta:.45, phi:1.05, r:20, target:new THREE.Vector3(0,.8,1)};
function placeCamera(){
  const s = Math.sin(orbit.phi);
  camera.position.set(orbit.target.x + orbit.r*s*Math.sin(orbit.theta),
                      orbit.target.y + orbit.r*Math.cos(orbit.phi),
                      orbit.target.z + orbit.r*s*Math.cos(orbit.theta));
  camera.lookAt(orbit.target);
}
let drag = null; const pts = new Map(); let pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId,e);
  drag = {x:e.clientX, y:e.clientY, pan:e.button===2||e.shiftKey}; });
canvas.addEventListener('pointermove', e => {
  pts.set(e.pointerId,e);
  if(pts.size===2){ const [a,b]=[...pts.values()]; const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if(pinch) orbit.r = Math.min(40,Math.max(6,orbit.r*pinch/d)); pinch=d; return; }
  if(!drag) return;
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.x=e.clientX; drag.y=e.clientY;
  if(drag.pan){ const k=orbit.r*.0015;
    orbit.target.x -= Math.cos(orbit.theta)*dx*k; orbit.target.z += Math.sin(orbit.theta)*dx*k;
    orbit.target.y = Math.max(0,orbit.target.y + dy*k); }
  else { orbit.theta -= dx*.006; orbit.phi = Math.min(1.5,Math.max(.2,orbit.phi - dy*.006)); }
});
const up = e => { pts.delete(e.pointerId); pinch=0; if(!pts.size) drag=null; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); orbit.r = Math.min(40,Math.max(6,orbit.r*(1+e.deltaY*.001))); }, {passive:false});

/* ---------- helpers ---------- */
const mat = (c, o={}) => new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:.7}, o));
function box(w,h,d,m,x=0,y=0,z=0,parent=scene){ const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; parent.add(o); return o; }
function cyl(rt,rb,h,m,x=0,y=0,z=0,parent=scene,seg=24){ const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m); o.position.set(x,y,z); o.castShadow=true; parent.add(o); return o; }
function pipe(a,b,r,m){ const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);
  const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,A.distanceTo(B),12),m);
  o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize());
  o.castShadow=true; scene.add(o); return o; }
function label(text, x,y,z, s=2.4){
  const c=document.createElement('canvas'); c.width=256; c.height=64; const g=c.getContext('2d');
  g.fillStyle='rgba(255,255,255,.88)'; g.fillRect(0,0,256,64); g.strokeStyle='#16301f'; g.lineWidth=3; g.strokeRect(1.5,1.5,253,61);
  g.fillStyle='#16301f'; g.font='bold 26px Verdana'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(text,128,33);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c)})); sp.scale.set(s,s/4,1); sp.position.set(x,y,z); scene.add(sp); }
function wire(points, color, r=.045){ const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),40,r,6), new THREE.MeshStandardMaterial({color,roughness:.5})); scene.add(m); return m; }

/* ---------- lights & ground ---------- */
scene.add(new THREE.HemisphereLight(0xffffff,0x8fae7c,.75));
const sun = new THREE.DirectionalLight(0xfff2d6,.9); sun.position.set(8,16,10); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048); Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16}); scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(120,120), mat(0x7fb069,{roughness:1})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);

/* ---------- garden bed ---------- */
const soilMat = mat(0x6b4a2b,{roughness:1});
box(8.6,.6,4.6,mat(0x8a5a33),0,.3,0);               // wooden frame
const soil = box(8.2,.12,4.2,soilMat,0,.58,0);       // soil surface
const SOIL_TOP = .64, DRY = new THREE.Color(0xb98d58), WET = new THREE.Color(0x35200f);
const plants = [];
[[-3.2,-.7],[-1.6,-.9],[0,-.6],[1.6,-.9],[3.2,-.7],[-2.4,.4],[-.8,.5],[2.4,.4]].forEach(([x,z])=>{
  const p=new THREE.Group(); p.position.set(x,SOIL_TOP,z);
  const stem=cyl(.05,.07,.8,mat(0x3d8a2e),0,.4,0,p,8);
  for(let i=0;i<4;i++){ const l=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),mat(0x3fa34d)); l.scale.set(1,.3,.6);
    l.position.set(Math.cos(i*1.57)*.28,.45+i*.1,Math.sin(i*1.57)*.28); l.rotation.y=-i*1.57; l.castShadow=true; p.add(l); }
  const top=new THREE.Mesh(new THREE.SphereGeometry(.2,12,10),mat(0xe94f64)); top.position.y=.95; top.castShadow=true; p.add(top);
  scene.add(p); plants.push(p); });

/* ---------- water tank + pump + pipes ---------- */
const tankBody = cyl(1.1,1.1,2.4,new THREE.MeshStandardMaterial({color:0xbfe6ff,transparent:true,opacity:.3,roughness:.1}),7.6,1.2,-3.2);
const water = cyl(1.02,1.02,2.2,mat(0x2a9df4,{transparent:true,opacity:.85}),7.6,1.1,-3.2);
cyl(1.15,1.15,.08,mat(0x555d66),7.6,2.42,-3.2);
label('Water tank',7.6,3.3,-3.2);
const pumpG = new THREE.Group(); pumpG.position.set(6.4,0,-1.4); scene.add(pumpG);
box(1,.6,.7,mat(0x1d3557),0,.3,0,pumpG); const impeller=cyl(.28,.28,.5,mat(0xe63946),.15,.85,0,pumpG,16); pumpG.rotation.y=0;
const pumpLed = new THREE.Mesh(new THREE.SphereGeometry(.07,10,10),new THREE.MeshBasicMaterial({color:0x552222})); pumpLed.position.set(-.35,.62,.2); pumpG.add(pumpLed);
label('Water pump',6.4,2,-1.4);
const pm = mat(0x222831);
pipe([7.6,.3,-3.2],[6.4,.3,-1.4],.12,pm);
pipe([6.4,.8,-1.4],[6.4,1.6,-1.4],.12,pm);
pipe([6.4,1.6,-1.4],[-3.6,1.6,-1.4],.12,pm);
const nozzles = [];
[-3,-1,1,3].forEach(x=>{ pipe([x,1.6,-1.4],[x,1.35,-1.4],.08,pm); const n=cyl(.02,.12,.18,mat(0xffd166),x,1.25,-1.4); nozzles.push(n); });
[-3.6,3.4].forEach(x=>box(.1,1.6,.1,mat(0x777777),x,.8,-1.4));

/* ---------- electronics table ---------- */
box(9,.25,3,mat(0xb08968),-1,.125,5.2);
/* Arduino Uno */
const ard = new THREE.Group(); ard.position.set(-3,.25,5.2); scene.add(ard);
box(2.7,.1,1.9,mat(0x007c89,{roughness:.4}),0,.05,0,ard);
box(.7,.35,.55,mat(0xb8bcc2,{metalness:.7,roughness:.3}),-1.2,.2,-.4,ard);   // USB
box(.6,.3,.5,mat(0x111111),-1.2,.18,.55,ard);                                // DC jack
box(1.1,.12,.35,mat(0x151515),.3,.16,.1,ard);                                // ATmega
box(.35,.1,.35,mat(0xc0c0c0,{metalness:.8}),-.5,.15,0,ard);                  // crystal
box(2.1,.2,.12,mat(0x111111),.1,.2,-.88,ard); box(2.1,.2,.12,mat(0x111111),.1,.2,.88,ard); // headers
const ledOn = new THREE.Mesh(new THREE.SphereGeometry(.06,8,8),new THREE.MeshBasicMaterial({color:0x33ff66})); ledOn.position.set(.9,.14,.5); ard.add(ledOn);
label('Arduino Uno',-3,1.7,5.2);
/* Relay module */
const rel = new THREE.Group(); rel.position.set(1.8,.25,5.2); scene.add(rel);
box(1.5,.1,1.1,mat(0x1b4fa0),0,.05,0,rel);
box(.7,.55,.55,mat(0x2563eb),-.1,.37,-.1,rel);
box(.15,.2,.9,mat(0x22aa55),.65,.2,0,rel);
const relLed = new THREE.Mesh(new THREE.SphereGeometry(.06,8,8),new THREE.MeshBasicMaterial({color:0x552222})); relLed.position.set(.5,.15,.45); rel.add(relLed);
label('Relay module',1.8,1.5,5.2);
/* Battery pack */
box(1.2,.4,.7,mat(0x333333),4.6,.45,5.2); label('9V supply',4.6,1.3,5.2,2);
/* wires */
const RED=0xd62828,BLK=0x111111,YEL=0xffd60a,GRN=0x06d6a0;
wire([[-2.3,.5,5.9],[-1.4,.9,6.2],[1.2,.7,5.95]],GRN);               // D7 -> relay IN
wire([[-1.5,.5,4.4],[-0.2,1,4.0],[1.1,.6,4.7]],RED);                 // 5V -> relay VCC
wire([[4.6,.5,5.2],[5.5,.3,2.5],[6.7,.3,-.9]],RED);                  // supply -> relay NO / pump
wire([[2.4,.45,5.4],[4.5,.3,2],[6.1,.3,-1.0]],BLK);                  // relay COM -> pump

/* ---------- soil moisture sensor ---------- */
const sensor = new THREE.Group(); scene.add(sensor);
box(.7,1.2,.06,mat(0x111111),0,.9,0,sensor);                          // fork body (black PCB)
[-.2,.2].forEach(x=>box(.16,1.5,.04,mat(0xd4af37,{metalness:.8,roughness:.3}),x,.15,0,sensor));
box(.8,.5,.1,mat(0x1d3557),0,1.75,0,sensor);                          // electronics head
const sLed = new THREE.Mesh(new THREE.SphereGeometry(.05,8,8),new THREE.MeshBasicMaterial({color:0xff3333})); sLed.position.set(.25,1.8,.07); sensor.add(sLed);
label('Soil moisture sensor',2.2,3.7,2.2,3);
const S_IN = {x:.5,z:1.3, y:.9}, S_OUT = {y:3.2};   // inserted / lifted heights
sensor.position.set(S_IN.x, S_OUT.y, S_IN.z);
let sensorY = S_OUT.y, sensorTarget = S_OUT.y, sensorWires = [];
function rebuildSensorWires(){
  sensorWires.forEach(w=>{scene.remove(w); w.geometry.dispose();});
  const sx=sensor.position.x, sy=sensor.position.y+1.75, sz=sensor.position.z;
  sensorWires = [[RED,-.15,-.3],[BLK,0,0],[YEL,.15,.3]].map(([c,o,k])=>
    wire([[sx+o,sy,sz+.05],[sx+o*2,sy+.5,sz+1.5],[-2.1+k,1.1,5.6],[-2.1+k,.5,6.08]],c,.04)); }
rebuildSensorWires();

/* ---------- water particles ---------- */
const N = 800, pPos = new Float32Array(N*3), pVel = new Float32Array(N*3), pLife = new Float32Array(N).fill(0);
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
const drops = new THREE.Points(pGeo,new THREE.PointsMaterial({color:0x4cc3ff,size:.09,transparent:true,opacity:.9})); drops.frustumCulled=false; scene.add(drops);
let pi=0;
function emit(){ const n=nozzles[(Math.random()*4)|0], i=pi++%N;
  pPos.set([n.position.x,1.2,n.position.z],i*3);
  const a=Math.random()*6.28, v=.5+Math.random()*1.4;
  pVel.set([Math.cos(a)*v,-.5-Math.random(),Math.sin(a)*v],i*3); pLife[i]=1; }

/* ---------- system state & Arduino-like logic ---------- */
const S = {moisture:18, inserted:false, pump:false, tank:100, dry:30, wet:60, evap:.8};
function readRaw(){ return Math.round(1023 - S.moisture/100*(1023-300)); }
function logSerial(t){ const el=$('serial'); el.textContent += t+'\n'; el.scrollTop=el.scrollHeight; if(el.textContent.length>6000) el.textContent=el.textContent.slice(-4000); }
let logT = 0;
function controller(){                       // runs once per second like loop()+delay(1000)
  if(!S.inserted){ S.pump=false; logSerial('Waiting: insert the sensor into the soil...'); return; }
  const raw=readRaw(), pct=Math.round(S.moisture);
  if(pct < S.dry) S.pump = true;
  if(pct >= S.wet) S.pump = false;
  logSerial(`A0=${raw}  Moisture=${pct}%  ${pct<S.dry?'DRY':pct>=S.wet?'MOIST':'OK '}  Pump ${S.pump?'ON':'OFF'}`);
}

/* ---------- UI ---------- */
$('btnSensor').onclick = () => { S.inserted=!S.inserted; sensorTarget = S.inserted ? S_IN.y : S_OUT.y;
  $('btnSensor').textContent = S.inserted ? 'Remove sensor from soil' : 'Insert sensor into soil'; if(!S.inserted) S.pump=false; };
$('btnDry').onclick = () => S.moisture = 8;
$('btnWet').onclick = () => S.moisture = 85;
$('btnRefill').onclick = () => S.tank = 100;
[['sDry','dry','vDry'],['sWet','wet','vWet'],['sEvap','evap','vEvap']].forEach(([i,k,v])=>{
  $(i).oninput = e => { S[k]=parseFloat(e.target.value); $(v).textContent=S[k]; if(S.dry>=S.wet-5) { S.dry=S.wet-5; } updateMarks(); }; });
function updateMarks(){ $('tDry').style.left=S.dry+'%'; $('tWet').style.left=S.wet+'%'; }
updateMarks();

/* ---------- main loop ---------- */
const clock = new THREE.Clock(); let t=0;
function resize(){ const r=canvas.parentElement.getBoundingClientRect(); renderer.setSize(r.width,r.height,false); camera.aspect=r.width/r.height; camera.updateProjectionMatrix(); }
addEventListener('resize',resize); resize();

function frame(){
  const dt=Math.min(clock.getDelta(),.1); t+=dt;
  const flowing = S.pump && S.tank>0;
  // physics: water in -> moisture up, evaporation -> down
  if(flowing){ S.moisture=Math.min(100,S.moisture+6*dt); S.tank=Math.max(0,S.tank-1.2*dt); }
  S.moisture=Math.max(0,S.moisture-S.evap*dt);
  // controller tick
  logT+=dt; if(logT>=1){ logT=0; controller(); }
  // sensor animation
  sensorY += (sensorTarget-sensorY)*Math.min(1,dt*3);
  if(Math.abs(sensorY-sensor.position.y)>.002){ sensor.position.y=sensorY; rebuildSensorWires(); }
  sLed.material.color.set(S.inserted?0x33ff66:0xff3333);
  // soil colour + plants
  soilMat.color.copy(DRY).lerp(WET,S.moisture/100);
  const health = .55+.45*Math.min(1,S.moisture/45);
  plants.forEach((p,i)=>{ p.scale.y += (health-p.scale.y)*dt*2; p.rotation.z = (1-health)*.5*Math.sin(i); });
  // pump visuals
  pumpLed.material.color.set(flowing?0x00ff66:0x552222); relLed.material.color.set(S.pump?0x00ff66:0x552222);
  impeller.rotation.y += flowing? dt*18 : 0;
  water.scale.y = Math.max(.001,S.tank/100); water.position.y = .0+ (2.2*water.scale.y)/2;
  // particles
  if(flowing) for(let k=0;k<7;k++) emit();
  for(let i=0;i<N;i++){ if(pLife[i]<=0){ pPos[i*3+1]=-50; continue; }
    pVel[i*3+1]-=6*dt; pPos[i*3]+=pVel[i*3]*dt; pPos[i*3+1]+=pVel[i*3+1]*dt; pPos[i*3+2]+=pVel[i*3+2]*dt;
    if(pPos[i*3+1]<SOIL_TOP) pLife[i]=0; }
  pGeo.attributes.position.needsUpdate=true;
  // HUD
  $('moist').textContent = S.inserted ? Math.round(S.moisture)+'%' : '--%';
  $('bar').style.width = S.moisture+'%';
  const pe=$('pump'); pe.textContent = flowing?'ON': (S.pump?'NO WATER':'OFF'); pe.className = flowing?'on':'off';
  $('tank').textContent = Math.round(S.tank)+'%';
  placeCamera(); renderer.render(scene,camera); requestAnimationFrame(frame);
}
frame();
