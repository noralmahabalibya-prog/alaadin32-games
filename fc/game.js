import * as THREE from "three";

// =====================================================================
//  كورة 3D — v2. Original code & procedural assets by/for علاء الدين.
// =====================================================================
const $ = (id) => document.getElementById(id);
const stage = $("stage"), canvas = $("game");
const ui = {
  hud: $("hud"), banner: $("banner"), menu: $("menuScreen"), pause: $("pauseScreen"), half: $("halfScreen"), end: $("endScreen"),
  touch: $("touch"), powerWrap: $("powerWrap"), powerBar: $("powerBar"), loadErr: $("loadErr"), replayTag: $("replayTag"),
  atk: $("tbtnsAttack"), def: $("tbtnsDefend"),
};

// ---------------- constants ----------------
const PL = 105, PW = 68;            // pitch length / width (m)
const HL = PL / 2, HW = PW / 2;
const GOAL_HALF = 3.66, GOAL_H = 2.44, GOAL_D = 2.0;
const BALL_R = 0.11 * 1.35;         // slightly enlarged for visibility
const GRAV = 9.81;

const TEAMS = [
  { id: "lby", name: "ليبيا", short: "LBY", shirt: "#239b4c", shirt2: "#239b4c", shorts: "#ffffff", socks: "#239b4c", pattern: "solid", gk: "#f2c200", num: "#ffffff" },
  { id: "mar", name: "المغرب", short: "MAR", shirt: "#c1272d", shirt2: "#c1272d", shorts: "#0a6b3c", socks: "#c1272d", pattern: "solid", gk: "#9aa0a6", num: "#ffffff" },
  { id: "egy", name: "مصر", short: "EGY", shirt: "#d21f2b", shirt2: "#d21f2b", shorts: "#f4f4f4", socks: "#1a1a1a", pattern: "solid", gk: "#2fbf71", num: "#ffffff" },
  { id: "ksa", name: "السعودية", short: "KSA", shirt: "#f4f4f4", shirt2: "#f4f4f4", shorts: "#f4f4f4", socks: "#f4f4f4", pattern: "trim", trim: "#0b6b3c", gk: "#f28c28", num: "#0b6b3c" },
  { id: "wht", name: "الملكي الأبيض", short: "WHT", shirt: "#f7f7f7", shirt2: "#f7f7f7", shorts: "#f7f7f7", socks: "#f7f7f7", pattern: "trim", trim: "#c9a227", gk: "#1f2937", num: "#1f2a44" },
  { id: "blg", name: "الأحمر والأزرق", short: "BLG", shirt: "#a50044", shirt2: "#004d98", shorts: "#004d98", socks: "#a50044", pattern: "stripes", gk: "#84cc16", num: "#f2c200" },
  { id: "drk", name: "الداكن", short: "DRK", shirt: "#1d2746", shirt2: "#1d2746", shorts: "#141a30", socks: "#1d2746", pattern: "solid", gk: "#f97316", num: "#ffffff" },
];
const NAMES = {
  lby: ["الفيتوري", "العائب", "صولة", "الشلوي", "المنير", "الزوي", "البدري", "الورفلي", "بن علي", "المقصبي", "الترهوني"],
  mar: ["بونو", "حكيمي", "مزراوي", "أمرابط", "أوناحي", "دياز", "النصيري", "رحيمي", "سايس", "أغرد", "زيyech"],
  egy: ["الشناوي", "صلاح", "مرموش", "النني", "عبد المنعم", "هاني", "فتوح", "تريزيجيه", "زيزو", "حمدي", "أشرف"],
  ksa: ["العويس", "البريك", "الشهراني", "كنو", "سالم", "فراس", "الغنام", "الشنقيطي", "ناصر", "مصعب", "عبد الإله"],
  wht: ["الحارس", "كارفخال", "ميليتاو", "رودريغو", "بيلينغهام", "فالفيردي", "فينيسيوس", "مبابي", "تشواميني", "كامافينغا", "غونزالو"],
  blg: ["الحارس", "كوندي", "أراوخو", "كوبارسي", "بيدري", "غافي", "رافينيا", "ليفاندوفسكي", "يامال", "فيران", "أولمو"],
  drk: ["الحارس", "سالم", "عادل", "ماجد", "كريم", "يوسف", "حمزة", "أنس", "طارق", "بلال", "سفيان"],
};
NAMES.mar[10] = "زياش";
const NUMS = [1, 2, 4, 5, 6, 8, 10, 7, 9, 11, 17];

// 4-3-3 formation, team attacking +x. [role, x, z]
const FORM = [
  ["gk", -49, 0],
  ["def", -36, -24], ["def", -39, -8], ["def", -39, 8], ["def", -36, 24],
  ["mid", -20, -15], ["mid", -23, 0], ["mid", -20, 15],
  ["fwd", -8, -24], ["fwd", -4, 0], ["fwd", -8, 24],
];

const settings = { home: "lby", away: "blg", diff: 1, len: 4, quality: "auto" };
try { Object.assign(settings, JSON.parse(localStorage.getItem("fc3d_settings") || "{}")); } catch (e) {}
const isCoarse = matchMedia("(pointer: coarse)").matches || Math.min(screen.width, screen.height) < 900;
function highQuality() {
  if (settings.quality === "high") return true;
  if (settings.quality === "low") return false;
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  return !isCoarse && mem >= 4 && cores >= 4;
}
const HIGHQ = highQuality();

// ---------------- renderer ----------------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
} catch (e) { ui.loadErr.hidden = false; throw e; }
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 600);

function applyQuality() {
  const high = HIGHQ;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, high ? 1.75 : 1.0));
  sun.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  resize();
}

// sky
{
  const skyTex = (() => {
    const c = document.createElement("canvas"); c.width = 8; c.height = 256;
    const g = c.getContext("2d");
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, "#1b2a4a"); grd.addColorStop(0.55, "#3b4f78"); grd.addColorStop(1, "#8d9bb8");
    g.fillStyle = grd; g.fillRect(0, 0, 8, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 16, 12), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }));
  scene.add(sky);
}
scene.fog = new THREE.Fog(0x6d7a99, 220, 480);

scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x3f6b38, 1.25));
const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
const fill = new THREE.DirectionalLight(0xc9dcff, 0.45); fill.position.set(30, 40, 60); scene.add(fill);
sun.position.set(-40, 70, -50);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 55, bottom: -55, near: 10, far: 220 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 2.5;
scene.add(sun);
scene.add(sun.target);

function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

// ---------------- pitch ----------------
const pitchTex = canvasTexture(3072, 2048, (g, w, h) => {
  const mx = 150, mz = 150;
  const sx = (w - mx * 2) / PL, sz = (h - mz * 2) / PW;
  const X = (x) => mx + (x + HL) * sx, Z = (z) => mz + (z + HW) * sz;
  g.fillStyle = "#34542e"; g.fillRect(0, 0, w, h);
  // mowing stripes along the length
  const stripes = 18;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 ? "#3e6135" : "#34542e";
    g.fillRect(mx + ((w - mx * 2) / stripes) * i, 0, (w - mx * 2) / stripes + 1, h);
  }
  // grass noise
  for (let i = 0; i < 60000; i++) {
    const x = Math.random() * w, y = Math.random() * h;
    g.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,40,0,.06)";
    g.fillRect(x, y, 2, 3);
  }
  // large-scale tonal variation
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 40 + Math.random() * 160;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, Math.random() < 0.5 ? "rgba(255,255,200,.035)" : "rgba(0,30,0,.05)"); grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  // wear near goal mouths and centre
  for (const [wx, wz, rx, rz] of [[-HL + 3, 0, 7, 9], [HL - 3, 0, 7, 9], [0, 0, 6, 6], [-HL + 11, 0, 2, 2], [HL - 11, 0, 2, 2]]) {
    const grd = g.createRadialGradient(X(wx), Z(wz), 0, X(wx), Z(wz), rx * sx);
    grd.addColorStop(0, "rgba(150,125,70,.30)"); grd.addColorStop(0.6, "rgba(140,120,70,.12)"); grd.addColorStop(1, "rgba(0,0,0,0)");
    g.save(); g.translate(X(wx), Z(wz)); g.scale(1, (rz * sz) / (rx * sx)); g.translate(-X(wx), -Z(wz));
    g.fillStyle = grd; g.beginPath(); g.arc(X(wx), Z(wz), rx * sx, 0, Math.PI * 2); g.fill(); g.restore();
  }
  g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 3.4;
  const rect = (x1, z1, x2, z2) => g.strokeRect(Math.min(X(x1), X(x2)), Math.min(Z(z1), Z(z2)), Math.abs(x2 - x1) * sx, Math.abs(z2 - z1) * sz);
  rect(-HL, -HW, HL, HW);
  g.beginPath(); g.moveTo(X(0), Z(-HW)); g.lineTo(X(0), Z(HW)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 9.15 * sx, 0, Math.PI * 2); g.stroke();
  for (const s of [-1, 1]) {
    rect(s * HL, -20.16, s * (HL - 16.5), 20.16);
    rect(s * HL, -9.16, s * (HL - 5.5), 9.16);
    g.beginPath();
    if (s < 0) g.arc(X(-HL + 11), Z(0), 9.15 * sx, -0.93, 0.93);
    else g.arc(X(HL - 11), Z(0), 9.15 * sx, Math.PI - 0.93, Math.PI + 0.93);
    g.stroke();
  }
  g.fillStyle = "#fff";
  for (const [x, z] of [[0, 0], [-HL + 11, 0], [HL - 11, 0]]) { g.beginPath(); g.arc(X(x), Z(z), 4, 0, Math.PI * 2); g.fill(); }
  for (const [x, z, a0] of [[-HL, -HW, 0], [-HL, HW, -Math.PI / 2], [HL, -HW, Math.PI / 2], [HL, HW, Math.PI]]) {
    g.beginPath(); g.arc(X(x), Z(z), 1 * sx, a0, a0 + Math.PI / 2); g.stroke();
  }
});
{
  const gw = PL + (300 / ((3072 - 300) / PL)), gh = PW + (300 / ((2048 - 300) / PW));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.92, metalness: 0.0 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const surround = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: 0x2b3038 }));
  surround.rotation.x = -Math.PI / 2; surround.position.y = -0.03; surround.receiveShadow = true;
  scene.add(surround);
}

// ---------------- stadium ----------------

// =====================================================================
//  v3 graphics: stadium bowl with instanced crowd
// =====================================================================
const crowdTime = { value: 0 };
const crowdAnim = [];
{
  const concreteMat = new THREE.MeshLambertMaterial({ color: 0x555c6b });
  const stepMat = new THREE.MeshLambertMaterial({ color: 0x3a1d24 });
  const people = [];
  const banners = [];
  function addStand(len, rows, y0, rise, depth, rot, px, pz, aisle) {
    const grp = new THREE.Group();
    grp.rotation.y = rot; grp.position.set(px, 0, pz);
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const toWorld = (x, y, z) => [px + x * cos + z * sin, y, pz - x * sin + z * cos];
    for (let i = 0; i < rows; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, rise, depth), [concreteMat, concreteMat, stepMat, stepMat, concreteMat, concreteMat]);
      m.position.set(0, y0 + rise * i + rise / 2, -depth * i - depth / 2);
      m.receiveShadow = true;
      grp.add(m);
      const n = Math.floor(len / 0.6);
      for (let k = 0; k < n; k++) {
        const x = -len / 2 + 0.3 + k * 0.6 + (Math.random() - 0.5) * 0.12;
        const ax = (x + len / 2) % aisle;
        if (ax < 0.9) continue;
        if (Math.random() < 0.05) continue;
        const [wx, wy, wz] = toWorld(x, y0 + rise * (i + 1), -depth * i - depth * 0.5);
        people.push({ x: wx, y: wy, z: wz, ry: rot + Math.PI });
      }
    }
    // back wall
    const bw = new THREE.Mesh(new THREE.BoxGeometry(len, y0 + rise * rows + 1.2, 0.8), concreteMat);
    bw.position.set(0, (y0 + rise * rows + 1.2) / 2, -depth * rows - 0.4);
    grp.add(bw);
    scene.add(grp);
    return { grp, top: y0 + rise * rows, back: -depth * rows, toWorld };
  }
  const farZ = -HW - 7;
  const fl = addStand(PL + 44, 15, 0.2, 0.6, 0.85, 0, 0, farZ, 15);
  const upperZ = farZ - 15 * 0.85 - 2.4;
  const fu = addStand(PL + 58, 18, 11.6, 0.8, 0.9, 0, 0, upperZ, 15);
  // front wall of lower tier
  const fw = new THREE.Mesh(new THREE.BoxGeometry(PL + 44, 1.0, 0.4), concreteMat); fw.position.set(0, 0.5, farZ + 0.2); scene.add(fw);
  // near side
  addStand(PL + 44, 13, 0.2, 0.6, 0.85, Math.PI, 0, HW + 7, 15);
  addStand(PL + 58, 14, 10.4, 0.8, 0.9, Math.PI, 0, HW + 7 + 13 * 0.85 + 2.4, 15);
  for (const s of [-1, 1]) {
    addStand(PW + 34, 15, 0.2, 0.6, 0.85, -s * Math.PI / 2, s * (HL + 8), 0, 15);
    addStand(PW + 46, 14, 11.6, 0.8, 0.9, -s * Math.PI / 2, s * (HL + 8 + 15 * 0.85 + 2.4), 0, 15);
  }
  // banners on the wall between tiers (far side) and flags in the upper tier
  const bannerCols = ["#b91c1c", "#1e3a8a", "#f8fafc", "#7f1d1d", "#0f172a", "#facc15"];
  for (let i = 0; i < 9; i++) {
    const x = -(PL + 40) / 2 + (i + 0.5) * ((PL + 40) / 9);
    const c = bannerCols[i % bannerCols.length];
    const t = canvasTexture(128, 64, (g, w, h) => {
      g.fillStyle = c; g.fillRect(0, 0, w, h);
      g.fillStyle = c === "#f8fafc" || c === "#facc15" ? "#111827" : "#ffffff";
      g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
      g.font = "900 30px Cairo, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "ltr";
      g.fillText(i % 2 ? "علاء الدين" : "alaadin32", w / 2, h / 2 + 2);
    });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.2, 8, 1), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
    b.position.set(x, 10.6, upperZ + 0.05);
    scene.add(b); banners.push(b);
  }
  // big flags in the upper tier crowd
  for (let i = 0; i < 6; i++) {
    const x = -50 + i * 20 + Math.random() * 6;
    const col = ["#dc2626", "#ffffff", "#dc2626", "#1d4ed8"][i % 4];
    const f = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3, 6, 1), new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide }));
    const zz = upperZ - 6;
    f.position.set(x, 11.6 + 0.8 * 7 + 1.6, zz);
    scene.add(f); banners.push(f);
  }

  // roof over far stands
  const roofBack = upperZ - 18 * 0.9 - 1;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(PL + 64, 0.7, 26), new THREE.MeshLambertMaterial({ color: 0x6b7280 }));
  roof.position.set(0, 29.5, roofBack + 11); scene.add(roof);
  const roofEdge = new THREE.Mesh(new THREE.BoxGeometry(PL + 64, 1.4, 0.8), new THREE.MeshLambertMaterial({ color: 0xd1d5db }));
  roofEdge.position.set(0, 29.2, roofBack + 24); scene.add(roofEdge);
  const roofUnder = new THREE.Mesh(new THREE.BoxGeometry(PL + 64, 0.2, 26), new THREE.MeshLambertMaterial({ color: 0x1f2430 }));
  roofUnder.position.set(0, 29.1, roofBack + 11); scene.add(roofUnder);
  // floodlight strips under roof edge
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = -6; i <= 6; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 0.3), lampMat);
    l.position.set(i * 10, 28.3, roofBack + 23.8); scene.add(l);
  }
  // floodlight towers at corners
  const towerMat = new THREE.MeshLambertMaterial({ color: 0x8b93a3 });
  for (const sx of [-1, 1]) for (const sz of [-1]) {
    const tx = sx * (HL + 30), tz = sz * (HW + 34);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 40, 8), towerMat);
    pole.position.set(tx, 20, tz); scene.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 0.6), new THREE.MeshLambertMaterial({ color: 0x374151 }));
    panel.position.set(tx, 41, tz); panel.lookAt(0, 0, 0); scene.add(panel);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 0.2), lampMat);
      lamp.position.set((a - 1.5) * 2, (b - 0.5) * 2, 0.4);
      panel.add(lamp);
    }
  }

  // instanced crowd
  const count = people.length;
  const bodyGeo = new THREE.CapsuleGeometry(0.27, 0.46, 2, 6);
  bodyGeo.translate(0, 0.42, 0);
  const headGeo = new THREE.SphereGeometry(0.16, 6, 5);
  headGeo.translate(0, 0.9, 0);
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const headMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const heads = new THREE.InstancedMesh(headGeo, headMat, count);
  const shirts = ["#8e1b24", "#a3222c", "#6e141b", "#b3262f", "#c9c2bd", "#7a1a22", "#2a2230", "#9c1f28", "#d8d0c8", "#5c1219", "#3b2a33", "#a8262e", "#1f1a24", "#b8323a", "#8a4a3a", "#cfc6c0"];
  const skins = ["#f1c9a5", "#e0ac7e", "#c68a5b", "#a86b43", "#8d5524", "#5a3820"];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
  people.forEach((p, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.ry);
    const s = 0.95 + Math.random() * 0.15;
    sc.set(s * 1.15, s, s * 1.15);
    pos.set(p.x, p.y, p.z);
    m4.compose(pos, q, sc);
    bodies.setMatrixAt(i, m4); heads.setMatrixAt(i, m4);
    bodies.setColorAt(i, col.set(shirts[(Math.random() * shirts.length) | 0]));
    heads.setColorAt(i, col.set(Math.random() < 0.25 ? "#1a120b" : skins[(Math.random() * skins.length) | 0]));
  });
  bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
  bodies.frustumCulled = false; heads.frustumCulled = false;
  const sway = (mat) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = crowdTime;
      sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.y += max(0.0, sin(uTime * 2.2 + instanceMatrix[3][0] * 0.9 + instanceMatrix[3][2] * 1.3)) * 0.05;\ntransformed.x += sin(uTime * 1.3 + instanceMatrix[3][0] * 0.5) * 0.03;\n#endif");
    };
  };
  sway(bodyMat); sway(headMat);
  scene.add(bodies); scene.add(heads);
  window.__fcCrowd = { count, banners };
}
function updateCrowd(dt) {
  crowdTime.value += dt;
  const b = window.__fcCrowd && window.__fcCrowd.banners;
  if (b) { const t = crowdTime.value; b.forEach((m, i) => { m.rotation.y = Math.sin(t * 1.5 + i) * 0.08; }); }
}

{
  // ad boards
  const adTex = canvasTexture(2048, 96, (g, w, h) => {
    const cols = ["#0b1f4d", "#7f1d1d", "#111827", "#1e3a8a"];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[i % cols.length]; g.fillRect((w / 8) * i, 0, w / 8, h);
      g.fillStyle = i % 2 ? "#fde68a" : "#ffffff";
      g.font = "900 52px Cairo, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.direction = "ltr";
      g.fillText(i % 2 ? "alaadin32.com" : "ألعاب علاء الدين", (w / 8) * (i + 0.5), h / 2 + 3);
    }
  });
  const mkBoards = (len, horizontal) => {
    const t = adTex.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / 24, 1); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1.0, 0.25), new THREE.MeshBasicMaterial({ map: t }));
    if (!horizontal) m.rotation.y = Math.PI / 2;
    return m;
  };
  for (const z of [-HW - 4.5, HW + 4.5]) { const b = mkBoards(PL + 10, true); b.position.set(0, 0.5, z); scene.add(b); }
  // LED glow strip along the top of the far boards
  const glow = new THREE.Mesh(new THREE.BoxGeometry(PL + 10, 0.08, 0.3), new THREE.MeshBasicMaterial({ color: 0x93c5fd }));
  glow.position.set(0, 1.03, -HW - 4.5); scene.add(glow);
  for (const x of [-HL - 5, HL + 5]) { const b = mkBoards(PW + 8, false); b.position.set(x, 0.5, 0); scene.add(b); }

  // corner flags
  const flagTex = canvasTexture(32, 32, (g) => { g.fillStyle = "#f59e0b"; g.fillRect(0, 0, 32, 32); g.fillStyle = "#fde68a"; g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16); });
  for (const [x, z] of [[-HL, -HW], [-HL, HW], [HL, -HW], [HL, HW]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 5), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    pole.position.set(x, 0.75, z); scene.add(pole);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), new THREE.MeshLambertMaterial({ map: flagTex, side: THREE.DoubleSide }));
    f.position.set(x + 0.23, 1.32, z); scene.add(f);
  }
}

// ---------------- goals ----------------
const netTex = canvasTexture(64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 1.6;
  for (let i = 0; i <= w; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
});
netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
const goals = {};
function buildGoal(side) {
  const grp = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const post = new THREE.CylinderGeometry(0.06, 0.06, GOAL_H, 10);
  for (const z of [-GOAL_HALF, GOAL_HALF]) {
    const p = new THREE.Mesh(post, postMat); p.position.set(0, GOAL_H / 2, z); p.castShadow = true; grp.add(p);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, GOAL_HALF * 2 + 0.12, 10), postMat);
  bar.rotation.x = Math.PI / 2; bar.position.set(0, GOAL_H, 0); bar.castShadow = true; grp.add(bar);
  const nm = () => {
    const t = netTex.clone(); t.needsUpdate = true;
    return new THREE.MeshLambertMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.85 });
  };
  // back net: subdivided plane so it can bulge
  const backGeo = new THREE.PlaneGeometry(GOAL_HALF * 2, GOAL_H + 0.3, 16, 8);
  backGeo.rotateY(Math.PI / 2);
  const back = new THREE.Mesh(backGeo, nm());
  back.material.map.repeat.set(10, 3);
  back.position.set(side * GOAL_D, (GOAL_H + 0.3) / 2 - 0.0, 0);
  grp.add(back);
  const topGeo = new THREE.PlaneGeometry(GOAL_D, GOAL_HALF * 2, 6, 12);
  topGeo.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(topGeo, nm());
  top.material.map.repeat.set(3, 10);
  top.position.set(side * GOAL_D / 2, GOAL_H, 0);
  // slope slightly down to back bottom? keep flat-ish
  grp.add(top);
  for (const z of [-GOAL_HALF, GOAL_HALF]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_D, GOAL_H), nm());
    s.material.map.repeat.set(3, 3);
    s.position.set(side * GOAL_D / 2, GOAL_H / 2, z); grp.add(s);
  }
  grp.position.x = side * HL;
  scene.add(grp);
  goals[side] = { grp, back, base: backGeo.attributes.position.array.slice(), bulge: 0, bulgeZ: 0, bulgeY: 1 };
}
buildGoal(1); buildGoal(-1);
function updateNets(dt) {
  for (const side of [1, -1]) {
    const G_ = goals[side];
    G_.bulge = Math.max(0, G_.bulge - dt * 0.6);
    const pos = G_.back.geometry.attributes.position;
    const b = G_.base;
    for (let i = 0; i < pos.count; i++) {
      const y = b[i * 3 + 1], z = b[i * 3 + 2];
      const dz = z - G_.bulgeZ, dy = y - G_.bulgeY;
      const f = Math.exp(-(dz * dz + dy * dy) / 2.2);
      pos.setX(i, b[i * 3] + side * G_.bulge * 0.9 * f);
    }
    pos.needsUpdate = true;
  }
}

// ---------------- ball ----------------
const ballTex = canvasTexture(512, 256, (g, w, h) => {
  g.fillStyle = "#f8f8f8"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#141414";
  const pent = (x, y, r, rot = 0) => {
    g.beginPath();
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + rot + (k * Math.PI * 2) / 5; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; k ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.fill();
  };
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) pent((i + (j % 2) * 0.5) * (w / 6), (j + 0.5) * (h / 3), 17, j * 0.6);
  g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
    const x = (i + (j % 2) * 0.5) * (w / 6), y = (j + 0.5) * (h / 3);
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + j * 0.6 + (k * Math.PI * 2) / 5; g.beginPath(); g.moveTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17); g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.stroke(); }
  }
});
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 20, 14), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.45 }));
ballMesh.castShadow = true;
scene.add(ballMesh);
const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(BALL_R * 1.2, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
ballShadow.rotation.x = -Math.PI / 2; ballShadow.position.y = 0.01; scene.add(ballShadow);

// =====================================================================
//  Players
// =====================================================================
const SKINS = ["#f1c9a5", "#e0ac7e", "#c68a5b", "#a86b43", "#8d5524", "#6b3e22", "#4a2a17"];
const HAIRS = ["#1a120b", "#2b1d12", "#0d0d0d", "#3b2a1a", "#5a3a1e"];

function shirtTexture(team, num) {
  return canvasTexture(128, 128, (g, w, h) => {
    if (team.pattern === "stripes") {
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? team.shirt2 : team.shirt; g.fillRect((w / 6) * i, 0, w / 6 + 1, h); }
    } else { g.fillStyle = team.shirt; g.fillRect(0, 0, w, h); }
    // subtle fabric shading
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, "rgba(0,0,0,.18)"); grd.addColorStop(0.5, "rgba(255,255,255,.06)"); grd.addColorStop(1, "rgba(0,0,0,.18)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = team.num; g.font = "900 64px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(num), w / 2, h / 2 + 4);
  });
}

const GEO = {
  torso: new THREE.CylinderGeometry(0.2, 0.17, 0.62, 10),
  pelvis: new THREE.CylinderGeometry(0.17, 0.16, 0.2, 10),
  neck: new THREE.CylinderGeometry(0.06, 0.07, 0.1, 6),
  head: new THREE.SphereGeometry(0.125, 12, 10),
  hair: new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
  upperArm: new THREE.CylinderGeometry(0.055, 0.048, 0.3, 7),
  foreArm: new THREE.CylinderGeometry(0.046, 0.04, 0.28, 7),
  hand: new THREE.SphereGeometry(0.045, 6, 5),
  thigh: new THREE.CylinderGeometry(0.085, 0.065, 0.42, 8),
  shin: new THREE.CylinderGeometry(0.062, 0.045, 0.4, 8),
  boot: new THREE.BoxGeometry(0.1, 0.08, 0.26),
  shortsLeg: new THREE.CylinderGeometry(0.1, 0.095, 0.22, 8),
};
GEO.upperArm.translate(0, -0.15, 0); GEO.foreArm.translate(0, -0.14, 0);
GEO.thigh.translate(0, -0.21, 0); GEO.shin.translate(0, -0.2, 0);
GEO.boot.translate(0, -0.02, 0.06);

function makePlayer(teamIdx, idx, isGK) {
  const team = TEAMS[teamIdx];
  const skin = new THREE.MeshLambertMaterial({ color: SKINS[(idx * 3 + teamIdx * 2) % SKINS.length] });
  const hairM = new THREE.MeshLambertMaterial({ color: HAIRS[(idx + teamIdx) % HAIRS.length] });
  const shirtTex = isGK ? null : shirtTexture(team, NUMS[idx]);
  const shirtM = isGK ? new THREE.MeshLambertMaterial({ color: team.gk }) : new THREE.MeshLambertMaterial({ map: shirtTex });
  const sleeveM = isGK ? shirtM : new THREE.MeshLambertMaterial({ color: team.pattern === "stripes" ? team.shirt : team.shirt });
  const shortsM = new THREE.MeshLambertMaterial({ color: isGK ? "#1f2937" : team.shorts });
  const socksM = new THREE.MeshLambertMaterial({ color: isGK ? team.gk : team.socks });
  const bootM = new THREE.MeshLambertMaterial({ color: (idx + teamIdx) % 3 === 0 ? "#f4f4f4" : (idx % 2 ? "#111111" : "#f97316") });
  const gloveM = new THREE.MeshLambertMaterial({ color: "#f8fafc" });

  const root = new THREE.Group();
  const body = new THREE.Group(); // for leaning / diving
  root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  const pelvis = new THREE.Mesh(GEO.pelvis, shortsM); pelvis.position.y = 0.02; hips.add(pelvis);
  const torso = new THREE.Mesh(GEO.torso, shirtM); torso.position.y = 0.43; torso.castShadow = true; hips.add(torso);
  if (team.pattern === "trim" && !isGK) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 10), new THREE.MeshLambertMaterial({ color: team.trim }));
    collar.position.y = 0.73; hips.add(collar);
  }
  const neck = new THREE.Mesh(GEO.neck, skin); neck.position.y = 0.77; hips.add(neck);
  const head = new THREE.Mesh(GEO.head, skin); head.position.y = 0.9; head.scale.set(1, 1.15, 1.05); head.castShadow = true; hips.add(head);
  const hair = new THREE.Mesh(GEO.hair, hairM); hair.position.y = 0.92; hair.scale.set(1.02, 1.12, 1.06); hips.add(hair);

  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.24, 0.68, 0); hips.add(sh);
    const ua = new THREE.Mesh(GEO.upperArm, sleeveM); ua.castShadow = true; sh.add(ua);
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    const fa = new THREE.Mesh(GEO.foreArm, isGK ? sleeveM : skin); el.add(fa);
    const hd = new THREE.Mesh(isGK ? new THREE.SphereGeometry(0.065, 6, 5) : GEO.hand, isGK ? gloveM : skin); hd.position.y = -0.29; el.add(hd);
    sh.rotation.z = s * 0.12;
    arms.push({ sh, el });

    const hp = new THREE.Group(); hp.position.set(s * 0.1, -0.05, 0); hips.add(hp);
    const sl = new THREE.Mesh(GEO.shortsLeg, shortsM); sl.position.y = -0.1; hp.add(sl);
    const th = new THREE.Mesh(GEO.thigh, skin); th.position.y = -0.0; th.castShadow = true; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
    const sn = new THREE.Mesh(GEO.shin, socksM); sn.castShadow = true; kn.add(sn);
    const bt = new THREE.Mesh(GEO.boot, bootM); bt.position.y = -0.4; kn.add(bt);
    legs.push({ hp, kn });
  }
  root.traverse((o) => { if (o.isMesh) o.frustumCulled = true; });
  root.scale.setScalar(1.5);
  scene.add(root);
  return { root, body, hips, arms, legs, head };
}


// =====================================================================
//  v3 graphics: detailed players
// =====================================================================
const fabricBump = canvasTexture(128, 128, (g, w, h) => {
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const weave = ((x % 3 === 0) ? 18 : 0) + ((y % 3 === 0) ? 18 : 0);
    const v = 110 + weave + Math.random() * 40;
    const i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}, false);
fabricBump.wrapS = fabricBump.wrapT = THREE.RepeatWrapping; fabricBump.repeat.set(3, 2);

function kitBase(g, w, h, team, gk) {
  if (gk) { g.fillStyle = team.gk; g.fillRect(0, 0, w, h); }
  else if (team.pattern === "stripes") {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? team.shirt2 : team.shirt; g.fillRect((w / 8) * i, 0, w / 8 + 1, h); }
  } else { g.fillStyle = team.shirt; g.fillRect(0, 0, w, h); }
  // fabric folds: soft vertical shading bands
  for (let i = 0; i < 14; i++) {
    const x = (i + 0.5) * (w / 14);
    const grd = g.createLinearGradient(x - w / 28, 0, x + w / 28, 0);
    grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(0.5, "rgba(0,0,0,.10)"); grd.addColorStop(1, "rgba(255,255,255,.05)");
    g.fillStyle = grd; g.fillRect(x - w / 28, 0, w / 14, h);
  }
  const side = g.createLinearGradient(0, 0, w, 0);
  side.addColorStop(0, "rgba(0,0,0,.22)"); side.addColorStop(0.25, "rgba(255,255,255,.07)"); side.addColorStop(0.5, "rgba(0,0,0,.22)");
  side.addColorStop(0.75, "rgba(255,255,255,.07)"); side.addColorStop(1, "rgba(0,0,0,.22)");
  g.fillStyle = side; g.fillRect(0, 0, w, h);
  const hem = g.createLinearGradient(0, h * 0.8, 0, h);
  hem.addColorStop(0, "rgba(0,0,0,0)"); hem.addColorStop(1, "rgba(0,0,0,.25)");
  g.fillStyle = hem; g.fillRect(0, 0, w, h);
}
// CylinderGeometry: u=0.25 faces local -z (back), u=0.75 faces +z (front) after rotating geometry by PI/2.
function shirtTexture3(team, num, name, gk) {
  return canvasTexture(512, 256, (g, w, h) => {
    kitBase(g, w, h, team, gk);
    const trim = gk ? "#ffffff" : (team.pattern === "trim" ? team.trim : (team.pattern === "stripes" ? team.num : "#ffffff"));
    const numCol = gk ? "#ffffff" : team.num;
    // collar at top edge
    g.fillStyle = trim; g.globalAlpha = 0.9;
    g.fillRect(w * 0.75 - 34, 0, 68, 12);
    g.fillStyle = gk ? team.gk : team.shirt; g.beginPath(); g.moveTo(w * 0.75 - 16, 0); g.lineTo(w * 0.75 + 16, 0); g.lineTo(w * 0.75, 16); g.closePath(); g.fill();
    // back collar band
    g.fillStyle = trim; g.fillRect(w * 0.25 - 36, 0, 72, 9);
    g.globalAlpha = 1;
    g.fillStyle = numCol; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "ltr";
    // back: name + big number
    g.font = "800 30px Cairo, Arial, sans-serif";
    g.fillText(name, w * 0.25, 52, 150);
    g.font = "900 120px Arial, sans-serif";
    g.fillText(String(num), w * 0.25, 150);
    // front: small number on chest
    g.font = "900 44px Arial, sans-serif";
    g.fillText(String(num), w * 0.75 + 48, 70);
    // small crest patch
    g.fillStyle = trim; g.beginPath(); g.moveTo(w * 0.75 - 50, 48); g.lineTo(w * 0.75 - 32, 48); g.lineTo(w * 0.75 - 32, 70); g.lineTo(w * 0.75 - 41, 80); g.lineTo(w * 0.75 - 50, 70); g.closePath(); g.fill();
  });
}
function sleeveTexture(team, gk) {
  return canvasTexture(64, 64, (g, w, h) => {
    g.fillStyle = gk ? team.gk : team.shirt; g.fillRect(0, 0, w, h);
    const trim = gk ? "#ffffff" : (team.pattern === "trim" ? team.trim : team.num);
    g.fillStyle = trim; g.fillRect(0, h * 0.78, w, h * 0.12);
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, "rgba(0,0,0,.25)"); grd.addColorStop(0.5, "rgba(255,255,255,.08)"); grd.addColorStop(1, "rgba(0,0,0,.25)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}
function shortsTexture(team, num, gk) {
  return canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = gk ? "#1f2937" : team.shorts; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, "rgba(0,0,0,.25)"); grd.addColorStop(0.25, "rgba(255,255,255,.06)"); grd.addColorStop(0.5, "rgba(0,0,0,.25)"); grd.addColorStop(0.75, "rgba(255,255,255,.06)"); grd.addColorStop(1, "rgba(0,0,0,.25)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = gk ? "#fff" : team.num; g.font = "900 26px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(num), w * 0.75 + 40, 36);
  });
}
function socksTexture(team, gk) {
  return canvasTexture(32, 64, (g, w, h) => {
    const c = gk ? team.gk : team.socks; g.fillStyle = c; g.fillRect(0, 0, w, h);
    const band = gk ? "#ffffff" : (team.pattern === "trim" ? team.trim : (c.toLowerCase() === "#f4f4f4" || c.toLowerCase() === "#f7f7f7" ? team.shirt : "#ffffff"));
    g.fillStyle = band; g.fillRect(0, 6, w, 6); g.fillRect(0, 16, w, 4);
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0, "rgba(0,0,0,.3)"); grd.addColorStop(0.5, "rgba(255,255,255,.08)"); grd.addColorStop(1, "rgba(0,0,0,.3)");
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

function lathe(points, seg, ry) {
  const geo = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  if (ry) geo.rotateY(ry);
  return geo;
}
const G3 = {
  torso: lathe([[0.0, -0.06], [0.165, -0.06], [0.172, 0.0], [0.162, 0.12], [0.17, 0.26], [0.19, 0.4], [0.2, 0.48], [0.19, 0.53], [0.12, 0.565], [0.07, 0.575], [0.0, 0.575]], 20, Math.PI / 2),
  pelvis: lathe([[0.0, -0.12], [0.12, -0.12], [0.165, -0.08], [0.175, 0.0], [0.165, 0.08], [0.15, 0.12], [0.0, 0.12]], 18, Math.PI / 2),
  shortsLeg: new THREE.CapsuleGeometry(0.092, 0.1, 3, 10),
  neck: new THREE.CylinderGeometry(0.052, 0.062, 0.1, 10),
  head: lathe([[0.0, -0.135], [0.045, -0.128], [0.08, -0.1], [0.1, -0.05], [0.108, 0.01], [0.104, 0.06], [0.085, 0.1], [0.05, 0.125], [0.0, 0.132]], 16),
  ear: new THREE.SphereGeometry(0.026, 6, 5),
  nose: new THREE.SphereGeometry(0.02, 6, 5),
  hairCap: new THREE.SphereGeometry(0.112, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
  hairCurl: new THREE.SphereGeometry(0.04, 6, 5),
  upperArm: new THREE.CapsuleGeometry(0.05, 0.2, 3, 10),
  foreArm: new THREE.CapsuleGeometry(0.04, 0.19, 3, 10),
  hand: new THREE.SphereGeometry(0.042, 8, 6),
  thigh: new THREE.CapsuleGeometry(0.072, 0.28, 3, 10),
  knee: new THREE.SphereGeometry(0.058, 8, 6),
  shin: new THREE.CapsuleGeometry(0.052, 0.27, 3, 10),
  boot: lathe([[0.0, 0], [0.05, 0], [0.056, 0.03], [0.05, 0.07], [0.046, 0.1], [0.0, 0.1]], 10),
  shoulder: new THREE.SphereGeometry(0.062, 10, 8),
};
G3.torso.computeVertexNormals();
// boot: scale into a foot shape later
G3.upperArm.translate(0, -0.15, 0); G3.foreArm.translate(0, -0.14, 0);
G3.thigh.translate(0, -0.2, 0); G3.shin.translate(0, -0.19, 0);

function makePlayer3(teamIdx, idx, isGK) {
  const team = TEAMS[teamIdx];
  const hi = HIGHQ;
  const skinCol = SKINS[(idx * 3 + teamIdx * 2) % SKINS.length];
  const skin = new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.62 });
  const hairCol = HAIRS[(idx + teamIdx) % HAIRS.length];
  const hairM = new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.85 });
  const shirtM = new THREE.MeshStandardMaterial({ map: shirtTexture3(team, NUMS[idx], NAMES[team.id][idx], isGK), roughness: 0.78, bumpMap: hi ? fabricBump : null, bumpScale: 0.6 });
  const sleeveM = new THREE.MeshStandardMaterial({ map: sleeveTexture(team, isGK), roughness: 0.78 });
  const shortsM = new THREE.MeshStandardMaterial({ map: shortsTexture(team, NUMS[idx], isGK), roughness: 0.8 });
  const shortsPlain = new THREE.MeshStandardMaterial({ color: isGK ? "#1f2937" : team.shorts, roughness: 0.8 });
  const socksM = new THREE.MeshStandardMaterial({ map: socksTexture(team, isGK), roughness: 0.85 });
  const bootCol = (idx + teamIdx) % 3 === 0 ? "#f1f1f1" : (idx % 2 ? "#151515" : "#f97316");
  const bootM = new THREE.MeshStandardMaterial({ color: bootCol, roughness: 0.35 });
  const soleM = new THREE.MeshStandardMaterial({ color: "#222", roughness: 0.8 });
  const gloveM = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.6 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  const pelvis = new THREE.Mesh(G3.pelvis, shortsM); pelvis.position.y = 0.0; pelvis.castShadow = true; hips.add(pelvis);
  const torso = new THREE.Mesh(G3.torso, shirtM); torso.position.y = 0.1; torso.scale.set(1.08, 1, 0.8); torso.castShadow = true; hips.add(torso);
  const neck = new THREE.Mesh(G3.neck, skin); neck.position.y = 0.7; hips.add(neck);
  const head = new THREE.Mesh(G3.head, skin); head.position.y = 0.85; head.scale.set(0.95, 1.0, 1.05); head.castShadow = true; hips.add(head);
  if (hi) {
    for (const s of [-1, 1]) { const e = new THREE.Mesh(G3.ear, skin); e.position.set(s * 0.1, 0.85, -0.005); e.scale.set(0.5, 1, 0.8); hips.add(e); }
    const nose = new THREE.Mesh(G3.nose, skin); nose.position.set(0, 0.835, 0.105); nose.scale.set(0.8, 1.1, 1); hips.add(nose);
  }
  // hair styles: 0 short, 1 curly, 2 buzz/fade, 3 longer with back
  const style = (idx * 7 + teamIdx * 3) % 4;
  const hair = new THREE.Mesh(G3.hairCap, hairM);
  hair.position.y = 0.865; hair.scale.set(0.98, style === 2 ? 0.9 : 1.05, 1.08); hips.add(hair);
  if (style === 1) {
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const c = new THREE.Mesh(G3.hairCurl, hairM); c.position.set(Math.cos(a) * 0.07, 0.95, Math.sin(a) * 0.07); hips.add(c); }
  } else if (style === 3) {
    const back = new THREE.Mesh(G3.hairCap, hairM); back.position.set(0, 0.84, -0.02); back.scale.set(1.0, 1.25, 1.05); hips.add(back);
  }
  if (style !== 2) hair.position.z = 0.008;

  const arms = [], legs = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.225, 0.6, 0); hips.add(sh);
    const shd = new THREE.Mesh(G3.shoulder, sleeveM); sh.add(shd);
    const ua = new THREE.Mesh(G3.upperArm, sleeveM); ua.castShadow = true; sh.add(ua);
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
    const fa = new THREE.Mesh(G3.foreArm, isGK ? sleeveM : skin); el.add(fa);
    const hd = new THREE.Mesh(G3.hand, isGK ? gloveM : skin); hd.position.y = -0.28; hd.scale.set(0.8, 1.2, 1); el.add(hd);
    sh.rotation.z = s * 0.1;
    arms.push({ sh, el });

    const hp = new THREE.Group(); hp.position.set(s * 0.092, -0.04, 0); hips.add(hp);
    const sl = new THREE.Mesh(G3.shortsLeg, shortsPlain); sl.position.y = -0.1; hp.add(sl);
    const th = new THREE.Mesh(G3.thigh, skin); th.castShadow = true; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.41; hp.add(kn);
    const kne = new THREE.Mesh(G3.knee, skin); kn.add(kne);
    const sn = new THREE.Mesh(G3.shin, socksM); sn.castShadow = true; kn.add(sn);
    const bt = new THREE.Group(); bt.position.y = -0.4; kn.add(bt);
    const boot = new THREE.Mesh(G3.boot, bootM); boot.scale.set(1.0, 0.9, 2.2); boot.position.set(0, -0.045, 0.045); boot.castShadow = true; bt.add(boot);
    const ankle = new THREE.Mesh(G3.knee, socksM); ankle.position.y = 0.0; ankle.scale.set(0.95, 0.8, 1); bt.add(ankle);
    legs.push({ hp, kn });
  }
  root.scale.setScalar(1.5);
  scene.add(root);
  return { root, body, hips, arms, legs, head };
}

// marker under controlled player + triangle above
const marker = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 28), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
marker.rotation.x = -Math.PI / 2; marker.position.y = 0.02; scene.add(marker);
const markerTri = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 3), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
markerTri.rotation.x = Math.PI; scene.add(markerTri);
const passMarker = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
passMarker.rotation.x = -Math.PI / 2; passMarker.position.y = 0.02; passMarker.visible = false; scene.add(passMarker);

const players = [];
function buildTeams() {
  for (const p of players) scene.remove(p.rig.root);
  players.length = 0;
  const hi = TEAMS.findIndex((t) => t.id === settings.home), ai = TEAMS.findIndex((t) => t.id === settings.away);
  [hi < 0 ? 0 : hi, ai < 0 ? 5 : ai].forEach((teamIdx, team) => {
    FORM.forEach(([role, x, z], i) => {
      const s = team === 0 ? 1 : -1;
      const rig = makePlayer3(teamIdx, i, role === "gk");
      players.push({
        team, teamIdx, role, idx: i, gk: role === "gk", num: NUMS[i], name: NAMES[TEAMS[teamIdx].id][i],
        hx: x * s, hz: z * (team === 0 ? 1 : -1), x: x * s, z: z * (team === 0 ? 1 : -1), vx: 0, vz: 0, fx: s, fz: 0,
        rig, phase: Math.random() * 6, stamina: 1, act: null, actT: 0, think: Math.random(), holdT: 0, dive: 0, diveDir: 0,
        slideT: 0, tackleCd: 0,
      });
    });
  });
}
const attackDir = (team) => (team === 0 ? 1 : -1);

// =====================================================================
//  State
// =====================================================================
const ball = { x: 0, z: 0, y: BALL_R, vx: 0, vy: 0, vz: 0, spin: 0, owner: null, lastTouch: null, lastKicker: null, lock: 0, lockBy: null, passTo: null };
const G = {
  state: "menu", prev: "play", half: 1, clock: 0, halfLen: 120, score: [0, 0], timer: 0, kickoffTeam: 0,
  controlled: null, userTeam: 0, bannerT: 0, celebTeam: -1, replay: null, rec: [], setPiece: null, stats: { shots: [0, 0] },
  lastPasser: null,
};
window.__fc = { G, ball, players, settings, THREE_REV: THREE.REVISION, fps: 0 };

// ---------------- audio ----------------
const Audio = {
  ctx: null, master: null, crowd: null, crowdGain: null, muted: false, excitement: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.ctx = ctx;
      this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.8; this.master.connect(ctx.destination);
      // crowd: looping filtered noise
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 600; bp.Q.value = 0.6;
      this.crowdGain = ctx.createGain(); this.crowdGain.gain.value = 0.0;
      src.connect(bp); bp.connect(this.crowdGain); this.crowdGain.connect(this.master);
      src.start();
    } catch (e) { this.ctx = null; }
  },
  setCrowd(level) {
    if (!this.crowdGain) return;
    this.crowdGain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.6);
  },
  noiseBurst(dur, freq, gain, type = "bandpass") {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(this.master); s.start();
  },
  tone(freq, dur, gain, type = "sine", slide = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(this.master); o.start(); o.stop(ctx.currentTime + dur + 0.05);
  },
  kick(power = 1) { this.tone(120, 0.12, 0.5 * power, "sine", -70); this.noiseBurst(0.06, 900, 0.25 * power); },
  whistle(long = false) {
    if (!this.ctx) return;
    const dur = long ? 0.9 : 0.35;
    this.tone(2300, dur, 0.18, "square"); this.tone(2900, dur, 0.1, "square");
    if (long) setTimeout(() => { this.tone(2300, 0.5, 0.18, "square"); this.tone(2900, 0.5, 0.1, "square"); }, 1000);
  },
  net() { this.noiseBurst(0.35, 2500, 0.35, "highpass"); },
  cheer() { this.excitement = 1; },
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.8; },
};

// ---------------- banners (canvas, RTL safe) ----------------
const bannerCanvas = document.createElement("canvas");
ui.banner.appendChild(bannerCanvas);
function banner(text, secs = 2, sub = "", color = "#ffffff") {
  const big = Math.round(Math.min(84, Math.max(30, stage.clientWidth * 0.075)));
  const small = Math.round(big * 0.42);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const g = bannerCanvas.getContext("2d");
  const font = (px) => "900 " + px + "px Cairo, Tajawal, sans-serif";
  g.font = font(big);
  const w1 = g.measureText(text).width;
  g.font = font(small);
  const w2 = sub ? g.measureText(sub).width : 0;
  const w = Math.ceil(Math.max(w1, w2) + big * 1.2), h = Math.ceil(big * 1.3 + (sub ? small * 1.5 : 0) + big * 0.3);
  bannerCanvas.width = w * dpr; bannerCanvas.height = h * dpr;
  bannerCanvas.style.width = w + "px"; bannerCanvas.style.height = h + "px";
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.direction = "ltr"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  // plate
  g.fillStyle = "rgba(8,12,28,.55)";
  g.beginPath(); g.roundRect ? g.roundRect(0, 0, w, h, 10) : g.rect(0, 0, w, h); g.fill();
  const line = (str, px, y, fill) => {
    g.font = font(px);
    g.shadowColor = "rgba(0,0,0,.7)"; g.shadowBlur = 12; g.shadowOffsetY = 4;
    g.fillStyle = fill; g.fillText(str, w / 2, y);
    g.shadowColor = "transparent";
  };
  line(text, big, big * 0.75, color);
  if (sub) line(sub, small, big * 1.3 + small * 0.6, "#fde68a");
  ui.banner.hidden = false; G.bannerT = secs;
}

// ---------------- HUD ----------------
const hudScore = $("hudScore"), hudHome = $("hudHome"), hudAway = $("hudAway");
function fitCanvas(c, w, h) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (c.width !== w * dpr || c.height !== h * dpr) { c.width = w * dpr; c.height = h * dpr; }
  const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.direction = "ltr";
  return g;
}
function teamColors(teamIdx) { const t = TEAMS[teamIdx]; return t; }
function matchClockText() {
  const total = G.halfLen * 2;
  const mins = (G.clock / total) * 90;
  const m = Math.floor(mins), s = Math.floor((mins - m) * 60);
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
function drawBadge(g, x, y, s, team) {
  // shield
  const w = s * 0.86, h = s * 1.05;
  g.save();
  g.beginPath();
  g.moveTo(x - w / 2, y - h / 2);
  g.lineTo(x + w / 2, y - h / 2);
  g.lineTo(x + w / 2, y + h * 0.12);
  g.quadraticCurveTo(x + w / 2, y + h * 0.42, x, y + h / 2);
  g.quadraticCurveTo(x - w / 2, y + h * 0.42, x - w / 2, y + h * 0.12);
  g.closePath();
  g.fillStyle = "#0b1020"; g.fill();
  g.clip();
  if (team.pattern === "stripes") { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? team.shirt2 : team.shirt; g.fillRect(x - w / 2 + (w / 4) * i, y - h / 2, w / 4 + 0.5, h); } }
  else { g.fillStyle = team.shirt; g.fillRect(x - w / 2, y - h / 2, w, h); }
  if (team.pattern === "trim") { g.fillStyle = team.trim; g.fillRect(x - w / 2, y - h * 0.05, w, h * 0.16); }
  g.fillStyle = "rgba(255,255,255,.85)"; g.font = "900 " + Math.round(s * 0.34) + "px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(team.short[0], x, y - h * 0.02);
  g.restore();
  g.lineWidth = 1.4; g.strokeStyle = "rgba(255,255,255,.9)"; g.stroke();
}
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
function drawHud() {
  const home = TEAMS[players[0]?.teamIdx ?? 0], away = TEAMS[players[11]?.teamIdx ?? 5];
  // scoreboard 340x46
  {
    const W = 340, H = 46;
    const g = fitCanvas(hudScore, W, H);
    g.clearRect(0, 0, W, H);
    const y0 = 5, hh = H - 10;
    g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 6; g.shadowOffsetY = 2;
    rr(g, 0, y0, W, hh, 5); g.fillStyle = "rgba(14,18,32,.92)"; g.fill();
    g.shadowColor = "transparent";
    // clock
    rr(g, 0, y0, 72, hh, 5); g.fillStyle = "#e11d2e"; g.fill();
    g.fillStyle = "#e11d2e"; g.fillRect(64, y0, 8, hh);
    g.fillStyle = "#fff"; g.font = "800 21px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(matchClockText(), 36, H / 2 + 1);
    drawBadge(g, 90, H / 2, 26, home);
    g.fillStyle = "#fff"; g.font = "800 19px Arial, sans-serif"; g.fillText(home.short, 124, H / 2 + 1);
    // score box with team colour edges
    g.fillStyle = home.shirt; g.fillRect(146, y0 + 3, 4, hh - 6);
    g.fillStyle = "#f8fafc"; g.fillRect(150, y0 + 3, 58, hh - 6);
    g.fillStyle = away.shirt; g.fillRect(208, y0 + 3, 4, hh - 6);
    g.fillStyle = "#0f172a"; g.font = "900 21px Arial, sans-serif"; g.fillText(G.score[0] + " - " + G.score[1], 179, H / 2 + 1);
    g.fillStyle = "#fff"; g.font = "800 19px Arial, sans-serif"; g.fillText(away.short, 232, H / 2 + 1);
    drawBadge(g, 266, H / 2, 26, away);
    g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(284, y0 + 6, 1, hh - 12);
    g.font = "700 13px Arial, sans-serif"; g.fillStyle = "#cbd5e1";
    g.fillText(G.half === 1 ? "1ST" : "2ND", 311, H / 2 + 1);
  }
  const plate = (c, p, team, right) => {
    const W = 250, H = 44;
    const g = fitCanvas(c, W, H);
    g.clearRect(0, 0, W, H);
    if (!p) return;
    g.save();
    // slanted card
    g.beginPath();
    if (!right) { g.moveTo(0, 6); g.lineTo(W, 6); g.lineTo(W - 12, 36); g.lineTo(0, 36); }
    else { g.moveTo(0, 6); g.lineTo(W, 6); g.lineTo(W, 36); g.lineTo(12, 36); }
    g.closePath();
    g.fillStyle = "rgba(12,16,30,.9)"; g.fill();
    g.clip();
    g.fillStyle = team.shirt; if (!right) g.fillRect(0, 6, 5, 30); else g.fillRect(W - 5, 6, 5, 30);
    g.restore();
    g.fillStyle = "#fff"; g.textBaseline = "middle";
    if (!right) {
      drawBadge(g, 24, 21, 26, team);
      g.font = "800 16px Arial, sans-serif"; g.textAlign = "left"; g.fillStyle = "#facc15"; g.fillText(String(p.num), 44, 21);
      g.font = "700 17px Cairo, Arial, sans-serif"; g.textAlign = "right"; g.fillStyle = "#fff"; g.fillText(p.name, W - 22, 21);
    } else {
      drawBadge(g, W - 24, 21, 26, team);
      g.font = "800 16px Arial, sans-serif"; g.textAlign = "right"; g.fillStyle = "#facc15"; g.fillText(String(p.num), W - 44, 21);
      g.font = "700 17px Cairo, Arial, sans-serif"; g.textAlign = "left"; g.fillStyle = "#fff"; g.fillText(p.name, 22, 21);
    }
    // stamina
    g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(0, 38, W, 4);
    const st = p.stamina;
    g.fillStyle = st > 0.5 ? "#22c55e" : st > 0.25 ? "#f59e0b" : "#ef4444";
    if (!right) g.fillRect(0, 38, W * st, 4); else g.fillRect(W * (1 - st), 38, W * st, 4);
  };
  const c = G.controlled;
  plate(hudHome, c, TEAMS[players[0]?.teamIdx ?? 0], false);
  let opp = null, bd = Infinity;
  for (const p of players) if (p.team !== G.userTeam && !p.gk) { const d = dist(p, ball); if (d < bd) { bd = d; opp = p; } }
  plate(hudAway, opp, TEAMS[players[11]?.teamIdx ?? 5], true);
}

// =====================================================================
//  Input
// =====================================================================
const keys = new Set();
const input = { x: 0, z: 0, sprint: false, shootHeld: false, shootT: 0, shootRel: false, pass: false, through: false, tackle: false, slide: false, switchP: false, sprintT: false };
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window || Math.min(screen.width, screen.height) < 900;

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright", "tab"].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  if (k === " ") { input.shootHeld = true; input.shootT = 0; }
  if (k === "j" || k === "x") input.pass = true;
  if (k === "k" || k === "c") input.through = true;
  if (k === "q" || k === "e" || k === "tab") input.switchP = true;
  if (k === "p" || k === "escape") togglePause();
  if (k === "enter" && G.state === "menu") startMatch();
});
window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === " ") { input.shootHeld = false; input.shootRel = true; }
});
window.addEventListener("blur", () => { keys.clear(); input.shootHeld = false; });

const joy = $("joy"), knob = $("knob");
let joyId = null;
const joyVec = { x: 0, z: 0 };
function joyMove(e) {
  const r = joy.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const m = Math.hypot(dx, dy), max = r.width / 2 - 8;
  if (m > max) { dx = (dx / m) * max; dy = (dy / m) * max; }
  knob.style.transform = "translate(" + dx + "px," + dy + "px)";
  joyVec.x = dx / max; joyVec.z = -dy / max; // z here = "up on screen"
}
joy.addEventListener("pointerdown", (e) => { e.preventDefault(); joyId = e.pointerId; joy.setPointerCapture(e.pointerId); joyMove(e); });
joy.addEventListener("pointermove", (e) => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId === joyId) { joyId = null; joyVec.x = joyVec.z = 0; knob.style.transform = ""; } };
joy.addEventListener("pointerup", joyEnd); joy.addEventListener("pointercancel", joyEnd);

document.querySelectorAll(".tbtn").forEach((el) => {
  const b = el.dataset.btn;
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault(); el.classList.add("on");
    if (b === "sprint") input.sprintT = true;
    if (b === "shoot" || b === "slide") { if (b === "shoot") { input.shootHeld = true; input.shootT = 0; } else input.slide = true; }
    if (b === "pass" || b === "tackle") { if (b === "pass") input.pass = true; else input.tackle = true; }
    if (b === "through") input.through = true;
    if (b === "switch") input.switchP = true;
  });
  const up = () => {
    el.classList.remove("on");
    if (b === "sprint") input.sprintT = false;
    if (b === "shoot" && input.shootHeld) { input.shootHeld = false; input.shootRel = true; }
  };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("pointerleave", up);
});
stage.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("gesturestart", (e) => e.preventDefault());

// ---------------- menus ----------------
function kitPreview(team) {
  const c = document.createElement("canvas"); c.width = 52; c.height = 60;
  const g = c.getContext("2d");
  g.fillStyle = team.shirt;
  g.beginPath(); g.moveTo(14, 6); g.lineTo(4, 14); g.lineTo(10, 24); g.lineTo(14, 20); g.lineTo(14, 44); g.lineTo(38, 44); g.lineTo(38, 20); g.lineTo(42, 24); g.lineTo(48, 14); g.lineTo(38, 6); g.closePath(); g.fill();
  if (team.pattern === "stripes") { g.save(); g.clip(); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? team.shirt2 : team.shirt; g.fillRect(4 + i * 7.4, 0, 7.4, 60); } g.restore(); }
  g.fillStyle = team.shorts; g.fillRect(14, 45, 24, 12);
  g.strokeStyle = "rgba(255,255,255,.5)"; g.strokeRect(14, 6, 24, 0.5);
  return c;
}
function buildTeamLists() {
  for (const [id, key] of [["homeTeams", "home"], ["awayTeams", "away"]]) {
    const box = $(id); box.innerHTML = "";
    TEAMS.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "team-item" + (settings[key] === t.id ? " sel" : "");
      b.appendChild(kitPreview(t));
      const s = document.createElement("span"); s.textContent = t.name; b.appendChild(s);
      b.addEventListener("click", () => {
        settings[key] = t.id;
        if (settings.home === settings.away) settings[key === "home" ? "away" : "home"] = TEAMS.find((o) => o.id !== t.id).id;
        buildTeamLists(); buildTeams(); placeFormation(0); updateKitsHud();
      });
      box.appendChild(b);
    });
  }
  document.querySelectorAll("#diffSel button").forEach((b) => b.classList.toggle("sel", Number(b.dataset.v) === settings.diff));
  document.querySelectorAll("#lenSel button").forEach((b) => b.classList.toggle("sel", Number(b.dataset.v) === settings.len));
  document.querySelectorAll("#qualSel button").forEach((b) => b.classList.toggle("sel", b.dataset.v === settings.quality));
}
document.querySelectorAll("#diffSel button").forEach((b) => b.addEventListener("click", () => { settings.diff = Number(b.dataset.v); buildTeamLists(); }));
document.querySelectorAll("#lenSel button").forEach((b) => b.addEventListener("click", () => { settings.len = Number(b.dataset.v); buildTeamLists(); }));
document.querySelectorAll("#qualSel button").forEach((b) => b.addEventListener("click", () => { settings.quality = b.dataset.v; saveSettings(); if (highQuality() !== HIGHQ) { location.reload(); return; } applyQuality(); buildTeamLists(); }));
function saveSettings() { try { localStorage.setItem("fc3d_settings", JSON.stringify(settings)); } catch (e) {} }
function updateKitsHud() { drawHud(); }

$("startBtn").addEventListener("click", startMatch);
$("againBtn").addEventListener("click", startMatch);
$("menuBtn").addEventListener("click", toMenu);
$("restartBtn").addEventListener("click", toMenu);
$("halfBtn").addEventListener("click", () => { ui.half.hidden = true; G.half = 2; G.clock = G.halfLen; swapSides(); kickoff(1); Audio.whistle(); });
function togglePause() {
  if (G.state === "paused") { G.state = G.prev; ui.pause.hidden = true; }
  else if (!["menu", "end", "halftime", "paused"].includes(G.state)) { G.prev = G.state; G.state = "paused"; ui.pause.hidden = false; }
}
$("pauseBtn").addEventListener("click", togglePause);
$("resumeBtn").addEventListener("click", togglePause);
document.addEventListener("visibilitychange", () => { if (document.hidden && !["paused", "menu", "end"].includes(G.state)) togglePause(); });
$("muteBtn").addEventListener("click", () => { Audio.setMuted(!Audio.muted); $("muteBtn").textContent = Audio.muted ? "🔇" : "🔊"; });
$("fullBtn").addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (stage.requestFullscreen) stage.requestFullscreen().then(() => { try { screen.orientation.lock("landscape"); } catch (e) {} }).catch(() => {});
});

// =====================================================================
//  Match flow
// =====================================================================
function placeFormation(kickTeam) {
  for (const p of players) {
    p.x = p.hx; p.z = p.hz; p.vx = p.vz = 0; p.fx = attackDir(p.team); p.fz = 0; p.holdT = 0; p.act = null; p.dive = 0; p.slideT = 0;
    const inOwnHalf = true;
    void inOwnHalf;
  }
  // everyone in own half; kickoff team has two at centre
  for (const p of players) {
    if (p.team !== kickTeam && Math.abs(p.x) < 9.15 && p.role !== "gk") p.x = -attackDir(p.team) * 10;
    if (p.team === kickTeam && p.role !== "gk" && Math.abs(p.x) < 9.15 && p.idx !== 9) p.x = -attackDir(p.team) * 10;
  }
  const taker = players.find((p) => p.team === kickTeam && p.idx === 9);
  taker.x = -attackDir(kickTeam) * 0.9; taker.z = 0;
  const mate = players.find((p) => p.team === kickTeam && p.idx === 7);
  mate.x = -attackDir(kickTeam) * 4; mate.z = 2.5;
  ball.x = 0; ball.z = 0; ball.y = BALL_R; ball.vx = ball.vy = ball.vz = 0; ball.spin = 0; ball.owner = taker; ball.lock = 0; ball.passTo = null;
  ball.lastTouch = taker;
}
function kickoff(team) {
  placeFormation(team);
  G.kickoffTeam = team; G.state = "kickoff"; G.timer = 1.4; G.setPiece = null;
  banner(G.half === 1 && G.clock < 0.1 ? "انطلاق المباراة" : "انطلاق", 1.3);
}
function startMatch() {
  Audio.init(); saveSettings();
  buildTeams();
  G.score = [0, 0]; G.clock = 0; G.half = 1; G.halfLen = (settings.len * 60) / 2; G.stats.shots = [0, 0];
  G.userTeam = 0; G.rec = []; G.replay = null;
  ui.menu.hidden = true; ui.end.hidden = true; ui.pause.hidden = true; ui.half.hidden = true; ui.hud.hidden = false;
  if (isTouch) ui.touch.hidden = false;
  Audio.setCrowd(0.12);
  Audio.whistle();
  kickoff(0);
  drawHud();
  if (isTouch && stage.requestFullscreen && !document.fullscreenElement && matchMedia("(orientation: landscape)").matches) {
    stage.requestFullscreen().catch(() => {});
  }
}
function toMenu() {
  G.state = "menu"; ui.pause.hidden = true; ui.end.hidden = true; ui.menu.hidden = false; ui.hud.hidden = true; ui.touch.hidden = true;
  Audio.setCrowd(0);
  buildTeams(); placeFormation(0);
}
function swapSides() {
  for (const p of players) { p.hx = -p.hx; p.hz = -p.hz; }
}
function endHalf() {
  if (G.half === 1) {
    G.state = "halftime"; ui.half.hidden = false;
    $("halfScore").textContent = TEAMS[players[0].teamIdx].name + "  " + G.score[0] + " - " + G.score[1] + "  " + TEAMS[players[11].teamIdx].name;
    Audio.whistle(true);
  } else endMatch();
}
function endMatch() {
  G.state = "end"; ui.touch.hidden = true; ui.end.hidden = false;
  const h = TEAMS[players[0].teamIdx].name, a = TEAMS[players[11].teamIdx].name;
  $("endScore").textContent = h + "  " + G.score[0] + " - " + G.score[1] + "  " + a;
  const u = G.score[0], o = G.score[1];
  $("endIcon").textContent = u > o ? "🏆" : u === o ? "🤝" : "💪";
  $("endMessage").textContent = u > o ? "مبروك! فريقك فاز بالمباراة" : u === o ? "تعادل! جرّب مرة أخرى واحسمها." : "خسارة، حاول مرة أخرى!";
  banner("صافرة النهاية", 2.5);
  Audio.whistle(true); Audio.setCrowd(0.05);
}

// =====================================================================
//  Helpers
// =====================================================================
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const teamPlayers = (team) => players.filter((p) => p.team === team);
function nearestToBall(team, includeGK = false) {
  let best = null, bd = Infinity;
  for (const p of players) if (p.team === team && (includeGK || !p.gk)) { const d = dist(p, ball); if (d < bd) { bd = d; best = p; } }
  return best;
}
function giveBall(p) { ball.owner = p; ball.lastTouch = p; p.holdT = 0; ball.vx = ball.vz = 0; ball.passTo = null; }
function kickBall(p, dx, dz, speed, lift = 0, spin = 0) {
  const n = Math.hypot(dx, dz) || 1;
  ball.owner = null; ball.lastTouch = p; ball.lastKicker = p;
  ball.vx = (dx / n) * speed; ball.vz = (dz / n) * speed; ball.vy = lift; ball.spin = spin;
  ball.x = p.x + (dx / n) * 0.6; ball.z = p.z + (dz / n) * 0.6; ball.y = Math.max(ball.y, BALL_R);
  ball.lock = 0.25; ball.lockBy = p;
  p.act = lift > 3 ? "kick" : "pass"; p.actT = 0;
  Audio.kick(clamp(speed / 25, 0.4, 1.2));
}
function laneOpen(p, q) {
  // min distance of opponents to segment p->q
  let m = 99;
  const dx = q.x - p.x, dz = q.z - p.z, L2 = dx * dx + dz * dz || 1;
  for (const o of players) {
    if (o.team === p.team) continue;
    const t = clamp(((o.x - p.x) * dx + (o.z - p.z) * dz) / L2, 0, 1);
    const d = Math.hypot(p.x + dx * t - o.x, p.z + dz * t - o.z);
    m = Math.min(m, d);
  }
  return m;
}
function bestPassTarget(p, dirX, dirZ, through = false) {
  let best = null, bs = -Infinity;
  for (const q of players) {
    if (q.team !== p.team || q === p || q.gk) continue;
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
    if (d < 2.5 || d > 45) continue;
    const align = (dx * dirX + dz * dirZ) / d;
    const forward = dx * attackDir(p.team);
    let oppNear = 99;
    for (const o of players) if (o.team !== p.team) oppNear = Math.min(oppNear, dist(o, q));
    let s = align * 3 + forward * 0.05 + Math.min(oppNear, 6) * 0.2 + Math.min(laneOpen(p, q), 4) * 0.4 - d * 0.025;
    if (through) s += forward * 0.12;
    if (s > bs) { bs = s; best = q; }
  }
  return best;
}
function doPass(p, dirX, dirZ) {
  const q = bestPassTarget(p, dirX, dirZ);
  if (!q) { kickBall(p, dirX, dirZ, 15); return; }
  const d = dist(p, q);
  const lead = d / 15;
  kickBall(p, q.x + q.vx * lead - p.x, q.z + q.vz * lead - p.z, clamp(10 + d * 0.5, 11, 24));
  ball.passTo = q;
}
function offsideLine(team) {
  // second-last opponent x in attacking direction
  const dir = attackDir(team);
  const xs = players.filter((o) => o.team !== team).map((o) => o.x * dir).sort((a, b) => b - a);
  return Math.max(xs[1] ?? -HL, ball.x * dir, 0);
}
function doThrough(p, dirX, dirZ) {
  const q = bestPassTarget(p, dirX, dirZ, true);
  if (!q) { kickBall(p, dirX, dirZ, 18, 3); return; }
  const dir = attackDir(p.team);
  const tx = q.x + dir * 9 + q.vx * 0.6, tz = q.z + q.vz * 0.6;
  const d = Math.hypot(tx - p.x, tz - p.z);
  const speed = clamp(12 + d * 0.45, 14, 26);
  kickBall(p, tx - p.x, tz - p.z, speed, clamp(d * 0.16, 2.5, 6));
  ball.passTo = q;
}
function doShoot(p, power, aimZ, chip = false) {
  const dir = attackDir(p.team);
  const gx = dir * HL;
  const gk = players.find((q) => q.gk && q.team !== p.team);
  let targetZ = aimZ;
  if (targetZ == null) targetZ = gk ? (gk.z >= p.z ? -1 : 1) * (GOAL_HALF - 0.9) : 0;
  const d = Math.hypot(gx - p.x, targetZ - p.z);
  const speed = 18 + power * 14;
  let lift = d > 25 ? 2 + power * 2.5 : power * 2.2;
  if (chip) lift = 5;
  const spin = (Math.random() - 0.5) * 0.6 + (targetZ - p.z) * 0.05 * -dir;
  kickBall(p, gx - p.x, targetZ - p.z, speed, lift, spin);
  G.stats.shots[p.team]++;
}
function doTackle(p, slide) {
  if (p.tackleCd > 0) return;
  p.tackleCd = slide ? 1.2 : 0.6;
  const dx = ball.x - p.x, dz = ball.z - p.z, d = Math.hypot(dx, dz) || 1;
  const boost = slide ? 11 : 8;
  p.vx = (dx / d) * boost; p.vz = (dz / d) * boost;
  p.act = slide ? "slide" : "tackle"; p.actT = 0;
  if (slide) p.slideT = 0.6;
  if (d < (slide ? 2.2 : 1.6) && ball.owner && ball.owner.team !== p.team) {
    if (Math.random() < (slide ? 0.75 : 0.6)) {
      const o = ball.owner;
      ball.owner = null; ball.lastTouch = p;
      ball.vx = (dx / d) * 6 + p.vx * 0.3; ball.vz = (dz / d) * 6 + p.vz * 0.3;
      ball.lock = 0.2; ball.lockBy = o;
    }
  }
}

// =====================================================================
//  Control & AI
// =====================================================================
function readInput() {
  let x = 0, up = 0;
  if (keys.has("a") || keys.has("arrowleft")) x -= 1;
  if (keys.has("d") || keys.has("arrowright")) x += 1;
  if (keys.has("w") || keys.has("arrowup")) up += 1;
  if (keys.has("s") || keys.has("arrowdown")) up -= 1;
  x += joyVec.x; up += joyVec.z;
  const m = Math.hypot(x, up);
  if (m > 1) { x /= m; up /= m; }
  // camera on +z side looking toward -z: screen right = -x, screen up = -z
  input.x = x; input.z = -up; // camera on +z looking toward -z: screen right = +x, screen up = -z
  input.sprintNow = input.sprintT || keys.has("shift");
}

function moveToward(p, tx, tz, speed, dt, accel = 9) {
  const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  const want = d < 0.3 ? 0 : speed * Math.min(1, d / 1.2);
  const tvx = d ? (dx / d) * want : 0, tvz = d ? (dz / d) * want : 0;
  const a = Math.min(1, dt * accel);
  p.vx += (tvx - p.vx) * a; p.vz += (tvz - p.vz) * a;
}

function userControl(p, dt) {
  const hasBall = ball.owner === p;
  const attacking = ball.owner ? ball.owner.team === p.team : (ball.lastTouch && ball.lastTouch.team === p.team);
  ui.atk.hidden = !attacking; ui.def.hidden = attacking;
  const sprint = input.sprintNow && p.stamina > 0.05;
  let speed = (sprint ? 8.6 : 6.4) * (hasBall ? 0.9 : 1);
  if (p.slideT > 0) speed = 0;
  const m = Math.hypot(input.x, input.z);
  if (p.slideT <= 0) {
    const a = Math.min(1, dt * 8);
    p.vx += (input.x * speed - p.vx) * a; p.vz += (input.z * speed - p.vz) * a;
  }
  if (m > 0.15) { p.fx = input.x / m; p.fz = input.z / m; }
  p.sprinting = sprint && m > 0.2;
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - dt * 0.12); else p.stamina = Math.min(1, p.stamina + dt * 0.05);

  if (input.shootHeld) input.shootT += dt;
  if (G.state === "play" || G.state === "setpiece") {
    if (hasBall) {
      if (input.pass) doPass(p, m > 0.15 ? input.x : p.fx, m > 0.15 ? input.z : p.fz);
      else if (input.through) doThrough(p, m > 0.15 ? input.x : p.fx, m > 0.15 ? input.z : p.fz);
      else if (input.shootRel) {
        const power = clamp(input.shootT / 0.8, 0.2, 1);
        let aim = null;
        if (m > 0.15 && Math.abs(input.z) > 0.3) aim = clamp(input.z * (GOAL_HALF - 0.5), -GOAL_HALF + 0.3, GOAL_HALF - 0.3);
        doShoot(p, power, aim, input.shootT < 0.18 && false);
      }
      if (G.state === "setpiece" && (input.pass || input.through || input.shootRel)) G.state = "play";
    } else {
      if (input.pass || input.tackle) doTackle(p, false);
      if (input.through || input.slide) doTackle(p, true);
      if (input.shootRel && !attacking) doTackle(p, true);
      if (input.shootRel && attacking) doTackle(p, false);
    }
  }
  if (input.switchP && !hasBall) {
    // switch to next closest teammate to ball
    const list = players.filter((q) => q.team === G.userTeam && !q.gk && q !== p).sort((a, b) => dist(a, ball) - dist(b, ball));
    if (list[0]) { G.controlled = list[0]; G.manualSwitchT = 1.0; }
  }
  input.pass = input.through = input.tackle = input.slide = input.switchP = false;
  if (input.shootRel) { input.shootRel = false; input.shootT = 0; }
  const showPower = input.shootHeld && hasBall;
  ui.powerWrap.hidden = !showPower;
  if (showPower) ui.powerBar.style.width = clamp(input.shootT / 0.8, 0.05, 1) * 100 + "%";
}

const DIFF = [
  { speed: 0.86, react: 0.9, shootErr: 2.2, press: 1 },
  { speed: 0.94, react: 0.6, shootErr: 1.4, press: 2 },
  { speed: 1.0, react: 0.4, shootErr: 0.8, press: 2 },
];

function aiOutfield(p, dt) {
  const owner = ball.owner;
  const dir = attackDir(p.team);
  const isCPU = p.team !== G.userTeam;
  const D = isCPU ? DIFF[settings.diff] : DIFF[1];
  const myTeamHas = owner && owner.team === p.team;
  const oppHas = owner && owner.team !== p.team;
  const mates = players.filter((q) => q.team === p.team && !q.gk);
  const byBall = mates.slice().sort((a, b) => dist(a, ball) - dist(b, ball));
  const rank = byBall.indexOf(p);
  const base = 6.6 * D.speed;
  p.think -= dt;
  p.stamina = Math.min(1, p.stamina + dt * 0.03);

  if (owner === p) {
    p.holdT += dt;
    const gx = dir * HL, dg = Math.hypot(gx - p.x, -p.z);
    let presser = null, pd = 99;
    for (const o of players) if (o.team !== p.team && !o.gk) { const d = dist(o, p); if (d < pd) { pd = d; presser = o; } }
    if (p.holdT > 0.5 && p.think <= 0) {
      p.think = D.react * (0.6 + Math.random() * 0.6);
      const shootRange = 24;
      if (dg < shootRange && Math.abs(p.z) < 24 && Math.random() < (dg < 15 ? 0.7 : 0.3)) {
        const gk = players.find((q) => q.gk && q.team !== p.team);
        const aim = (gk ? (gk.z >= p.z ? -1 : 1) : 1) * (GOAL_HALF - 0.8) + (Math.random() - 0.5) * D.shootErr * 2;
        doShoot(p, clamp(0.5 + dg / 45, 0.45, 1), clamp(aim, -GOAL_HALF - 1, GOAL_HALF + 1));
        return;
      }
      if (pd < 3.0 && Math.random() < 0.65) {
        if (Math.random() < 0.35) doThrough(p, dir, 0); else doPass(p, dir, (Math.random() - 0.5) * 0.8);
        return;
      }
      if (p.holdT > 2.2 && Math.random() < 0.5) { if (Math.random() < 0.3) doThrough(p, dir, 0); else doPass(p, dir, 0); return; }
    }
    let tx = p.x + dir * 8, tz = p.z * 0.95;
    if (presser && pd < 4) tz += (p.z - presser.z >= 0 ? 1 : -1) * 3;
    if (Math.abs(p.z) > 20 && p.x * dir > HL - 25) tz *= 0.8; // wingers cut inside near box
    tz = clamp(tz, -HW + 1.5, HW - 1.5);
    moveToward(p, tx, tz, base * 0.92, dt);
    return;
  }

  // loose ball or receiving pass
  if (!owner) {
    if (ball.passTo === p || (rank === 0 && (!ball.passTo || ball.passTo.team !== p.team)) || (rank === 0)) {
      const t = 0.25;
      moveToward(p, ball.x + ball.vx * t, ball.z + ball.vz * t, base * 1.05, dt);
      return;
    }
  }
  if (oppHas) {
    const pressN = D.press;
    if (rank < pressN) { moveToward(p, owner.x + owner.vx * 0.25, owner.z + owner.vz * 0.25, base * 1.02, dt); return; }
    // defenders may tackle
  }

  // positional play based on formation, shifted by ball
  let tx = p.hx + ball.x * 0.55;
  let tz = p.hz * 0.78 + ball.z * 0.3;
  if (myTeamHas) {
    tx += dir * (p.role === "fwd" ? 10 : p.role === "mid" ? 6 : 3);
    // support: offer passing lanes wide
    if (p.role === "fwd" && Math.abs(p.hz) > 10) tz = p.hz * 0.95 + ball.z * 0.1;
  }
  if (oppHas) {
    tx -= dir * (p.role === "def" ? 2 : 4);
    // mark: nearest opponent not marked? simple: defenders stay goal side
  }
  // don't crowd the ball carrier
  if (myTeamHas && owner !== p) {
    const d = Math.hypot(tx - owner.x, tz - owner.z);
    if (d < 6) { tx += (tx - owner.x) / (d || 1) * 3; tz += (tz - owner.z) / (d || 1) * 4; }
  }
  tx = clamp(tx, -HL + 2, HL - 2);
  tz = clamp(tz, -HW + 1.5, HW - 1.5);
  moveToward(p, tx, tz, base * 0.88, dt);
}

function aiGK(p, dt) {
  const dir = attackDir(p.team);
  const gx = -dir * HL;
  const owner = ball.owner;
  if (owner === p) {
    p.holdT += dt;
    p.vx *= 0.8; p.vz *= 0.8;
    if (p.holdT > 1.4) {
      const mates = players.filter((q) => q.team === p.team && !q.gk);
      let best = mates[0], bd = -1;
      for (const q of mates) { let o = 99; for (const r of players) if (r.team !== p.team) o = Math.min(o, dist(r, q)); const s = o + (q.x - p.x) * dir * 0.05; if (s > bd) { bd = s; best = q; } }
      kickBall(p, best.x - p.x, best.z - p.z, 24, 6);
      p.act = "kick"; p.actT = 0;
    }
    return;
  }
  if (p.dive > 0) { p.dive -= dt; p.vx *= 0.9; p.vz *= 0.9; return; }
  const toward = ball.vx * -dir > 3;
  const ballDistGoal = Math.abs(ball.x - gx);
  let tx = gx + dir * 1.2;
  if (ballDistGoal < 20) tx = gx + dir * clamp(ballDistGoal * 0.15, 1.0, 3.5);
  let tz = clamp(ball.z * 0.5, -GOAL_HALF + 0.3, GOAL_HALF - 0.3);
  if (toward && ballDistGoal < 30) {
    const tHit = (gx + dir * 0.5 - ball.x) / ball.vx;
    if (tHit > 0 && tHit < 1.5) {
      const pz = ball.z + ball.vz * tHit;
      tz = clamp(pz, -GOAL_HALF - 1.2, GOAL_HALF + 1.2);
      if (tHit < 0.45 && Math.abs(pz - p.z) > 0.8 && Math.abs(pz) < GOAL_HALF + 1.5) { p.dive = 0.9; p.diveDir = Math.sign(pz - p.z); p.vz = p.diveDir * 6; }
    }
  }
  if (!owner && ballDistGoal < 6 && Math.abs(ball.z) < 9 && ball.y < 1.5) { tx = ball.x; tz = ball.z; }
  moveToward(p, tx, tz, 6.8, dt);
  p.fx = dir; p.fz = 0;
}

function updatePlayers(dt) {
  // auto switch
  G.manualSwitchT = Math.max(0, (G.manualSwitchT || 0) - dt);
  const team = G.userTeam;
  let want = null;
  if (ball.owner && ball.owner.team === team && !ball.owner.gk) want = ball.owner;
  else if (ball.passTo && ball.passTo.team === team && !ball.owner) want = ball.passTo;
  else want = nearestToBall(team);
  if (!G.controlled || G.controlled.team !== team || !players.includes(G.controlled)) G.controlled = want;
  else if (want !== G.controlled && G.manualSwitchT <= 0) {
    if (ball.owner && ball.owner.team === team && !ball.owner.gk) G.controlled = want;
    else if (dist(want, ball) < dist(G.controlled, ball) - 1.5) G.controlled = want;
  }

  for (const p of players) {
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.slideT = Math.max(0, p.slideT - dt);
    if (p.act) { p.actT += dt; if (p.actT > (p.act === "slide" ? 0.7 : 0.45)) p.act = null; }
    if (p === G.controlled && G.state !== "celebrate" && G.state !== "replay") userControl(p, dt);
    else if (p.gk) aiGK(p, dt);
    else aiOutfield(p, dt);
    p.x += p.vx * dt; p.z += p.vz * dt;
    p.x = clamp(p.x, -HL - 3, HL + 3); p.z = clamp(p.z, -HW - 3, HW + 3);
    const sp = Math.hypot(p.vx, p.vz);
    if (sp > 0.8 && (p !== G.controlled || Math.hypot(input.x, input.z) < 0.15)) { p.fx = p.vx / sp; p.fz = p.vz / sp; }
    if (p.gk && ball.owner !== p && sp < 0.8) { p.fx = attackDir(p.team); p.fz = 0; }
  }
  // separation
  for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
    const a = players[i], b = players[j];
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d < 0.7 && d > 0.001) { const push = (0.7 - d) / 2; a.x -= (dx / d) * push; a.z -= (dz / d) * push; b.x += (dx / d) * push; b.z += (dz / d) * push; }
  }
}

// =====================================================================
//  Ball physics
// =====================================================================
function updateBall(dt) {
  ball.lock = Math.max(0, ball.lock - dt);
  if (ball.owner) {
    const p = ball.owner;
    const sp = Math.hypot(p.vx, p.vz);
    const ahead = 0.45 + Math.min(sp, 8) * 0.06;
    const tx = p.x + p.fx * ahead, tz = p.z + p.fz * ahead;
    ball.x += (tx - ball.x) * Math.min(1, dt * 14);
    ball.z += (tz - ball.z) * Math.min(1, dt * 14);
    ball.y = BALL_R; ball.vy = 0;
    // dribble touches: small bob
    for (const o of players) {
      if (o.team === p.team || p.holdT < 0.3 || o.gk === false && o.slideT <= 0 && false) continue;
      if (o.team === p.team) continue;
      const reach = o.slideT > 0 ? 1.3 : 0.85;
      if (dist(o, ball) < reach && Math.random() < dt * (o.slideT > 0 ? 6 : 1.6)) {
        ball.owner = null; ball.lastTouch = o;
        ball.vx = o.vx * 0.5 + (Math.random() - 0.5) * 3; ball.vz = o.vz * 0.5 + (Math.random() - 0.5) * 3;
        ball.lock = 0.15; ball.lockBy = p;
        break;
      }
    }
    return;
  }
  // air physics
  ball.vy -= GRAV * dt;
  const sp = Math.hypot(ball.vx, ball.vz);
  if (ball.y > BALL_R + 0.01) {
    const drag = Math.pow(0.92, dt);
    ball.vx *= drag; ball.vz *= drag;
    // Magnus curve
    if (ball.spin) { const k = ball.spin * 0.9 * dt; const vx = ball.vx; ball.vx += -ball.vz * k; ball.vz += vx * k; ball.spin *= Math.pow(0.6, dt); }
  }
  ball.x += ball.vx * dt; ball.z += ball.vz * dt; ball.y += ball.vy * dt;
  if (ball.y < BALL_R) {
    ball.y = BALL_R;
    if (ball.vy < -1.0) { ball.vy = -ball.vy * 0.55; Audio.noiseBurst(0.05, 500, 0.08); } else ball.vy = 0;
  }
  if (ball.y <= BALL_R + 0.005) {
    const f = Math.pow(0.42, dt);
    ball.vx *= f; ball.vz *= f;
    if (Math.hypot(ball.vx, ball.vz) < 0.15) { ball.vx = 0; ball.vz = 0; }
  }
  void sp;

  // goal frame & net
  for (const side of [1, -1]) {
    const gx = side * HL;
    const inGoalArea = side * ball.x > HL - 0.3 && side * ball.x < HL + GOAL_D + 0.3;
    for (const pz of [-GOAL_HALF, GOAL_HALF]) {
      const dx = ball.x - gx, dz = ball.z - pz, d = Math.hypot(dx, dz);
      if (d < BALL_R + 0.06 && d > 0.0001 && ball.y < GOAL_H + 0.06) {
        const nx = dx / d, nz = dz / d; const vn = ball.vx * nx + ball.vz * nz;
        if (vn < 0) { ball.vx -= 1.6 * vn * nx; ball.vz -= 1.6 * vn * nz; }
        ball.x = gx + nx * (BALL_R + 0.07); ball.z = pz + nz * (BALL_R + 0.07);
        Audio.tone(600, 0.15, 0.3, "triangle");
      }
    }
    if (Math.abs(ball.x - gx) < BALL_R + 0.06 && Math.abs(ball.z) < GOAL_HALF + 0.1 && Math.abs(ball.y - GOAL_H) < BALL_R + 0.06) {
      ball.vx = -ball.vx * 0.6; ball.vy = -Math.abs(ball.vy) * 0.4 - 1; Audio.tone(600, 0.15, 0.3, "triangle");
    }
    if (inGoalArea && Math.abs(ball.z) < GOAL_HALF + 0.1 && side * ball.x > HL + 0.05) {
      const back = HL + GOAL_D;
      if (side * ball.x > back - BALL_R) {
        ball.x = side * (back - BALL_R); ball.vx *= -0.2; ball.vz *= 0.6;
        const gg = goals[side]; gg.bulge = 1; gg.bulgeZ = ball.z; gg.bulgeY = ball.y - (GOAL_H + 0.3) / 2;
      }
      if (Math.abs(ball.z) > GOAL_HALF - BALL_R && side * ball.x > HL) { ball.vz *= -0.3; ball.z = Math.sign(ball.z) * (GOAL_HALF - BALL_R); }
      if (ball.y > GOAL_H - BALL_R) { ball.y = GOAL_H - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.3; }
    }
  }

  // possession / control
  if (ball.y < 2.1) {
    let best = null, bd = Infinity;
    for (const p of players) {
      if (ball.lock > 0 && p === ball.lockBy) continue;
      const d = dist(p, ball);
      const reach = p.gk ? 1.1 : 0.8;
      if (d > reach || d > bd) continue;
      const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
      if (p.gk) {
        if (speed > 12) {
          const saveChance = p.team === G.userTeam ? 0.6 : [0.3, 0.42, 0.55][settings.diff];
          if (Math.random() < saveChance * dt * 12 + 0.0 && d < 1.1) { best = p; bd = d; p.dive = 0.6; }
          else if (d < 1.0) { ball.vx = -ball.vx * 0.35; ball.vz += (Math.random() - 0.5) * 8; ball.lastTouch = p; p.dive = 0.6; Audio.noiseBurst(0.08, 700, 0.2); }
          continue;
        }
        best = p; bd = d; continue;
      }
      if (speed > 24) { ball.vx *= 0.55; ball.vz *= 0.55; ball.lastTouch = p; continue; }
      best = p; bd = d;
    }
    if (best) {
      giveBall(best);
      if (best.gk) best.holdT = 0;
    }
  }
}

// =====================================================================
//  Rules: goals, out of bounds, set pieces
// =====================================================================
function checkBounds() {
  if (G.state !== "play") return;
  const side = ball.x > HL ? 1 : ball.x < -HL ? -1 : 0;
  const inMouth = Math.abs(ball.z) < GOAL_HALF && ball.y < GOAL_H;
  if (side && inMouth && Math.abs(ball.x) > HL + BALL_R * 0.5) {
    onGoal(side === 1 ? 0 : 1, side);
    return;
  }
  if (Math.abs(ball.z) > HW + BALL_R) {
    const lt = ball.lastTouch ? ball.lastTouch.team : 0;
    const to = 1 - lt;
    const z = Math.sign(ball.z) * (HW - 0.2), x = clamp(ball.x, -HL + 1, HL - 1);
    setPiece("throw", to, x, z);
    return;
  }
  if (side && !inMouth) {
    const defending = side === 1 ? 1 : 0;
    const lt = ball.lastTouch ? ball.lastTouch.team : defending;
    if (lt === defending) {
      const att = 1 - defending;
      setPiece("corner", att, side * (HL - 0.3), Math.sign(ball.z || 1) * (HW - 0.3));
    } else {
      setPiece("goalkick", defending, side * (HL - 5.5), Math.sign(ball.z || 1) * 9.16 * 0.5);
    }
  }
}
function setPiece(type, team, x, z) {
  ball.owner = null; ball.vx = ball.vy = ball.vz = 0; ball.y = BALL_R; ball.passTo = null;
  ball.x = x; ball.z = z;
  let taker;
  if (type === "goalkick") taker = players.find((p) => p.gk && p.team === team);
  else taker = nearestOfTeam(team, ball);
  const dir = attackDir(team);
  taker.x = x - (type === "throw" ? 0 : dir) * 0.9; taker.z = z + (type === "throw" ? -Math.sign(z) * 0.9 : 0);
  taker.vx = taker.vz = 0;
  giveBall(taker); taker.holdT = -1;
  if (type === "corner") {
    // attackers crowd the box
    const opp = players.filter((p) => p.team === team && !p.gk && p !== taker);
    opp.slice(0, 5).forEach((p, i) => { p.x = dir * (HL - 8 - (i % 3) * 3); p.z = -10 + i * 5; });
  }
  G.state = "setpiece"; G.timer = 1.1; G.setPiece = { type, team, taker };
  banner({ throw: "رمية تماس", corner: "ركلة ركنية", goalkick: "ركلة مرمى" }[type], 1.1, TEAMS[players[team * 11].teamIdx].name);
  Audio.whistle();
}
function nearestOfTeam(team, pt) {
  let best = null, bd = Infinity;
  for (const p of players) if (p.team === team && !p.gk) { const d = dist(p, pt); if (d < bd) { bd = d; best = p; } }
  return best;
}

// replay recording
function recordFrame() {
  const f = { b: [ball.x, ball.y, ball.z, ballMesh.quaternion.x, ballMesh.quaternion.y, ballMesh.quaternion.z, ballMesh.quaternion.w], p: [] };
  for (const p of players) f.p.push([p.x, p.z, p.fx, p.fz, p.phase, Math.hypot(p.vx, p.vz)]);
  G.rec.push(f);
  if (G.rec.length > 60 * 7) G.rec.shift();
}
function onGoal(team, side) {
  G.score[team]++;
  G.celebTeam = team; G.goalSide = side;
  goals[side].bulge = 1; goals[side].bulgeZ = ball.z; goals[side].bulgeY = ball.y - (GOAL_H + 0.3) / 2;
  Audio.net(); Audio.whistle(); Audio.cheer();
  const scorer = ball.lastKicker && ball.lastKicker.team === team ? ball.lastKicker : ball.lastTouch;
  banner("هدف!", 2.4, (scorer ? scorer.name + " · " : "") + TEAMS[players[team * 11].teamIdx].name, "#ffffff");
  G.state = "celebrate"; G.timer = 3.0;
  G.kickoffTeam = 1 - team;
  G.replayFrames = G.rec.slice(-Math.min(G.rec.length, 60 * 5));
  drawHud();
}
function startReplay() {
  G.state = "replay";
  G.replay = { frames: G.replayFrames || [], i: 0, side: ball.x > 0 ? 1 : -1 };
  ui.replayTag.hidden = false;
  { const c = ui.replayTag, g = fitCanvas(c, 64, 28); g.fillStyle = "rgba(220,30,40,.92)"; g.fillRect(0, 0, 64, 28); g.fillStyle = "#fff"; g.font = "900 17px Cairo, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("إعادة", 32, 15); }
  ui.banner.hidden = true;
}
function applyReplayFrame(f) {
  ball.x = f.b[0]; ball.y = f.b[1]; ball.z = f.b[2];
  ballMesh.quaternion.set(f.b[3], f.b[4], f.b[5], f.b[6]);
  f.p.forEach((a, i) => { const p = players[i]; if (!p) return; p.x = a[0]; p.z = a[1]; p.fx = a[2]; p.fz = a[3]; p.phase = a[4]; p.rv = a[5]; });
}

// =====================================================================
//  Step
// =====================================================================
function step(dt) {
  if (G.bannerT > 0) { G.bannerT -= dt; if (G.bannerT <= 0) ui.banner.hidden = true; }
  Audio.excitement = Math.max(0, Audio.excitement - dt * 0.25);
  if (Audio.ctx) {
    const playing = !["menu", "paused", "end", "halftime"].includes(G.state);
    const attack = Math.abs(ball.x) > HL - 30 ? 0.08 : 0;
    Audio.setCrowd(playing ? 0.1 + attack + Audio.excitement * 0.5 : 0.0);
  }
  if (["menu", "paused", "end", "halftime"].includes(G.state)) { updateVisuals(dt); return; }
  readInput();

  if (G.state === "kickoff") {
    G.timer -= dt;
    if (G.timer <= 0) G.state = "play";
    updateVisuals(dt); recordFrame();
    return;
  }
  if (G.state === "celebrate") {
    G.timer -= dt;
    updateBall(dt * 0.6);
    if (G.timer <= 0) startReplay();
    updateVisuals(dt);
    return;
  }
  if (G.state === "replay") {
    const R = G.replay;
    R.i += dt * 60 * 0.5; // half speed
    const idx = Math.floor(R.i);
    if (idx >= R.frames.length - 1) {
      ui.replayTag.hidden = true; G.replay = null; G.rec = [];
      if (G.clock >= G.halfLen * G.half) endHalf(); else kickoff(G.kickoffTeam);
    } else applyReplayFrame(R.frames[idx]);
    updateVisuals(dt, true);
    return;
  }
  if (G.state === "setpiece") {
    G.timer -= dt;
    // taker holds ball; AI taker plays it after a moment
    const sp = G.setPiece;
    if (sp && sp.taker !== G.controlled && G.timer < -0.6) {
      const t = sp.taker;
      if (sp.type === "goalkick") { const m = bestPassTarget(t, attackDir(t.team), 0); if (m) kickBall(t, m.x - t.x, m.z - t.z, 24, 6); else kickBall(t, attackDir(t.team), 0, 24, 6); }
      else if (sp.type === "corner") { const dir = attackDir(t.team); kickBall(t, dir * HL - dir * 6 - t.x, -t.z * 0.6, 22, 6); }
      else doPass(t, attackDir(t.team), 0);
      G.state = "play";
    }
    if (G.timer <= 0 && sp && sp.taker === G.controlled) G.state = "play";
    updatePlayers(dt * 0.0 + dt * (G.timer <= 0 ? 1 : 0));
    if (ball.owner) { const p = ball.owner; ball.x = p.x + p.fx * 0.5; ball.z = p.z + p.fz * 0.5; }
    updateVisuals(dt); recordFrame();
    return;
  }
  if (G.state === "play") {
    G.clock += dt;
    if (G.clock >= G.halfLen * G.half) {
      G.clock = G.halfLen * G.half;
      // end only when ball is dead-ish: allow up to +4s
      if (!ball.owner || ball.owner.team !== G.userTeam || G.clock >= G.halfLen) { endHalf(); updateVisuals(dt); return; }
    }
  }
  updatePlayers(dt);
  updateBall(dt);
  checkBounds();
  updateVisuals(dt);
  recordFrame();
}

// =====================================================================
//  Visuals & animation
// =====================================================================
const camPos = new THREE.Vector3(0, 24, 50), camLook = new THREE.Vector3();
let menuT = 0;
function animatePlayer(p, dt, speedOverride) {
  const r = p.rig;
  const sp = speedOverride ?? Math.hypot(p.vx, p.vz);
  p.phase += dt * (2.5 + sp * 1.5);
  const run = clamp(sp / 6.5, 0, 1);
  const sw = Math.sin(p.phase) * run;
  const L = r.legs, A = r.arms;
  const tg = [
    sw * 0.9, -sw * 0.9,
    Math.max(0, -Math.sin(p.phase + 0.8)) * run * 1.3,
    Math.max(0, Math.sin(p.phase + 0.8)) * run * 1.3,
    -sw * 0.7, sw * 0.7,
  ];
  if (p.act === "kick" || p.act === "pass") {
    const t = p.actT / 0.45;
    const k = Math.sin(Math.min(1, t) * Math.PI);
    const w = Math.min(1, k * 1.6);
    tg[1] = tg[1] * (1 - w) + (-k * (p.act === "kick" ? 1.4 : 0.9)) * w;
    tg[3] = tg[3] * (1 - w) + (k * 0.6) * w;
    tg[4] = tg[4] * (1 - w) + (k * 0.6) * w;
  } else if (p.act === "tackle") {
    tg[1] = -0.8 * Math.sin(Math.min(1, p.actT / 0.45) * Math.PI);
  }
  const sm = 1 - Math.exp(-dt * 40);
  const objs = [L[0].hp, L[1].hp, L[0].kn, L[1].kn, A[0].sh, A[1].sh];
  for (let i = 0; i < 6; i++) objs[i].rotation.x += (tg[i] - objs[i].rotation.x) * sm;
  A[0].el.rotation.x = -0.35 - run * 0.6; A[1].el.rotation.x = -0.35 - run * 0.6;
  r.hips.position.y = 0.95 + Math.abs(Math.cos(p.phase)) * 0.04 * run;
  r.body.rotation.x = run * (p.sprinting ? 0.22 : 0.12);
  r.body.rotation.z = 0;
  r.body.rotation.y = 0;
  // idle breathing
  if (run < 0.05) r.hips.position.y = 0.95 + Math.sin(performance.now() / 600 + p.idx) * 0.008;
  // actions
  if (p.act === "slide" || p.slideT > 0) {
    r.body.rotation.x = -1.1; r.hips.position.y = 0.45;
    L[1].hp.rotation.x = -1.3; L[0].hp.rotation.x = -0.4;
  }
  if (p.gk && p.dive > 0) {
    const t = clamp(p.dive / 0.9, 0, 1);
    r.body.rotation.z = -p.diveDir * 1.25 * Math.sin(t * Math.PI);
    A[0].sh.rotation.z = -2.4 * Math.sin(t * Math.PI); A[1].sh.rotation.z = 2.4 * Math.sin(t * Math.PI);
    r.hips.position.y = 0.95 - 0.3 * Math.sin(t * Math.PI);
  } else if (p.gk && ball.owner === p) {
    A[0].el.rotation.x = -1.4; A[1].el.rotation.x = -1.4;
    A[0].sh.rotation.x = -0.9; A[1].sh.rotation.x = -0.9;
  } else { A[0].sh.rotation.z = -0.12; A[1].sh.rotation.z = 0.12; }
  // celebration
  if (G.state === "celebrate" && p.team === G.celebTeam && !p.gk) {
    A[0].sh.rotation.z = -2.6; A[1].sh.rotation.z = 2.6;
    r.root.position.y = Math.abs(Math.sin(performance.now() / 150 + p.idx)) * 0.35;
  } else r.root.position.y = 0;
}
function updateVisuals(dt, replaying = false) {
  ballMesh.position.set(ball.x, ball.y, ball.z);
  if (!replaying) {
    const sp = Math.hypot(ball.vx, ball.vz);
    if (sp > 0.01) {
      const axis = new THREE.Vector3(ball.vz, 0, -ball.vx).normalize();
      ballMesh.rotateOnWorldAxis(axis, (sp * dt) / BALL_R);
    }
  }
  ballShadow.position.set(ball.x, 0.015, ball.z);
  ballShadow.material.opacity = clamp(0.3 - ball.y * 0.03, 0.05, 0.3);
  for (const p of players) {
    p.rig.root.position.x = p.x; p.rig.root.position.z = p.z;
    p.rig.root.rotation.y = Math.atan2(p.fx, p.fz);
    animatePlayer(p, dt, replaying ? p.rv : undefined);
  }
  updateNets(dt);
  updateCrowd(dt);
  const c = G.controlled;
  const show = c && !["menu", "end"].includes(G.state) && G.state !== "replay";
  marker.visible = markerTri.visible = !!show;
  if (show) {
    marker.position.set(c.x, 0.02, c.z);
    markerTri.position.set(c.x, 2.75 + Math.sin(performance.now() / 220) * 0.08, c.z);
    markerTri.rotation.y += dt * 2;
  }
  passMarker.visible = !!(ball.passTo && !ball.owner && show);
  if (passMarker.visible) passMarker.position.set(ball.passTo.x, 0.02, ball.passTo.z);
  drawHud();
}

function updateCamera(dt) {
  const portrait = camera.aspect < 1;
  if (G.state === "menu") {
    menuT += dt * 0.08;
    camera.position.set(Math.sin(menuT) * 40, 30, 62);
    camera.lookAt(0, 0, -5);
    return;
  }
  const k = 1 - Math.pow(0.015, dt);
  if (G.state === "replay" || G.state === "celebrate") {
    // goal replay: lower broadcast angle, zoomed in on the goal area
    const side = G.goalSide || (ball.x >= 0 ? 1 : -1);
    const tx = side * (HL - 16), ty = 9, tz = 24;
    const kk = 1 - Math.pow(0.08, dt);
    camera.position.x += (tx - camera.position.x) * kk;
    camera.position.y += (ty - camera.position.y) * kk;
    camera.position.z += (tz - camera.position.z) * kk;
    camLook.x += (side * (HL - 3) - camLook.x) * kk; camLook.y += (1.0 - camLook.y) * kk; camLook.z += (ball.z * 0.4 - camLook.z) * kk;
    camera.lookAt(camLook);
    camera.fov += ((portrait ? 46 : 26) - camera.fov) * 0.05; camera.updateProjectionMatrix();
    return;
  }
  // broadcast: camera on +z sideline, elevated, follows ball x, slight z tracking
  const h = portrait ? 26 : 13, back = portrait ? 48 : 35;
  const cx = clamp(ball.x * 0.8, -HL + 16, HL - 16);
  const cz = clamp(ball.z * 0.22, -6, 6);
  camPos.x += (cx - camPos.x) * k;
  camPos.y += (h - camPos.y) * k;
  camPos.z += (back - camPos.z) * k;
  camera.position.copy(camPos);
  camLook.x += (cx + (ball.x - cx) * 0.3 - camLook.x) * k;
  camLook.z += (cz - 9 - camLook.z) * k;
  camLook.y += (1.5 - camLook.y) * k;
  camera.lookAt(camLook.x, camLook.y, camLook.z);
  // zoom slightly when near goal
  const nearGoal = Math.abs(ball.x) > HL - 25;
  const targetFov = (portrait ? 48 : 22) - (nearGoal ? 2 : 0);
  camera.fov += (targetFov - camera.fov) * (1 - Math.pow(0.3, dt));
  camera.updateProjectionMatrix();
  sun.target.position.set(cx, 0, 0);
}


// ---------------- post: MSAA target + FXAA + vignette (high quality) ----------------
let postRT = null, postScene = null, postCam = null, postMat = null;
if (HIGHQ) {
  postRT = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  postMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: postRT.texture }, uRes: { value: new THREE.Vector2(1, 1) } },
    depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform vec2 uRes; varying vec2 vUv;
      float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
      void main(){
        vec2 px = 1.0 / uRes;
        vec3 rgbM = texture2D(tDiffuse, vUv).rgb;
        vec3 rgbNW = texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * px).rgb;
        vec3 rgbNE = texture2D(tDiffuse, vUv + vec2( 1.0, -1.0) * px).rgb;
        vec3 rgbSW = texture2D(tDiffuse, vUv + vec2(-1.0,  1.0) * px).rgb;
        vec3 rgbSE = texture2D(tDiffuse, vUv + vec2( 1.0,  1.0) * px).rgb;
        float lM = luma(rgbM), lNW = luma(rgbNW), lNE = luma(rgbNE), lSW = luma(rgbSW), lSE = luma(rgbSE);
        float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
        float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
        vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
        float red = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
        float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
        dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * px;
        vec3 a = 0.5 * (texture2D(tDiffuse, vUv + dir * (1.0/3.0 - 0.5)).rgb + texture2D(tDiffuse, vUv + dir * (2.0/3.0 - 0.5)).rgb);
        vec3 b = a * 0.5 + 0.25 * (texture2D(tDiffuse, vUv + dir * -0.5).rgb + texture2D(tDiffuse, vUv + dir * 0.5).rgb);
        float lB = luma(b);
        vec3 col = (lB < lMin || lB > lMax) ? a : b;
        // subtle bloom on bright lamps
        vec3 bloom = vec3(0.0);
        for (int i = 0; i < 4; i++) {
          vec2 o = vec2(i == 0 ? 3.0 : i == 1 ? -3.0 : 0.0, i == 2 ? 3.0 : i == 3 ? -3.0 : 0.0) * px * 2.0;
          vec3 s = texture2D(tDiffuse, vUv + o).rgb;
          bloom += max(s - 0.85, 0.0);
        }
        col += bloom * 0.18;
        col *= 1.0;
        col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
        // vignette + slight saturation
        float l = luma(col); col = mix(vec3(l), col, 1.12);
        vec2 d = vUv - 0.5; float vig = smoothstep(0.85, 0.35, length(d));
        col *= mix(0.78, 1.0, vig);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  postScene = new THREE.Scene();
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
}
function renderFrame() {
  if (!HIGHQ) { renderer.render(scene, camera); return; }
  renderer.setRenderTarget(postRT);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
}

// ---------------- resize ----------------
function resize() {
  const w = stage.clientWidth || window.innerWidth, h = stage.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  if (postRT) { const pr = renderer.getPixelRatio(); postRT.setSize(Math.floor(w * pr), Math.floor(h * pr)); postMat.uniforms.uRes.value.set(Math.floor(w * pr), Math.floor(h * pr)); }
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
window.addEventListener("orientationchange", () => setTimeout(resize, 250));
document.addEventListener("fullscreenchange", () => setTimeout(resize, 100));

// ---------------- init ----------------
buildTeams();
buildTeamLists();
placeFormation(0);
applyQuality();
updateVisuals(0);
camLook.set(0, 0, -7);

let last = performance.now(), fpsAcc = 0, fpsN = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000);
  fpsAcc += now - last; fpsN++;
  if (fpsN >= 30) { window.__fc.fps = Math.round(1000 / (fpsAcc / fpsN)); fpsAcc = 0; fpsN = 0; }
  last = now;
  const n = Math.max(1, Math.ceil(dt * 60));
  for (let i = 0; i < n; i++) step(dt / n);
  updateCamera(dt);
  renderFrame();
}
requestAnimationFrame(loop);
