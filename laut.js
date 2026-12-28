// Adegan laut 3D. Membaca window.kedalaman (tujuan, 0-7000 m) dari permainan dan
// menulis window.kedalamanKini + window.lajuSelam untuk indikator dan suara.
// Kalau WebGL atau three.js tidak tersedia, latar sederhana di index.html tetap tampil.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

const JARAK = 15.86, DASAR = 60; // tinggi layar = 10 satuan pada z=0; total turun 60 satuan
const yLayar = m => -1.2 - m / 7000 * DASAR; // y dunia di tengah layar
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const tenang = matchMedia("(prefers-reduced-motion:reduce)");
const ringan = matchMedia("(pointer:coarse)").matches;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.id = "laut";
renderer.domElement.setAttribute("aria-hidden", "true");
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 90);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.fog = new THREE.Fog(0, 13, 40);
const matahari = new THREE.DirectionalLight(0xffffff, 3), langit = new THREE.HemisphereLight(0xffffff, 0x06202e, 1);
matahari.castShadow = true;
matahari.shadow.mapSize.setScalar(1024);
Object.assign(matahari.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 34 });
matahari.shadow.normalBias = .03;
matahari.shadow.radius = 4;
scene.add(matahari, matahari.target, langit);

/* ---------- Air, langit, permukaan ---------- */
const GLSL = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float ombak(float x,float t){return .06*sin(x*.9+t*.9)+.035*sin(x*2.3-t*1.25+1.)+.012*sin(x*6.1+t*2.3);}
float gel(vec2 p,float t){float h=0.,a=.5;vec2 d=vec2(.8,.6);
 for(int i=0;i<4;i++){h+=a*(1.-abs(2.*noise(p*d.x+vec2(t*d.y,t*.35)+float(i)*17.)-1.));p=mat2(1.5,1.1,-1.1,1.5)*p;a*=.5;}return h;}
vec3 normalAir(vec2 p,float t,float k){float e=.06,h=gel(p,t);return normalize(vec3((h-gel(p+vec2(e,0.),t))/e*k,1.,(h-gel(p+vec2(0.,e),t))/e*k));}`;
const WARNA = [[0, .035, .47, .56], [.1, .014, .30, .44], [.3, .007, .135, .265], [.6, .004, .045, .105], [1, .001, .011, .027]];
const warnaAir = d => {
  let i = 1;
  while (i < WARNA.length - 1 && d > WARNA[i][0]) i++;
  const a = WARNA[i - 1], b = WARNA[i], k = clamp((d - a[0]) / (b[0] - a[0]), 0, 1);
  return [1, 2, 3].map(n => lerp(a[n], b[n], k));
};
const v3 = a => `vec3(${a.slice(1).map(n => n.toFixed(4)).join()})`;
const uni = { t: { value: 0 }, cy: { value: 0 }, ey: { value: 0 }, asp: { value: 1 } };
function layar(fragmentShader, opsi, urutan) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: uni, depthTest: false, depthWrite: false, ...opsi,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `precision highp float;varying vec2 v;uniform float t,cy,ey,asp;${GLSL}${fragmentShader}` }));
  m.frustumCulled = false;
  m.renderOrder = urutan;
  scene.add(m);
}
layar(`
const vec3 S=vec3(.099,.127,-.987);
vec3 air(float d){vec3 c=${v3(WARNA[0])};
 ${WARNA.slice(1).map((w, i) => `c=mix(c,${v3(w)},clamp((d-${WARNA[i][0].toFixed(3)})/${(w[0] - WARNA[i][0]).toFixed(3)},0.,1.));`).join("\n")}
 return c;}
vec3 atap(vec3 d,float awan){float h=max(d.y,0.),s=max(dot(d,S),0.);
 vec3 c=mix(vec3(.90,.80,.70),vec3(.56,.71,.80),smoothstep(0.,.07,h));c=mix(c,vec3(.13,.31,.50),smoothstep(.04,.30,h));
 c+=vec3(1.,.66,.36)*(pow(s,120.)*.26+pow(s,1200.)*.5);
 if(awan>0.){vec2 p=d.xz/(h+.07)*.55+vec2(t*.006,0.);float a=fbm(p),b=fbm(p+vec2(.10,.16)),m=smoothstep(.44,.74,a);
  vec3 w=mix(vec3(.42,.49,.58),vec3(1.,.93,.85),clamp(.55+(a-b)*4.5,0.,1.));c=mix(c,w,m*.85*smoothstep(0.,.05,h));}
 return c+vec3(1.,.95,.85)*smoothstep(.99965,.9998,s);}
void main(){
 float x=(v.x-.5)*10.*asp,y=cy+(v.y-.5)*10.;
 vec3 c,r=normalize(vec3(x,y-ey,-${JARAK}));
 if(y>ombak(x,t)&&cy>-6.5){
  if(r.y>0.)c=atap(r,1.);
  else{
   float D=ey/max(-r.y,.0004);vec2 p=vec2(x*0.+r.x*D,r.z*D);
   vec3 n=normalAir(p*.55,t*.55,.42/(1.+D*.1));
   vec3 q=reflect(r,n);q.y=abs(q.y);
   float f=.03+.97*pow(1.-max(dot(-r,n),0.),5.);
   c=mix(vec3(.012,.115,.17)+vec3(.0,.10,.11)*max(n.z*1.5,0.),atap(q,0.),clamp(f,0.,1.));
   c+=vec3(1.,.82,.58)*(pow(max(dot(q,S),0.),420.)*2.2+pow(max(dot(q,S),0.),40.)*.16);
   c=mix(c,vec3(.80,.77,.71),smoothstep(70.,900.,D)*.75);
  }
 }else{
  float l=max(-y,0.);c=air(l/${DASAR.toFixed(1)});
  if(ey<0.&&r.y>.002){ // sisi bawah permukaan laut
   float D=-ey/r.y;vec2 p=vec2(r.x*D,r.z*D);vec3 n=normalAir(p*.42,t*.6,.55);
   float k=pow(clamp(.5+n.x*.7+n.z*.6,0.,1.),2.2);
   c+=vec3(.42,.86,.88)*(k*1.15+.12)*exp(-D*.042)*exp(ey*.05);
  }
  vec2 o=vec2(4.5,13.);float a=atan(x-o.x,o.y-(y-cy)-min(-cy,6.)*.2); // berkas cahaya menyebar dari arah matahari
  float ray=smoothstep(.42,.95,noise(vec2(a*15.+t*.035,t*.07)))*.75+smoothstep(.5,.95,noise(vec2(a*41.-t*.06,t*.11+7.)))*.4;
  c+=vec3(.30,.66,.68)*ray*exp(-l*.075)*.42*(.3+.7*v.y);
  c*=.94+.12*fbm(vec2(x*.25,y*.25+t*.025));
 }
 c+=(hash(v*917.+fract(t))-.5)/190.;
 gl_FragColor=vec4(c,1.);}`, {}, -10);
// Lapisan depan: garis air, berkas cahaya di depan objek, dan tepi layar yang menggelap.
layar(`void main(){
 float x=(v.x-.5)*10.*asp,y=cy+(v.y-.5)*10.,w=y-ombak(x,t);
 float bawah=smoothstep(0.,-.015,w),garis=smoothstep(.035,0.,abs(w+.01)),l=max(-w,0.);
 float a=atan(x-4.5,13.-(y-cy)-min(-cy,6.)*.2);
 float ray=smoothstep(.55,.95,noise(vec2(a*11.-t*.03+31.,t*.06)))*exp(-l*.08)*bawah*.17*v.y;
 float men=bawah*exp(-l*2.6)*.5;
 vec2 e=v-.5;float vin=dot(e,e)*.55;
 vec3 c=mix(vec3(.05,.42,.50),vec3(.80,.97,.97),garis*.7);
 float A=max(men,garis*.6);
 vec3 rgb=c*A+vec3(.45,.85,.86)*ray;A=A+vin*(1.-A);
 gl_FragColor=vec4(rgb,A);}`, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, 50);

// Pantulan cahaya permukaan (kaustik) yang menari di batu, karang, ikan, dan kapal selam.
const kaustik = (mat, puncak = "") => {
  mat.onBeforeCompile = s => {
    s.uniforms.wt = uni.t;
    s.vertexShader = "uniform float wt;varying vec3 wq;\n" + s.vertexShader
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n" + puncak)
      .replace("#include <project_vertex>", `#include <project_vertex>
vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
wq=(modelMatrix*wp).xyz;`);
    s.fragmentShader = `uniform float wt;varying vec3 wq;
float kst(vec2 p){float c=0.;for(int i=0;i<2;i++){vec2 q=p*(1.+float(i)*.7)+float(i)*3.7;q+=.45*sin(q.yx*1.7+wt*.8);q+=.3*sin(q.yx*2.9-wt*1.1);c+=pow(1.-abs(sin(q.x+q.y)*cos(q.x-q.y)),5.);}return c;}
` + s.fragmentShader.replace("#include <opaque_fragment>", `if(wq.y<0.&&wq.y>-24.)outgoingLight+=diffuseColor.rgb*vec3(.65,1.,.98)*kst(wq.xz*.9+wq.y*.55)*exp(wq.y*.17)*(.35+.65*clamp(inverseTransformDirection(normal,viewMatrix).y,0.,1.))*.85;
#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => "k" + puncak;
  return mat;
};

/* ---------- Derau dan tekstur ---------- */
const acakTetap = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const rnd = acakTetap(4242), kisi = [...Array(4096)].map(rnd), halus = x => x * x * (3 - 2 * x);
function derau(x, y, ulang = 64) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = halus(x - xi), fy = halus(y - yi);
  const g = (a, b) => kisi[(((b % ulang) + ulang) % ulang) * 64 + ((a % ulang) + ulang) % ulang];
  return (g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx) * (1 - fy) + (g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx) * fy;
}
// Mesin Rust (rust/src/lib.rs). Kalau WebAssembly diblokir, versi JavaScript di bawah ini yang dipakai.
const mesin = await fetch("mesin.wasm").then(async f => { if (!f.ok) throw Error(f.status); return (await WebAssembly.instantiate(await f.arrayBuffer())).instance.exports; }).catch(e => (console.warn("Mesin Rust tidak dimuat, memakai JavaScript:", e), null));
if (mesin) new Float64Array(mesin.memory.buffer, mesin.kisi(), 4096).set(kisi);
const lapis = mesin ? (x, y, n = 5, u = 64) => mesin.lapis(x, y, n, u) : (x, y, n = 5, u = 64) => { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * derau(x, y, u); x *= 2; y *= 2; u = Math.min(64, u * 2); a *= .5; } return s; };
function kanvas(w, h, fn, srgb) {
  const k = document.createElement("canvas"); k.width = w; k.height = h;
  fn(k.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(k);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const tekstur = (n, warna, srgb) => kanvas(n, n, g => {
  const d = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.data.set([...warna(x / n, y / n), 255], (y * n + x) * 4);
  g.putImageData(d, 0, 0);
}, srgb);
const tinggiBatu = (u, v) => lapis(u * 8, v * 8, 5, 8) * .6 + (1 - Math.abs(2 * lapis(u * 4 + 9, v * 4, 5, 4) - .95)) * .4;
const batuWarna = tekstur(256, (u, v) => { const h = tinggiBatu(u, v) * 1.25, b = lapis(u * 4 + 3, v * 4, 3, 4); return [128 * h + 28 + b * 26, 128 * h + 26 + b * 14, 118 * h + 24]; }, true);
const batuBump = tekstur(256, (u, v) => { const h = tinggiBatu(u, v) * 255; return [h, h, h]; });
const matBatu = kaustik(new THREE.MeshStandardMaterial({ map: batuWarna, bumpMap: batuBump, bumpScale: 7, roughness: .96, vertexColors: true, envMapIntensity: .1, side: THREE.DoubleSide }));
matBatu.shadowSide = THREE.FrontSide;

const pasang = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, induk) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); induk.add(m); return m; };
// Gabungkan semua mesh diam per material supaya kartu grafis HP cukup menggambar beberapa kali.
function gabung(g) {
  g.updateMatrixWorld(true);
  const balik = g.matrixWorld.clone().invert(), per = new Map(), buang = [];
  g.traverse(o => {
    if (!o.isMesh || o.userData.lepas) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(k)) geo.deleteAttribute(k);
    geo.applyMatrix4(balik.clone().multiply(o.matrixWorld));
    if (!per.has(o.material)) per.set(o.material, []);
    per.get(o.material).push(geo); buang.push(o);
  });
  buang.forEach(o => o.removeFromParent());
  for (const [mat, geo] of per) { const m = new THREE.Mesh(mergeGeometries(geo), mat); m.castShadow = !mat.transparent; m.receiveShadow = !mat.transparent; if (mat.transparent) m.renderOrder = 6; g.add(m); }
}
// Badan halus dari penampang: [x, y, setengah lebar, setengah tinggi]; e = kekotakan.
function loft(st, e = 2.6, nu = 48, nv = 36) {
  const k = [0, 1, 2, 3].map(i => st.map(s => s[i])), pos = [], uv = [], idx = [];
  const catmull = (a, t) => { const p = t * (a.length - 1), i = Math.min(a.length - 2, Math.floor(p)), f = p - i, [w, x, y, z] = [a[Math.max(0, i - 1)], a[i], a[i + 1], a[Math.min(a.length - 1, i + 2)]]; return .5 * (2 * x + (y - w) * f + (2 * w - 5 * x + 4 * y - z) * f * f + (3 * x - w - 3 * y + z) * f ** 3); };
  const pangkat = (c, p) => Math.sign(c) * Math.abs(c) ** p;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, a = j / nv * Math.PI * 2, [x, y, w, h] = k.map(q => catmull(q, u));
    pos.push(x, y + pangkat(Math.sin(a), 2 / e) * Math.max(.002, h), pangkat(Math.cos(a), 2 / e) * Math.max(.002, w)); uv.push(u, j / nv);
    if (i < nu && j < nv) { const q = i * (nv + 1) + j, b = q + nv + 1; idx.push(q, b, q + 1, b, b + 1, q + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const pipa = (titik, r, n = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map(p => new THREE.Vector3(...p))), n, r, 8);

/* ---------- Tebing palung ---------- */
function tebing(sisi) {
  const L = 34, T = 72, geo = new THREE.PlaneGeometry(L, T, ringan ? 60 : 84, ringan ? 190 : 250), p = geo.attributes.position, uv = geo.attributes.uv, c = [];
  for (let i = 0; i < p.count; i++) {
    const z = p.getX(i) - L / 2 + 5, y = p.getY(i) - T / 2 - 3.4, s = sisi * 37;
    const besar = lapis(z * .11 + s + 50, y * .11 + 50, 3), retak = Math.abs(lapis(z * .33 + s + 90, y * .2 + 40, 5) - .47), ceruk = lapis(z * .7 + s + 20, y * 1.1 + 70, 4);
    const teras = Math.max(0, Math.sin(y * 1.05 + lapis(z * .16 + s + 30, y * .1 + 60, 3) * 9)) ** 3 * 1.5; // undakan tempat karang tumbuh
    const mundur = Math.max(0, y + 10) ** 1.5 * .3;
    p.setXYZ(i, sisi * (mundur + 3.7 - besar * 6.2 + retak * 5 - ceruk * 1.1 - teras), y, z);
    uv.setXY(i, z * .24, y * .24);
    const alga = clamp(1 + y / 24, 0, 1) * lapis(z * .5 + 11, y * .5 + 80, 3), g = .42 + ceruk * .85 - retak * .5 + teras * .12;
    c.push(g * (1 + alga * .55), g * (1 + alga * .3), g * (1 - alga * .2));
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  if (sisi > 0) { const ix = geo.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, matBatu);
  m.receiveShadow = true;
  scene.add(m);
  return m;
}
const karang = []; // disembunyikan saat sudah jauh di atas kapal selam
const kiri = tebing(-1), kanan = tebing(1);

/* ---------- Dasar laut ---------- */
const dasar = new THREE.Group(), tinggiDasar = (x, z) => -63.9 + lapis(x * .22 + 60, z * .22 + 60, 5) * 2.2 + Math.max(0, -z - 5) * .13;
scene.add(dasar);
{
  const geo = new THREE.PlaneGeometry(70, 44, 140, 90), p = geo.attributes.position, uv = geo.attributes.uv, c = [];
  geo.rotateX(-Math.PI / 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) - 8, g = .5 + lapis(x + 60, z + 60, 3) * .5;
    p.setXYZ(i, x, tinggiDasar(x, z), z); uv.setXY(i, x * .2, z * .2); c.push(g, g * .96, g * .88);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, matBatu); m.receiveShadow = true; dasar.add(m);
}
const bola = (r, d) => { // ikosahedron dengan titik menyatu supaya permukaannya halus
  const g = new THREE.IcosahedronGeometry(r, d); g.deleteAttribute("normal"); g.deleteAttribute("uv");
  const m = mergeVertices(g, 1e-4), p = m.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) uv.push((p.getX(i) + p.getY(i) * .4) / r * .5, (p.getZ(i) + p.getY(i) * .5) / r * .5);
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return m;
};
const bentukBatu = (benih, d) => {
  const g = bola(1, d), p = g.attributes.position, c = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const h = .62 + lapis(v.x * 1.3 + benih + 20, v.y * 1.3 + v.z * 1.1 + 30, 4) * .8, k = .4 + lapis(v.x * 3 + 20, v.z * 3 + v.y * 2 + 30, 3) * .6;
    p.setXYZ(i, v.x * h, v.y * h * .75, v.z * h); c.push(k, k * .97, k * .9);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  return g;
};
const orang = new THREE.Object3D();
function sebar(geo, mat, daftar, induk) { // daftar: {p, s, arah?, w?}
  const m = new THREE.InstancedMesh(geo, mat, daftar.length), atas = new THREE.Vector3(0, 1, 0), putar = new THREE.Quaternion();
  daftar.forEach((d, i) => {
    orang.position.copy(d.p); orang.scale.setScalar(d.s);
    orang.quaternion.setFromUnitVectors(atas, d.arah || atas).multiply(putar.setFromAxisAngle(atas, rnd() * 6.28)); orang.updateMatrix();
    m.setMatrixAt(i, orang.matrix); if (d.w) m.setColorAt(i, d.w);
  });
  m.frustumCulled = false; m.receiveShadow = true; induk.add(m);
  return m;
}
{
  const batu = [...Array(46)].map((_, i) => { const x = (rnd() - .5) * 26, z = 2 - rnd() * 20, s = .15 + rnd() ** 3 * 1.5; return { p: new THREE.Vector3(x, tinggiDasar(x, z) + s * .1, z), s }; });
  sebar(bentukBatu(3, ringan ? 5 : 9), matBatu, batu.filter((_, i) => i % 2), dasar); sebar(bentukBatu(17, ringan ? 5 : 9), matBatu, batu.filter((_, i) => i % 2 === 0), dasar);
}
// Cerobong hidrotermal di dasar palung
const asap = [];
{
  const cer = b => { const g = new THREE.CylinderGeometry(.16, .5, 2.4, 18, 26, true), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), h = .55 + lapis(Math.cos(a) * 1.4 + b, y * 2.2 + Math.sin(a) * 1.4 + 9, 4) * 1.1; p.setX(i, p.getX(i) * h + Math.sin(y * 1.7 + b) * .1); p.setZ(i, p.getZ(i) * h); const k = .3 + h * .25 + (y > .9 ? .25 : 0); c.push(k, k * .85, k * .7); } g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  for (const [x, z, s] of [[-2.1, -5, 1], [-1.2, -6.2, 1.5], [-3.2, -7, 1.15], [2.6, -7.5, 1.35], [3.5, -6, .8]]) {
    const y = tinggiDasar(x, z), m = pasang(cer(x + 20), matBatu, x, y + 1.0 * s, z, 0, 0, 0, dasar); m.scale.setScalar(s);
    asap.push([x, y + 2.15 * s, z]);
  }
}

/* ---------- Terumbu karang ---------- */
const matKarang = kaustik(new THREE.MeshStandardMaterial({ roughness: .88, bumpMap: batuBump, bumpScale: 3, envMapIntensity: .15, side: THREE.DoubleSide }));
{
  const bercabang = benih => {
    const r = acakTetap(benih), geo = [], atas = new THREE.Vector3(0, 1, 0);
    (function tumbuh(a, arah, l, t, n) {
      const b = a.clone().addScaledVector(arah, l), g = new THREE.CylinderGeometry(t * (n ? .74 : .5), t, l * 1.06, ringan ? 4 : 6, 1, n > 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(atas, arah)); g.translate(...a.clone().add(b).multiplyScalar(.5)); geo.push(g);
      if (n) for (let i = 0, k = n > 2 ? 4 : 2 + (r() > .6); i < k; i++) tumbuh(b, arah.clone().add(new THREE.Vector3(r() - .5, r() * .45, r() - .5).multiplyScalar(1.5)).normalize(), l * (.68 + r() * .25), t * .74, n - 1);
    })(new THREE.Vector3(0, -.1, 0), atas.clone(), .3, .085, 4);
    return mergeGeometries(geo);
  };
  const otak = bola(.5, ringan ? 6 : 14), p = otak.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = 1 - Math.abs(Math.sin(lapis(v.x * 3 + 20, v.y * 3 + v.z * 2.4 + 20, 3) * 26)) * .09; p.setXYZ(i, v.x * h, v.y * h * .72, v.z * h); }
  otak.computeVertexNormals();
  const meja = new THREE.CylinderGeometry(.75, .1, .22, 40, 5), q = meja.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), a = Math.atan2(z, x), k = .72 + lapis(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9, 3) * .6; q.setXYZ(i, x * k, q.getY(i) + .3 + lapis(x * 9 + 20, z * 9 + 20, 2) * .07, z * k); }
  meja.computeVertexNormals();
  const tabung = mergeGeometries([...Array(6)].map((_, i) => { const h = .4 + kisi[i] * .6, a = i * 1.05, g = new THREE.LatheGeometry([[.05, 0], [.1, h * .3], [.12, h * .8], [.13, h], [.09, h], [.07, h * .5]].map(d => new THREE.Vector2(...d)), 14); g.rotateX(Math.sin(a) * .3); g.rotateZ(Math.cos(a) * .3); g.translate(Math.cos(a) * .14, 0, Math.sin(a) * .14); return g; }));
  const kipasTex = kanvas(256, 256, g => { // kipas laut: jaringan ranting halus
    const r = acakTetap(77); g.strokeStyle = "#fff"; g.lineCap = "round";
    (function ranting(x, y, a, l, n) { if (!n) return; const X = x + Math.cos(a) * l, Y = y - Math.sin(a) * l; g.lineWidth = n * .95 + .6; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); for (const s of [-1, 1]) ranting(X, Y, a + s * (.18 + r() * .33), l * (.8 + r() * .16), n - 1); })(128, 254, Math.PI / 2, 44, 9);
  });
  const matKipas = kaustik(new THREE.MeshStandardMaterial({ map: kipasTex, alphaMap: kipasTex, alphaTest: .35, side: THREE.DoubleSide, roughness: .9, envMapIntensity: .1 }), "transformed.z+=sin(wt*.9+instanceMatrix[3].x*3.+position.y)*.09*(position.y+.1);");
  const kipas = new THREE.PlaneGeometry(1.3, 1.3, 4, 6).translate(0, .62, 0);
  const palet = [0xd98a4e, 0xc9708a, 0x9a7fc0, 0xd8b45e, 0x7fae92, 0xc9b79a, 0xb5533f].map(c => new THREE.Color(c));
  for (const dinding of [kiri, kanan]) {
    const pos = dinding.geometry.attributes.position, nor = dinding.geometry.attributes.normal, tempat = [[], [], [], [], []];
    const jatah = ringan ? 90 : 190; let ada = 0;
    for (let coba = 0; ada < jatah && coba < 9000; coba++) {
      const i = Math.floor(rnd() * pos.count), y = pos.getY(i), z = pos.getZ(i), ny = nor.getY(i);
      if (y < -23 || y > -4.5 || z > 2.5 || z < -15 || ny < .28 || rnd() > 1.2 + y / 21) continue;
      const jenis = Math.floor(rnd() * 5), arah = new THREE.Vector3(nor.getX(i) * .5, 1, nor.getZ(i) * .5).normalize();
      tempat[jenis].push({ p: new THREE.Vector3(pos.getX(i), y - .06, z), s: (.4 + rnd() * .75) * (jenis === 1 ? .8 : 1), arah, w: palet[Math.floor(rnd() * 7)].clone().multiplyScalar(.6 + rnd() * .5) }); ada++;
    }
    [bercabang(5), otak, meja, tabung, kipas].forEach((g, j) => karang.push(sebar(g, j === 4 ? matKipas : matKarang, tempat[j], dinding)));
  }
}

/* ---------- Partikel ---------- */
const bulat = kanvas(32, 32, g => { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "#fff"); r.addColorStop(.35, "#fffa"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); });
const salju = [[ringan ? 320 : 520, .055, .5, -10, 5], [26, .3, .09, 5, 9]].map(([n, size, opacity, z0, z1]) => {
  const m = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: bulat, size, transparent: true, opacity, depthWrite: false, color: 0xbfe6ea, fog: false }));
  m.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); m.frustumCulled = false; scene.add(m);
  return { m, dasar: opacity, asal: [...Array(n)].map(() => [rnd() * 24 - 12, rnd() * 14, lerp(z0, z1, rnd()), rnd() * 6]) };
});
const kepul = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: bulat, size: 1.1, transparent: true, opacity: .16, depthWrite: false, color: 0x59636a }));
kepul.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(asap.length * 22 * 3), 3)); kepul.frustumCulled = false; scene.add(kepul);
const NG = ringan ? 60 : 90;
const gelembung = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0xdffaff, transparent: true, opacity: .34, roughness: 0, envMapIntensity: 2.4, depthWrite: false }), NG);
gelembung.frustumCulled = false; gelembung.renderOrder = 7; scene.add(gelembung);
const dataG = [...Array(NG)].map(() => ({ u: 9, r: 0, p: new THREE.Vector3(), f: rnd() * 6 }));

/* ---------- Kapal selam riset ---------- */
const selam = new THREE.Group(), badan = new THREE.Group();
selam.add(badan); scene.add(selam);
const kusam = tekstur(128, (u, v) => { const h = 120 + lapis(u * 6, v * 6, 5, 6) * 130; return [h, h, h]; });
const panelTex = kanvas(1024, 512, (g, w, h) => {
  g.fillStyle = "#eef1f1"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#59666c"; g.lineWidth = 2.5;
  for (const x of [.2, .42, .64, .84]) { g.beginPath(); g.moveTo(x * w, 0); g.lineTo(x * w, h); g.stroke(); }
  for (const y of [.06, .44, .56, .94]) { g.beginPath(); g.moveTo(0, y * h); g.lineTo(w, y * h); g.stroke(); }
  g.fillStyle = "#7d8a90"; for (const x of [.2, .42, .64, .84]) for (let y = 0; y < h; y += 22) { g.fillRect(x * w - 9, y, 3, 3); g.fillRect(x * w + 6, y, 3, 3); }
  g.lineWidth = 2; for (const [x, y] of [[.27, .47], [.5, .47], [.27, .97], [.5, .97], [.27, -.03], [.5, -.03]]) g.strokeRect(x * w, y * h, .1 * w, .06 * h);
  for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, l = 30 + rnd() * 120, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, "#5a605522"); q.addColorStop(1, "#5a605500"); g.fillStyle = q; g.fillRect(x, y, 2 + rnd() * 7, l); }
}, true);
const dasarCat = { roughnessMap: kusam, roughness: .62, clearcoat: .55, clearcoatRoughness: .3, envMapIntensity: .8 };
const putih = kaustik(new THREE.MeshPhysicalMaterial({ map: panelTex, ...dasarCat }));
const kuning = kaustik(new THREE.MeshPhysicalMaterial({ color: 0xf0a515, ...dasarCat }));
const gelap = new THREE.MeshStandardMaterial({ color: 0x14191d, roughness: .65, envMapIntensity: .6 });
const baja = new THREE.MeshStandardMaterial({ color: 0xaab4b9, metalness: 1, roughness: .32, roughnessMap: kusam });
const akrilik = new THREE.MeshPhysicalMaterial({ color: 0xbfeaf0, transparent: true, opacity: .16, roughness: .02, envMapIntensity: 2.6, depthWrite: false });
const led = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe6f6ff, emissiveIntensity: 4 });
const monitor = new THREE.MeshStandardMaterial({ color: 0x03161c, emissive: 0x38c6dd, emissiveIntensity: 1.3 });
const suar = new THREE.MeshStandardMaterial({ color: 0x400808, emissive: 0xff2a1a, emissiveIntensity: 0 });
const baling = [];
{
  const P = (g, m, ...a) => pasang(g, m, ...[...a, 0, 0, 0, 0, 0, 0].slice(0, 6), badan), PI = Math.PI;
  // Haluan menghadap -x.
  P(loft([[-.36, .04, .47, .5], [-.1, .05, .58, .6], [.5, .07, .62, .61], [1.05, .1, .52, .49], [1.5, .14, .33, .3], [1.78, .17, .14, .13], [1.84, .17, .01, .01]], 2.7), putih);
  P(loft([[-.42, .62, .02, .02], [-.34, .64, .26, .1], [.1, .7, .36, .15], [.8, .68, .34, .15], [1.4, .52, .2, .1], [1.62, .42, .02, .02]], 3), kuning);
  // Kokpit akrilik dan isinya
  P(new THREE.SphereGeometry(.66, 48, 32), akrilik, -.66, .06).userData.lepas = true;
  P(new THREE.TorusGeometry(.52, .055, 14, 56), baja, -.3, .06, 0, 0, PI / 2);
  P(new THREE.TorusGeometry(.565, .03, 10, 56), gelap, -.36, .06, 0, 0, PI / 2);
  for (let i = 0; i < 20; i++) P(new THREE.CylinderGeometry(.016, .016, .03, 6), gelap, -.365, .06 + Math.sin(i * PI / 10) * .52, Math.cos(i * PI / 10) * .52, 0, 0, PI / 2);
  P(new THREE.CylinderGeometry(.42, .34, .05, 32), gelap, -.62, -.33);
  const kursi = new THREE.MeshStandardMaterial({ color: 0x23292e, roughness: .9 }), baju = new THREE.MeshStandardMaterial({ color: 0x1f4e6b, roughness: .85 }), kulit = new THREE.MeshStandardMaterial({ color: 0x9a6647, roughness: .65 });
  for (const z of [-.2, .2]) {
    P(loft([[-.62, -.16, .13, .04], [-.42, -.15, .14, .05], [-.36, -.13, .1, .03]], 3, 10, 14), kursi, 0, 0, z); P(new THREE.BoxGeometry(.06, .44, .24), kursi, -.38, .05, z, 0, 0, -.14);
    P(new THREE.CapsuleGeometry(.1, .17, 6, 14), baju, -.49, .03, z, 0, 0, -.1); P(new THREE.SphereGeometry(.083, 20, 16), kulit, -.52, .27, z); P(new THREE.SphereGeometry(.09, 20, 14, 0, 7, 0, 1.55), gelap, -.51, .28, z, 0, 0, -.35);
    P(new THREE.TorusGeometry(.094, .011, 6, 20, PI), baja, -.515, .28, z, 0, PI / 2); P(pipa([[-.49, .1, z + .1], [-.6, 0, z + .12], [-.76, .02, z + .05]], .03, 10), baju);
    P(new THREE.CapsuleGeometry(.05, .2, 4, 10), kursi, -.62, -.13, z, 0, 0, PI / 2); P(new THREE.BoxGeometry(.02, .15, .24), monitor, -.93, .02, z, 0, 0, .35);
  }
  P(new THREE.BoxGeometry(.12, .14, .62), gelap, -.9, -.13, 0, 0, 0, .3);
  // Ponton samping, penyangga, dan kaki
  for (const z of [-.76, .76]) {
    P(loft([[-1.16, -.5, .01, .01], [-1.08, -.5, .1, .1], [-.75, -.5, .17, .17], [.6, -.5, .19, .19], [1.3, -.48, .13, .14], [1.6, -.46, .01, .02]], 2.5, 36, 24), putih, 0, 0, z);
    P(loft([[-.7, -.335, .01, .01], [-.6, -.325, .12, .025], [.9, -.32, .12, .03], [1.05, -.33, .01, .01]], 4, 20, 16), kuning, 0, 0, z);
    for (const x of [-.12, .75]) P(new THREE.BoxGeometry(.2, .1, .42), gelap, x, -.33, z * .72, z > 0 ? .5 : -.5);
    P(pipa([[-.8, -.68, z], [-.75, -.82, z], [0, -.84, z], [.9, -.84, z], [1.0, -.68, z]], .028, 40), baja);
    P(pipa([[-.12, .5, z * .74], [0, .62, z * .74], [.7, .62, z * .74], [.85, .48, z * .72]], .016, 30), baja);
    // Pendorong belakang dan vertikal
    for (const [x, y, rz, r] of [[1.36, .06, 0, .21], [.98, .3, PI / 2, .16]]) {
      const g = new THREE.Group(); g.position.set(x, y, z * (rz ? 1.0 : .82)); g.rotation.z = rz; badan.add(g);
      pasang(new THREE.LatheGeometry([[r, -.13], [r * 1.14, -.1], [r * 1.16, .04], [r * 1.04, .14], [r * .99, .12], [r * 1.0, -.1], [r, -.13]].map(d => new THREE.Vector2(...d)), 36), kuning, 0, 0, 0, 0, 0, PI / 2, g);
      pasang(loft([[-.17, 0, .01, .01], [-.12, 0, .05, .05], [.08, 0, .055, .055], [.16, 0, .01, .01]], 2, 14, 14), gelap, 0, 0, 0, 0, 0, 0, g);
      for (const a of [0, 2.094, 4.189]) pasang(new THREE.BoxGeometry(.03, r, .012), gelap, .07, Math.cos(a) * r * .5, Math.sin(a) * r * .5, a, 0, 0, g);
      const b = new THREE.Group(); b.position.x = -.05; g.add(b); baling.push(b);
      for (let i = 0; i < 4; i++) { const d = pasang(new THREE.SphereGeometry(r * .46, 10, 6), baja, 0, Math.cos(i * PI / 2) * r * .5, Math.sin(i * PI / 2) * r * .5, i * PI / 2, .6, 0, b); d.scale.set(.08, 1, .42); }
      const bilah = mergeGeometries(b.children.map(d => { d.updateMatrix(); return d.geometry.clone().applyMatrix4(d.matrix); })); b.clear();
      const satu = new THREE.Mesh(bilah, baja); satu.userData.lepas = true; b.add(satu);
      P(new THREE.CylinderGeometry(.03, .03, .3, 8), gelap, x, rz ? .1 : y, z * (rz ? .8 : .66), PI / 2);
    }
    // Lengan robot
    P(pipa([[-.95, -.62, z * .72], [-1.2, -.74, z * .66], [-1.42, -.6, z * .58]], .034, 18), baja); P(new THREE.SphereGeometry(.055, 14, 10), gelap, -1.2, -.735, z * .66);
    P(pipa([[-1.42, -.6, z * .58], [-1.56, -.66, z * .5], [-1.7, -.74, z * .46]], .026, 12), baja); P(new THREE.SphereGeometry(.045, 14, 10), gelap, -1.42, -.6, z * .58);
    for (const s of [-1, 1]) P(pipa([[-1.7, -.74, z * .46], [-1.78, -.75 + s * .05, z * .46], [-1.87, -.77 + s * .012, z * .46]], .013, 8), kuning);
    P(new THREE.SphereGeometry(.075, 18, 12), gelap, -1.1, -.36, z); P(new THREE.SphereGeometry(.06, 18, 12, 0, 7, 0, 1.3), led, -1.13, -.36, z, 0, 0, PI / 2);
    P(new THREE.BoxGeometry(.42, .02, .4), kuning, 1.5, .3, z * .42, z > 0 ? -.25 : .25);
  }
  P(new THREE.BoxGeometry(.34, .16, .62), gelap, -1.08, -.72); // keranjang sampel
  // Batang lampu di atas kokpit
  P(pipa([[-.42, .7, -.46], [-.62, .84, -.4], [-.68, .87, 0], [-.62, .84, .4], [-.42, .7, .46]], .024, 40), baja);
  for (const z of [-.36, -.13, .13, .36]) { P(new THREE.CylinderGeometry(.068, .055, .12, 20), gelap, -.72, .87, z, 0, 0, PI / 2); P(new THREE.CylinderGeometry(.056, .056, .012, 20), led, -.785, .87, z, 0, 0, PI / 2); }
  // Menara, palka, sirip, antena
  P(loft([[.28, .92, .01, .15], [.36, .93, .1, .17], [.62, .94, .12, .18], [.96, .9, .07, .15], [1.08, .88, .01, .12]], 2.4, 24, 20), putih);
  P(new THREE.CylinderGeometry(.13, .15, .07, 28), baja, .06, .87); P(new THREE.TorusGeometry(.1, .014, 8, 24), gelap, .06, .92, 0, PI / 2);
  P(new THREE.CylinderGeometry(.009, .012, .55, 8), gelap, .78, 1.3); P(new THREE.SphereGeometry(.03, 12, 8), suar, .78, 1.58); P(new THREE.CylinderGeometry(.03, .03, .16, 12), baja, .52, 1.18);
  P(loft([[1.3, .55, .01, .1], [1.45, .62, .03, .2], [1.75, .72, .025, .2], [1.85, .76, .005, .15]], 2, 16, 14), kuning);
  const nama = new THREE.MeshStandardMaterial({ transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, map: kanvas(512, 128, g => { g.font = "700 76px 'Plus Jakarta Sans',Arial,sans-serif"; g.fillStyle = "#12303f"; g.fillText("PALUNG", 4, 84); g.fillStyle = "#c8232c"; g.fillRect(380, 28, 100, 30); g.fillStyle = "#fff"; g.fillRect(380, 58, 100, 30); g.strokeStyle = "#8a979d"; g.lineWidth = 2; g.strokeRect(380, 28, 100, 60); }, true) });
  for (const s of [1, -1]) P(new THREE.PlaneGeometry(.8, .2), nama, .3, .16, s * .629, 0, s > 0 ? 0 : PI);
}
gabung(badan);
const sorot = new THREE.SpotLight(0xe8f6ff, 0, 38, .52, .75, 1.15);
sorot.position.set(-1.2, .5, 0); sorot.target.position.set(-9, -2.2, -4.2);
const pijar = new THREE.PointLight(0x9fdcf2, 0, 8, 1.4); pijar.position.set(-.2, 2.1, 2.8);
const kabin = new THREE.PointLight(0x7fe3f2, 1.2, 1.6, 1.5); kabin.position.set(-.85, .25, 0);
selam.add(sorot, sorot.target, pijar, kabin);
const matSinar = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, t: uni.t }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: "varying float a;varying vec3 n,e,w;void main(){a=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}",
  fragmentShader: `precision highp float;varying float a;varying vec3 n,e,w;uniform float k,t;${GLSL}void main(){float f=abs(dot(normalize(n),normalize(e)));float d=.65+.7*noise(w.xy*1.3+vec2(t*.12,-t*.08));gl_FragColor=vec4(vec3(.72,.92,1.)*k*d*pow(a,2.6)*pow(f,2.)*smoothstep(1.,.96,a),1.);}` });
for (const [y, z, r] of [[.87, 0, 1.55], [-.36, .76, 1.1], [-.36, -.76, 1.1]]) { const m = pasang(new THREE.ConeGeometry(r, 7.5, 40, 1, true).translate(0, -3.75, 0), matSinar, y > 0 ? -.76 : -1.12, y, z, 0, 0, -Math.PI / 2 + .2, selam); m.renderOrder = 8; }
const matHalo = new THREE.SpriteMaterial({ map: bulat, color: 0xcfeeff, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
for (const [x, y, z, s] of [[-.82, .87, .25, .8], [-.82, .87, -.25, .8], [-1.2, -.36, .76, .6], [-1.2, -.36, -.76, .6]]) { const h = new THREE.Sprite(matHalo); h.position.set(x, y, z); h.scale.setScalar(s); h.renderOrder = 9; selam.add(h); }

/* ---------- Kapal pinisi pengantar ---------- */
const kapal = new THREE.Group();
scene.add(kapal);
{
  const papan = kanvas(512, 256, (g, w, h) => {
    const d = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = 1 - y / h, s = (v * 15) % 1, b = Math.floor(v * 15), k = (.55 + lapis(u * 6, v * 90, 4, 6) * .8) * (s < .09 ? .3 : 1) * (.82 + .34 * kisi[b]) * (Math.abs(((u * 6 + kisi[b + 20]) % 1) - .5) < .006 ? .4 : 1), noda = .8 + lapis(u * 8, v * 3 + 7, 4, 8) * .4;
      d.data.set([...(v < .36 ? [112, 34, 28] : v < .40 ? [225, 220, 205] : v > .9 ? [222, 216, 200] : [92, 56, 34]).map(c => c * k * noda), 255], (y * w + x) * 4);
    }
    g.putImageData(d, 0, 0);
  }, true);
  const lambung = new THREE.MeshStandardMaterial({ map: papan, bumpMap: papan, bumpScale: 1.5, roughness: .55, side: THREE.DoubleSide, envMapIntensity: .55, fog: false });
  const kayu = new THREE.MeshStandardMaterial({ color: 0x7d5231, roughness: .6, roughnessMap: kusam, envMapIntensity: .5, fog: false }), krem = new THREE.MeshStandardMaterial({ color: 0xd9d2c2, roughness: .65, envMapIntensity: .6, fog: false }), jendela = new THREE.MeshStandardMaterial({ color: 0x0d1c24, roughness: .1, emissive: 0xffb765, emissiveIntensity: .25, fog: false }), tali = new THREE.MeshStandardMaterial({ color: 0x2d2822, roughness: 1, fog: false });
  const P = (g, m, ...a) => pasang(g, m, ...[...a, 0, 0, 0, 0, 0, 0].slice(0, 6), kapal);
  const nu = 70, nv = 20, pos = [], uv = [], idx = [];
  const titik = (u, v) => { // u: buritan ke haluan, v: geladak - lunas - geladak
    const s = Math.abs(v * 2 - 1), l = Math.pow(Math.sin(Math.PI * Math.min(1, .13 + u * .87)), .6) * .8;
    const atas = .66 + 1.5 * Math.abs(u - .42) ** 2.1 * (u > .42 ? 2.2 : 1.5), bawah = -.62 + .95 * (Math.abs(u - .45) * 1.9) ** 5;
    return [(u - .5) * 7 + (u > .5 ? (u - .5) * s * 1.2 : 0), bawah + (atas - bawah) * s ** 1.25, Math.sign(v - .5) * l * s ** .48];
  };
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { pos.push(...titik(i / nu, j / nv)); uv.push(i / nu * 2, Math.abs(j / nv * 2 - 1)); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); P(g, lambung);
  const st = new THREE.Shape(); [...Array(nv + 1)].forEach((_, j) => { const [, y, z] = titik(0, j / nv); j ? st.lineTo(z, y) : st.moveTo(z, y); }); P(new THREE.ShapeGeometry(st), lambung, -3.5, 0, 0, 0, -Math.PI / 2);
  for (const v of [0, 1]) { const t = [...Array(18)].map((_, i) => titik(i / 17, v)); P(pipa(t, .05, 60), kayu); P(pipa(t.slice(0, 14).map(([x, y, z]) => [x, y + .26, z * .97]), .014, 50), krem); for (let i = 0; i < 14; i++) P(new THREE.CylinderGeometry(.012, .012, .26, 5), krem, t[i][0], t[i][1] + .13, t[i][2] * .97); }
  const batang = (a, b, r, m = kayu) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = P(new THREE.CylinderGeometry(r * .7, r, A.distanceTo(B), m === tali ? 4 : 10), m, ...A.clone().add(B).multiplyScalar(.5)); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
  P(new THREE.BoxGeometry(4.7, .05, 1.35), kayu, -.45, .56);
  P(new THREE.BoxGeometry(1.75, .46, .95), krem, -1.95, .84); P(new THREE.BoxGeometry(1.95, .05, 1.12), kayu, -1.95, 1.1); P(new THREE.BoxGeometry(.8, .36, .8), krem, -2.2, 1.3); P(new THREE.BoxGeometry(.95, .04, .94), kayu, -2.2, 1.5);
  P(new THREE.BoxGeometry(.9, .22, .7), krem, .1, .7); P(new THREE.BoxGeometry(.5, .14, .5), kayu, 1.7, .72);
  for (let i = 0; i < 5; i++) P(new THREE.BoxGeometry(.19, .18, .97), jendela, -2.62 + i * .33, .88); for (let i = 0; i < 3; i++) P(new THREE.BoxGeometry(.17, .15, .82), jendela, -2.43 + i * .23, 1.34); P(new THREE.BoxGeometry(.82, .15, .56), jendela, -2.2, 1.34);
  batang([.75, .4, 0], [.68, 5.5, 0], .075); batang([-1.05, .4, 0], [-1.12, 4.8, 0], .068); batang([3.2, 1.35, 0], [5.4, 2.15, 0], .065); batang([.7, 1.35, 0], [-.95, 1.45, 0], .04); batang([-1.1, 1.62, 0], [-3.6, 1.78, 0], .04);
  for (const [x, y, b] of [[.7, 5.2, 1.4], [-1.1, 4.5, -.4]]) for (const z of [-.76, .76]) for (const d of [-.35, 0, .35]) batang([x, y, 0], [b - .7 + d, .82, z], .009, tali);
  for (const z of [-1, 1]) for (let i = 0; i < 8; i++) { const k = i / 11; batang([lerp(.35, .7, k), lerp(.95, 5.2, k), z * lerp(.74, 0, k)], [lerp(1.05, .7, k), lerp(.95, 5.2, k), z * lerp(.74, 0, k)], .007, tali); }
  for (const [a, b] of [[[.69, 5.4, 0], [5.35, 2.13, 0]], [[.69, 5.4, 0], [-1.12, 4.7, 0]], [[-1.12, 4.75, 0], [-3.4, 1.15, 0]], [[5.35, 2.1, 0], [3.4, .35, 0]]]) batang(a, b, .01, tali);
  const kain = kanvas(256, 256, (g, w, h) => { g.fillStyle = "#e6dcc6"; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() > .5 ? "120,100,70" : "255,250,235"},${rnd() * .06})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 40, 6 + rnd() * 60, rnd() * 3, 0, 7); g.fill(); } g.strokeStyle = "#8d7f6855"; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, true);
  const matKain = new THREE.MeshStandardMaterial({ map: kain, roughness: .95, side: THREE.DoubleSide, emissive: 0xffd9b0, emissiveMap: kain, emissiveIntensity: .16, envMapIntensity: .6, fog: false });
  const kembang = (a, b, c, d, isi) => { // kain empat sudut yang menggembung tertiup angin
    const q = new THREE.PlaneGeometry(1, 1, 18, 18), p = q.attributes.position, V = [a, b, c, d];
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5, k = n => lerp(lerp(V[0][n], V[1][n], u), lerp(V[3][n], V[2][n], u), v); p.setXYZ(i, k(0), k(1) - Math.sin(Math.PI * u) * (1 - v) * -.05, Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * .8 + .15)) * isi + Math.sin(v * 22 + u * 5) * .012); }
    q.computeVertexNormals(); P(q, matKain);
  };
  kembang([-.95, 1.5], [.6, 1.4], [.62, 4.1], [-.6, 4.55], .5); kembang([-3.5, 1.82], [-1.17, 1.66], [-1.18, 3.65], [-2.95, 4.05], .5);
  kembang([-.5, 4.65], [.58, 4.2], [.66, 5.4], [.62, 5.4], .2); kembang([-2.75, 4.1], [-1.18, 3.75], [-1.16, 4.7], [-1.2, 4.7], .2);
  for (const [k, t] of [[2.9, 3.8], [3.9, 4.6], [5.1, 5.3]]) kembang([k - 1.75, 1.75 + (k - 2.9) * .25], [k, 1.45 + (k - 2.9) * .3], [.78, t], [.76, t - .05], .35);
  gabung(kapal);
  const bendera = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, fog: false, map: kanvas(4, 8, g => { g.fillStyle = "#c8202b"; g.fillRect(0, 0, 4, 4); g.fillStyle = "#f4f2ee"; g.fillRect(0, 4, 4, 4); }, true) });
  bendera.onBeforeCompile = s => { s.uniforms.wt = uni.t; s.vertexShader = "uniform float wt;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z+=sin(position.x*9.+wt*6.)*.06*(.32-position.x);"); };
  pasang(new THREE.PlaneGeometry(.64, .4, 14, 4), bendera, -3.85, 2.0, 0, 0, 0, 0, kapal);
}

/* ---------- Hewan ---------- */
const hewan = [], kawanan = [];
let perlu = true, W = 5; // perlu: paksa gambar ulang saat mode "kurangi gerakan"

/* Ikan, hiu, dan gurita di bawah ini dibentuk dari kode. Kepala menghadap +z, panjang -1..1.
   Tekstur ikan: u < .76 untuk badan (ekor ke kepala, melingkar), sisanya untuk sirip. */
const siripUV = u => .8 + u * .18;
const duri = u => (.25 + .75 * smoothstep(u, 0, .14)) * (1 - .55 * smoothstep(u, .3, .62) + .32 * smoothstep(u, .62, .8) - .5 * smoothstep(u, .88, 1)) * (u < .6 ? 1 - .13 * Math.abs(Math.sin(u * 31)) : 1); // sirip punggung kakap
const membulat = u => Math.sin(Math.PI * (u * .8 + .1)) ** .55;
function sirip(a, b, c, d, tebal = .012, lekuk = 0, bentuk = () => 1) { // pangkal a-b, ujung d-c; bentuk(u) = tinggi relatif
  const nu = bentuk === duri ? 30 : 12, nv = 7, V = [a, b, c, d].map(p => new THREE.Vector3(...p)), pos = [], uv = [], idx = [], P = new THREE.Vector3(), Q = new THREE.Vector3();
  const n = V[1].clone().sub(V[0]).cross(V[3].clone().sub(V[0])).normalize();
  for (const sisi of [1, -1]) for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) {
    const u = i / nu, w = k / nv;
    P.lerpVectors(V[0], V[1], u); Q.lerpVectors(V[3], V[2], u); P.lerp(Q, w * bentuk(u) * (1 - lekuk * Math.sin(Math.PI * u)));
    P.addScaledVector(n, sisi * tebal * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, u * .9 + .05)))) * (1 - w * .88));
    pos.push(P.x, P.y, P.z); uv.push(siripUV(u), w);
    if (i < nu && k < nv) { const q = (sisi > 0 ? 0 : (nu + 1) * (nv + 1)) + i * (nv + 1) + k, r = q + nv + 1; sisi > 0 ? idx.push(q, r, q + 1, r, r + 1, q + 1) : idx.push(q, q + 1, r, r, q + 1, r + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const titikUV = (g, u, v) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u, v); return g; };
function rakit(badan, nu, nv, bagian, mata) {
  const b = loft(badan, 2, nu, nv).rotateY(-Math.PI / 2), uv = b.attributes.uv;
  const z0 = badan[0][0], pj = badan.at(-1)[0] - z0;
  for (let i = 0; i < uv.count; i++) uv.setX(i, clamp((b.attributes.position.getZ(i) - z0) / pj, 0, 1) * .76); // posisi sebenarnya di badan
  const [x, y, z, r] = mata, geo = [b, ...bagian];
  for (const s of [-1, 1]) {
    geo.push(titikUV(new THREE.SphereGeometry(r, 14, 10).scale(.55, 1, 1).translate(s * x, y, z), .775, .75)); // bola mata
    geo.push(titikUV(new THREE.SphereGeometry(r * .6, 12, 8).scale(.5, 1, 1).translate(s * (x + r * .32), y, z), .775, .25)); // pupil
  }
  return mergeGeometries(geo);
}
// warna(U ekor-kepala, y -1 perut..1 punggung, v) untuk badan; ws(u, tinggi) untuk sirip; iris = warna mata
const kulit = (warna, ws, iris) => tekstur(512, (u, v) => {
  v = 1 - v;
  if (u < .762) return warna(Math.min(1, u / .76), Math.sin(v * Math.PI * 2), v);
  if (u < .79) return v > .5 ? iris : [6, 7, 9];
  return ws((u - .8) / .18, v);
}, true);
const campur = (a, b, k) => a.map((x, i) => lerp(x, b[i], clamp(k, 0, 1)));

function buatIkan({ punggung, sisi, perut, pita, ekor, iris, tinggi }) {
  const h = tinggi, B = [[-.74, 0, .022, .055], [-.6, 0, .045, .075], [-.3, .02, .1, .2 * h], [.05, .04, .145, .31 * h], [.38, .035, .15, .3 * h], [.66, 0, .115, .205 * h], [.88, -.04, .06, .1 * h], [.98, -.055, .022, .035], [1, -.055, .004, .006]];
  const geo = rakit(B, 40, 26, [
    sirip([0, .03, -.7], [0, -.03, -.7], [0, -.05, -.86], [0, .34 * h, -1.08], .012, 0), sirip([0, .03, -.7], [0, -.03, -.7], [0, -.34 * h, -1.08], [0, .05, -.86], .012, 0), // ekor bercagak
    sirip([0, .24 * h, .42], [0, .06 * h, -.52], [0, .22 * h, -.66], [0, .5 * h, .2], .01, 0, duri),
    sirip([0, -.17 * h, -.1], [0, -.05 * h, -.46], [0, -.17 * h, -.6], [0, -.38 * h, -.26], .01, 0, membulat),
    ...[-1, 1].flatMap(s => [sirip([s * .138, .0, .42], [s * .14, -.11 * h, .39], [s * .25, -.2 * h, .0], [s * .24, -.05, .02], .006, -.1, membulat), sirip([s * .05, -.22 * h, .34], [s * .05, -.22 * h, .2], [s * .1, -.42 * h, .02], [s * .11, -.44 * h, .12], .006, 0, membulat)]),
  ], [.083, .035 * h, .74, .042]);
  const map = kulit((U, y, v) => {
    const n = lapis(U * 14, v * 14, 4, 64), baris = v * 58, kol = U * 46 + (Math.floor(baris) % 2) * .5, sx = (kol % 1) - .5, sy = (baris % 1) - .5;
    const sisik = U < .7 && U > .04 ? .82 + .3 * smoothstep(.62 - Math.hypot(sx, sy * .9), 0, .5) : 1; // tepi tiap sisik lebih gelap
    let c = campur(campur(perut, sisi, smoothstep(y + n * .3, -.75, .1)), punggung, smoothstep(y + n * .25, .15, 1));
    if (pita) c = campur(c, pita[0], smoothstep(.16 - Math.abs(y - pita[1]), 0, .1) * .9);
    const insang = Math.abs(U - (.725 - .05 * y * y)); // tutup insang
    const mulut = Math.abs(y + .12) < .16 && U > .955 ? .45 : 1, garis = U < .7 && Math.abs(y - .42 + U * .1) < .025 ? .72 : 1;
    const k = sisik * mulut * garis * (1 - .4 * smoothstep(.014 - insang, 0, .01)) * (.86 + n * .28);
    return c.map(x => x * k);
  }, (u, w) => { const jari = .72 + .28 * Math.abs(Math.sin(u * 44 + w * 2)); return campur(campur(sisi, ekor, .55), ekor, w).map(x => x * jari * (1 - .3 * w)); }, iris);
  return [geo, new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .34, metalness: .28, envMapIntensity: .9 })];
}
const kakapMerah = buatIkan({ punggung: [138, 34, 30], sisi: [205, 84, 70], perut: [236, 196, 184], ekor: [150, 40, 34], iris: [214, 120, 40], tinggi: 1.06 });
const ekorKuning = buatIkan({ punggung: [44, 92, 128], sisi: [98, 156, 182], perut: [214, 226, 228], pita: [[226, 186, 52], .5], ekor: [222, 178, 40], iris: [206, 200, 170], tinggi: .74 });

// Lenturan renang dari kepala ke ekor: kecepatan f, ayunan a
const lentur = (f, a) => `float ek=smoothstep(.65,-1.,transformed.z);transformed.x+=sin(transformed.z*2.8+wt*${f.toFixed(1)}+float(gl_InstanceID)*1.7)*(${(a * .1).toFixed(3)}+${a.toFixed(3)}*ek*ek);`;
function buatKawanan(geo, material, dalam, daftar) { // daftar: [m, jumlah, panjang, laju]
  const mat = kaustik(material, lentur(6, .15));
  for (const [m, banyak, panjang, laju] of daftar) {
    const n = ringan ? Math.ceil(banyak * .65) : banyak, id = kawanan.length, im = new THREE.InstancedMesh(geo, mat, n);
    im.frustumCulled = false; scene.add(im);
    if (mesin) { const a = new Float32Array(mesin.memory.buffer, mesin.kawanan(id), n * 6); for (let i = 0; i < n; i++) a.set([rnd() * 5 - 2.5, rnd() * 2 - 1, -6 + rnd() * 3 - 1.5, -laju * 2, 0, 0], i * 6); }
    kawanan.push({ im, id, siap: 0, rentang: panjang, y: yLayar(m), laju, dalam, ikan: [...Array(n)].map(() => ({ f: rnd() * 1.1, dx: (rnd() - .5) * 2.6, dy: (rnd() - .5) * 3.2, dz: (rnd() - .5) * 2.6, s: panjang * (.7 + rnd() * .5), g: rnd() * 6 })) });
  }
}
const hadap = new THREE.Matrix4().makeRotationY(Math.PI / 2).scale(new THREE.Vector3(.5, .5, .5));
buatKawanan(...kakapMerah, hadap, [[250, 26, .52, .5], [2150, 22, .55, .36]]);
buatKawanan(...ekorKuning, hadap, [[800, 40, .46, .5]]);
const loader = new GLTFLoader().setPath("model/");
// Tekstur lewat <img>, bukan fetch(blob:), supaya lolos aturan keamanan halaman yang ketat.
loader.register(parser => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: "tekstur-img" }; });
loader.loadAsync("barramundi.glb").then(g => {
  let asal; g.scene.updateMatrixWorld(true); g.scene.traverse(x => { if (x.isMesh) asal = x; });
  const kotak = new THREE.Box3().setFromObject(asal), u = kotak.getSize(new THREE.Vector3()), k = 1 / Math.max(u.x, u.y, u.z), c = kotak.getCenter(new THREE.Vector3());
  buatKawanan(asal.geometry, asal.material, new THREE.Matrix4().makeRotationY(Math.PI / 2).scale(new THREE.Vector3(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)).multiply(asal.matrixWorld), [[1250, 9, 1.15, .34], [3050, 7, 1.35, .28], [4300, 6, 1.25, .24]]);
  perlu = true;
}).catch(e => console.warn("Model gagal dimuat:", e));

/* Hiu putih besar */
{
  const B = [[-.8, .02, .024, .028], [-.66, .012, .048, .046], [-.4, 0, .1, .112], [-.08, -.008, .162, .186], [.25, -.008, .186, .21], [.52, 0, .166, .182], [.74, .012, .121, .124], [.9, .028, .07, .064], [.985, .04, .022, .02], [1, .042, .004, .004]];
  const geo = rakit(B, 64, 40, [
    sirip([0, .165, .24], [0, .135, -.06], [0, .4, -.13], [0, .425, -.06], .02), // punggung
    sirip([0, .03, -.74], [0, .0, -.86], [0, .36, -1.13], [0, .37, -1.07], .016), sirip([0, .03, -.8], [0, -.0, -.74], [0, -.25, -.93], [0, -.24, -.98], .016), // ekor
    sirip([0, .075, -.47], [0, .062, -.55], [0, .11, -.62], [0, .115, -.58], .007), sirip([0, -.065, -.5], [0, -.055, -.57], [0, -.105, -.64], [0, -.11, -.6], .007),
    ...[-1, 1].flatMap(s => [sirip([s * .15, -.09, .42], [s * .145, -.115, .19], [s * .5, -.27, -.03], [s * .5, -.255, .05], .016), sirip([s * .06, -.1, -.28], [s * .045, -.09, -.4], [s * .13, -.16, -.45], [s * .14, -.155, -.39], .008)]),
  ], [.096, .06, .78, .0165]);
  const map = kulit((U, y, v) => {
    const n = lapis(U * 10, v * 10, 5, 64), halusnya = lapis(U * 90, v * 90, 2, 64), z = -.8 + U * 1.8; // z = posisi sepanjang badan
    const batas = -.12 + (lapis(U * 22, v * 6 + 3, 3) - .45) * .5 - .25 * smoothstep(z, .7, 1); // batas abu-abu dan putih tidak rata
    let c = campur([214, 218, 214], campur([98, 108, 114], [58, 68, 76], y), smoothstep(y, batas - .05, batas + .05));
    let k = .84 + n * .24 + halusnya * .1;
    for (let i = 0; i < 5; i++) if (Math.abs(y + .02) < .52 - i * .03) k *= 1 - .75 * smoothstep(.006 - Math.abs(z - (.5 - i * .035 - y * y * .06)), 0, .004); // celah insang
    const rahang = -.62 + 1.5 * Math.max(0, .86 - z); // mulut melengkung di bawah moncong
    if (z > .66 && z < .87) { const m = Math.abs(y - rahang); if (m < .07) { const gigi = m > .025 && y < rahang + .07 && Math.abs(((z * 90) % 1) - .5) < .3; c = gigi ? [236, 234, 226] : [58, 26, 28]; k = 1; } }
    if (Math.abs(z - .93) < .008 && y < -.1 && y > -.5) k *= .3; // lubang hidung
    return c.map(x => x * k);
  }, (u, w) => campur([88, 98, 105], [52, 60, 67], w).map(x => x * (.88 + lapis(u * 9 + 5, w * 9, 3) * .28)), [16, 18, 20]);
  const mat = kaustik(new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .5, metalness: .05, envMapIntensity: .7 }), lentur(1.9, .13));
  [[3500, 5.6, .13], [5600, 6.4, .1]].forEach(([m, l, laju], i) => {
    const im = new THREE.InstancedMesh(geo, mat, 1), g = new THREE.Group();
    im.setMatrixAt(0, new THREE.Matrix4()); im.frustumCulled = false; im.rotation.y = Math.PI / 2; im.scale.setScalar(l / 2);
    g.add(im); scene.add(g); hewan.push({ g, hiu: 1, y: yLayar(m) - .3, laju, i });
  });
}

/* Gurita: delapan lengan bergelombang di kartu grafis lewat atribut lg = (sudut lengan, jarak dari badan) */
{
  const geo = [], tandai = (g, sudut, s) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = sudut; a[i * 2 + 1] = typeof s === "function" ? s(i) : s; } g.setAttribute("lg", new THREE.BufferAttribute(a, 2)); geo.push(g); return g; };
  const jalur = s => [.13 + .95 * s - .18 * s * s, -.02 - .62 * Math.sin(s * 1.9) + .30 * s ** 3], jari = s => .078 * (1 - s) ** .85 + .004, nu = ringan ? 22 : 34, nv = 10;
  for (let l = 0; l < 8; l++) {
    const A = (l + .5) / 8 * Math.PI * 2, ca = Math.cos(A), sa = Math.sin(A), pos = [], uv = [], idx = [], S = [];
    const bingkai = s => { const [r, y] = jalur(s), [r2, y2] = jalur(s + .01), p = Math.hypot(r2 - r, y2 - y); return [r, y, -(y2 - y) / p, (r2 - r) / p]; }; // titik dan arah tegak lurus
    for (let i = 0; i <= nu; i++) { const s = i / nu, [r, y, nr, ny] = bingkai(s), q = jari(s); for (let j = 0; j <= nv; j++) { const b = j / nv * Math.PI * 2, atas = Math.sin(b) * q, samping = Math.cos(b) * q, R = r + nr * atas; pos.push(R * ca - samping * sa, y + ny * atas, R * sa + samping * ca); uv.push(s * 3 + l * .37, j / nv); S.push(s); if (i < nu && j < nv) { const a = i * (nv + 1) + j, c = a + nv + 1; idx.push(a, c, a + 1, c, c + 1, a + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); tandai(g, A, i => S[i]);
    for (let i = 0; i < (ringan ? 14 : 22); i++) for (const sisi of [-1, 1]) { // batil isap dua baris di sisi bawah lengan
      const s = .1 + i / 26 + (sisi > 0 ? .018 : 0), [r, y, nr, ny] = bingkai(s), q = jari(s), R = r - nr * q * .86, m = q * .46 * sisi;
      const b = titikUV(new THREE.SphereGeometry(q * .3, 7, 5), .02, .02); b.translate(R * ca - m * sa, y - ny * q * .86, R * sa + m * ca); tandai(b, A, s);
    }
  }
  { // selaput di pangkal lengan
    const n = 96, m = 7, pos = [], uv = [], idx = [], S = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n * Math.PI * 2, s = j / m * (.17 + .13 * Math.abs(Math.cos((a / (Math.PI * 2) * 8 - .5) * Math.PI))), [r, y] = jalur(s); pos.push(r * Math.cos(a), y + .015, r * Math.sin(a)); uv.push(a, s * 3); S.push(s * .8); if (i < n && j < m) { const q = i * (m + 1) + j, c = q + m + 1; idx.push(q, c, q + 1, c, c + 1, q + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); tandai(g, 0, i => S[i]);
  }
  // Mantel, kepala, dan corong
  const mantel = bola(1, ringan ? 8 : 16), p = mantel.attributes.position, uvm = mantel.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); uvm.setXY(i, uvm.getX(i) * 1.6, uvm.getY(i) * 1.6);
    const k = v.y, lebar = .185 + .12 * smoothstep(k, -.2, .75) - .035 * Math.exp(-(((k + .12) / .16) ** 2)), kasar = 1 + (lapis(v.x * 5 + 20, v.y * 5 + v.z * 4 + 30, 4) - .45) * .13;
    p.setXYZ(i, v.x * lebar * kasar, .2 + k * .34 * kasar, v.z * lebar * kasar - Math.max(0, k + .1) ** 1.5 * .26); // kantung badan condong ke belakang
  }
  for (let i = 0; i < p.count; i++) uvm.setXY(i, .1 + Math.atan2(p.getX(i), p.getZ(i)) / 6.283 * 2, p.getY(i) * 1.7);
  mantel.computeVertexNormals(); tandai(mantel, 0, 0);
  for (const s of [-1, 1]) {
    tandai(titikUV(new THREE.SphereGeometry(.062, 18, 14), .3, .3), 0, 0).translate(s * .118, .135, .092);
    tandai(titikUV(new THREE.SphereGeometry(.038, 18, 12), .02, .5), 0, 0).translate(s * .144, .138, .118);
    tandai(titikUV(new THREE.SphereGeometry(.024, 14, 8).scale(1.15, .36, .5), .02, .98), 0, 0).rotateY(s * .87).translate(s * .164, .139, .137);
  }
  tandai(new THREE.CylinderGeometry(.03, .045, .16, 14, 1, true).toNonIndexed(), 0, 0).rotateZ(1.1).translate(.17, .02, .05);
  const utuh = mergeGeometries(geo.map(g => g.index ? g.toNonIndexed() : g));
  const map = tekstur(256, (x, y) => {
    y = 1 - y;
    if (x < .05 && y < .05) return [222, 190, 158]; if (x < .05 && y > .95) return [8, 6, 6]; if (x < .05 && Math.abs(y - .5) < .03) return [168, 118, 52];
    const n = lapis(x * 8, y * 8, 5, 8), b = lapis(x * 16 + 4, y * 16, 3, 16), titik = smoothstep(lapis(x * 32, y * 32 + 5, 2, 32), .5, .62);
    return campur(campur([92, 42, 30], [186, 96, 62], n * 1.9 - .4), [226, 176, 138], smoothstep(b, .5, .68) * .6).map(c => c * (1 - titik * .35));
  }, true);
  const mat = kaustik(new THREE.MeshPhysicalMaterial({ map, bumpMap: batuBump, bumpScale: 2, roughness: .5, clearcoat: .35, clearcoatRoughness: .35, envMapIntensity: .6, side: THREE.DoubleSide }), `float ls=lg.y,la=lg.x;vec3 lr=vec3(cos(la),0.,sin(la)),lt=vec3(-sin(la),0.,cos(la));
float lf=la*2.3;transformed+=lt*(sin(ls*5.5-wt*1.3+lf)*.24+sin(ls*10.-wt*1.9+lf*2.)*.05)*ls*ls;
transformed.y+=(sin(ls*4.2-wt*1.05+lf*1.7)*.20+sin(lf)*.12)*ls*ls;transformed-=lr*(.5+.5*sin(wt*.8+lf))*.16*ls*ls;
if(ls==0.&&transformed.y>.2)transformed.xz*=1.+sin(wt*1.6)*.035;`);
  const asli = mat.onBeforeCompile; mat.onBeforeCompile = s => { asli(s); s.vertexShader = "attribute vec2 lg;\n" + s.vertexShader; };
  [[1850, 1.45], [6900, 1.5]].forEach(([m, l], i) => { const o = new THREE.Mesh(utuh, mat); o.frustumCulled = false; o.scale.setScalar(l); o.rotation.set(.12, -.5, .1); scene.add(o); hewan.push({ g: o, x: .56, y: yLayar(m) + .7, z: -3.6, laju: .16, i }); });
}

/* Ubur-ubur tembus cahaya yang berdenyut */
const nyala = { value: .5 };
const matUbur = (r, g, b) => new THREE.ShaderMaterial({ uniforms: { t: uni.t, nyala, w: { value: new THREE.Color(r, g, b) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float t;varying vec3 n,e;varying float h;varying vec2 u;void main(){vec3 p=position;h=p.y;u=uv;float f=modelMatrix[3].z*3.;float d=sin(t*1.7+f);
   if(p.y>-.02)p.xz*=1.+d*.12*(1.-p.y*1.8);
   else{float k=-p.y;p.x+=sin(k*3.2-t*1.4+f+uv.x*20.)*.13*k;p.z+=cos(k*2.7-t*1.2+f+uv.x*31.)*.12*k;p.xz*=1.+d*.08;}
   vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-q.xyz;gl_Position=projectionMatrix*q;}`,
  fragmentShader: `uniform vec3 w;uniform float nyala;varying vec3 n,e;varying float h;varying vec2 u;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));
   float a=h>-.02?.07+.7*pow(f,2.4)+.10*smoothstep(.75,1.,abs(sin(u.x*50.3)))*(1.-h):.26*(1.-smoothstep(.2,2.1,-h));
   gl_FragColor=vec4(mix(w,vec3(1.),pow(f,4.)*.4)*a*nyala,1.);}` });
const kubah = new THREE.LatheGeometry([...Array(22)].map((_, i) => { const a = i / 21 * 1.75; return new THREE.Vector2(Math.sin(a) * .5, Math.max(-.015, Math.cos(a) * .42 + .05)); }), 40);
const sulur = [...Array(18)].map((_, i) => {
  const a = i / 18 * 6.283, dalam = i % 3 === 0, r = dalam ? .12 : .44, p = dalam ? 1.3 : 1.7 + kisi[i] * .5, g = new THREE.CylinderGeometry(dalam ? .05 : .007, .003, p, 5, 22, true);
  g.translate(Math.cos(a) * r, -p / 2 - .03, Math.sin(a) * r);
  const u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setX(j, i / 18);
  return g;
});
const tubuhUbur = mergeGeometries([kubah, ...sulur]), warnaUbur = [matUbur(.62, .74, .9), matUbur(.35, .72, .95), matUbur(.6, .55, .9)];
for (const [m, n, s] of [[2650, 6, .8], [4850, 8, .85], [6350, 7, .7]]) for (let i = 0; i < n; i++) {
  const o = new THREE.Mesh(tubuhUbur, warnaUbur[i % 3]); o.frustumCulled = false; o.renderOrder = 4; o.scale.setScalar(s * (.5 + rnd() * .8)); o.rotation.z = (rnd() - .5) * .5; scene.add(o);
  hewan.push({ g: o, x: ((i + .5) / n * 2 - 1) * 1.2, y: yLayar(m) + (rnd() - .3) * 6, z: -3 - rnd() * 6, laju: .07, i });
}

/* ---------- Ukuran dan kualitas ---------- */
let mutu = 1, bingkai = 0, lama = 0, px = 1;
// Kalau rata-rata di bawah 30 fps: matikan bayangan dulu, lalu turunkan resolusi bertahap.
function hemat(dt) {
  lama += dt;
  if (++bingkai < 45) return;
  if (lama / bingkai > 1 / 30) {
    if (matahari.castShadow) matahari.castShadow = false;
    else if (mutu > .5) { mutu *= .8; ukuran(); }
  }
  bingkai = lama = 0;
}
function ukuran() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, ringan ? 1.5 : 1.75) * mutu);
  renderer.setSize(w, h, false);
  camera.aspect = w / h; uni.asp.value = w / h; W = 5 * w / h; px = 10 / h; geser = NaN;
  kiri.position.x = -W - 1.4; kanan.position.x = W + 1.4;
  selam.scale.setScalar(clamp(W * .3, .74, 1.12));
  kapal.scale.setScalar(clamp(W * .24, .66, 1.05));
  kapal.position.set(-W * (W > 4 ? .34 : .2), 0, -5.5);
  perlu = true;
}
let geser = NaN;
addEventListener("resize", ukuran);
// Kapal selam selalu berada di tengah ruang kosong antara indikator dan panel.
const ruang = document.getElementById("tengah");
let tujuY = 1, offY = 1;
const ukurRuang = () => { const r = ruang.getBoundingClientRect(); tujuY = clamp((innerHeight / 2 - (r.top + r.bottom) / 2) * px, -2.6, 3.2); perlu = true; };
new ResizeObserver(ukurRuang).observe(ruang);

/* ---------- Putaran gambar ---------- */
let kini = window.kedalaman || 0, laju = 0, lalu = 0, t = 3, cepat = 0;
const warna = new THREE.Color(), e = new THREE.Euler(), q = new THREE.Quaternion(), M = new THREE.Matrix4(), v = new THREE.Vector3(), sk = new THREE.Vector3();
function gambar(ms) {
  requestAnimationFrame(gambar);
  const dt = Math.min(.05, Math.max(0, (ms - lalu) / 1000)); lalu = ms;
  const tuju = window.kedalaman || 0, pelan = tenang.matches;
  if (pelan && !perlu && kini === tuju) return;
  perlu = false;
  if (!pelan) { t += dt; hemat(dt); }
  if (pelan) { kini = tuju; laju = 0; offY = tujuY; }
  else { // pegas teredam kritis: berangkat dan berhenti dengan halus, sekitar 3 detik per jawaban
    laju += ((tuju - kini) * 3.2 - laju * 3.58) * dt; kini += laju * dt;
    if (Math.abs(tuju - kini) < .5 && Math.abs(laju) < 1) { kini = tuju; laju = 0; }
    offY += (tujuY - offY) * Math.min(1, dt * 2.4);
  }
  cepat = clamp(Math.abs(laju) / 450, 0, 1);
  window.kedalamanKini = kini; window.lajuSelam = cepat;
  const cy = yLayar(kini), d = kini / 7000, terang = Math.exp(-d * 4.4), g = 1.75 * Math.exp(-kini / 450);
  if (!(Math.abs(g - geser) < .0005)) { geser = g; camera.setViewOffset(innerWidth, innerHeight, 0, g / 10 * innerHeight, innerWidth, innerHeight); }
  const ey = cy + g;
  camera.position.set(0, ey, JARAK);
  uni.t.value = t; uni.cy.value = cy; uni.ey.value = ey;
  scene.fog.color.setRGB(...warnaAir(Math.max(0, .6 - cy) / DASAR), THREE.SRGBColorSpace);
  scene.fog.near = 14.5 - 4 * Math.min(1, d * 6); scene.fog.far = 40 - 6 * d;
  const atas = clamp(1 - d * 14, 0, 1);
  matahari.position.set(5, cy + 13, 8); matahari.target.position.set(0, cy, -2);
  matahari.color.copy(warna.setRGB(.42 + .58 * atas, .86, .96 - .12 * atas)); matahari.intensity = .06 + 3.6 * terang;
  langit.color.setRGB(.35 + .5 * atas, .82, 1); langit.intensity = .14 + 1.35 * terang;
  scene.environmentIntensity = .07 + .75 * terang;
  const malam = 1 - terang;
  sorot.intensity = 230 * malam ** 1.4; pijar.intensity = 13 * malam; kabin.intensity = .5 + 1.6 * malam;
  matSinar.uniforms.k.value = .02 + .27 * malam; matHalo.opacity = .12 + .5 * malam; nyala.value = .45 + .4 * d;
  suar.emissiveIntensity = Math.sin(t * 2.6) > .86 ? 9 : .3;

  selam.position.set((W > 4 ? .5 : .16) + Math.sin(t * .23) * .12, Math.min(cy + offY - .1, -.85 * selam.scale.y) + Math.sin(t * .9) * .06, 0);
  selam.rotation.set(Math.sin(t * .6) * .025, .52 + Math.sin(t * .27) * .1, clamp(laju / 5200, -.05, .2) + Math.sin(t * .75) * .018);
  baling.forEach((b, i) => { b.rotation.x = t * (5 + i) + kini * .05; });
  kapal.visible = kini < 1100; matSinar.visible = d > .01;
  kapal.position.y = Math.sin(t * .8) * .05 - .02; kapal.rotation.set(Math.sin(t * .55) * .03, .3, Math.sin(t * .7) * .018);
  for (const k of karang) k.visible = cy > -31;
  dasar.visible = kepul.visible = kini > 5200;

  for (const { m, asal, dasar: o } of salju) {
    const p = m.geometry.attributes.position;
    asal.forEach((a, i) => { const y = (((a[1] - t * .07 - cy) % 14) + 14) % 14 - 7 + cy; p.setXYZ(i, a[0] + Math.sin(t * .25 + a[3]) * .35, y > -.3 ? -99 : y, a[2]); });
    p.needsUpdate = true; m.material.opacity = o * (.6 + .5 * d);
  }
  if (kepul.visible) { const p = kepul.geometry.attributes.position; asap.forEach((a, j) => { for (let i = 0; i < 22; i++) { const k = (i / 22 + t * .06 + j * .13) % 1; p.setXYZ(j * 22 + i, a[0] + Math.sin(k * 7 + i * 2 + t * .3) * k * .6, a[1] + k * 5, a[2] + Math.cos(k * 6 + i * 3) * k * .5); } }); p.needsUpdate = true; }

  // Gelembung dari pendorong; makin cepat menyelam makin banyak
  const aktif = 12 + cepat * (NG - 12);
  dataG.forEach((b, i) => {
    b.u += dt;
    if (b.u > 2.6 && i < aktif) { b.u = Math.random() * .3; b.r = .012 + Math.random() ** 2 * .06; v.set(i % 3 ? 1.5 : .5, .15 + Math.random() * .1, (i % 2 ? .66 : -.66) + (Math.random() - .5) * .2); b.p.copy(selam.localToWorld(v)); }
    b.p.y += dt * (.8 + b.r * 14); b.p.x += Math.sin(t * 5 + b.f) * dt * .28;
    const s = b.u > 2.6 || b.p.y > -.08 ? 0 : b.r * Math.min(1, b.u * 5) * (1 + .12 * Math.sin(t * 9 + b.f));
    gelembung.setMatrixAt(i, M.makeScale(s, s * .86, s).setPosition(b.p));
  });
  gelembung.instanceMatrix.needsUpdate = true;

  const A = W * 1.35 + 2.4;
  for (const k of kawanan) {
    if (!(k.im.visible = Math.abs(k.y - cy) < 7.5)) continue;
    if (mesin) { // titik tujuan berkeliling; tiap ikan menjaga jarak, searah dengan tetangganya, dan menghindari kapal selam
      const n = k.ikan.length, maju = h => { const a = -t * k.laju * 1.5 / A + k.id * 2 + 1.6; mesin.langkah(k.id, n, h, k.laju * 2, k.rentang * 1.15, Math.cos(a) * A * .8, Math.sin(a * 2.3) * .9, Math.sin(a) * 2.6 - 5.8, selam.position.x, selam.position.y - k.y, 0); };
      if (!k.siap) { k.siap = 1; for (let i = 0; i < 90; i++) maju(.05); }
      if (dt && !pelan) maju(dt);
      const a = new Float32Array(mesin.memory.buffer, mesin.kawanan(k.id), n * 6);
      k.ikan.forEach((f, i) => {
        const [x, y, z, vx, vy, vz] = a.subarray(i * 6, i * 6 + 6);
        q.setFromEuler(e.set(0, Math.atan2(-vz, vx), Math.asin(clamp(vy / Math.hypot(vx, vy, vz), -.5, .5)), "YZX"));
        k.im.setMatrixAt(i, M.compose(v.set(x, Math.min(-.5, k.y + y), z), q, sk.setScalar(f.s)).multiply(k.dalam));
      });
      e.order = "XYZ";
    } else k.ikan.forEach((f, i) => {
      const a = -(t * k.laju * 2.6 / A) - f.f + 2.6, sx = A + f.dx * .5, sz = 3.4 + f.dz * .3;
      v.set(Math.cos(a) * sx + f.dx * .5, Math.min(-.5, k.y + .4 + f.dy * .5 + Math.sin(t * .5 + f.g) * .16 + Math.sin(a * 3) * .3), Math.sin(a) * sz - 6 + f.dz * .5);
      const vx = Math.sin(a) * sx, vz = -Math.cos(a) * sz;
      q.setFromEuler(e.set(0, Math.atan2(-vz, vx) + Math.sin(t * .7 + f.g) * .12, Math.cos(t * .5 + f.g) * .1));
      k.im.setMatrixAt(i, M.compose(v, q, sk.setScalar(f.s)).multiply(k.dalam));
    });
    k.im.instanceMatrix.needsUpdate = true;
  }
  for (const h of hewan) {
    if (!(h.g.visible = Math.abs(h.y - cy) < 11)) continue;
    if (h.hiu) {
      const a = -t * h.laju + 2.45 - h.i * .3, sx = W * .8 + 2.8, sz = 3.6;
      h.g.position.set(Math.cos(a) * sx, h.y + Math.sin(t * .3) * .4, Math.sin(a) * sz - 7.5);
      h.g.rotation.set(0, Math.atan2(Math.cos(a) * sz, Math.sin(a) * sx), 0);
    } else h.g.position.set(h.x * W + Math.sin(t * h.laju * 2 + h.i) * .4, Math.min(-2.5, h.y + Math.sin(t * .5 + h.i * 2) * .3), h.z);
  }
  renderer.render(scene, camera);
}
ukuran(); ukurRuang(); offY = tujuY;
document.body.prepend(renderer.domElement);
document.body.classList.add("tigade");
requestAnimationFrame(gambar);
