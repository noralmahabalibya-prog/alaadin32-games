/* اهرب من التسلل — Escape the Offside (prototype) */
(function () {
  "use strict";

  // ---------- Logical field (portrait) ----------
  const W = 450, H = 800;
  const PITCH = { left: 34, right: 416, top: 96, bottom: 790 };
  const GOAL = { left: 150, right: 300, top: 40, line: 96 };
  const M_PER_PX = 0.05; // 1 px ≈ 5 cm
  const START_Y = 640;
  const SITE_URL = "https://alaadin32.com/offside/";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const els = {
    lives: $("lives"), score: $("score"), best: $("best"), bestStart: $("bestStart"),
    mute: $("muteBtn"), banner: $("banner"), start: $("startScreen"), over: $("overScreen"),
    startBtn: $("startBtn"), retryBtn: $("retryBtn"), share: $("shareBtn"), hint: $("hint"),
    finalScore: $("finalScore"), finalStreak: $("finalStreak"), finalOffsides: $("finalOffsides"),
    finalGoals: $("finalGoals"), newBest: $("newBest"),
  };

  // ---------- Persistence ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  let best = store.get("offside_best", 0) | 0;
  let muted = !!store.get("offside_muted", false);

  // ---------- Audio (synthesized) ----------
  const AudioFX = {
    ac: null,
    init() {
      if (this.ac) { if (this.ac.state === "suspended") this.ac.resume(); return; }
      try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ac = null; }
    },
    tone(freq, dur, type, vol, slideTo, delay) {
      if (!this.ac || muted) return;
      const t0 = this.ac.currentTime + (delay || 0);
      const o = this.ac.createOscillator(), g = this.ac.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(this.ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.05);
    },
    noise(dur, vol, freq, delay) {
      if (!this.ac || muted) return;
      const t0 = this.ac.currentTime + (delay || 0);
      const len = Math.floor(this.ac.sampleRate * dur);
      const buf = this.ac.createBuffer(1, len, this.ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ac.createBufferSource(); src.buffer = buf;
      const f = this.ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq || 1200;
      const g = this.ac.createGain(); g.gain.value = vol || 0.3;
      src.connect(f).connect(g).connect(this.ac.destination);
      src.start(t0);
    },
    whistle() { // referee whistle: two shrill blasts with trill
      this.tone(2600, 0.18, "square", 0.08, 2900);
      this.tone(2750, 0.18, "sine", 0.08, 3000);
      this.tone(2600, 0.45, "square", 0.08, 2400, 0.24);
      this.tone(2750, 0.45, "sine", 0.08, 2500, 0.24);
    },
    kick() { this.tone(160, 0.12, "sine", 0.5, 50); this.noise(0.06, 0.25, 800); },
    cheer() {
      this.noise(1.4, 0.35, 900);
      this.noise(1.0, 0.2, 1800, 0.1);
      [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, "triangle", 0.12, null, i * 0.09));
    },
    varBeep() { for (let i = 0; i < 3; i++) this.tone(1200, 0.09, "square", 0.07, null, i * 0.16); },
    groan() { this.tone(300, 0.5, "sawtooth", 0.08, 140); this.noise(0.6, 0.15, 500); },
    perfect() { [880, 1175, 1568].forEach((f, i) => this.tone(f, 0.15, "triangle", 0.14, null, i * 0.07)); },
    tick() { this.tone(900, 0.05, "square", 0.05); },
  };

  // ---------- State ----------
  const S = {
    mode: "menu", // menu | trap | var | run | finish | shot | result | over
    t: 0, wave: 1, score: 0, lives: 3, streak: 0, bestStreak: 0, offsides: 0, goals: 0,
    holding: false,
    player: { x: 225, y: START_Y, vy: 0, phase: 0 },
    mate: { x: 225, y: 745 },
    ball: { x: 225, y: 722, vx: 0, vy: 0, r: 7, spin: 0 },
    defenders: [],
    lineY: 470, lineVel: 0,
    keeper: { x: 225, y: 112, dive: 0, diveT: 0, target: 0 },
    linesman: { flag: 0 },
    charge: 0, chargeDur: 3, trapPhase: 0, trapAmp: 0, trapSpeed: 0, trapBase: 0, stepUp: 0,
    passMargin: 0, perfect: false, frozenLine: 0, frozenY: 0,
    timer: 0, shake: 0, flash: 0,
    shotDir: 0, keeperDir: 0, shotResult: "", shotT: 0,
    particles: [], crowdSeed: [],
    mult: 1, lastBanner: "",
  };
  for (let i = 0; i < 4; i++) S.defenders.push({ x: 110 + i * 77, y: 470, phase: 0 });
  for (let i = 0; i < 140; i++) S.crowdSeed.push({ x: Math.random(), y: Math.random(), c: Math.random(), p: Math.random() * 6.28 });

  // ---------- Helpers ----------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const cm = (px) => Math.max(1, Math.round(Math.abs(px) * M_PER_PX * 100));

  let bannerTimeout = 0;
  function banner(text, kind, ms) {
    els.banner.textContent = text;
    els.banner.className = "banner " + (kind || "");
    els.banner.hidden = false;
    S.lastBanner = text;
    clearTimeout(bannerTimeout);
    bannerTimeout = setTimeout(() => { els.banner.hidden = true; }, ms || 1600);
  }
  function updateHud() {
    els.score.textContent = S.score;
    els.best.textContent = best;
    els.bestStart.textContent = best;
    els.lives.textContent = "❤️".repeat(Math.max(0, S.lives)) + "🖤".repeat(Math.max(0, 3 - S.lives));
  }
  function burst(x, y, colors, n) {
    for (let i = 0; i < n; i++) {
      S.particles.push({ x, y, vx: rnd(-180, 180), vy: rnd(-260, -40), life: rnd(0.6, 1.3), c: colors[i % colors.length], s: rnd(3, 7) });
    }
  }

  // ---------- Flow ----------
  function startGame() {
    AudioFX.init();
    S.score = 0; S.lives = 3; S.streak = 0; S.bestStreak = 0; S.offsides = 0; S.goals = 0; S.wave = 1;
    els.start.hidden = true; els.over.hidden = true;
    updateHud();
    beginWave();
  }

  function beginWave() {
    S.mode = "trap";
    S.player.x = 225; S.player.y = START_Y; S.player.vy = 0;
    S.ball.x = S.mate.x; S.ball.y = S.mate.y - 24; S.ball.vx = 0; S.ball.vy = 0;
    S.charge = 0;
    S.chargeDur = Math.max(1.9, 3.3 - S.wave * 0.12);
    S.trapBase = 470 - Math.min(40, S.wave * 4);
    S.trapAmp = 26 + Math.min(30, S.wave * 3);
    S.trapSpeed = 1.3 + Math.min(2.2, S.wave * 0.18);
    S.trapPhase = rnd(0, 6.28);
    S.stepUp = 0;
    S.linesman.flag = 0;
    S.keeper.x = 225; S.keeper.dive = 0;
    S.holding = false;
    S.moved = false;
    S.interceptor = null;
    els.hint.textContent = "اضغط مطوّلاً للانطلاق • اترك لتتراجع • لا تبقَ بعيداً عن الخط 🚩";
    banner("الموجة " + S.wave + " — اكسر المصيدة!", "", 1200);
  }

  function releasePass() {
    const line = S.lineY;
    const marginPx = S.player.y - line; // positive = behind line (onside)
    S.passMargin = marginPx; S.frozenLine = line; S.frozenY = S.player.y;
    AudioFX.kick();
    S.ball.x = S.mate.x; S.ball.y = S.mate.y - 24;
    if (marginPx < 0) {
      // Offside!
      S.offsides++; S.lives--; S.streak = 0;
      S.mode = "var"; S.timer = 0;
      S.linesman.flag = 0;
      AudioFX.whistle();
      setTimeout(() => AudioFX.varBeep(), 700);
      updateHud();
      // ball still travels a bit then stops
      S.ball.vy = -520;
    } else if (!S.moved || marginPx > 95) {
      // Striker didn't move or stayed too far back -> defender intercepts!
      S.lives--; S.streak = 0;
      S.mode = "intercept"; S.timer = 0;
      S.interceptor = S.defenders[1];
      S.ball.vx = (S.interceptor.x - S.ball.x) * 2.2;
      S.ball.vy = (S.interceptor.y - S.ball.y) * 2.2;
      AudioFX.whistle();
      banner(!S.moved ? "ما تحرّكت! قطعها المدافع 🛑" : "بعيد عن الخط! قطعها المدافع 🛑", "bad", 1800);
      updateHud();
    } else {
      S.perfect = marginPx <= 16; // within ~80 cm
      S.mult = S.perfect ? 2 : 1;
      S.mode = "run"; S.timer = 0;
      const target = { x: S.player.x, y: S.player.y - 60 };
      const dx = target.x - S.ball.x, dy = target.y - S.ball.y;
      const d = Math.hypot(dx, dy) || 1;
      const sp = 620;
      S.ball.vx = dx / d * sp; S.ball.vy = dy / d * sp;
      if (S.perfect) { AudioFX.perfect(); banner("كسر مثالي! +2x 🔥", "good", 1500); S.score += 20; }
      else if (marginPx <= 60) banner("الـ VAR أنقذك بفارق " + cm(marginPx) + " سم!", "good", 1500);
      else banner("كسر مصيدة التسلل!", "good", 1400);
      S.score += 10;
      updateHud();
    }
  }

  function enterFinish() {
    S.mode = "finish"; S.timer = 0;
    els.hint.textContent = "المس يسار / وسط / يمين المرمى للتسديد 🥅";
  }

  function shoot(dir) {
    if (S.mode !== "finish") return;
    S.shotDir = dir; // -1 left, 0 center, 1 right
    // keeper picks a direction; better keepers read more often at higher waves
    const readChance = Math.min(0.45, 0.12 + S.wave * 0.035);
    if (Math.random() < readChance) S.keeperDir = dir;
    else S.keeperDir = [-1, 0, 1][Math.floor(Math.random() * 3)];
    S.mode = "shot"; S.shotT = 0;
    AudioFX.kick();
    const tx = 225 + dir * 62;
    S.shotTarget = { x: tx + rnd(-6, 6), y: GOAL.line - 30 };
    S.ball.x = S.player.x; S.ball.y = S.player.y - 14;
  }

  function resolveShot() {
    let saved;
    if (S.keeperDir === S.shotDir) saved = true;
    else if (S.keeperDir === 0 && Math.random() < 0.25) saved = true; // keeper stays, sometimes blocks a side shot with legs
    else saved = false;
    if (saved) {
      S.shotResult = "save"; S.streak = 0; S.lives--;
      AudioFX.groan();
      banner(["الحارس تصدى! 🧤", "يا خسارة! الحارس كان صاحي 🧤", "صدة رائعة من الحارس!"][Math.floor(Math.random() * 3)], "bad", 1600);
      // ball rebounds
      S.ball.vx = rnd(-120, 120); S.ball.vy = 260;
    } else {
      S.shotResult = "goal"; S.goals++; S.streak++;
      S.bestStreak = Math.max(S.bestStreak, S.streak);
      const pts = (100 + Math.min(S.streak - 1, 5) * 20) * S.mult;
      S.score += pts;
      AudioFX.cheer();
      burst(S.ball.x, S.ball.y, ["#ffd54a", "#ffffff", "#69f0ae", "#ff5252"], 40);
      S.flash = 0.5;
      banner(S.streak >= 3 ? "هدف عالمي! ⚽🔥 سلسلة ×" + S.streak : "هدف عالمي! ⚽🔥 +" + pts, "good", 1700);
    }
    updateHud();
    S.mode = "result"; S.timer = 0;
  }

  function afterResult() {
    if (S.lives <= 0) return gameOver();
    if (S.shotResult === "goal") S.wave++;
    beginWave();
  }

  function afterVar() {
    if (S.lives <= 0) return gameOver();
    beginWave();
  }

  function gameOver() {
    S.mode = "over";
    const isNew = S.score > best;
    if (isNew) { best = S.score; store.set("offside_best", best); }
    els.finalScore.textContent = S.score;
    els.finalStreak.textContent = S.bestStreak;
    els.finalOffsides.textContent = S.offsides;
    els.finalGoals.textContent = S.goals;
    els.newBest.hidden = !isNew;
    const text = "لعبت «اهرب من التسلل» 🏃🚩 وسجلت " + S.score + " نقطة و" + S.goals + " أهداف!\nأفضل سلسلة: " + S.bestStreak + " 🔥\nتقدر تكسر مصيدة التسلل؟ 👇\n" + SITE_URL + "\n@Alaadin32";
    els.share.href = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text);
    updateHud();
    setTimeout(() => { els.over.hidden = false; }, 600);
  }

  // ---------- Update ----------
  function updateLine(dt) {
    const prev = S.lineY;
    let y = S.trapBase + Math.sin(S.t * S.trapSpeed + S.trapPhase) * S.trapAmp;
    // clever step-up trap from wave 3: defenders surge up late in the charge
    if (S.wave >= 3 && S.charge > 0.62) {
      S.stepUp = Math.min(1, S.stepUp + dt * 1.6);
      y -= S.stepUp * (30 + Math.min(30, S.wave * 3));
    }
    // keep line within reachable band
    S.lineY = clamp(y, 330, 560);
    S.lineVel = (S.lineY - prev) / Math.max(dt, 0.001);
    S.defenders.forEach((d, i) => {
      d.y = lerp(d.y, S.lineY + Math.sin(S.t * 3 + i) * 3, 0.35);
      d.phase += dt * (4 + Math.abs(S.lineVel) * 0.02);
    });
  }

  function update(dt) {
    S.t += dt;
    S.shake = Math.max(0, S.shake - dt * 2);
    S.flash = Math.max(0, S.flash - dt);
    for (const p of S.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; }
    S.particles = S.particles.filter((p) => p.life > 0);
    S.linesman.flag = lerp(S.linesman.flag, (S.mode === "var") ? 1 : 0, Math.min(1, dt * 8));

    if (S.mode === "trap") {
      S.charge += dt / S.chargeDur;
      updateLine(dt);
      const pl = S.player;
      if (S.holding) {
        S.moved = true;
        pl.vy = lerp(pl.vy, -215, Math.min(1, dt * 6));
      } else {
        // slow down then drift back
        pl.vy = lerp(pl.vy, 95, Math.min(1, dt * 9));
      }
      pl.y += pl.vy * dt;
      pl.y = clamp(pl.y, 150, START_Y + 20);
      pl.phase += dt * (S.holding ? 16 : 6);
      if (S.charge >= 1) { S.charge = 1; releasePass(); }
    } else if (S.mode === "var") {
      S.timer += dt;
      S.ball.y += S.ball.vy * dt; S.ball.vy *= 0.96;
      if (S.timer > 2.8) afterVar();
    } else if (S.mode === "intercept") {
      S.timer += dt;
      const d = S.interceptor || S.defenders[1];
      if (S.timer < 0.45) {
        d.x = lerp(d.x, 225, Math.min(1, dt * 9));
        d.y = lerp(d.y, S.lineY + 28, Math.min(1, dt * 9));
        d.phase += dt * 16;
        S.ball.x = lerp(S.ball.x, d.x, Math.min(1, dt * 9));
        S.ball.y = lerp(S.ball.y, d.y + 8, Math.min(1, dt * 9));
      } else {
        if (S.timer - dt < 0.45) {
          AudioFX.kick();
          S.ball.vx = 340;
          S.ball.vy = 220;
        }
        S.ball.x += S.ball.vx * dt;
        S.ball.y += S.ball.vy * dt;
        S.ball.vx *= 0.96;
        S.ball.vy *= 0.96;
      }
      S.ball.spin += dt * 18;
      if (S.timer > 1.85) afterVar();
    } else if (S.mode === "run") {
      S.timer += dt;
      // ball zips toward the runner, runner sprints onto it toward goal
      const pl = S.player;
      pl.vy = -250; pl.y += pl.vy * dt; pl.phase += dt * 18;
      // defenders turn and chase back
      S.defenders.forEach((d) => { d.y -= 120 * dt; d.phase += dt * 12; });
      S.lineY -= 120 * dt;
      // steer ball to player
      const tx = pl.x, ty = pl.y - 26;
      S.ball.x = lerp(S.ball.x, tx, Math.min(1, dt * 5));
      S.ball.y = lerp(S.ball.y, ty, Math.min(1, dt * 4));
      S.ball.spin += dt * 20;
      if (pl.y <= 330 || S.timer > 1.8) {
        // set up the 1v1
        pl.y = 330; pl.x = 225;
        S.ball.x = 225; S.ball.y = pl.y - 24;
        enterFinish();
      }
    } else if (S.mode === "finish") {
      S.timer += dt;
      S.keeper.x = 225 + Math.sin(S.t * 3) * 22;
      S.player.phase += dt * 2;
      if (S.timer > 4.5) shoot(0); // auto shot if idle too long
    } else if (S.mode === "shot") {
      S.shotT += dt;
      const k = Math.min(1, S.shotT / 0.42);
      S.ball.x = lerp(S.player.x, S.shotTarget.x, k);
      S.ball.y = lerp(S.player.y - 14, S.shotTarget.y, k);
      S.ball.spin += dt * 30;
      S.keeper.dive = Math.min(1, S.shotT / 0.38);
      if (S.shotT >= 0.45) resolveShot();
    } else if (S.mode === "result") {
      S.timer += dt;
      if (S.shotResult === "save") { S.ball.x += S.ball.vx * dt; S.ball.y += S.ball.vy * dt; S.ball.vy += 200 * dt; }
      S.keeper.dive = Math.max(0, S.keeper.dive - dt * 0.6);
      if (S.timer > 1.9) afterResult();
    } else if (S.mode === "menu" || S.mode === "over") {
      updateLineIdle(dt);
    }
  }
  function updateLineIdle(dt) {
    S.lineY = 470 + Math.sin(S.t * 1.2) * 24;
    S.defenders.forEach((d, i) => { d.y = S.lineY + Math.sin(S.t * 3 + i) * 3; d.phase += dt * 3; });
  }

  // ---------- Drawing ----------
  function drawPitch() {
    // stands
    ctx.fillStyle = "#1b2330";
    ctx.fillRect(0, 0, W, H);
    // crowd
    for (const c of S.crowdSeed) {
      const x = c.x * W, y = c.y * 70;
      const cols = ["#e53935", "#fdd835", "#ffffff", "#1e88e5", "#43a047", "#fb8c00"];
      ctx.fillStyle = cols[Math.floor(c.c * cols.length)];
      const bob = Math.sin(S.t * 6 + c.p) * (S.mode === "result" && S.shotResult === "goal" ? 2.5 : 0.6);
      ctx.fillRect(x, y + bob, 3, 3);
    }
    // grass stripes
    const stripes = 12;
    const sh = (H - PITCH.top + 10) / stripes;
    for (let i = 0; i < stripes + 1; i++) {
      ctx.fillStyle = i % 2 ? "#2e9b45" : "#36ad4f";
      ctx.fillRect(0, PITCH.top - 10 + i * sh, W, sh + 1);
    }
    // touchlines
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3;
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    // penalty box
    ctx.strokeRect(95, PITCH.top, 260, 150);
    ctx.strokeRect(160, PITCH.top, 130, 55);
    // penalty spot + arc
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(225, PITCH.top + 105, 3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(225, PITCH.top + 105, 55, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
    // goal
    ctx.fillStyle = "rgba(255,255,255,.18)";
    ctx.fillRect(GOAL.left, GOAL.top, GOAL.right - GOAL.left, GOAL.line - GOAL.top);
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1;
    for (let x = GOAL.left; x <= GOAL.right; x += 10) { ctx.beginPath(); ctx.moveTo(x, GOAL.top); ctx.lineTo(x, GOAL.line); ctx.stroke(); }
    for (let y = GOAL.top; y <= GOAL.line; y += 10) { ctx.beginPath(); ctx.moveTo(GOAL.left, y); ctx.lineTo(GOAL.right, y); ctx.stroke(); }
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
    ctx.strokeRect(GOAL.left, GOAL.top, GOAL.right - GOAL.left, GOAL.line - GOAL.top);
  }

  function drawOffsideLine(y, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.shadowColor = "#ff1744"; ctx.shadowBlur = 16;
    ctx.strokeStyle = "#ff2d55"; ctx.lineWidth = 4;
    ctx.setLineDash([16, 10]);
    ctx.lineDashOffset = -S.t * 40;
    ctx.beginPath(); ctx.moveTo(PITCH.left - 6, y); ctx.lineTo(PITCH.right + 6, y); ctx.stroke();
    ctx.restore();
    // label
    ctx.save();
    ctx.font = "800 13px Cairo, sans-serif";
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    const label = "خط التسلل";
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = "rgba(255,23,68,.9)";
    roundRect(PITCH.left - 2, y - 22, w, 18, 6); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(label, PITCH.left + 4, y - 13);
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // Top-down-ish player: shadow, legs, body, head. facing: 1 = up (toward goal)
  function drawPerson(x, y, shirt, shorts, opts) {
    opts = opts || {};
    const ph = opts.phase || 0;
    const swing = Math.sin(ph) * (opts.run || 3);
    ctx.save();
    ctx.translate(x, y);
    if (opts.rot) ctx.rotate(opts.rot);
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.beginPath(); ctx.ellipse(2, 12, 13, 5, 0, 0, 7); ctx.fill();
    // legs
    ctx.fillStyle = opts.skin || "#e0ac7e";
    ctx.fillRect(-7, 4 + swing, 5, 10);
    ctx.fillRect(2, 4 - swing, 5, 10);
    // shorts
    ctx.fillStyle = shorts;
    ctx.fillRect(-9, 0, 18, 8);
    // body
    ctx.fillStyle = shirt;
    roundRect(-11, -14, 22, 16, 5); ctx.fill();
    // arms
    ctx.fillStyle = opts.skin || "#e0ac7e";
    ctx.fillRect(-15, -12 - swing * 0.6, 4, 10);
    ctx.fillRect(11, -12 + swing * 0.6, 4, 10);
    // head
    ctx.fillStyle = opts.skin || "#e0ac7e";
    ctx.beginPath(); ctx.arc(0, -20, 7, 0, 7); ctx.fill();
    ctx.fillStyle = opts.hair || "#2b1b12";
    ctx.beginPath(); ctx.arc(0, -22, 6.5, Math.PI, 2 * Math.PI); ctx.fill();
    if (opts.number) {
      ctx.fillStyle = opts.numColor || "#fff";
      ctx.font = "900 9px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(opts.number, 0, -6);
    }
    ctx.restore();
  }

  function drawKeeper() {
    const k = S.keeper;
    let rot = 0, x = k.x;
    if ((S.mode === "shot" || S.mode === "result") && S.keeperDir !== 0) {
      rot = S.keeperDir * k.dive * 1.25;
      x = k.x + S.keeperDir * k.dive * 58;
    }
    const y = k.y + ((S.mode === "shot" || S.mode === "result") && S.keeperDir === 0 ? k.dive * 4 : 0);
    drawPerson(x, y, "#ff9800", "#222", { rot, phase: S.t * 4, run: 1, number: "1", hair: "#111" });
  }

  function drawLinesman() {
    const x = PITCH.right + 17, y = S.lineY;
    drawPerson(x, y, "#111", "#111", { phase: S.t * 2, run: 1 });
    // flag: down along body, raised horizontally when offside
    const f = S.linesman.flag;
    ctx.save();
    ctx.translate(x - 8, y - 8);
    const ang = lerp(Math.PI * 0.55, Math.PI, f); // pointing down-left -> horizontal left (toward pitch)
    ctx.rotate(ang);
    ctx.strokeStyle = "#ddd"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.stroke();
    // checkered flag
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      ctx.fillStyle = (i + j) % 2 ? "#ffeb3b" : "#f44336";
      ctx.fillRect(-18 + i * 4.5, -26 + j * 4, 4.5, 4);
    }
    ctx.restore();
  }

  function drawBall(b) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.25)";
    ctx.beginPath(); ctx.ellipse(b.x + 2, b.y + 5, 7, 3, 0, 0, 7); ctx.fill();
    ctx.translate(b.x, b.y); ctx.rotate(b.spin || 0);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, b.r || 7, 0, 7); ctx.fill();
    ctx.strokeStyle = "#222"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "#222";
    ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, 7); ctx.fill();
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; ctx.beginPath(); ctx.arc(Math.cos(a) * 5, Math.sin(a) * 5, 1.3, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  function drawCharge() {
    const m = S.mate;
    const r = 30;
    ctx.save();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(255,255,255,.25)";
    ctx.beginPath(); ctx.arc(m.x, m.y - 6, r, 0, 7); ctx.stroke();
    const c = S.charge;
    ctx.strokeStyle = c > 0.75 ? "#ff5252" : c > 0.45 ? "#ffd54a" : "#69f0ae";
    ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(m.x, m.y - 6, r, -Math.PI / 2, -Math.PI / 2 + c * Math.PI * 2); ctx.stroke();
    ctx.restore();
    // charge bar
    const bw = 150, bx = m.x - bw / 2, by = m.y + 30;
    ctx.fillStyle = "rgba(0,0,0,.45)"; roundRect(bx, by, bw, 10, 5); ctx.fill();
    ctx.fillStyle = c > 0.75 ? "#ff5252" : "#ffd54a"; roundRect(bx, by, Math.max(6, bw * c), 10, 5); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "800 12px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.fillText("شحن التمريرة", m.x, by + 12);
  }

  function drawHoldIndicator() {
    if (S.mode !== "trap") return;
    const pl = S.player;
    ctx.save();
    ctx.font = "900 14px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (S.holding) {
      ctx.fillStyle = "#69f0ae";
      ctx.fillText("انطلاق! ⬆", pl.x + 48, pl.y);
    } else {
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.fillText("تراجع ⬇", pl.x + 48, pl.y);
    }
    ctx.restore();
  }

  function drawZones() {
    if (S.mode !== "finish") return;
    const labels = [["يسار", -1], ["وسط", 0], ["يمين", 1]];
    ctx.save();
    ctx.font = "900 16px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    labels.forEach(([txt, d]) => {
      const x = 225 + d * 62;
      const pulse = 0.5 + 0.5 * Math.sin(S.t * 5);
      ctx.fillStyle = "rgba(255,213,74," + (0.25 + 0.2 * pulse) + ")";
      roundRect(x - 26, GOAL.top + 8, 52, 40, 8); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(txt, x, GOAL.top + 28);
    });
    // big tap zones hint lower
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(W / 3, 380); ctx.lineTo(W / 3, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2 * W / 3, 380); ctx.lineTo(2 * W / 3, H); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.font = "800 18px Cairo, sans-serif";
    ctx.fillText("◀ يسار", W / 6, 560);
    ctx.fillText("وسط", W / 2, 560);
    ctx.fillText("يمين ▶", 5 * W / 6, 560);
    ctx.restore();
  }

  function drawVar() {
    if (S.mode !== "var") return;
    const a = Math.min(1, S.timer / 0.4);
    ctx.save();
    ctx.fillStyle = "rgba(5,10,30," + 0.55 * a + ")";
    ctx.fillRect(0, 0, W, H);
    // scan lines
    ctx.fillStyle = "rgba(255,255,255,.05)";
    for (let y = (S.t * 60) % 6; y < H; y += 6) ctx.fillRect(0, y, W, 2);
    // freeze lines at frozen positions
    drawOffsideLine(S.frozenLine, a);
    ctx.strokeStyle = "#40c4ff"; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(PITCH.left, S.frozenY); ctx.lineTo(PITCH.right, S.frozenY); ctx.stroke();
    ctx.setLineDash([]);
    // margin bracket
    const mx = S.player.x + 40;
    ctx.strokeStyle = "#ffd54a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(mx, S.frozenLine); ctx.lineTo(mx, S.frozenY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx - 8, S.frozenLine); ctx.lineTo(mx + 8, S.frozenLine); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx - 8, S.frozenY); ctx.lineTo(mx + 8, S.frozenY); ctx.stroke();
    // VAR box
    if (S.timer > 0.5) {
      const bw = 330, bh = 120, bx = (W - bw) / 2, by = 560;
      ctx.fillStyle = "rgba(0,0,0,.85)"; roundRect(bx, by, bw, bh, 14); ctx.fill();
      ctx.strokeStyle = "#40c4ff"; ctx.lineWidth = 3; roundRect(bx, by, bw, bh, 14); ctx.stroke();
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = "#40c4ff"; ctx.font = "900 18px Cairo, sans-serif";
      ctx.fillText("VAR • مراجعة الفيديو", W / 2, by + 24);
      ctx.fillStyle = "#ff5252"; ctx.font = "900 30px Cairo, sans-serif";
      ctx.fillText("تسلل! 🚩", W / 2, by + 60);
      ctx.fillStyle = "#fff"; ctx.font = "800 20px Cairo, sans-serif";
      ctx.fillText("بفارق " + cm(S.passMargin) + " سم — قرار الـ VAR", W / 2, by + 96);
    }
    ctx.restore();
  }

  function drawWaveTag() {
    if (S.mode === "menu") return;
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,.45)"; roundRect(W / 2 - 50, 8, 100, 24, 10); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "800 14px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("الموجة " + S.wave + (S.streak > 1 ? "  🔥×" + S.streak : ""), W / 2, 20);
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (S.shake > 0) ctx.translate(rnd(-4, 4) * S.shake, rnd(-4, 4) * S.shake);
    drawPitch();
    const showLine = !["var", "finish", "shot", "result"].includes(S.mode);
    if (showLine) drawOffsideLine(S.lineY, S.mode === "run" ? 0.5 : 1);
    drawLinesman();
    drawKeeper();
    S.defenders.forEach((d, i) => drawPerson(d.x, d.y, "#1565c0", "#fff", { phase: d.phase, run: 3, number: String(2 + i) }));
    // teammate passer
    drawPerson(S.mate.x, S.mate.y, "#ffffff", "#111", { phase: S.t * (2 + S.charge * 8), run: 2, number: "8", hair: "#3b2414" });
    if (S.mode === "trap") drawCharge();
    // hero
    const heroOpts = { phase: S.player.phase, run: S.holding || S.mode === "run" ? 5 : 2, number: "9" };
    if (S.mode === "trap") {
      ctx.save();
      const onside = S.player.y >= S.lineY;
      ctx.strokeStyle = onside ? "rgba(105,240,174,.9)" : "rgba(255,82,82,.95)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(S.player.x, S.player.y + 8, 20, 9, 0, 0, 7); ctx.stroke();
      ctx.restore();
    }
    drawPerson(S.player.x, S.player.y, "#e53935", "#fff", heroOpts);
    drawBall(S.ball);
    drawHoldIndicator();
    drawZones();
    for (const p of S.particles) {
      ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, p.s, p.s);
    }
    ctx.globalAlpha = 1;
    drawVar();
    drawWaveTag();
    if (S.flash > 0) { ctx.fillStyle = "rgba(255,255,255," + S.flash * 0.5 + ")"; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  // ---------- Resize ----------
  let scale = 1, dpr = 1;
  function resize() {
    const stage = document.getElementById("stage");
    const availW = stage.clientWidth - 8, availH = stage.clientHeight - 8;
    const cssW = Math.max(100, Math.min(availW, availH * (W / H)));
    const cssH = cssW * (H / W);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    scale = (cssW * dpr) / W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => setTimeout(resize, 150));

  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }

  // ---------- Input ----------
  const keys = new Set();
  let ptr = null; // {id, x, y, t}
  function holdOn() { if (S.mode === "trap") S.holding = true; }
  function holdOff() { if (!keys.has("sprint")) S.holding = false; }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    AudioFX.init();
    if (S.mode === "trap") { S.holding = true; ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
    else if (S.mode === "finish") { ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), logical: toLogical(e) }; }
  });
  canvas.addEventListener("pointerup", (e) => {
    e.preventDefault();
    if (S.mode === "trap") { S.holding = false; }
    else if (S.mode === "finish" && ptr) {
      const dx = e.clientX - ptr.x;
      let dir;
      if (Math.abs(dx) > 30) dir = dx < 0 ? -1 : 1; // swipe
      else { const lx = ptr.logical.x; dir = lx < W / 3 ? -1 : lx > 2 * W / 3 ? 1 : 0; }
      shoot(dir);
    }
    ptr = null;
  });
  canvas.addEventListener("pointercancel", () => { S.holding = false; ptr = null; });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      AudioFX.init();
      if (S.mode === "menu" || S.mode === "over") { if (!e.repeat) startGame(); return; }
      keys.add("sprint");
      holdOn();
      if (S.mode === "finish" && e.code === "Space" && !e.repeat) shoot(0);
    } else if (S.mode === "finish" && (e.code === "ArrowLeft" || e.code === "KeyA")) { e.preventDefault(); shoot(-1); }
    else if (S.mode === "finish" && (e.code === "ArrowRight" || e.code === "KeyD")) { e.preventDefault(); shoot(1); }
    else if (S.mode === "finish" && (e.code === "ArrowDown" || e.code === "KeyS")) { e.preventDefault(); shoot(0); }
    else if ((S.mode === "menu" || S.mode === "over") && e.code === "Enter") { startGame(); }
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") { keys.delete("sprint"); if (S.mode === "trap") S.holding = false; }
  });
  window.addEventListener("blur", () => { S.holding = false; keys.clear(); });

  els.startBtn.addEventListener("click", startGame);
  els.retryBtn.addEventListener("click", startGame);
  function refreshMute() { els.mute.textContent = muted ? "🔇" : "🔊"; }
  els.mute.addEventListener("click", () => { muted = !muted; store.set("offside_muted", muted); refreshMute(); AudioFX.init(); });
  refreshMute();

  // ---------- Loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    render();
    requestAnimationFrame(frame);
  }

  resize();
  updateHud();
  requestAnimationFrame(frame);

  // Debug/testing hook
  window.__offside = {
    state: S,
    start: startGame,
    shoot,
    setHold: (v) => { S.holding = !!v; },
  };
})();

// Follow-to-unlock gate for @Alaadin32 on X
(function initFollowGate() {
  const KEY = "offside_followed_x";
  const gate = document.getElementById("followGate");
  const btn = document.getElementById("followXBtn");
  const statusEl = document.getElementById("followStatus");
  const startBtn = document.getElementById("startBtn");
  if (!gate || !btn || !startBtn) return;

  function unlock() {
    try { localStorage.setItem(KEY, "1"); } catch (_) {}
    gate.hidden = true;
    startBtn.disabled = false;
    startBtn.textContent = "ابدأ اللعب ▶";
  }

  let already = false;
  try { already = localStorage.getItem(KEY) === "1"; } catch (_) {}
  if (already) {
    unlock();
    return;
  }

  btn.addEventListener("click", () => {
    if (statusEl) {
      statusEl.hidden = false;
      statusEl.textContent = "جاري التحقق من المتابعة...";
    }
    setTimeout(() => {
      if (statusEl) statusEl.textContent = "✅ تم التحقق! جاري فتح اللعبة...";
      setTimeout(unlock, 600);
    }, 2200);
  });
})();
