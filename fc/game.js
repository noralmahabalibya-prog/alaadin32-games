import * as THREE from "three";

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const stage = $("stage"), canvas = $("game");
const ui = {
  hud: $("hud"), banner: $("banner"), clock: $("clock"), scoreHome: $("scoreHome"), scoreAway: $("scoreAway"),
  start: $("startScreen"), pause: $("pauseScreen"), end: $("endScreen"), touch: $("touch"),
  powerWrap: $("powerWrap"), powerBar: $("powerBar"), loadErr: $("loadErr"),
};

// ---------- constants ----------
const L = 50, W = 32;            // half length / half width
const GOAL_HALF = 4.6, GOAL_H = 3.1, GOAL_D = 2.4;
const MATCH_TIME = 180;
const BALL_R = 0.36;
const PLAYER_R = 0.55;
const TEAMS = [
  { name: "الأبيض", shirt: 0xf4f4f4, shorts: 0xf4f4f4, trim: 0xd4af37, skin: 0xd9a066, gk: 0x22c55e },
  { name: "الداكن", shirt: 0x1d2746, shorts: 0x141a30, trim: 0x8ea2d8, skin: 0x8d5a3b, gk: 0xf97316 },
];

// ---------- renderer / scene ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (e) {
  ui.loadErr.hidden = false;
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1a2e);
scene.fog = new THREE.Fog(0x0a1a2e, 120, 230);
const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.5, 400);

scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x2f5a2a, 1.1));
const sun = new THREE.DirectionalLight(0xfff4dc, 2.2);
sun.position.set(-30, 55, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 50, bottom: -50, near: 10, far: 160 });
sun.shadow.bias = -0.0008;
scene.add(sun);

function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// pitch with stripes and lines
const pitchTex = canvasTexture(2048, 1400, (g, w, h) => {
  const mx = 110, mz = 110; // margin px
  const pw = w - mx * 2, ph = h - mz * 2;
  const sx = pw / (L * 2), sz = ph / (W * 2);
  const X = (x) => mx + (x + L) * sx, Z = (z) => mz + (z + W) * sz;
  g.fillStyle = "#1f6b2c"; g.fillRect(0, 0, w, h);
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 ? "#2a8438" : "#237530";
    g.fillRect(mx + (pw / stripes) * i, 0, pw / stripes + 1, h);
  }
  g.strokeStyle = "rgba(255,255,255,.92)"; g.lineWidth = 5;
  g.strokeRect(X(-L), Z(-W), pw, ph);
  g.beginPath(); g.moveTo(X(0), Z(-W)); g.lineTo(X(0), Z(W)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 9.15 * sx, 0, Math.PI * 2); g.stroke();
  const box = (x1, x2, hw) => { g.strokeRect(Math.min(X(x1), X(x2)), Z(-hw), Math.abs(x2 - x1) * sx, hw * 2 * sz); };
  box(-L, -L + 16.5, 20); box(L, L - 16.5, 20);
  box(-L, -L + 5.5, 9); box(L, L - 5.5, 9);
  g.fillStyle = "#fff";
  for (const [x, z] of [[0, 0], [-L + 11, 0], [L - 11, 0]]) { g.beginPath(); g.arc(X(x), Z(z), 5, 0, Math.PI * 2); g.fill(); }
  // penalty arcs
  g.beginPath(); g.arc(X(-L + 11), Z(0), 9.15 * sx, -0.9, 0.9); g.stroke();
  g.beginPath(); g.arc(X(L - 11), Z(0), 9.15 * sx, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
  // corner arcs
  for (const [x, z, a] of [[-L, -W, 0], [-L, W, 0], [L, -W, 0], [L, W, 0]]) {
    g.beginPath(); g.arc(X(x), Z(z), 1.2 * sx, 0, Math.PI * 2); g.stroke();
  }
});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(L * 2 + 2 * (110 / (1828 / 100)), W * 2 + 2 * (110 / (1180 / 100))), new THREE.MeshLambertMaterial({ map: pitchTex }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const surround = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0x1b4a24 }));
surround.rotation.x = -Math.PI / 2; surround.position.y = -0.02; surround.receiveShadow = true;
scene.add(surround);

// stadium: stands on 4 sides with crowd texture
const crowdTex = canvasTexture(256, 128, (g, w, h) => {
  g.fillStyle = "#2b3142"; g.fillRect(0, 0, w, h);
  const cols = ["#e5e7eb", "#d1d5db", "#f87171", "#60a5fa", "#fbbf24", "#34d399", "#f3f4f6", "#1f2937", "#fb923c"];
  for (let y = 4; y < h; y += 8) for (let x = 3; x < w; x += 6) {
    g.fillStyle = cols[(Math.random() * cols.length) | 0];
    g.fillRect(x + (Math.random() * 2 - 1), y, 3.5, 5);
  }
});
crowdTex.wrapS = crowdTex.wrapT = THREE.RepeatWrapping;
function stand(len, depth, rows) {
  const grp = new THREE.Group();
  const step = depth / rows, rise = 0.9;
  const mat = new THREE.MeshLambertMaterial({ map: crowdTex });
  for (let i = 0; i < rows; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, rise * (i + 1), step), mat);
    m.position.set(0, (rise * (i + 1)) / 2, -i * step);
    m.receiveShadow = true;
    grp.add(m);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 2, 0.5, depth + 2), new THREE.MeshLambertMaterial({ color: 0x3b4252 }));
  roof.position.set(0, rows * rise + 4, -depth / 2 + step / 2);
  grp.add(roof);
  return grp;
}
{
  const near = stand(L * 2 + 30, 14, 8); near.position.set(0, 0, -W - 9); near.rotation.y = Math.PI; scene.add(near);
  const far = stand(L * 2 + 30, 16, 10); far.position.set(0, 0, W + 9); scene.add(far);
  const left = stand(W * 2 + 26, 12, 8); left.rotation.y = -Math.PI / 2; left.position.set(-L - 10, 0, 0); scene.add(left);
  const right = stand(W * 2 + 26, 12, 8); right.rotation.y = Math.PI / 2; right.position.set(L + 10, 0, 0); scene.add(right);
  // ad boards
  const adTex = canvasTexture(1024, 64, (g, w, h) => {
    g.fillStyle = "#0b1f3a"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#f5c518"; g.font = "bold 40px Cairo, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 0; i < 4; i++) g.fillText("ألعاب علاء الدين  ⚽  alaadin32.com", (i + 0.5) * w / 4, h / 2 + 2);
  });
  adTex.wrapS = THREE.RepeatWrapping; adTex.repeat.set(3, 1);
  const adMat = new THREE.MeshLambertMaterial({ map: adTex });
  for (const z of [-W - 4, W + 4]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(L * 2 + 12, 1.1, 0.3), adMat);
    b.position.set(0, 0.55, z); scene.add(b);
  }
  // floodlight poles
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
  for (const [x, z] of [[-L - 8, -W - 8], [L + 8, -W - 8], [-L - 8, W + 8], [L + 8, W + 8]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 26, 6), poleMat);
    p.position.set(x, 13, z); scene.add(p);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 0.6), new THREE.MeshBasicMaterial({ color: 0xfffbe6 }));
    lamp.position.set(x, 26, z); lamp.lookAt(0, 0, 0); scene.add(lamp);
  }
}

// goals with nets
const netTex = canvasTexture(64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 2;
  for (let i = 0; i <= w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
});
netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
function goal(side) {
  const grp = new THREE.Group();
  const postMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const post = new THREE.CylinderGeometry(0.12, 0.12, GOAL_H, 8);
  for (const z of [-GOAL_HALF, GOAL_HALF]) {
    const p = new THREE.Mesh(post, postMat); p.position.set(0, GOAL_H / 2, z); p.castShadow = true; grp.add(p);
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, GOAL_H, 6), postMat);
    back.position.set(-side * GOAL_D, GOAL_H / 2, z); grp.add(back);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, GOAL_D, 6), postMat);
    top.rotation.z = Math.PI / 2; top.position.set(-side * GOAL_D / 2, GOAL_H, z); grp.add(top);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, GOAL_HALF * 2, 8), postMat);
  bar.rotation.x = Math.PI / 2; bar.position.set(0, GOAL_H, 0); bar.castShadow = true; grp.add(bar);
  const nm = new THREE.MeshLambertMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_HALF * 2, GOAL_H), nm);
  backNet.rotation.y = Math.PI / 2; backNet.position.set(-side * GOAL_D, GOAL_H / 2, 0);
  backNet.material.map = netTex.clone(); backNet.material.map.repeat.set(6, 2); backNet.material.map.needsUpdate = true;
  grp.add(backNet);
  const topNet = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_D, GOAL_HALF * 2), nm);
  topNet.rotation.x = -Math.PI / 2; topNet.position.set(-side * GOAL_D / 2, GOAL_H, 0); grp.add(topNet);
  for (const z of [-GOAL_HALF, GOAL_HALF]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_D, GOAL_H), nm);
    s.position.set(-side * GOAL_D / 2, GOAL_H / 2, z); grp.add(s);
  }
  grp.position.x = side * L;
  scene.add(grp);
}
goal(1); goal(-1);

// ball
const ballTex = canvasTexture(256, 128, (g, w, h) => {
  g.fillStyle = "#fafafa"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#151515";
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 7 + Math.random() * 6;
    g.beginPath();
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; k ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.fill();
  }
});
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 16, 12), new THREE.MeshLambertMaterial({ map: ballTex }));
ballMesh.castShadow = true;
scene.add(ballMesh);

// ---------- players ----------
const blobTex = canvasTexture(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  r.addColorStop(0, "rgba(0,0,0,.45)"); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});
const markerRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 24), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
markerRing.rotation.x = -Math.PI / 2; markerRing.position.y = 0.03;
scene.add(markerRing);
const markerArrow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 4), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
markerArrow.rotation.x = Math.PI; scene.add(markerArrow);

function makePlayerMesh(team, isGK) {
  const t = TEAMS[team];
  const grp = new THREE.Group();
  const shirt = new THREE.MeshLambertMaterial({ color: isGK ? t.gk : t.shirt });
  const shorts = new THREE.MeshLambertMaterial({ color: isGK ? 0x111827 : t.shorts });
  const skin = new THREE.MeshLambertMaterial({ color: t.skin });
  const socks = new THREE.MeshLambertMaterial({ color: isGK ? t.gk : (team === 0 ? 0xf4f4f4 : 0x1d2746) });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.85, 8), shirt);
  body.position.y = 1.25; body.castShadow = true; grp.add(body);
  const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.1, 8), new THREE.MeshLambertMaterial({ color: t.trim }));
  trim.position.y = 0.9; grp.add(trim);
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.35, 8), shorts);
  sh.position.y = 0.72; grp.add(sh);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), skin);
  head.position.y = 1.95; head.castShadow = true; grp.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x1c1208 }));
  hair.position.y = 1.97; grp.add(hair);
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(s * 0.17, 0.58, 0);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.56, 6), socks);
    l.position.y = -0.28; l.castShadow = true; leg.add(l);
    grp.add(leg); legs.push(leg);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.62, 6), s === 0 ? shirt : skin);
    arm.position.set(s * 0.48, 1.25, 0); arm.rotation.z = s * 0.18; grp.add(arm);
    if (isGK) { const glove = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), new THREE.MeshLambertMaterial({ color: 0xfafafa })); glove.position.set(s * 0.53, 0.92, 0); grp.add(glove); }
  }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; grp.add(blob);
  grp.userData.legs = legs; grp.scale.setScalar(1.2);
  scene.add(grp);
  return grp;
}

// formation (team 0 attacks +x): [role, x, z]
const FORM = [
  ["gk", -L + 1.6, 0],
  ["def", -L * 0.55, -8],
  ["def", -L * 0.55, 8],
  ["mid", -L * 0.22, 0],
  ["fwd", -3.5, 0],
];
const players = [];
for (let team = 0; team < 2; team++) {
  FORM.forEach(([role, x, z], i) => {
    const s = team === 0 ? 1 : -1;
    players.push({
      team, role, idx: i, gk: role === "gk",
      hx: x * s, hz: z, x: x * s, z, vx: 0, vz: 0, fx: s, fz: 0,
      mesh: makePlayerMesh(team, role === "gk"), phase: Math.random() * 6, think: 0, holdT: 0, dive: 0,
    });
  });
}
const attackDir = (team) => (team === 0 ? 1 : -1);

// ---------- state ----------
const ball = { x: 0, z: 0, y: BALL_R, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: null, lock: 0, lockBy: null };
const G = {
  state: "menu", // menu | kickoff | play | goal | out | paused | end
  t: 0, time: MATCH_TIME, score: [0, 0], userTeam: 0, controlled: null,
  timer: 0, kickoffTeam: 0, resume: null, prevState: "play", shots: 0, bannerT: 0,
};
window.__fc = { G, ball, players, THREE_REV: THREE.REVISION };

const keys = new Set();
const input = { x: 0, z: 0, sprint: false, shootHeld: false, shootT: 0, shootReleased: false, pass: false };

const bannerCanvas = document.createElement("canvas");
ui.banner.appendChild(bannerCanvas);
function banner(text, secs = 2, sub = "") {
  // Drawn on a canvas so the Arabic stays right-to-left and correctly joined on every device.
  const big = Math.round(Math.min(76, Math.max(34, stage.clientWidth * 0.09)));
  const small = Math.round(big * 0.45);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const g = bannerCanvas.getContext("2d");
  const font = (px) => "900 " + px + "px Cairo, Tajawal, sans-serif";
  g.font = font(big);
  const wSub = sub ? (g.font = font(small), g.measureText(sub).width) : 0;
  g.font = font(big);
  const w = Math.ceil(Math.max(g.measureText(text).width, wSub) + big * 0.6);
  const h = Math.ceil(big * 1.35 + (sub ? small * 1.4 : 0) + big * 0.3);
  bannerCanvas.width = w * dpr; bannerCanvas.height = h * dpr;
  bannerCanvas.style.width = w + "px"; bannerCanvas.style.height = h + "px";
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.direction = "ltr"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round";
  const line = (str, px, y, fill) => {
    g.font = font(px);
    g.shadowColor = "rgba(0,0,0,.7)"; g.shadowBlur = 18; g.shadowOffsetY = 6;
    g.strokeStyle = "#b8860b"; g.lineWidth = Math.max(3, px * 0.08);
    g.strokeText(str, w / 2, y + px * 0.06);
    g.shadowColor = "transparent";
    g.fillStyle = fill; g.fillText(str, w / 2, y);
  };
  line(text, big, big * 0.75, "#ffffff");
  if (sub) line(sub, small, big * 1.35 + small * 0.6, "#ffe27a");
  ui.banner.hidden = false; G.bannerT = secs;
}
function fmt(t) {
  t = Math.max(0, Math.ceil(t));
  return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
}
function updateHud() {
  ui.scoreHome.textContent = G.score[0];
  ui.scoreAway.textContent = G.score[1];
  ui.clock.textContent = fmt(G.time);
}

function placeFormation(kickTeam) {
  for (const p of players) {
    p.x = p.hx; p.z = p.hz; p.vx = p.vz = 0; p.fx = attackDir(p.team); p.fz = 0; p.holdT = 0;
    if (p.role === "fwd" && p.team === kickTeam) { p.x = -attackDir(p.team) * 1.4; p.z = 0; }
    if (p.role === "mid" && p.team === kickTeam) { p.x = -attackDir(p.team) * 6; p.z = 3; }
  }
  ball.x = 0; ball.z = 0; ball.y = BALL_R; ball.vx = ball.vy = ball.vz = 0; ball.owner = null; ball.lock = 0;
}
function kickoff(team) {
  placeFormation(team);
  G.kickoffTeam = team; G.state = "kickoff"; G.timer = 1.3;
  banner("انطلاق!", 1.2);
}
function startMatch() {
  G.score = [0, 0]; G.time = MATCH_TIME; G.shots = 0;
  ui.start.hidden = true; ui.end.hidden = true; ui.pause.hidden = true; ui.hud.hidden = false;
  if (isTouch) ui.touch.hidden = false;
  kickoff(G.userTeam);
  updateHud();
}

// ---------- helpers ----------
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function nearestToBall(team, includeGK = false) {
  let best = null, bd = Infinity;
  for (const p of players) if (p.team === team && (includeGK || !p.gk)) { const d = dist(p, ball); if (d < bd) { bd = d; best = p; } }
  return best;
}
function giveBall(p) { ball.owner = p; ball.lastTouch = p; p.holdT = 0; ball.vx = ball.vz = 0; }
function kickBall(p, dx, dz, speed, lift = 0) {
  const n = Math.hypot(dx, dz) || 1;
  ball.owner = null; ball.lastTouch = p;
  ball.vx = (dx / n) * speed; ball.vz = (dz / n) * speed; ball.vy = lift;
  ball.x = p.x + (dx / n) * 0.9; ball.z = p.z + (dz / n) * 0.9;
  ball.lock = 0.28; ball.lockBy = p;
}
function bestPassTarget(p, dirX, dirZ) {
  let best = null, bs = -Infinity;
  for (const q of players) {
    if (q.team !== p.team || q === p || q.gk) continue;
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
    if (d < 2 || d > 34) continue;
    const align = (dx * dirX + dz * dirZ) / d;
    const forward = dx * attackDir(p.team);
    let oppNear = 99;
    for (const o of players) if (o.team !== p.team) oppNear = Math.min(oppNear, dist(o, q));
    const s = align * 2.2 + forward * 0.06 + Math.min(oppNear, 6) * 0.25 - d * 0.03;
    if (s > bs) { bs = s; best = q; }
  }
  return best;
}
function doPass(p, dirX, dirZ) {
  const q = bestPassTarget(p, dirX, dirZ);
  if (!q) { kickBall(p, dirX, dirZ, 14); return; }
  const d = dist(p, q);
  const lead = d / 16;
  const tx = q.x + q.vx * lead, tz = q.z + q.vz * lead;
  kickBall(p, tx - p.x, tz - p.z, clamp(9 + d * 0.55, 10, 22));
}
function doShoot(p, power, aimZ) {
  const gx = attackDir(p.team) * L;
  const targetZ = aimZ != null ? aimZ : (Math.random() - 0.5) * GOAL_HALF * 1.5;
  const d = Math.hypot(gx - p.x, targetZ - p.z);
  const speed = 17 + power * 15;
  const lift = d > 22 ? 2.5 + power * 2 : power * 1.8;
  kickBall(p, gx - p.x, targetZ - p.z, speed, lift);
  if (p.team === G.userTeam) G.shots++;
}

// ---------- input ----------
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window || Math.min(screen.width, screen.height) < 900;
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  if (k === " ") { input.shootHeld = true; input.shootT = 0; }
  if (k === "x" || k === "e") input.pass = true;
  if (k === "escape" || k === "p") togglePause();
  if (k === "enter" && G.state === "menu") startMatch();
});
window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === " ") { input.shootHeld = false; input.shootReleased = true; }
});
window.addEventListener("blur", () => { keys.clear(); input.shootHeld = false; });

// joystick
const joy = $("joy"), knob = $("knob");
let joyId = null;
const joyVec = { x: 0, z: 0 };
function joyMove(e) {
  const r = joy.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  const m = Math.hypot(dx, dy), max = r.width / 2 - 10;
  if (m > max) { dx = dx / m * max; dy = dy / m * max; }
  knob.style.transform = "translate(" + dx + "px," + dy + "px)";
  joyVec.x = dx / max; joyVec.z = dy / max;
}
joy.addEventListener("pointerdown", (e) => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); joyMove(e); ui.touch.hidden = false; });
joy.addEventListener("pointermove", (e) => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId === joyId) { joyId = null; joyVec.x = joyVec.z = 0; knob.style.transform = ""; } };
joy.addEventListener("pointerup", joyEnd); joy.addEventListener("pointercancel", joyEnd);

function holdButton(el, onDown, onUp) {
  el.addEventListener("pointerdown", (e) => { e.preventDefault(); el.classList.add("on"); onDown(); });
  const up = () => { el.classList.remove("on"); onUp && onUp(); };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("pointerleave", up);
}
holdButton($("tShoot"), () => { input.shootHeld = true; input.shootT = 0; }, () => { if (input.shootHeld) { input.shootHeld = false; input.shootReleased = true; } });
holdButton($("tPass"), () => { input.pass = true; });
holdButton($("tSprint"), () => { input.sprint = true; }, () => { input.sprint = false; });

// team select
document.querySelectorAll(".team").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll(".team").forEach((o) => { o.classList.toggle("sel", o === b); o.setAttribute("aria-checked", o === b ? "true" : "false"); });
  G.userTeam = Number(b.dataset.team);
}));
$("startBtn").addEventListener("click", startMatch);
$("againBtn").addEventListener("click", startMatch);
$("restartBtn").addEventListener("click", startMatch);
function togglePause() {
  if (G.state === "paused") { G.state = G.prevState; ui.pause.hidden = true; }
  else if (["play", "kickoff", "goal", "out"].includes(G.state)) { G.prevState = G.state; G.state = "paused"; ui.pause.hidden = false; }
}
$("pauseBtn").addEventListener("click", togglePause);
$("resumeBtn").addEventListener("click", togglePause);
document.addEventListener("visibilitychange", () => { if (document.hidden && G.state !== "paused") togglePause(); });

// ---------- gameplay ----------
function readInput() {
  let x = 0, z = 0;
  if (keys.has("a") || keys.has("arrowleft")) x -= 1;
  if (keys.has("d") || keys.has("arrowright")) x += 1;
  if (keys.has("w") || keys.has("arrowup")) z -= 1;
  if (keys.has("s") || keys.has("arrowdown")) z += 1;
  x += joyVec.x; z += joyVec.z;
  const m = Math.hypot(x, z);
  if (m > 1) { x /= m; z /= m; }
  input.x = x; input.z = z;
  input.sprintNow = input.sprint || keys.has("shift");
}

function moveToward(p, tx, tz, speed, dt) {
  const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  const want = d < 0.4 ? 0 : speed * Math.min(1, d / 1.5);
  const tvx = d ? dx / d * want : 0, tvz = d ? dz / d * want : 0;
  const a = Math.min(1, dt * 8);
  p.vx += (tvx - p.vx) * a; p.vz += (tvz - p.vz) * a;
}

function userControl(p, dt) {
  const hasBall = ball.owner === p;
  const sprint = input.sprintNow;
  let speed = (sprint ? 10.6 : 7.6) * (hasBall ? 0.93 : 1);
  const m = Math.hypot(input.x, input.z);
  const tvx = input.x * speed, tvz = input.z * speed;
  const a = Math.min(1, dt * 10);
  p.vx += (tvx - p.vx) * a; p.vz += (tvz - p.vz) * a;
  if (m > 0.15) { p.fx = input.x / m; p.fz = input.z / m; }

  if (input.shootHeld) input.shootT += dt;
  if (hasBall) {
    if (input.pass) { doPass(p, m > 0.15 ? input.x : p.fx, m > 0.15 ? input.z : p.fz); }
    else if (input.shootReleased) {
      const power = clamp(input.shootT / 0.9, 0.15, 1);
      const gx = attackDir(p.team) * L;
      const gk = players.find((q) => q.gk && q.team !== p.team);
      let aim = gk ? (gk.z >= p.z ? -1 : 1) * (GOAL_HALF - 1.2) : 0;
      if (m > 0.15 && Math.abs(input.z) > 0.3) aim = clamp(input.z * GOAL_HALF * 0.9, -GOAL_HALF + 0.4, GOAL_HALF - 0.4);
      doShoot(p, power, aim);
      void gx;
    }
  } else if (input.shootReleased || input.pass) {
    // pressing shoot/pass without the ball: slide tackle / lunge toward ball
    const dx = ball.x - p.x, dz = ball.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d < 6) { p.vx = dx / d * 12; p.vz = dz / d * 12; }
  }
  input.pass = false;
  if (input.shootReleased) { input.shootReleased = false; input.shootT = 0; }
  const showPower = input.shootHeld && hasBall;
  ui.powerWrap.hidden = !showPower;
  if (showPower) ui.powerBar.style.width = clamp(input.shootT / 0.9, 0.05, 1) * 100 + "%";
}

function aiOutfield(p, dt) {
  const owner = ball.owner;
  const dir = attackDir(p.team);
  const myTeamHas = owner && owner.team === p.team;
  const oppHas = owner && owner.team !== p.team;
  const chaser = nearestToBall(p.team);
  const base = 7.0;
  p.think -= dt;

  if (owner === p) {
    p.holdT += dt;
    // dribble toward goal, decide pass/shoot
    const gx = dir * L, dg = Math.hypot(gx - p.x, -p.z);
    let presser = null, pd = 99;
    for (const o of players) if (o.team !== p.team && !o.gk) { const d = dist(o, p); if (d < pd) { pd = d; presser = o; } }
    if (p.holdT > 0.45 && p.think <= 0) {
      p.think = 0.35;
      if (dg < 19 && Math.random() < (dg < 12 ? 0.75 : 0.4)) {
        const gk = players.find((q) => q.gk && q.team !== p.team);
        const aim = gk ? (gk.z >= 0 ? -1 : 1) * (GOAL_HALF - 1.1) : 0;
        doShoot(p, clamp(0.45 + dg / 40, 0.4, 1), aim + (Math.random() - 0.5) * 1.2);
        return;
      }
      if (pd < 3.2 && Math.random() < 0.6) { doPass(p, dir, 0); return; }
      if (p.holdT > 2.6 && Math.random() < 0.35) { doPass(p, dir, 0); return; }
    }
    let tx = p.x + dir * 6, tz = p.z * 0.92;
    if (presser && pd < 4) tz += (p.z - presser.z >= 0 ? 1 : -1) * 3;
    tz = clamp(tz, -W + 2, W - 2);
    moveToward(p, tx, tz, base * 0.95, dt);
    p.fx = dir; p.fz = 0;
    return;
  }

  if (!owner && chaser === p) { moveToward(p, ball.x + ball.vx * 0.25, ball.z + ball.vz * 0.25, base * 1.05, dt); return; }

  if (oppHas && chaser === p) { moveToward(p, owner.x + owner.vx * 0.2, owner.z + owner.vz * 0.2, base * 1.02, dt); return; }

  // positional play
  const bx = ball.x;
  let tx = p.hx + (bx - 0) * 0.45;
  let tz = p.hz * 0.8 + ball.z * 0.25;
  if (myTeamHas) tx += dir * (p.role === "fwd" ? 8 : 4);
  if (oppHas) tx -= dir * 3;
  // second defender stays goal-side
  tx = clamp(tx, -L + 4, L - 4);
  tz = clamp(tz, -W + 2, W - 2);
  moveToward(p, tx, tz, base * 0.9, dt);
}

function aiGK(p, dt) {
  const dir = attackDir(p.team);
  const gx = -dir * L;
  const owner = ball.owner;
  if (owner === p) {
    p.holdT += dt;
    p.vx *= 0.8; p.vz *= 0.8;
    if (p.holdT > 1.1) {
      const mates = players.filter((q) => q.team === p.team && !q.gk);
      let best = mates[0], bd = -1;
      for (const q of mates) { let o = 99; for (const r of players) if (r.team !== p.team) o = Math.min(o, dist(r, q)); if (o > bd) { bd = o; best = q; } }
      kickBall(p, best.x - p.x, best.z - p.z, 20, 3);
    }
    return;
  }
  const dz = ball.z - p.z;
  const toward = (ball.vx * -dir) > 2; // moving toward this goal
  let tx = gx + dir * 1.6;
  const ballDistGoal = Math.abs(ball.x - gx);
  if (ballDistGoal < 18) tx = gx + dir * clamp(ballDistGoal * 0.18, 1.2, 4);
  let tz = clamp(ball.z * 0.55, -GOAL_HALF + 0.3, GOAL_HALF - 0.3);
  if (toward && ballDistGoal < 16) {
    // predict crossing point
    const tHit = (gx - ball.x) / ball.vx;
    if (tHit > 0 && tHit < 1.6) tz = clamp(ball.z + ball.vz * tHit, -GOAL_HALF - 0.6, GOAL_HALF + 0.6);
  }
  if (!owner && ballDistGoal < 7 && Math.abs(ball.z) < 10) { tx = ball.x; tz = ball.z; }
  moveToward(p, tx, tz, 5.0, dt);
  p.fx = dir; p.fz = 0;
  void dz;
}

function updatePlayers(dt) {
  // auto switch: nearest user outfielder to ball (with hysteresis)
  const near = nearestToBall(G.userTeam);
  if (!G.controlled || G.controlled.team !== G.userTeam) G.controlled = near;
  else if (ball.owner && ball.owner.team === G.userTeam && !ball.owner.gk) G.controlled = ball.owner;
  else if (near !== G.controlled && dist(near, ball) < dist(G.controlled, ball) - 1.2) G.controlled = near;

  for (const p of players) {
    if (p === G.controlled) userControl(p, dt);
    else if (p.gk) aiGK(p, dt);
    else aiOutfield(p, dt);
    p.x += p.vx * dt; p.z += p.vz * dt;
    p.x = clamp(p.x, -L - 2, L + 2); p.z = clamp(p.z, -W - 2, W + 2);
    const sp = Math.hypot(p.vx, p.vz);
    if (sp > 0.8 && p !== G.controlled) { p.fx = p.vx / sp; p.fz = p.vz / sp; }
    if (ball.owner === p && p !== G.controlled) { /* face movement */ }
  }
  // separation
  for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
    const a = players[i], b = players[j];
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d < PLAYER_R * 2 && d > 0.001) {
      const push = (PLAYER_R * 2 - d) / 2;
      a.x -= dx / d * push; a.z -= dz / d * push; b.x += dx / d * push; b.z += dz / d * push;
    }
  }
}

function updateBall(dt) {
  ball.lock = Math.max(0, ball.lock - dt);
  if (ball.owner) {
    const p = ball.owner;
    const tx = p.x + p.fx * 0.95, tz = p.z + p.fz * 0.95;
    ball.x += (tx - ball.x) * Math.min(1, dt * 18);
    ball.z += (tz - ball.z) * Math.min(1, dt * 18);
    ball.y = BALL_R; ball.vy = 0;
    // tackles
    for (const o of players) {
      if (o.team === p.team || p.holdT < 0.25) continue;
      if (dist(o, ball) < 1.05 && Math.random() < dt * (o.gk ? 0 : 3.2)) {
        if (o.gk) { giveBall(o); }
        else { giveBall(o); }
        break;
      }
    }
    return;
  }
  ball.vy -= 20 * dt;
  ball.x += ball.vx * dt; ball.z += ball.vz * dt; ball.y += ball.vy * dt;
  if (ball.y < BALL_R) { ball.y = BALL_R; ball.vy = -ball.vy * 0.55; if (Math.abs(ball.vy) < 1.2) ball.vy = 0; }
  const fr = Math.pow(ball.y <= BALL_R + 0.01 ? 0.45 : 0.85, dt);
  ball.vx *= fr; ball.vz *= fr;

  // goal frame / net
  for (const side of [1, -1]) {
    const gx = side * L;
    const inMouth = Math.abs(ball.z) < GOAL_HALF + 0.2;
    const inside = side * ball.x > L && side * ball.x < L + GOAL_D && Math.abs(ball.z) < GOAL_HALF;
    // posts
    for (const pz of [-GOAL_HALF, GOAL_HALF]) {
      const dx = ball.x - gx, dz = ball.z - pz, d = Math.hypot(dx, dz);
      if (d < BALL_R + 0.12 && ball.y < GOAL_H) { ball.vx = -ball.vx * 0.6 + (dx / d) * 2; ball.vz = (dz / d) * Math.abs(ball.vz) * 0.6 + (dz / d) * 2; }
    }
    if (Math.abs(ball.x - gx) < BALL_R + 0.12 && inMouth && Math.abs(ball.y - GOAL_H) < BALL_R + 0.12) { ball.vx = -ball.vx * 0.6; ball.vy = -Math.abs(ball.vy) * 0.4; }
    if (inside) {
      if (side * ball.x > L + GOAL_D - BALL_R) { ball.x = side * (L + GOAL_D - BALL_R); ball.vx *= -0.25; }
      if (Math.abs(ball.z) > GOAL_HALF - BALL_R) { ball.vz *= -0.25; ball.z = Math.sign(ball.z) * (GOAL_HALF - BALL_R); }
      if (ball.y > GOAL_H - BALL_R) { ball.vy = -Math.abs(ball.vy) * 0.3; }
    }
  }

  // possession
  if (ball.y < 1.6) {
    let best = null, bd = 1.15;
    for (const p of players) {
      if (ball.lock > 0 && p === ball.lockBy) continue;
      const d = dist(p, ball);
      const reach = p.gk ? 1.2 : 1.1;
      if (d < Math.min(bd, reach) || (d < reach && !best)) {
        const speed = Math.hypot(ball.vx, ball.vz);
        if (p.gk && speed > 9) {
          // keeper save: catch or parry
          if (d < 1.2 && Math.random() < 0.6) { best = p; bd = d; }
          else if (d < 1.2) { ball.vx = -ball.vx * 0.4; ball.vz += (Math.random() - 0.5) * 10; ball.lastTouch = p; }
          continue;
        }
        if (speed > 26 && !p.gk) { // too fast to control: deflect
          ball.vx *= 0.5; ball.vz *= 0.5; ball.lastTouch = p; continue;
        }
        best = p; bd = d;
      }
    }
    if (best) giveBall(best);
  }
}

function checkBounds() {
  if (G.state !== "play") return;
  const side = ball.x > L ? 1 : ball.x < -L ? -1 : 0;
  if (side && Math.abs(ball.z) < GOAL_HALF && ball.y < GOAL_H) {
    const scorer = side === 1 ? 0 : 1;
    G.score[scorer]++;
    updateHud();
    G.state = "goal"; G.timer = 2.8;
    const mine = scorer === G.userTeam;
    banner(mine ? "هدف!" : "هدف للخصم", 2.6, TEAMS[scorer].name);
    G.kickoffTeam = 1 - scorer;
    return;
  }
  if (Math.abs(ball.z) > W + BALL_R) {
    const lt = ball.lastTouch ? ball.lastTouch.team : 0;
    const to = 1 - lt;
    ball.z = Math.sign(ball.z) * (W - 0.3); ball.x = clamp(ball.x, -L + 1, L - 1);
    restart(to, "رمية تماس");
    return;
  }
  if (side) {
    // goal line, not a goal
    const defending = side === 1 ? 1 : 0;
    const lt = ball.lastTouch ? ball.lastTouch.team : defending;
    ball.vx = ball.vy = ball.vz = 0;
    if (lt === defending) {
      // corner for attackers
      const att = 1 - defending;
      ball.x = side * (L - 0.4); ball.z = Math.sign(ball.z || 1) * (W - 0.4);
      restart(att, "ركلة ركنية", true);
    } else {
      const gk = players.find((p) => p.gk && p.team === defending);
      gk.x = side * (L - 5.5); gk.z = 0;
      ball.x = side * (L - 5.5); ball.z = 0.8;
      ball.owner = null;
      restart(defending, "ركلة مرمى", true, gk);
    }
  }
}
function restart(team, text, placed = false, owner = null) {
  if (!placed) { ball.vx = ball.vy = ball.vz = 0; }
  ball.y = BALL_R;
  const taker = owner || nearestOfTeam(team, ball);
  // move taker to ball
  taker.x = ball.x - attackDir(team) * 1.0; taker.z = ball.z;
  giveBall(taker);
  taker.holdT = -0.6;
  G.state = "out"; G.timer = 1.0; G.resume = null;
  banner(text, 1.0);
}
function nearestOfTeam(team, pt) {
  let best = null, bd = Infinity;
  for (const p of players) if (p.team === team && !p.gk) { const d = dist(p, pt); if (d < bd) { bd = d; best = p; } }
  return best;
}

function endMatch() {
  G.state = "end";
  ui.touch.hidden = true;
  ui.hud.hidden = false;
  ui.end.hidden = false;
  $("endHome").textContent = G.score[0]; $("endAway").textContent = G.score[1];
  const u = G.score[G.userTeam], o = G.score[1 - G.userTeam];
  $("endIcon").textContent = u > o ? "🏆" : u === o ? "🤝" : "💪";
  $("endTitle").textContent = "صافرة النهاية";
  $("endMessage").textContent = u > o ? "مبروك! فريقك فاز بالمباراة 🎉" : u === o ? "تعادل! جرّب مرة أخرى واحسمها." : "خسارة بفارق بسيط، حاول مرة أخرى!";
  banner("صافرة النهاية", 2);
}

function step(dt) {
  if (G.bannerT > 0) { G.bannerT -= dt; if (G.bannerT <= 0) ui.banner.hidden = true; }
  if (G.state === "menu" || G.state === "paused" || G.state === "end") {
    if (G.state === "menu") idleCamera(dt);
    return;
  }
  readInput();
  if (G.state === "kickoff") {
    G.timer -= dt;
    if (G.timer <= 0) G.state = "play";
    updateVisuals(dt);
    return;
  }
  if (G.state === "goal") {
    G.timer -= dt;
    ball.vx *= 0.9; ball.vz *= 0.9;
    updateBall(dt * 0.5);
    // celebration: scorer's team jumps a little handled in visuals
    if (G.timer <= 0) {
      if (G.time <= 0) endMatch(); else kickoff(G.kickoffTeam);
    }
    updateVisuals(dt);
    return;
  }
  if (G.state === "out") {
    G.timer -= dt;
    if (G.timer <= 0) G.state = "play";
  }
  if (G.state === "play") {
    G.time -= dt;
    if (G.time <= 0) { G.time = 0; updateHud(); endMatch(); updateVisuals(dt); return; }
    ui.clock.textContent = fmt(G.time);
  }
  updatePlayers(dt);
  updateBall(dt);
  checkBounds();
  updateVisuals(dt);
}

// ---------- visuals ----------
const camTarget = new THREE.Vector3();
let idleT = 0;
function idleCamera(dt) {
  idleT += dt;
  camera.position.set(Math.sin(idleT * 0.1) * 30, 34, 62);
  camera.lookAt(0, 0, 0);
  updateVisuals(dt);
}
function updateCamera(dt) {
  if (G.state === "menu") return;
  const portrait = camera.aspect < 1;
  const h = portrait ? 46 : 21, back = portrait ? 40 : 30;
  const cx = clamp(ball.x * 0.8, -L + 8, L - 8);
  const cz = clamp(ball.z * 0.25, -6, 6);
  const k = 1 - Math.pow(0.02, dt);
  camera.position.x += (cx - camera.position.x) * k;
  camera.position.y += ((portrait ? h + 8 : h) - camera.position.y) * k;
  camera.position.z += (back - camera.position.z) * k;
  camTarget.x += (cx + ball.x * 0.1 - camTarget.x) * k;
  camTarget.z += (cz - 2 - camTarget.z) * k;
  camera.lookAt(camTarget.x, 0, camTarget.z);
}
function updateVisuals(dt) {
  ballMesh.position.set(ball.x, ball.y, ball.z);
  ballMesh.rotation.z -= ball.vx * dt / BALL_R;
  ballMesh.rotation.x += ball.vz * dt / BALL_R;
  for (const p of players) {
    p.mesh.position.set(p.x, 0, p.z);
    p.mesh.rotation.y = Math.atan2(p.fx, p.fz);
    const sp = Math.hypot(p.vx, p.vz);
    p.phase += sp * dt * 2.2;
    const sw = Math.sin(p.phase) * Math.min(1, sp / 6) * 0.8;
    const legs = p.mesh.userData.legs;
    legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
    if (G.state === "goal") {
      const scoringTeam = ball.x > 0 ? 0 : 1;
      p.mesh.position.y = p.team === scoringTeam ? Math.abs(Math.sin(performance.now() / 120 + p.idx)) * 0.5 : 0;
    } else p.mesh.position.y = 0;
  }
  const c = G.controlled;
  const show = c && ["play", "kickoff", "out", "goal"].includes(G.state);
  markerRing.visible = markerArrow.visible = !!show;
  if (show) {
    markerRing.position.set(c.x, 0.04, c.z);
    markerArrow.position.set(c.x, 2.9 + Math.sin(performance.now() / 200) * 0.12, c.z);
  }
}

// ---------- resize ----------
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 1 ? 58 : 40;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
window.addEventListener("orientationchange", () => setTimeout(resize, 200));
resize();

// initial scene
placeFormation(0);
camera.position.set(0, 34, 62);
camera.lookAt(0, 0, 0);
updateVisuals(0);
updateHud();

let last = performance.now();
let fpsAcc = 0, fpsN = 0;
window.__fc.fps = 0;
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.1, (now - last) / 1000);
  fpsAcc += now - last; fpsN++;
  if (fpsN >= 30) { window.__fc.fps = Math.round(1000 / (fpsAcc / fpsN)); fpsAcc = 0; fpsN = 0; }
  last = now;
  // fixed-ish substeps
  const n = Math.max(1, Math.ceil(dt * 60));
  for (let i = 0; i < n; i++) step(dt / n);
  updateCamera(dt);
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
