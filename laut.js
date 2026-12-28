// Adegan laut 3D. Membaca window.kedalaman (0-7000 m) yang diisi oleh permainan.
// Kalau WebGL atau three.js tidak tersedia, gambar SVG di index.html tetap tampil.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";

const TINGGI = 10, JARAK = 15.86, DASAR = 60; // satuan adegan: tinggi layar, jarak kamera, turun total
const yKamera = m => 1.2 - m / 7000 * DASAR;
const tenang = matchMedia("(prefers-reduced-motion:reduce)");

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.domElement.id = "laut";
renderer.domElement.setAttribute("aria-hidden", "true");
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 90);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.fog = new THREE.Fog(0, 13, 40);
const matahari = new THREE.DirectionalLight(0xffffff, 3), langit = new THREE.HemisphereLight(0xffffff, 0x0a2a33, 1);
matahari.position.set(5, 12, 7);
scene.add(matahari, langit);

/* ---------- Air dan langit ---------- */
const GLSL = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float ombak(float x,float t){return .07*sin(x*1.1+t*.9)+.04*sin(x*2.7-t*1.3)+.015*sin(x*7.+t*2.1);}`;
// Warna air menurut kedalaman; WARNA dipakai shader dan kabut supaya keduanya menyatu.
const WARNA = [[0, .13, .58, .62], [.12, .03, .38, .50], [.35, .012, .17, .29], [.65, .006, .06, .12], [1, .003, .018, .04]];
const warnaAir = d => {
  let i = 1;
  while (i < WARNA.length - 1 && d > WARNA[i][0]) i++;
  const a = WARNA[i - 1], b = WARNA[i], k = THREE.MathUtils.clamp((d - a[0]) / (b[0] - a[0]), 0, 1);
  return [1, 2, 3].map(n => a[n] + (b[n] - a[n]) * k);
};
const v3 = a => `vec3(${a.slice(1).map(n => n.toFixed(4)).join()})`;
const uni = { t: { value: 0 }, cy: { value: 0 }, asp: { value: 1 } };
const layar = (fragmentShader, opsi, urutan) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: uni, depthTest: false, depthWrite: false, ...opsi,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform float t,cy,asp;${GLSL}${fragmentShader}` }));
  m.frustumCulled = false;
  m.renderOrder = urutan;
  scene.add(m);
};
layar(`
vec3 air(float d){vec3 c=${v3(WARNA[0])};
 ${WARNA.slice(1).map((w, i) => `c=mix(c,${v3(w)},clamp((d-${WARNA[i][0].toFixed(3)})/${(w[0] - WARNA[i][0]).toFixed(3)},0.,1.));`).join("\n")}
 return c;}
void main(){
 float x=(v.x-.5)*10.*asp, y=cy+(v.y-.5)*10.; vec3 c;
 if(y>ombak(x,t)&&cy>-6.){
  float h=y-cy; vec2 s=vec2(1.6,cy+.75);
  if(h>0.){
   float k=clamp(h/4.6,0.,1.);
   c=mix(vec3(1.,.74,.47),vec3(.93,.66,.55),smoothstep(0.,.3,k));
   c=mix(c,vec3(.40,.56,.72),smoothstep(.2,1.,k));
   float aw=fbm(vec2(x*.35+t*.012,h*1.5+3.)), a2=fbm(vec2(x*.35+.25+t*.012,h*1.5+3.25));
   float m=smoothstep(.46,.72,aw);
   c=mix(c,mix(vec3(.62,.45,.48),vec3(1.,.88,.74),clamp(.5+(aw-a2)*5.,0.,1.)),m*.8);
   float r=length(vec2(x,y)-s);
   c+=vec3(1.,.72,.4)*(exp(-r*1.3)*.6)+vec3(1.,.95,.82)*smoothstep(.34,.28,r);
  }else{
   float z=1.2/max(-h,.012); vec2 p=vec2(x*z*.35,z*2.2);
   float n=fbm(p+vec2(0.,t*.5)), g=noise(vec2(x*z*2.2,z*7.-t*1.4));
   float f=clamp(-h/1.2,0.,1.);
   c=mix(vec3(.93,.68,.52),vec3(.07,.33,.42),smoothstep(0.,.75,f));
   c*=.72+.55*n;
   c+=vec3(1.,.8,.5)*smoothstep(.62,.95,g)*exp(-abs(x-1.6)*(1.6-f))*1.1;
  }
 }else{
  float d=max(-y,0.)/${DASAR.toFixed(1)}; c=air(d);
  float bias=x+(cy-y)*.32, l=max(-y,0.);
  float ray=smoothstep(.45,.95,noise(vec2(bias*.75+t*.05,t*.09)))*.8+smoothstep(.5,.95,noise(vec2(bias*2.1-t*.08,t*.13+7.)))*.45;
  c+=vec3(.42,.72,.62)*ray*exp(-l*.085)*.42*(.45+.55*v.y);
  float cc=abs(sin(noise(vec2(x*1.4,y*2.6-t*.4)+t*.15)*9.));
  c+=vec3(.6,.95,.85)*pow(1.-cc,7.)*exp(-l*1.1)*.5;
  c*=.93+.14*fbm(vec2(x*.3,y*.3+t*.03));
  c*=1.-.35*dot(v-.5,v-.5);
 }
 c+=(hash(v*917.+fract(t))-.5)/200.;
 gl_FragColor=vec4(c,1.);}`, {}, -10);
// Lapisan depan: lambung kapal terlihat terendam, dan garis air berkilau.
layar(`void main(){
 float x=(v.x-.5)*10.*asp,y=cy+(v.y-.5)*10.,w=y-ombak(x,t);
 float garis=smoothstep(.05,0.,abs(w)), bawah=smoothstep(0.,-.02,w)*exp(w*2.2);
 float buih=smoothstep(.55,.8,noise(vec2(x*9.,w*22.+t*.6)))*smoothstep(.16,0.,abs(w+.05));
 vec3 c=mix(vec3(.08,.48,.53),vec3(.86,1.,.97),clamp(garis*.75+buih*.6,0.,1.));
 gl_FragColor=vec4(c,max(bawah*.45,max(garis*.75,buih*.6)));}`, { transparent: true }, 50);

/* ---------- Tekstur batu ---------- */
function acakTetap(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const rnd = acakTetap(4242), kisi = [...Array(4096)].map(rnd);
const halus = x => x * x * (3 - 2 * x);
function derau(x, y, ulang = 64) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = halus(x - xi), fy = halus(y - yi);
  const g = (a, b) => kisi[(((b % ulang) + ulang) % ulang) * 64 + ((a % ulang) + ulang) % ulang];
  return (g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx) * (1 - fy) + (g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx) * fy;
}
const lapis = (x, y, n = 5, u = 64) => { let a = .5, s = 0; for (let i = 0; i < n; i++) { s += a * derau(x, y, u); x *= 2; y *= 2; u = Math.min(64, u * 2); a *= .5; } return s; };
function tekstur(n, warna, srgb) {
  const k = document.createElement("canvas"); k.width = k.height = n;
  const g = k.getContext("2d"), d = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.data.set([...warna(x / n, y / n), 255], (y * n + x) * 4);
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(k);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const tinggiBatu = (u, v) => { const a = lapis(u * 8, v * 8, 5, 8), b = 1 - Math.abs(2 * lapis(u * 4 + 9, v * 4, 5, 4) - .95); return a * .6 + b * .4; };
const batuWarna = tekstur(256, (u, v) => { const h = tinggiBatu(u, v) * 1.25; return [150 * h + 25, 142 * h + 22, 122 * h + 20]; }, true);
const batuBump = tekstur(256, (u, v) => { const h = tinggiBatu(u, v) * 255; return [h, h, h]; });
const matBatu = new THREE.MeshStandardMaterial({ map: batuWarna, bumpMap: batuBump, bumpScale: 6, roughness: .95, vertexColors: true, envMapIntensity: .12, side: THREE.DoubleSide });

/* ---------- Tebing palung dan dasar laut ---------- */
function tebing(sisi) {
  const L = 34, T = 74, geo = new THREE.PlaneGeometry(L, T, 70, 190), p = geo.attributes.position, uv = geo.attributes.uv, c = [];
  for (let i = 0; i < p.count; i++) {
    const z = p.getX(i) - L / 2 + 5, y = p.getY(i) - T / 2 - 4.2, s = sisi * 37;
    const besar = lapis(z * .11 + s + 50, y * .11 + 50, 3), retak = Math.abs(lapis(z * .33 + s + 90, y * .2 + 40, 5) - .47);
    const ceruk = lapis(z * .7 + s + 20, y * 1.1 + 70, 4);
    const mundur = Math.max(0, y + 9) ** 1.5 * .32; // dekat permukaan tebing menjauh, jadi lautnya terbuka
    p.setXYZ(i, sisi * (mundur + 3.4 - besar * 6.2 + retak * 5 - ceruk * 1.1), y, z);
    uv.setXY(i, z * .22, y * .22);
    const alga = THREE.MathUtils.clamp(1 + y / 26, 0, 1) * lapis(z * .5 + 11, y * .5 + 80, 3), g = .45 + ceruk * .8 - retak * .5;
    c.push(g * (1 + alga * .5), g * (1 + alga * .35), g * (1 - alga * .35));
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, matBatu);
  scene.add(m);
  return m;
}
const kiri = tebing(-1), kanan = tebing(1);
{
  const geo = new THREE.PlaneGeometry(70, 44, 140, 90), p = geo.attributes.position, uv = geo.attributes.uv, c = [];
  geo.rotateX(-Math.PI / 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) - 14;
    p.setXYZ(i, x, -63.9 + lapis(x * .22 + 60, z * .22 + 60, 5) * 2.4 + Math.max(0, -z - 6) * .1, z);
    uv.setXY(i, x * .2, z * .2);
    const g = .55 + lapis(x + 60, z + 60, 3) * .5; c.push(g, g * .95, g * .85);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo, matBatu));
}

/* ---------- Partikel dan gelembung ---------- */
const bulat = tekstur(32, () => [255, 255, 255]);
{ const g = bulat.image.getContext("2d"); g.clearRect(0, 0, 32, 32); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "#fff"); r.addColorStop(.4, "#fffa"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }
const salju = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: bulat, size: .07, transparent: true, opacity: .5, depthWrite: false, color: 0xcfeee8, fog: false }));
const N = 420, asal = [...Array(N)].map(() => [rnd() * 22 - 11, rnd() * 14, rnd() * 15 - 10, rnd() * 6]);
salju.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
salju.frustumCulled = false;
scene.add(salju);

const bentukGelembung = new THREE.SphereGeometry(1, 14, 10);
const matGelembung = new THREE.MeshPhysicalMaterial({ color: 0xe8ffff, transparent: true, opacity: .32, roughness: 0, envMapIntensity: 2.2, depthWrite: false });
const gelembung = [...Array(26)].map(() => { const m = new THREE.Mesh(bentukGelembung, matGelembung); m.userData.umur = rnd() * 3; m.scale.setScalar(0); scene.add(m); return m; });

/* ---------- Bajaj selam ---------- */
const bajaj = new THREE.Group(), badan = new THREE.Group();
bajaj.add(badan);
scene.add(bajaj);
const cat = new THREE.MeshPhysicalMaterial({ color: 0xe2401f, metalness: .25, roughness: .38, clearcoat: 1, clearcoatRoughness: .12 });
const gelap = new THREE.MeshStandardMaterial({ color: 0x15181b, roughness: .7 });
const krom = new THREE.MeshStandardMaterial({ color: 0xdfe5e8, metalness: 1, roughness: .18 });
const kuningan = new THREE.MeshStandardMaterial({ color: 0xc58b3c, metalness: 1, roughness: .28 });
const kaca = new THREE.MeshPhysicalMaterial({ color: 0x9fd6d8, transparent: true, opacity: .26, roughness: .03, metalness: 0, envMapIntensity: 2.4, depthWrite: false, side: THREE.DoubleSide });
const lampu = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c4, emissiveIntensity: 3 });
const pasang = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, induk = badan) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); induk.add(m); return m; };
const profil = (gambar, lebar, bevel) => {
  const s = new THREE.Shape(); gambar(s);
  const g = new THREE.ExtrudeGeometry(s, { depth: lebar - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 });
  return g.translate(0, 0, -lebar / 2 + bevel);
};
// Depan bajaj menghadap -x.
pasang(profil(s => { s.moveTo(-1.18, -.3); s.bezierCurveTo(-1.36, -.1, -1.3, .16, -1.02, .24); s.lineTo(1.02, .24); s.quadraticCurveTo(1.22, .2, 1.2, -.05); s.quadraticCurveTo(1.18, -.34, .95, -.36); s.lineTo(-1.0, -.36); }, 1.3, .09), cat);
pasang(profil(s => { s.moveTo(-.86, 1.02); s.quadraticCurveTo(-.3, 1.2, .4, 1.17); s.quadraticCurveTo(1.0, 1.13, 1.1, .8); s.lineTo(1.0, .78); s.quadraticCurveTo(.88, 1.0, .4, 1.04); s.quadraticCurveTo(-.3, 1.08, -.86, .95); }, 1.34, .04), cat);
pasang(profil(s => { s.moveTo(-1.02, .26); s.lineTo(-.8, .98); s.quadraticCurveTo(-.2, 1.08, .4, 1.04); s.quadraticCurveTo(.9, 1.0, 1.02, .7); s.lineTo(1.06, .26); }, 1.2, .03), kaca).renderOrder = 5;
for (const z of [-.61, .61]) {
  for (const [x, r, t] of [[-.93, -.3, .8], [.02, 0, .82], [1.02, .08, .7]]) pasang(new THREE.CylinderGeometry(.035, .035, t, 10), cat, x, .62, z, 0, 0, r);
  pasang(new THREE.BoxGeometry(2.05, .045, .03), krom, .02, .2, z * 1.075);
  pasang(new THREE.BoxGeometry(1.8, .13, .05), gelap, .05, -.33, z * 1.02);
  for (let i = 0; i < 9; i++) pasang(new THREE.SphereGeometry(.018, 8, 6), krom, -.8 + i * .22, .1, z * 1.068);
  pasang(new THREE.CylinderGeometry(.13, .13, 1.0, 20), kuningan, .55, .0, z * 1.23, 0, 0, Math.PI / 2);
  for (const x of [.05, 1.05]) pasang(new THREE.SphereGeometry(.13, 18, 12), kuningan, x, 0, z * 1.23);
  for (const x of [.3, .8]) pasang(new THREE.TorusGeometry(.135, .018, 8, 24), gelap, x, 0, z * 1.23, 0, Math.PI / 2);
  pasang(new THREE.CylinderGeometry(.15, .12, .16, 24), krom, -1.24, .06, z * .6, 0, 0, Math.PI / 2);
  pasang(new THREE.SphereGeometry(.125, 20, 12, 0, 7, 0, 1.2), lampu, -1.28, .06, z * .6, 0, 0, Math.PI / 2);
}
function roda(x, z) {
  const g = new THREE.Group(); g.position.set(x, -.46, z); badan.add(g);
  pasang(new THREE.TorusGeometry(.2, .085, 14, 36), gelap, 0, 0, 0, 0, 0, 0, g);
  pasang(new THREE.CylinderGeometry(.16, .16, .1, 24), krom, 0, 0, 0, Math.PI / 2, 0, 0, g);
  pasang(new THREE.SphereGeometry(.06, 12, 8), cat, 0, 0, .06, 0, 0, 0, g);
}
roda(-.86, 0); roda(.74, .56); roda(.74, -.56);
pasang(new THREE.TorusGeometry(.33, .05, 8, 24, Math.PI), cat, -.86, -.44, 0).scale.z = 3.4;
// Penyelam berhelm kuningan
pasang(new THREE.CapsuleGeometry(.2, .26, 6, 16), new THREE.MeshStandardMaterial({ color: 0x7c6a4c, roughness: .9 }), -.3, .36, 0);
pasang(new THREE.SphereGeometry(.21, 28, 20), kuningan, -.32, .76, 0);
pasang(new THREE.CylinderGeometry(.19, .23, .08, 24), kuningan, -.32, .57, 0);
for (const a of [0, 1.15, -1.15]) {
  const x = -.32 - Math.cos(a) * .19, z = Math.sin(a) * .19;
  pasang(new THREE.TorusGeometry(.088, .02, 8, 24), kuningan, x, .77, z, 0, Math.PI / 2 + a);
  pasang(new THREE.CircleGeometry(.085, 24), new THREE.MeshStandardMaterial({ color: 0x0c2226, roughness: .05, metalness: .6, side: THREE.DoubleSide }), x, .77, z, 0, Math.PI / 2 + a);
}
pasang(new THREE.TorusGeometry(.17, .018, 8, 28), gelap, -.72, .48, 0, 0, Math.PI / 2 - .3);
pasang(new THREE.BoxGeometry(.5, .5, .95), gelap, .55, .45, 0);
// Periskop dan baling-baling
pasang(new THREE.CylinderGeometry(.045, .045, .5, 14), kuningan, .45, 1.36, 0);
pasang(new THREE.CylinderGeometry(.06, .06, .26, 14), kuningan, .37, 1.6, 0, 0, 0, Math.PI / 2);
pasang(new THREE.TorusGeometry(.34, .035, 10, 40), krom, 1.42, .0, 0, 0, Math.PI / 2);
const baling = new THREE.Group(); baling.position.set(1.42, 0, 0); badan.add(baling);
for (let i = 0; i < 3; i++) { const b = pasang(new THREE.SphereGeometry(.15, 14, 8), kuningan, 0, Math.cos(i * 2.094) * .17, Math.sin(i * 2.094) * .17, i * 2.094, .5, 0, baling); b.scale.set(.16, 1, .5); }
pasang(new THREE.CylinderGeometry(.05, .07, .3, 14), krom, 1.32, 0, 0, 0, 0, Math.PI / 2);
const sorot = new THREE.SpotLight(0xfff0cc, 0, 34, .5, .7, 1.2);
sorot.position.set(-1.35, .05, 0); sorot.target.position.set(-9, -1.4, -3.4);
const pijar = new THREE.PointLight(0xbfeaff, 0, 9, 1.4); pijar.position.set(-.4, 1.8, 3);
bajaj.add(sorot, sorot.target, pijar);
const matSinar = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: "varying float a;varying vec3 n,e;void main(){a=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}",
  fragmentShader: "varying float a;varying vec3 n,e;uniform float k;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(vec3(1.,.93,.74)*k*pow(a,2.2)*pow(f,1.6),1.);}" });
{ const g = new THREE.ConeGeometry(1.5, 6.5, 40, 1, true).translate(0, -3.25, 0); pasang(g, matSinar, -1.3, .06, .1, 0, 0, -Math.PI / 2 + .12); }

/* ---------- Kapal pinisi ---------- */
const kapal = new THREE.Group();
scene.add(kapal);
{
  const papan = tekstur(256, (u, v) => { const s = (v * 10) % 1, g = (.62 + lapis(u * 4, v * 60, 3, 4) * .7) * (s < .07 ? .35 : 1) * (.85 + .3 * kisi[Math.floor(v * 10)]); return [128 * g, 74 * g, 42 * g]; }, true);
  const kayu = new THREE.MeshStandardMaterial({ map: papan, roughness: .62, side: THREE.DoubleSide, envMapIntensity: .5 });
  const nu = 60, nv = 16, pos = [], uv = [], idx = [];
  const titik = (u, v) => { // u: buritan ke haluan, v: lunas ke geladak, dua sisi
    const x = (u - .5) * 7, s = Math.abs(v * 2 - 1), l = Math.pow(Math.sin(Math.PI * Math.min(1, .1 + u * .9)), .62) * .85 * (u > .97 ? .2 : 1);
    const atas = .72 + 1.5 * Math.pow(Math.abs(u - .42), 2.1) * (u > .42 ? 2.1 : 1.5), bawah = -.5 + .9 * Math.pow(Math.abs(u - .45) * 1.9, 5);
    return [x + (u > .5 ? (u - .5) * s * 1.1 : 0), bawah + (atas - bawah) * s ** 1.3, Math.sign(v - .5) * l * Math.pow(s, .5)];
  };
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { pos.push(...titik(i / nu, j / nv)); uv.push(i / nu * 3, Math.abs(j / nv * 2 - 1)); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  kapal.add(new THREE.Mesh(g, kayu));
  const garis = [0, 1].map(v => new THREE.CatmullRomCurve3([...Array(20)].map((_, i) => new THREE.Vector3(...titik(i / 19, v)))));
  const putih = new THREE.MeshStandardMaterial({ color: 0xf1e6d2, roughness: .6 });
  garis.forEach(k => kapal.add(new THREE.Mesh(new THREE.TubeGeometry(k, 60, .055, 8), putih)));
  const batang = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r * .7, r, A.distanceTo(B), 10), kayu); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); kapal.add(m); };
  pasang(new THREE.BoxGeometry(4.4, .06, 1.3), kayu, -.3, .62, 0, 0, 0, 0, kapal);
  pasang(new THREE.BoxGeometry(1.5, .5, .85), putih, -1.7, .95, 0, 0, 0, 0, kapal);
  pasang(new THREE.BoxGeometry(1.7, .06, 1.0), kayu, -1.7, 1.23, 0, 0, 0, 0, kapal);
  for (let i = 0; i < 4; i++) pasang(new THREE.BoxGeometry(.2, .2, .87), gelap, -2.2 + i * .33, 1.0, 0, 0, 0, 0, kapal);
  batang([.7, .4, 0], [.62, 5.6, 0], .08); batang([-1.0, .4, 0], [-1.08, 4.9, 0], .07); batang([3.0, 1.2, 0], [5.3, 2.0, 0], .07);
  const kain = tekstur(128, (u, v) => { const g = (.9 + .12 * lapis(u * 8, v * 8, 4, 8)) * ((u * 8) % 1 < .05 ? .86 : 1); return [250 * g, 238 * g, 214 * g]; }, true);
  const layarMat = new THREE.MeshStandardMaterial({ map: kain, roughness: .9, side: THREE.DoubleSide, emissive: 0xffb070, emissiveIntensity: .1 });
  const kembang = (a, b, c, d, isi) => { // kain empat sudut yang menggembung tertiup angin
    const q = new THREE.PlaneGeometry(1, 1, 14, 14), p = q.attributes.position, V = [a, b, c, d];
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = p.getY(i) + .5, k = n => (V[0][n] * (1 - u) + V[1][n] * u) * (1 - v) + (V[3][n] * (1 - u) + V[2][n] * u) * v; p.setXYZ(i, k(0), k(1), Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * .8 + .15)) * isi); }
    q.computeVertexNormals(); kapal.add(new THREE.Mesh(q, layarMat));
  };
  kembang([-.95, 1.5], [.55, 1.35], [.55, 4.2], [-.6, 4.6], .5);
  kembang([-3.5, 1.7], [-1.15, 1.4], [-1.15, 3.7], [-2.9, 4.1], .5);
  kembang([-.5, 4.7], [.52, 4.3], [.6, 5.5], [.55, 5.5], .2);
  kembang([-2.7, 4.15], [-1.12, 3.8], [-1.1, 4.8], [-1.15, 4.8], .2);
  for (const [k, t] of [[2.9, 3.9], [3.9, 4.7], [5.1, 5.45]]) kembang([k - 1.7, 1.75 + (k - 2.9) * .25], [k, 1.3 + (k - 2.9) * .3], [.72, t], [.7, t - .05], .35);
}

/* ---------- Hewan ---------- */
// [jenis, kedalaman (m), jumlah, panjang, z, laju]
const PENGHUNI = [["kakap", 350, 16, .75, -4, .5], ["barramundi", 1050, 7, 1.5, -3.5, .38], ["gurita", 1850, 1, 2.6, -3, .16], ["ubur", 2650, 7, .9, -4, .08], ["hiu", 3500, 1, 6.2, -6.5, .75],
  ["barramundi", 4150, 5, 1.7, -4, .3], ["ubur", 4850, 9, 1, -4.5, .07], ["hiu", 5650, 1, 7, -7, .6], ["ubur", 6400, 10, .8, -4, .06], ["gurita", 6950, 1, 2.8, -3.2, .1]];
const hewan = [], campuran = [];
let perlu = true; // paksa gambar ulang saat mode "kurangi gerakan"
let W = 5;
const tambah = (obj, i, [, m, n, , z, laju]) => {
  const g = new THREE.Group(); g.add(obj); scene.add(g);
  const arah = m % 200 ? -1 : 1, s = n > 1 ? 1 : 0;
  hewan.push({ g, arah, laju: laju * (1 + s * rnd() * .15), y: yKamera(m) - 2 + s * (rnd() - .4) * 3.6, z: z - s * rnd() * 4, fase: s * (rnd() - .5) * 5 + (m % 700) / 200, i });
};
const siap = (gltf, panjang, putar) => {
  const o = SkeletonUtils.clone(gltf.scene), bungkus = new THREE.Group();
  o.updateMatrixWorld(true);
  const kotak = new THREE.Box3().setFromObject(o), u = kotak.getSize(new THREE.Vector3()), k = panjang / Math.max(u.x, u.y, u.z);
  const isi = new THREE.Group(); isi.add(o); isi.scale.setScalar(k); isi.position.copy(kotak.getCenter(new THREE.Vector3())).multiplyScalar(-k);
  bungkus.add(isi); bungkus.rotation.y = putar;
  bungkus.traverse(x => { x.frustumCulled = false; });
  return bungkus;
};
const loader = new GLTFLoader().setPath("model/");
// Tekstur lewat <img>, bukan fetch(blob:), supaya lolos aturan keamanan halaman yang ketat.
loader.register(parser => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager); return { name: "tekstur-img" }; });
const muat = (nama, fn) => loader.loadAsync(nama + ".glb").then(g => PENGHUNI.filter(p => p[0] === nama).forEach(p => { for (let i = 0; i < p[2]; i++) fn(g, p, i); })).then(() => { perlu = true; }).catch(e => console.warn("Model gagal dimuat:", nama, e));

const waktuRenang = { value: 0 };
const renang = g => g.scene.traverse(o => { if (o.isMesh) o.material.onBeforeCompile = s => {
  s.uniforms.wr = waktuRenang;
  s.vertexShader = "uniform float wr;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat ek=smoothstep(.5,-1.,transformed.z);transformed.x+=sin(transformed.z*2.6+wr*7.+modelMatrix[3].y*9.)*(.02+.16*ek*ek);");
}; });
for (const nama of ["kakap", "barramundi"]) muat(nama, (g, p, i) => { if (!g.renang) { g.renang = 1; renang(g); } tambah(siap(g, p[3] * (.8 + rnd() * .4), Math.PI / 2), i, p); });
muat("hiu", (g, p, i) => {
  const o = siap(g, p[3], Math.PI / 2), mix = new THREE.AnimationMixer(o);
  mix.clipAction(g.animations[0]).play(); campuran.push(mix); tambah(o, i, p);
});
const lengan = [];
muat("gurita", (g, p, i) => {
  const o = siap(g, p[3], .5);
  o.traverse(b => { if (b.isBone && !/head|root|eye/i.test(b.name)) lengan.push({ b, q: b.quaternion.clone(), f: lengan.length }); });
  tambah(o, i, p); hewan.at(-1).diam = 1;
});

/* Ubur-ubur: kubah tembus cahaya yang berdenyut */
const uUbur = { t: { value: 0 }, nyala: { value: .5 } };
const matUbur = (r, g, b) => new THREE.ShaderMaterial({ uniforms: { ...uUbur, w: { value: new THREE.Color(r, g, b) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float t;varying vec3 n,e;varying float h;varying vec2 u;void main(){vec3 p=position;h=p.y;u=uv;float f=modelMatrix[3].x*.0+modelMatrix[3].z*3.;
   float d=sin(t*2.2+f);
   if(p.y>-.02)p.xz*=1.+d*.12*(1.-p.y*1.8);
   else{float k=-p.y;p.x+=sin(k*3.2-t*1.7+f+uv.x*20.)*.13*k;p.z+=cos(k*2.7-t*1.4+f+uv.x*31.)*.12*k;p.xz*=1.+d*.08;}
   vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-q.xyz;gl_Position=projectionMatrix*q;}`,
  fragmentShader: `uniform vec3 w;uniform float nyala;varying vec3 n,e;varying float h;varying vec2 u;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));
   float a=h>-.02?.10+.85*pow(f,2.2)+.16*smoothstep(.75,1.,abs(sin(u.x*50.3)))*(1.-h):.38*(1.-smoothstep(.2,2.1,-h));
   gl_FragColor=vec4(mix(w,vec3(1.),pow(f,4.)*.5)*a*nyala,1.);}` });
const kubah = new THREE.LatheGeometry([...Array(22)].map((_, i) => { const a = i / 21 * 1.75; return new THREE.Vector2(Math.sin(a) * .5, Math.max(-.015, Math.cos(a) * .42 + .05)); }), 40);
const sulur = [...Array(18)].map((_, i) => {
  const a = i / 18 * 6.283, dalam = i % 3 === 0, r = dalam ? .12 : .44, p = dalam ? 1.3 : 1.7 + kisi[i] * .5, g = new THREE.CylinderGeometry(dalam ? .05 : .008, .004, p, 5, 22, true);
  g.translate(Math.cos(a) * r, -p / 2 - .03, Math.sin(a) * r);
  const u = g.attributes.uv; for (let j = 0; j < u.count; j++) u.setX(j, i / 18);
  return g;
});
const tubuhUbur = mergeGeometries([kubah, ...sulur]);
const warnaUbur = [matUbur(.95, .5, .62), matUbur(.45, .75, 1), matUbur(.72, .5, 1)];
PENGHUNI.filter(p => p[0] === "ubur").forEach(p => { for (let i = 0; i < p[2]; i++) {
  const o = new THREE.Group(), mat = warnaUbur[(i + p[1] / 50) % 3];
  const badanUbur = new THREE.Mesh(tubuhUbur, mat); badanUbur.renderOrder = 4; badanUbur.frustumCulled = false; o.add(badanUbur);
  o.scale.setScalar(p[3] * (.6 + rnd() * .8)); o.rotation.z = (rnd() - .5) * .5;
  tambah(o, i, p); Object.assign(hewan.at(-1), { diam: 1, x: ((i + .5) / p[2] * 2 - 1) * 1.15 });
} });

/* ---------- Putaran gambar ---------- */
let mutu = 1, bingkai = 0, lama = 0;
// Kalau rata-rata di bawah 30 fps, turunkan resolusi bertahap.
function hemat(dt) {
  lama += dt;
  if (++bingkai < 45) return;
  if (lama / bingkai > 1 / 30 && mutu > .5) { mutu *= .8; ukuran(); }
  bingkai = lama = 0;
}
function ukuran() {
  const w = innerWidth, h = innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75) * mutu);
  perlu = true;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  uni.asp.value = w / h; W = 5 * w / h;
  kiri.position.x = -W - 1.2; kanan.position.x = W + 1.2;
  bajaj.scale.setScalar(THREE.MathUtils.clamp(W * .36, .78, 1.12));
  kapal.scale.setScalar(THREE.MathUtils.clamp(W * .27, .62, 1));
  kapal.position.set(-W * .42, -.02, -4);
}
addEventListener("resize", ukuran);
let kini = window.kedalaman || 0, laju = 0, lalu = 0, t = 3;
const warna = new THREE.Color();
function gambar(ms) {
  requestAnimationFrame(gambar);
  const dt = Math.min(.05, (ms - lalu) / 1000); lalu = ms;
  const tuju = window.kedalaman || 0, pelan = tenang.matches;
  if (pelan && !perlu && kini === tuju) return;
  perlu = false;
  if (!pelan) { t += dt; hemat(dt); }
  if (pelan) { kini = tuju; laju = 0; }
  else { // pegas teredam kritis: berangkat dan berhenti dengan halus
    laju += ((tuju - kini) * 4 - laju * 4) * dt; kini += laju * dt;
    if (Math.abs(tuju - kini) < .5 && Math.abs(laju) < 1) { kini = tuju; laju = 0; }
  }
  const cy = yKamera(kini), d = kini / 7000, terang = Math.exp(-d * 4.2);
  camera.position.set(0, cy, JARAK);
  uni.t.value = uUbur.t.value = waktuRenang.value = t; uni.cy.value = cy;
  scene.fog.color.setRGB(...warnaAir(Math.max(0, 1.5 - cy) / DASAR), THREE.SRGBColorSpace);
  scene.fog.near = 15 - 4 * Math.min(1, d * 6);
  const senja = THREE.MathUtils.clamp(1 - d * 14, 0, 1);
  matahari.color.copy(warna.setRGB(.5 + .5 * senja, .85, 1 - .35 * senja)); matahari.intensity = .12 + 3.4 * terang;
  langit.color.setRGB(.45 + .5 * senja, .85, .95); langit.intensity = .1 + 1.5 * terang;
  scene.environmentIntensity = .1 + .75 * terang;
  sorot.intensity = 260 * (1 - terang) ** 1.5; pijar.intensity = 14 * (1 - terang);
  matSinar.uniforms.k.value = .05 + .3 * (1 - terang); uUbur.nyala.value = .45 + .5 * d;

  bajaj.position.set(W > 4 ? .3 : .12, cy - 3.15 + Math.sin(t * 1.1) * .09, 0);
  bajaj.rotation.set(Math.sin(t * .7) * .03, .5 + Math.sin(t * .4) * .06, THREE.MathUtils.clamp(laju / 5000, -.05, .3) + Math.sin(t * .9) * .025);
  baling.rotation.x = t * 9;
  kapal.visible = kini < 1000;
  kapal.position.y = -.05 + Math.sin(t * .9) * .05; kapal.rotation.set(Math.sin(t * .6) * .025, .32, Math.sin(t * .8) * .02);

  const ps = salju.geometry.attributes.position;
  for (let i = 0; i < N; i++) { const a = asal[i], y = (((a[1] - t * .08 - cy) % 14) + 14) % 14 - 7 + cy; ps.setXYZ(i, a[0] + Math.sin(t * .3 + a[3]) * .3, y > -.3 ? -99 : y, a[2]); }
  ps.needsUpdate = true;
  salju.material.opacity = .3 + .3 * d;
  for (const g of gelembung) {
    const u = g.userData; u.umur += dt;
    if (u.umur > 2.8) { u.umur = Math.random() * .4; u.r = .02 + Math.random() * .06; g.position.copy(bajaj.position); g.position.x += 1.25 * bajaj.scale.x + Math.random() * .3; g.position.y += .1; g.position.z += (Math.random() - .5) * .5; }
    g.position.y += dt * (1 + u.r * 9); g.position.x += Math.sin(t * 5 + u.r * 200) * dt * .25;
    g.scale.setScalar(g.position.y > -.1 ? 0 : (u.r || 0) * Math.min(1, u.umur * 4));
  }
  for (const h of hewan) {
    if (!(h.g.visible = Math.abs(h.y - cy) < 11)) continue;
    const span = W * (JARAK - h.z) / JARAK * 2 + 9;
    if (h.diam) h.g.position.set((h.x ?? h.arah * .52) * W + Math.sin(t * h.laju * 2 + h.i) * .4, h.y + Math.sin(t * .5 + h.i * 2) * .3, h.z);
    else {
      // Mulai dari tengah layar, berenang keluar, lalu muncul lagi dari sisi seberang.
      const s = (((t * h.laju + h.fase + span / 2) % span) + span) % span - span / 2;
      h.g.position.set(s * h.arah, h.y + Math.sin(t * .6 + h.i) * .15, h.z); h.g.rotation.y = h.arah > 0 ? 0 : Math.PI;
    }
  }
  const e = new THREE.Euler(), q = new THREE.Quaternion();
  for (const l of lengan) l.b.quaternion.copy(l.q).multiply(q.setFromEuler(e.set(Math.sin(t * 1.3 + l.f * .7) * .09, 0, Math.cos(t * 1.1 + l.f * .5) * .09)));
  campuran.forEach(m => m.update(dt));
  renderer.render(scene, camera);
}
ukuran();
document.body.prepend(renderer.domElement);
document.body.classList.add("tigade");
requestAnimationFrame(gambar);
