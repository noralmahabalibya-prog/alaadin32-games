(function () {
  "use strict";

  // =====================================================================
  //  كلاسيكو الأتاري — Retro Clasico (Real Madrid vs Barcelona)
  //  Tactical cinematic football, inspired by classic 8-bit football RPGs.
  // =====================================================================

  const $ = (id) => document.getElementById(id);
  const LS = { follow: "retro_clasico_followed_x", mute: "retro_clasico_muted", rec: "retro_clasico_record", team: "retro_clasico_team" };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, String(v)); } catch (_) {} }
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---------------- Teams ----------------
  const TEAMS = {
    rma: {
      id: "rma", name: "ريال مدريد", short: "ريال", flag: "⚪",
      kit: { shirt: "#f8fafc", shirt2: "#f8fafc", shorts: "#f8fafc", socks: "#f8fafc", trim: "#c9a227", gk: "#22c55e", gkShorts: "#14532d" },
      players: [
        { name: "كيليان مبابي", short: "مبابي", num: 10, role: "fw", special: "صاروخية مبابي", icon: "⚡", fx: "rocket", drib: 88, pass: 78, shoot: 92, def: 40, guts: 260, skin: "#8d5a3b", hair: "#1b1b1b" },
        { name: "فينيسيوس جونيور", short: "فينيسيوس", num: 7, role: "fw", special: "مراوغة السامبا", icon: "🔥", fx: "samba", drib: 95, pass: 76, shoot: 84, def: 38, guts: 250, skin: "#6b4226", hair: "#111" },
        { name: "جود بيلينغهام", short: "بيلينغهام", num: 5, role: "mf", special: "تسديدة القائد", icon: "💥", fx: "captain", drib: 84, pass: 86, shoot: 88, def: 70, guts: 280, skin: "#7a4b2f", hair: "#1a1a1a" },
        { name: "فيدي فالفيردي", short: "فالفيردي", num: 8, role: "mf", special: "قذيفة الصقر", icon: "🦅", fx: "falcon", drib: 80, pass: 84, shoot: 90, def: 76, guts: 300, skin: "#d9a57a", hair: "#2b1b12" },
        { name: "تيبو كورتوا", short: "كورتوا", num: 1, role: "gk", special: "صدّة العملاق", icon: "🧤", fx: "giant", gkSkill: 92, guts: 300, skin: "#f1c9a5", hair: "#6b4a2b" }
      ]
    },
    bar: {
      id: "bar", name: "برشلونة", short: "برشلونة", flag: "🔵🔴",
      kit: { shirt: "#1d3f9e", shirt2: "#a3123a", shorts: "#1d3f9e", socks: "#a3123a", trim: "#facc15", gk: "#f97316", gkShorts: "#7c2d12" },
      players: [
        { name: "لامين يامال", short: "يامال", num: 10, role: "fw", special: "قوسية يامال", icon: "⚡", fx: "curve", drib: 93, pass: 84, shoot: 86, def: 38, guts: 250, skin: "#8a5636", hair: "#141414" },
        { name: "رافينها", short: "رافينها", num: 11, role: "fw", special: "يسارية رافينها", icon: "🔥", fx: "leftfoot", drib: 88, pass: 80, shoot: 88, def: 45, guts: 250, skin: "#6b4226", hair: "#111" },
        { name: "روبرت ليفاندوفسكي", short: "ليفاندوفسكي", num: 9, role: "mf", special: "ضربة القناص", icon: "💥", fx: "sniper", drib: 82, pass: 78, shoot: 95, def: 42, guts: 270, skin: "#f1c9a5", hair: "#5a3a1e" },
        { name: "بيدري", short: "بيدري", num: 8, role: "mf", special: "تمريرة المايسترو", icon: "🎯", fx: "maestro", drib: 88, pass: 96, shoot: 76, def: 66, guts: 260, skin: "#e0b08a", hair: "#2b1b12" },
        { name: "خوان غارسيا", short: "خوان غارسيا", num: 1, role: "gk", special: "صدّة البرق", icon: "🧤", fx: "lightning", gkSkill: 86, guts: 280, skin: "#f1c9a5", hair: "#3b2716" }
      ]
    }
  };

  const COST = { oneTwo: 30, superDribble: 40, superShot: 60, superPass: 30, gkSpecial: 50 };
  const HALF_SECONDS = 62;          // real seconds per half
  const WIN_GOALS = 3;              // first to 3 wins
  const ENC_DIST = 46;              // encounter distance (pitch units)

  // ---------------- DOM ----------------
  const els = {
    start: $("startScreen"), match: $("matchScreen"), result: $("resultScreen"),
    gate: $("followGate"), followBtn: $("followXBtn"), followStatus: $("followStatus"), teams: $("teamsGrid"),
    mute: $("muteBtn"), record: $("recordLine"),
    radar: $("radar"), main: $("main"), banner: $("banner"),
    sbLeft: $("sbLeft"), sbRight: $("sbRight"), sbScoreL: $("sbScoreL"), sbScoreR: $("sbScoreR"), sbClock: $("sbClock"), sbHalf: $("sbHalf"),
    guts: $("gutsPanel"), prompt: $("cmdPrompt"), menu: $("cmdMenu"), action: $("actionBtn"),
    resEmoji: $("resEmoji"), resTitle: $("resTitle"), resTeamL: $("resTeamL"), resTeamR: $("resTeamR"),
    resScoreL: $("resScoreL"), resScoreR: $("resScoreR"), resPens: $("resPens"), resLine: $("resLine"), resMvp: $("resMvp"), resStats: $("resStats"),
    again: $("againBtn"), switchBtn: $("switchBtn"), share: $("shareBtn")
  };
  const rctx = els.radar.getContext("2d");
  const mctx = els.main.getContext("2d");
  rctx.imageSmoothingEnabled = false; mctx.imageSmoothingEnabled = false;

  // ---------------- Audio (8-bit chiptune) ----------------
  const SFX = {
    ctx: null, muted: store.get(LS.mute, "0") === "1",
    ac() {
      if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return null; } }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    tone(freq, dur, type, vol, slideTo, delay) {
      if (this.muted) return;
      const ac = this.ac(); if (!ac) return;
      const t0 = ac.currentTime + (delay || 0);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    },
    noise(dur, vol, delay, hp) {
      if (this.muted) return;
      const ac = this.ac(); if (!ac) return;
      const t0 = ac.currentTime + (delay || 0);
      const n = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, n, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = ac.createBufferSource(); src.buffer = buf;
      const g = ac.createGain(); g.gain.value = vol || 0.15;
      let node = src;
      if (hp) { const f = ac.createBiquadFilter(); f.type = "highpass"; f.frequency.value = hp; src.connect(f); node = f; }
      node.connect(g); g.connect(ac.destination);
      src.start(t0);
    },
    blip() { this.tone(880, 0.06, "square", 0.08); },
    select() { this.tone(660, 0.05, "square", 0.09); this.tone(1320, 0.08, "square", 0.08, null, 0.05); },
    whistle() { this.tone(2100, 0.18, "square", 0.07); this.tone(2300, 0.32, "square", 0.07, null, 0.2); },
    kick() { this.tone(160, 0.12, "triangle", 0.25, 50); this.noise(0.06, 0.12); },
    pass() { this.tone(300, 0.08, "triangle", 0.18, 120); },
    charge() { for (let i = 0; i < 10; i++) this.tone(220 + i * 90, 0.09, "sawtooth", 0.05, null, i * 0.08); },
    blast() { this.tone(900, 0.5, "sawtooth", 0.16, 60); this.noise(0.45, 0.22); this.tone(120, 0.5, "square", 0.12, 40); },
    thud() { this.tone(110, 0.18, "triangle", 0.3, 40); this.noise(0.1, 0.18); },
    tackle() { this.noise(0.18, 0.2); this.tone(200, 0.15, "square", 0.08, 60); },
    goal() { const seq = [523, 659, 784, 1046, 784, 1046, 1318]; seq.forEach((f, i) => this.tone(f, i === seq.length - 1 ? 0.5 : 0.13, "square", 0.1, null, i * 0.12)); },
    concede() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.12, null, i * 0.2)); },
    win() { [523, 659, 784, 1046, 880, 1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.18, "square", 0.1, null, i * 0.14)); },
    lose() { [330, 311, 294, 262].forEach((f, i) => this.tone(f, 0.3, "triangle", 0.12, null, i * 0.28)); },
    unlock() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.1, "square", 0.08, null, i * 0.09)); },
    tick() { this.tone(1500, 0.03, "square", 0.04); }
  };

  // ---------------- Match state ----------------
  // Pitch coordinates: x 0..1000 (left goal .. right goal), y 0..640 (top .. bottom)
  const PW = 1000, PH = 640;
  let M = null; // current match

  function makeTeam(teamId, side) {
    const t = TEAMS[teamId];
    const players = t.players.map((p, i) => Object.assign({}, p, {
      idx: i, teamId, side, x: 0, y: 0, tx: 0, ty: 0,
      gutsMax: p.guts, guts: p.guts, anim: 0,
      stats: { goals: 0, assists: 0, saves: 0, tackles: 0, dribbles: 0, shots: 0 }
    }));
    return { id: teamId, def: t, side, players, score: 0, penScore: 0, dir: side === "L" ? 1 : -1 };
  }

  function formation(team, kickoffTeam) {
    // base positions relative to own goal
    const base = [
      [0.80, 0.22], // fw
      [0.80, 0.78], // fw
      [0.58, 0.36], // mf
      [0.58, 0.64], // mf
      [0.06, 0.50]  // gk
    ];
    team.players.forEach((p, i) => {
      const [fx, fy] = base[i];
      const own = team.side === "L" ? 0 : PW;
      p.hx = team.side === "L" ? fx * PW : PW - fx * PW;
      p.hy = fy * PH;
      p.x = p.hx; p.y = p.hy;
    });
    if (kickoffTeam === team) {
      const c = team.players[0];
      c.x = PW / 2 - team.dir * 14; c.y = PH / 2;
    }
  }

  function newMatch(userTeamId) {
    const oppId = userTeamId === "rma" ? "bar" : "rma";
    const user = makeTeam(userTeamId, "L");
    const opp = makeTeam(oppId, "R");
    M = {
      user, opp, teams: [user, opp],
      half: 1, clock: 0, halfTime: 0,
      phase: "intro", timer: 0, seq: [], seqIdx: 0,
      poss: user, carrier: null, ball: { x: PW / 2, y: PH / 2, z: 0, owner: null, vx: 0, vy: 0 },
      encounterCd: 0, runT: 0, aiThink: 0, aiPlan: null,
      menu: null, menuSel: 0, scene: { type: "kickoff", t: 0 },
      commentary: ["أهلاً بكم في كلاسيكو الأتاري! ⚽"], commQueue: [], commT: 0,
      lastPasser: null, blocked: false, shot: null, pens: null,
      flash: 0, shake: 0, banner: null, bannerT: 0,
      speed: 1, ended: false, kickoffBy: user, log: []
    };
    formation(user, user); formation(opp, user);
    M.carrier = user.players[0]; M.ball.owner = M.carrier;
    M.ball.x = M.carrier.x + 12; M.ball.y = M.carrier.y;
    updateScoreboard();
    renderGuts();
  }

  const other = (team) => (team === M.user ? M.opp : M.user);
  const isUser = (team) => team === M.user;
  const gkOf = (team) => team.players[4];
  const outfield = (team) => team.players.slice(0, 4);
  const goalX = (team) => (team.dir === 1 ? PW : 0);           // goal this team attacks
  const progress = (team, p) => (team.dir === 1 ? p.x : PW - p.x); // 0 own goal .. 1000 opponent goal

  // ---------------- Commentary ----------------
  function say(text, immediate) {
    if (immediate) { M.commentary.push(text); if (M.commentary.length > 2) M.commentary.shift(); M.commT = 0; }
    else M.commQueue.push(text);
  }
  function updateCommentary(dt) {
    M.commT += dt;
    if (M.commQueue.length && M.commT > 1.1) {
      M.commentary.push(M.commQueue.shift());
      if (M.commentary.length > 2) M.commentary.shift();
      M.commT = 0;
    }
  }

  function banner(text, dur) { M.banner = text; M.bannerT = dur || 1.6; els.banner.textContent = text; els.banner.hidden = false; }

  // ---------------- Sequencer ----------------
  // A sequence is a list of steps: { d: seconds, f: fn } ; runs in phase "seq".
  function runSeq(steps, after) {
    M.phase = "seq";
    M.seq = steps; M.seqIdx = 0; M.seqT = 0; M.afterSeq = after || null;
    hideMenu();
    advanceSeq(0);
  }
  function advanceSeq(dt) {
    M.seqT += dt;
    while (M.seqIdx < M.seq.length && M.seqT >= 0) {
      const st = M.seq[M.seqIdx];
      if (!st.started) { st.started = true; if (st.f) st.f(); }
      if (M.phase !== "seq") return; // a step changed phase (e.g. opened a menu)
      if (M.seqT >= (st.d || 0)) { M.seqT -= (st.d || 0); M.seqIdx++; st.started = false; }
      else break;
    }
    if (M.seqIdx >= M.seq.length && M.phase === "seq") {
      const a = M.afterSeq; M.afterSeq = null;
      if (a) a(); else resumeRun();
    }
  }

  // ---------------- Flow ----------------
  function startMatch(teamId) {
    store.set(LS.team, teamId);
    els.start.hidden = true; els.result.hidden = true; els.match.hidden = false;
    newMatch(teamId);
    SFX.ac();
    kickoff(M.user, true);
    window.scrollTo({ top: 0 });
  }

  function kickoff(team, first) {
    M.poss = team; M.kickoffBy = team;
    formation(M.user, team); formation(M.opp, team);
    M.carrier = team.players[0]; M.ball.owner = M.carrier; M.ball.z = 0;
    M.ball.x = M.carrier.x + team.dir * 14; M.ball.y = M.carrier.y;
    M.encounterCd = 2.2; M.runT = 0; M.aiPlan = null; M.lastPasser = null;
    M.scene = { type: "kickoff", t: 0 };
    runSeq([
      { d: first ? 0.2 : 0.1, f: () => { SFX.whistle(); banner(first ? "انطلاق المباراة!" : "ضربة البداية", 1.4); say("الحكم يطلق صافرة البداية!", true); } },
      { d: 1.5 }
    ], () => { resumeRun(); say(team.players[0].short + " يبدأ الهجمة من دائرة المنتصف."); });
  }

  function resumeRun() {
    if (M.ended) return;
    M.phase = "run";
    M.scene = { type: "run", t: 0 };
    hideMenu();
    updateActionBtn();
    setPrompt();
  }

  function setPrompt(txt) {
    if (txt) { els.prompt.textContent = txt; return; }
    if (M.phase === "run") {
      if (M.poss === M.user) els.prompt.textContent = "⚽ الكرة مع " + M.carrier.short + " — اضغط «أوامر» أو انتظر المواجهة";
      else els.prompt.textContent = "🛡️ " + M.carrier.short + " يتقدم بالكرة... انتظر تدخل مدافعك!";
    }
  }

  function updateActionBtn() {
    const can = M && M.phase === "run" && M.poss === M.user;
    els.action.disabled = !can;
    els.action.hidden = !!M.menu;
  }

  // ---------------- Clock ----------------
  function clockString() {
    if (!M) return "00:00";
    if (M.pens) return "ترجيح";
    const perHalf = 45 * 60;
    const frac = clamp(M.halfTime / HALF_SECONDS, 0, 1);
    let secs = (M.half === 1 ? 0 : perHalf) + frac * perHalf;
    secs = Math.floor(secs);
    const mm = String(Math.floor(secs / 60)).padStart(2, "0");
    const ss = String(secs % 60).padStart(2, "0");
    return mm + ":" + ss;
  }

  function updateScoreboard() {
    if (!M) return;
    const L = M.user, R = M.opp;
    const kitBox = (t) => '<span class="sb-kit" style="background:' + (t.id === "bar" ? "repeating-linear-gradient(90deg,#1d3f9e 0 4px,#a3123a 4px 8px)" : "#f8fafc") + '"></span>';
    els.sbLeft.innerHTML = kitBox(L) + "<span>" + L.def.name + "</span>";
    els.sbRight.innerHTML = "<span>" + R.def.name + "</span>" + kitBox(R);
    els.sbScoreL.textContent = L.score; els.sbScoreR.textContent = R.score;
    els.sbClock.textContent = clockString();
    els.sbHalf.textContent = M.pens ? "ركلات الترجيح" : (M.half === 1 ? "الشوط الأول" : "الشوط الثاني");
  }

  // ---------------- Guts panel ----------------
  function renderGuts() {
    if (!M) return;
    const col = (team, label) => {
      const rows = team.players.map((p) => {
        const pct = Math.round((p.guts / p.gutsMax) * 100);
        const cls = pct > 55 ? "" : pct > 28 ? "mid" : "low";
        const car = M.carrier === p ? " carrier" : "";
        return '<div class="guts-row' + car + '"><span class="nm">' + (p.role === "gk" ? "🧤 " : "") + p.short + '</span><span class="gbar"><i class="' + cls + '" style="width:' + pct + '%"></i></span><span class="gv">' + Math.round(p.guts) + "</span></div>";
      }).join("");
      return '<div class="guts-col"><div class="guts-head">' + label + " " + team.def.flag + "</div>" + rows + "</div>";
    };
    els.guts.innerHTML = col(M.user, "طاقة") + col(M.opp, "طاقة");
  }

  function recoverGuts(amount) {
    M.teams.forEach((t) => t.players.forEach((p) => { p.guts = Math.min(p.gutsMax, p.guts + amount); }));
    renderGuts();
  }

  // ---------------- Running play ----------------
  function nearestOpponentTo(p, team) {
    const opp = other(team);
    let best = null, bd = 1e9;
    outfield(opp).forEach((o) => { const d = dist(o, p); if (d < bd) { bd = d; best = o; } });
    return { p: best, d: bd };
  }

  function moveTowards(p, tx, ty, sp, dt) {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (d < 1) return;
    const step = Math.min(d, sp * dt);
    p.x += (dx / d) * step; p.y += (dy / d) * step;
    p.anim += dt * sp * 0.08;
  }

  function updatePositions(dt) {
    const att = M.poss, def = other(att);
    const c = M.carrier;
    // teammates: move to support positions ahead/around ball
    att.players.forEach((p) => {
      if (p === c) return;
      if (p.role === "gk") { moveTowards(p, p.hx + att.dir * 20, lerp(p.hy, c.y, 0.3), 60, dt); return; }
      const i = p.idx;
      const ahead = [120, 150, 40, 10][i] || 40;
      const lane = [0.2, 0.8, 0.34, 0.66][i];
      let tx = c.x + att.dir * ahead;
      tx = clamp(tx, 60, PW - 60);
      const ty = lane * PH + Math.sin(M.clock * 0.7 + i) * 20;
      moveTowards(p, tx, ty, 120, dt);
    });
    // defenders: shape between ball and own goal, nearest presses
    const near = nearestOpponentTo(c, att).p;
    outfield(def).forEach((p) => {
      if (p === near) {
        const gx = def.side === "L" ? 0 : PW;
        const tx = c.x + (gx - c.x) * 0.12 + (def.side === "L" ? -1 : 1) * 0; // goal side of carrier
        moveTowards(p, tx, c.y + (p.y > c.y ? 6 : -6), 150, dt);
      } else {
        const gx = def.side === "L" ? 0 : PW;
        const tx = lerp(c.x, gx, 0.35 + p.idx * 0.05);
        const ty = lerp(p.hy, c.y, 0.35);
        moveTowards(p, tx, ty, 110, dt);
      }
    });
    const gk = gkOf(def);
    moveTowards(gk, gk.hx + (gk.side === "L" ? 25 : -25), lerp(PH / 2, c.y, 0.35), 70, dt);
    const agk = gkOf(att);
    moveTowards(agk, agk.hx, PH / 2, 50, dt);
  }

  function updateRun(dt) {
    const att = M.poss, c = M.carrier;
    M.runT += dt;
    M.encounterCd -= dt;
    // carrier advances toward opponent goal, drifting toward center
    const gx = goalX(att);
    const speed = 95 + (c.drib || 80) * 0.25;
    const targetY = lerp(c.y, PH / 2 + Math.sin(M.runT * 1.3 + c.idx) * 110, 0.02);
    moveTowards(c, gx - att.dir * 40, targetY, speed, dt);
    c.y = clamp(c.y, 50, PH - 50);
    updatePositions(dt);
    M.ball.owner = c;
    M.ball.x = c.x + att.dir * (14 + Math.sin(c.anim * 2) * 4); M.ball.y = c.y + 6; M.ball.z = 0;

    const prog = progress(att, c);
    const near = nearestOpponentTo(c, att);

    if (att === M.user) {
      if (M.encounterCd <= 0 && near.d < ENC_DIST) { openAttackMenu(near.p, true); return; }
      if (prog > 905) { openAttackMenu(near.p, true, true); return; }
    } else {
      // AI in possession
      if (M.encounterCd <= 0 && near.d < ENC_DIST + 6) { aiAttackDecision(near.p, false); return; }
      if (prog > 860) { aiAttackDecision(near.p, true); return; }
      // AI occasionally uses a move without pressure in the final third
      if (prog > 720 && M.encounterCd <= 0 && Math.random() < dt * 0.25) { aiAttackDecision(near.p, false); return; }
    }
  }

  // ---------------- Menus ----------------
  function hideMenu() {
    M && (M.menu = null);
    els.menu.hidden = true; els.menu.innerHTML = "";
  }

  function showMenu(kind, title, options) {
    M.phase = "menu";
    M.menu = { kind, options, ctx: M.menuCtx || null };
    M.menuSel = 0;
    els.prompt.textContent = title;
    els.menu.innerHTML = options.map((o, i) =>
      '<button type="button" class="cmd' + (o.special ? " special" : "") + '" data-i="' + i + '"' + (o.disabled ? " disabled" : "") + '>' +
      '<span class="key">' + (i + 1) + '</span>' +
      '<span>' + o.label + '</span>' +
      (o.sub ? '<span class="sub">' + o.sub + '</span>' : "") +
      (o.cost ? '<span class="cost">🔋 ' + o.cost + ' طاقة' + (o.disabled ? " — غير كافية" : "") + '</span>' : "") +
      '</button>').join("");
    els.menu.classList.toggle("three", options.length === 3 || options.length === 6);
    els.menu.hidden = false;
    els.action.hidden = true;
    highlightSel();
    SFX.blip();
  }
  function highlightSel() {
    Array.from(els.menu.children).forEach((b, i) => b.classList.toggle("sel", i === M.menuSel));
  }

  function openAttackMenu(defender, forced, atGoal) {
    M.defender = defender;
    M.forced = forced;
    M.phase = "menu";
    M.scene = { type: forced ? "faceoff" : "run", t: 0, focus: M.carrier, defender };
    const c = M.carrier;
    const prog = progress(M.user, c);
    const distGoal = 1000 - prog;
    const sup = c.special;
    const superDrib = c.fx === "samba";
    const superPass = c.fx === "maestro";
    const opts = [
      { id: "dribble", label: "🏃 مراوغة", sub: forced ? "تجاوز المدافع" : "تقدم بالكرة" },
      { id: "pass", label: "👟 تمرير", sub: "إلى أفضل زميل متقدم" },
      { id: "onetwo", label: "🔁 ون-تو", sub: "تمريرة جدارية خلف المدافع", cost: COST.oneTwo, disabled: c.guts < COST.oneTwo },
      { id: "shoot", label: "⚽ تسديد", sub: distGoal > 420 ? "تسديدة بعيدة صعبة" : "تسديدة عادية على المرمى" }
    ];
    if (superDrib) opts.push({ id: "super", label: c.icon + " " + sup, sub: "مراوغة خاصة تتخطى المدافع", cost: COST.superDribble, disabled: c.guts < COST.superDribble, special: true });
    else if (superPass) opts.push({ id: "super", label: c.icon + " " + sup, sub: "تمريرة سحرية تصنع فرصة", cost: COST.superPass, disabled: c.guts < COST.superPass, special: true });
    else opts.push({ id: "super", label: c.icon + " " + sup, sub: "تسديدة خارقة بقوة هائلة!", cost: COST.superShot, disabled: c.guts < COST.superShot, special: true });
    const title = forced
      ? (defender ? "⚔️ " + defender.short + " يعترض طريق " + c.short + "! اختر أمرك" : "🥅 " + c.short + " أمام المرمى! اختر أمرك")
      : "📋 أوامر " + c.short + " — اختر لعبتك";
    if (forced) say(defender ? defender.short + " يقطع الطريق على " + c.short + "!" : c.short + " في مواجهة المرمى!", true);
    M.menuCtx = { defender, forced, atGoal };
    showMenu("attack", title, opts);
  }

  function openDefenseMenu(attacker, action) {
    M.aiAction = action;
    const near = nearestOpponentTo(attacker, M.opp).p;
    M.defender = near;
    M.scene = { type: "faceoff", t: 0, focus: attacker, defender: near, flipped: true };
    const opts = [
      { id: "tackle", label: "🦵 انزلاق", sub: "قوي ضد المراوغة" },
      { id: "intercept", label: "✋ قطع التمريرة", sub: "قوي ضد التمرير والون-تو" },
      { id: "block", label: "🧱 تغطية", sub: "يُضعف التسديدات" }
    ];
    say(attacker.short + " يواجه " + (near ? near.short : "الدفاع") + "! ماذا سيفعل؟", true);
    showMenu("defense", "🛡️ " + attacker.short + " يهاجم! خمّن حركته واختر دفاعك", opts);
  }

  function openGkMenu(shot) {
    M.shot = shot;
    M.scene = { type: "gkready", t: 0, shot };
    const gk = gkOf(M.user);
    const opts = [
      { id: "catch", label: "🤲 إمساك", sub: "أصعب قليلاً، لكنك تحتفظ بالكرة" },
      { id: "punch", label: "👊 إبعاد بالقبضة", sub: "أكثر أماناً ونسبة صد أعلى" }
    ];
    if (gk.guts >= COST.gkSpecial) opts.push({ id: "special", label: gk.icon + " " + gk.special, sub: "صدّة خارقة تصد حتى التسديدات الخارقة", cost: COST.gkSpecial, special: true });
    say(shot.shooter.short + " يسدد " + (shot.super ? "تسديدة خارقة " + shot.shooter.icon : "") + " نحو المرمى!", true);
    showMenu("gk", "🧤 " + shot.shooter.short + " يسدد على مرماك! كيف يتصرف " + gk.short + "؟", opts);
  }

  els.menu.addEventListener("click", (e) => {
    const b = e.target.closest(".cmd"); if (!b || b.disabled) return;
    chooseOption(Number(b.dataset.i));
  });
  function chooseOption(i) {
    if (!M || !M.menu) return;
    const o = M.menu.options[i];
    if (!o || o.disabled) { SFX.blip(); return; }
    SFX.select();
    const kind = M.menu.kind;
    hideMenu();
    if (kind === "attack") resolveUserAttack(o.id);
    else if (kind === "defense") resolveUserDefense(o.id);
    else if (kind === "gk") resolveGkChoice(o.id);
    else if (kind === "penShot") resolvePenShot(o.id);
    else if (kind === "penGk") resolvePenGk(o.id);
  }

  els.action.addEventListener("click", () => requestAction());
  function requestAction() {
    if (!M || M.phase !== "run" || M.poss !== M.user) return;
    const near = nearestOpponentTo(M.carrier, M.user);
    openAttackMenu(near.d < 150 ? near.p : null, false);
  }

  // ---------------- AI choices ----------------
  function aiDefenseChoice(attAction, prog) {
    // CPU doesn't know the user's choice; tendencies depend on field position
    const r = Math.random();
    if (prog > 680) return r < 0.42 ? "block" : r < 0.74 ? "tackle" : "intercept";
    return r < 0.4 ? "tackle" : r < 0.78 ? "intercept" : "block";
  }

  function aiAttackDecision(defender, atGoal) {
    const c = M.carrier;
    const prog = progress(M.opp, c);
    let action;
    const r = Math.random();
    const canSuperShot = c.guts >= COST.superShot && !["samba", "maestro"].includes(c.fx);
    if (atGoal || prog > 850) {
      action = canSuperShot && r < 0.45 ? "super" : "shoot";
    } else if (prog > 660) {
      if (r < 0.3) action = "shoot";
      else if (r < 0.5 && canSuperShot) action = "super";
      else if (r < 0.7) action = "dribble";
      else if (r < 0.85) action = "pass";
      else action = c.guts >= COST.oneTwo ? "onetwo" : "pass";
    } else {
      if (r < 0.42) action = "dribble";
      else if (r < 0.74) action = "pass";
      else if (r < 0.9) action = c.guts >= COST.oneTwo ? "onetwo" : "dribble";
      else if (r < 0.96 && c.fx === "samba" && c.guts >= COST.superDribble) action = "super";
      else action = "dribble";
    }
    if (action === "super" && (c.fx === "samba" || c.fx === "maestro") && prog > 660) action = "shoot";
    openDefenseMenu(c, action);
  }

  // ---------------- Resolution helpers ----------------
  const ACTION_AR = { dribble: "مراوغة", pass: "تمرير", onetwo: "ون-تو", shoot: "تسديد", super: "مهارة خاصة", tackle: "انزلاق", intercept: "قطع التمريرة", block: "تغطية" };

  function bestReceiver(team, c) {
    let best = null, bs = -1e9;
    outfield(team).forEach((p) => {
      if (p === c) return;
      const fwd = (progress(team, p) - progress(team, c));
      const near = nearestOpponentTo(p, team).d;
      const s = fwd * 1.0 + near * 0.8 + (p.pass || 70) * 0.2;
      if (s > bs) { bs = s; best = p; }
    });
    return best;
  }

  function changePossession(team, player, reason) {
    M.poss = team;
    if (player && player.role === "gk") player = outfield(team).slice().sort((a, b) => dist(a, player) - dist(b, player))[0];
    M.carrier = player || outfield(team)[0];
    M.ball.owner = M.carrier; M.ball.z = 0;
    M.encounterCd = 1.8; M.runT = 0; M.lastPasser = null;
    recoverGuts(7);
    if (reason) say(reason);
  }

  function advanceCarrier(team, amount) {
    const c = M.carrier;
    c.x = clamp(c.x + team.dir * amount, 40, PW - 40);
  }

  // ---------------- User attacking ----------------
  function resolveUserAttack(action) {
    const c = M.carrier, team = M.user;
    const prog = progress(team, c);
    const defender = M.menuCtx && M.menuCtx.defender;
    const pressured = !!defender;
    const def = aiDefenseChoice(action, prog);
    M.aiDef = def;
    if (defender) say(defender.short + " يختار: " + ACTION_AR[def] + "!");
    resolveAttack(team, c, action, def, defender, pressured);
  }

  function resolveUserDefense(defAction) {
    const c = M.carrier, team = M.opp;
    const defender = M.defender;
    say((defender ? defender.short : "مدافعك") + " يختار: " + ACTION_AR[defAction] + "! والخصم لعب: " + ACTION_AR[M.aiAction] + "!", true);
    resolveAttack(team, c, M.aiAction, defAction, defender, true);
  }

  // Generic attack resolution for either team
  function resolveAttack(team, c, action, def, defender, pressured) {
    const dSkill = defender ? (defender.def || 50) : 50;
    const userAttacks = team === M.user;
    if (action === "super" && c.fx === "samba") return resolveSuperDribble(team, c, def, defender);
    if (action === "super" && c.fx === "maestro") return resolveSuperPass(team, c, def, defender);

    if (action === "dribble") {
      let chance = pressured ? 0.58 : 0.95;
      if (pressured) {
        if (def === "tackle") chance = 0.34;
        else if (def === "intercept") chance = 0.78;
        else if (def === "block") chance = 0.64;
        chance += ((c.drib || 80) - 85) * 0.006 - (dSkill - 55) * 0.003;
      }
      const ok = Math.random() < clamp(chance, 0.12, 0.95);
      return runSeq([
        { d: 0.9, f: () => { M.scene = { type: "dribble", t: 0, ok, c, defender, def }; SFX.kick(); say(c.short + " يحاول المراوغة!"); } },
        { d: 0.9, f: () => {
            if (ok) { c.stats.dribbles++; advanceCarrier(team, pressured ? 120 : 90); M.encounterCd = 1.6; SFX.blip(); say(pressured ? "رائع! " + c.short + " يراوغ " + (defender ? defender.short : "المدافع") + " ويتجاوزه! ✨" : c.short + " يتقدم بالكرة بثقة."); }
            else { if (defender) defender.stats.tackles++; SFX.tackle(); M.shake = 0.3; }
          } },
        { d: ok ? 0.2 : 1.0, f: () => { if (!ok) { say("انزلاق نظيف! " + (defender ? defender.short : "المدافع") + " يفتك الكرة من " + c.short + "!"); changePossession(other(team), defender || outfield(other(team))[0]); } } }
      ], () => resumeRun());
    }

    if (action === "pass" || action === "onetwo") {
      const oneTwo = action === "onetwo";
      if (oneTwo) { c.guts = Math.max(0, c.guts - COST.oneTwo); renderGuts(); }
      const recv = bestReceiver(team, c);
      let chance = oneTwo ? 0.8 : 0.72;
      if (pressured) {
        if (def === "intercept") chance = oneTwo ? 0.56 : 0.36;
        else if (def === "tackle") chance = oneTwo ? 0.86 : 0.84;
        else if (def === "block") chance = oneTwo ? 0.8 : 0.72;
        chance += ((c.pass || 80) - 82) * 0.006;
      } else chance = oneTwo ? 0.92 : 0.9;
      const ok = Math.random() < clamp(chance, 0.15, 0.96);
      const interceptor = defender || outfield(other(team))[0];
      return runSeq([
        { d: 0.8, f: () => { M.scene = { type: oneTwo ? "onetwo" : "pass", t: 0, ok, c, recv, defender, interceptor }; SFX.pass(); say(oneTwo ? c.short + " يلعب ون-تو مع " + recv.short + "!" : c.short + " يمرر نحو " + recv.short + "!"); } },
        { d: 0.9, f: () => {
            if (ok) {
              M.lastPasser = c;
              if (oneTwo) { advanceCarrierTo(team, recv, 90); }
              M.carrier = recv; M.ball.owner = recv;
              M.encounterCd = 1.7;
              SFX.blip();
              say(oneTwo ? "ون-تو رائع! " + recv.short + " يعيدها و" + c.short + " ينطلق خلف الدفاع! 🔁" : "تمريرة متقنة تصل إلى " + recv.short + "! 👟");
              if (oneTwo) { M.carrier = recv; }
            } else { interceptor.stats.tackles++; SFX.tackle(); }
          } },
        { d: ok ? 0.3 : 1.0, f: () => { if (!ok) { say("قطع التمريرة! " + interceptor.short + " يعترض الكرة! ✋"); changePossession(other(team), interceptor); } else recoverGuts(4); } }
      ], () => resumeRun());
    }

    if (action === "shoot" || action === "super") {
      const sup = action === "super";
      if (sup) { c.guts = Math.max(0, c.guts - COST.superShot); renderGuts(); }
      c.stats.shots++;
      const blocked = pressured && def === "block" && Math.random() < (sup ? 0.22 : 0.42);
      const shot = { shooter: c, team, super: sup, blocked, def, defender, passer: M.lastPasser };
      M.blocked = blocked;
      if (blocked) {
        return runSeq([
          { d: 0.8, f: () => { M.scene = { type: "shot", t: 0, shot, blocked: true }; SFX.kick(); say(c.short + " يسدد!"); } },
          { d: 1.0, f: () => { SFX.tackle(); M.shake = 0.3; say("تغطية ممتازة! " + (defender ? defender.short : "المدافع") + " يصد التسديدة بجسمه! 🧱"); } },
          { d: 1.0, f: () => {
              // blocked: 50% corner/keeper, otherwise loose ball to defender
              if (Math.random() < 0.45) { say("الكرة ترتد وتصل إلى " + (defender ? defender.short : "الدفاع") + "."); changePossession(other(team), defender || outfield(other(team))[0]); resumeRun(); }
              else { shot.blocked = false; shot.weak = true; M.pendingShot = shot; }
            } }
        ], () => { const ps = M.pendingShot; M.pendingShot = null; if (ps) startShotSequence(ps); else resumeRun(); });
      }
      return startShotSequence(shot);
    }
  }

  function advanceCarrierTo(team, recv, extra) {
    recv.x = clamp(Math.max(progress(team, recv), progress(team, M.carrier) + extra) * (team.dir === 1 ? 1 : -1) + (team.dir === 1 ? 0 : PW), 40, PW - 40);
  }

  function resolveSuperDribble(team, c, def, defender) {
    c.guts = Math.max(0, c.guts - COST.superDribble); renderGuts();
    const ok = Math.random() < (def === "tackle" ? 0.72 : 0.9);
    return runSeq([
      { d: 1.0, f: () => { M.scene = { type: "superdribble", t: 0, c, defender }; SFX.charge(); say(c.short + " يطلق " + c.special + "! " + c.icon); } },
      { d: 1.2, f: () => {
          if (ok) { c.stats.dribbles++; advanceCarrier(team, 170); M.encounterCd = 2.0; say("مهارات سامبا ساحرة! " + c.short + " يترك " + (defender ? defender.short : "المدافع") + " في مكانه! 🔥"); }
          else { if (defender) defender.stats.tackles++; SFX.tackle(); }
        } },
      { d: 0.9, f: () => { if (!ok) { say("لكن " + (defender ? defender.short : "المدافع") + " يقرأ الحركة ويقطع الكرة!"); changePossession(other(team), defender || outfield(other(team))[0]); } } }
    ], () => resumeRun());
  }

  function resolveSuperPass(team, c, def, defender) {
    c.guts = Math.max(0, c.guts - COST.superPass); renderGuts();
    const recv = bestReceiver(team, c);
    const ok = Math.random() < (def === "intercept" ? 0.7 : 0.94);
    return runSeq([
      { d: 0.9, f: () => { M.scene = { type: "pass", t: 0, ok, c, recv, defender, super: true }; SFX.charge(); say(c.short + " يرسل " + c.special + "! 🎯"); } },
      { d: 1.1, f: () => {
          if (ok) {
            M.lastPasser = c; M.carrier = recv; M.ball.owner = recv;
            recv.x = clamp(recv.x + team.dir * 150, 40, PW - 40);
            M.encounterCd = 2.4;
            say("تمريرة بين الخطوط! " + recv.short + " ينفرد تقريباً! 🎯");
          } else { if (defender) defender.stats.tackles++; SFX.tackle(); }
        } },
      { d: 0.9, f: () => { if (!ok) { say("لكن الدفاع يقرأ التمريرة ويقطعها!"); changePossession(other(team), defender || outfield(other(team))[0]); } } }
    ], () => resumeRun());
  }

  // ---------------- Shots & goalkeeper ----------------
  function startShotSequence(shot) {
    const c = shot.shooter;
    if (shot.super) {
      runSeq([
        { d: 1.3, f: () => { M.scene = { type: "supercharge", t: 0, shot }; SFX.charge(); say(c.short + " يستعد... " + c.special + "! " + c.icon, true); } },
        { d: 1.1, f: () => { M.scene = { type: "superflight", t: 0, shot }; SFX.blast(); M.shake = 0.5; say("تسديدة خارقة تشق الهواء! 💥"); } },
        { d: 0.2, f: () => arriveAtGoal(shot) }
      ]);
    } else {
      runSeq([
        { d: 0.7, f: () => { M.scene = { type: "shot", t: 0, shot }; SFX.kick(); say(c.short + " يسدد نحو المرمى! ⚽"); } },
        { d: 0.9, f: () => { M.scene = { type: "shotflight", t: 0, shot }; } },
        { d: 0.1, f: () => arriveAtGoal(shot) }
      ]);
    }
  }
  function startShotFlight(shot) { startShotSequence(shot); }

  function arriveAtGoal(shot) {
    const defending = other(shot.team);
    if (defending === M.user) { openGkMenu(shot); return; }
    // CPU keeper decides
    const gk = gkOf(defending);
    let choice = Math.random() < 0.45 ? "catch" : "punch";
    if (shot.super && gk.guts >= COST.gkSpecial && Math.random() < 0.55) choice = "special";
    resolveShot(shot, choice);
  }

  function resolveGkChoice(choice) { resolveShot(M.shot, choice); }

  function resolveShot(shot, gkChoice) {
    const defending = other(shot.team);
    const gk = gkOf(defending);
    const c = shot.shooter;
    const prog = progress(shot.team, c);
    let goalChance;
    if (shot.super) goalChance = 0.66 + ((c.shoot || 85) - 85) * 0.006;
    else goalChance = 0.46 + ((c.shoot || 85) - 85) * 0.006 + clamp((prog - 600) / 400, 0, 1) * 0.12 - (prog < 560 ? 0.15 : 0);
    if (shot.weak) goalChance -= 0.2;
    goalChance -= ((gk.gkSkill || 85) - 86) * 0.006;
    if (gkChoice === "catch") goalChance += 0.07;
    else if (gkChoice === "punch") goalChance -= 0.08;
    else if (gkChoice === "special") { goalChance -= shot.super ? 0.34 : 0.3; gk.guts = Math.max(0, gk.guts - COST.gkSpecial); renderGuts(); }
    goalChance = clamp(goalChance, 0.08, 0.9);
    // off target chance for normal long shots
    const offTarget = !shot.super && Math.random() < (prog < 560 ? 0.22 : 0.08);
    const goal = !offTarget && Math.random() < goalChance;
    const saved = !offTarget && !goal;
    const result = goal ? "goal" : saved ? "save" : "miss";
    const caught = saved && (gkChoice === "catch" || (gkChoice === "special" && Math.random() < 0.6));
    shot.result = result; shot.gkChoice = gkChoice; shot.caught = caught; shot.gk = gk;

    runSeq([
      { d: 0.5, f: () => { M.scene = { type: "gkdive", t: 0, shot, phase: "dive" }; if (gkChoice === "special") { SFX.charge(); say(gk.short + " يستخدم " + gk.special + "! 🧤"); } else say(gk.short + (gkChoice === "catch" ? " يقرر الإمساك بالكرة!" : " يقرر الإبعاد بالقبضة!")); } },
      { d: 1.3, f: () => {
          M.scene.phase = "result";
          if (goal) { SFX.kick(); }
          else if (saved) { SFX.thud(); M.shake = 0.35; gk.stats.saves++; }
          else SFX.kick();
        } },
      { d: 1.2, f: () => {
          if (goal) onGoal(shot);
          else if (saved) {
            if (caught) { say(gk.short + " يطير في الهواء ويمسك الكرة بثبات! 🧤"); banner("صدّة! 🧤", 1.3); changePossession(defending, gk); }
            else { const clearer = pick(outfield(defending)); say(gk.short + " يبعد الكرة بقبضته بعيداً عن المرمى! 👊"); banner("إبعاد! 👊", 1.3); changePossession(defending, clearer); }
          } else { say("الكرة تمر بجانب القائم! فرصة ضائعة لـ" + c.short + "! 😮"); banner("بجانب القائم!", 1.3); changePossession(defending, gk); }
        } },
      { d: goal ? 0.1 : 1.4 }
    ], () => { if (!M.ended && M.phase !== "seq") resumeRun(); else if (!goal) resumeRun(); });
  }

  function onGoal(shot) {
    const team = shot.team;
    team.score++;
    shot.shooter.stats.goals++;
    if (shot.passer && shot.passer !== shot.shooter && shot.passer.teamId === team.id) shot.passer.stats.assists++;
    updateScoreboard();
    M.scene = { type: "goal", t: 0, shot };
    if (team === M.user) { SFX.goal(); banner("⚽ هــــدف!", 2.4); }
    else { SFX.concede(); banner("هدف للخصم 😔", 2.4); }
    say("هــــــــدف! " + shot.shooter.short + " يسكن الكرة في الشباك! " + M.user.def.short + " " + M.user.score + " - " + M.opp.score + " " + M.opp.def.short, true);
    M.flash = 0.5;
    runSeq([
      { d: 2.8, f: () => { M.scene = { type: "goal", t: 0, shot }; } }
    ], () => {
      if (team.score >= WIN_GOALS) { endMatch("first3"); return; }
      if (M.halfTime >= HALF_SECONDS && M.half === 2) { endRegulation(); return; }
      if (M.halfTime >= HALF_SECONDS && M.half === 1) { halfTime(); return; }
      kickoff(other(team), false);
    });
  }

  // ---------------- Halves & end ----------------
  function halfTime() {
    M.phase = "half";
    hideMenu();
    SFX.whistle();
    banner("نهاية الشوط الأول", 2.2);
    say("نهاية الشوط الأول! " + M.user.def.short + " " + M.user.score + " - " + M.opp.score + " " + M.opp.def.short, true);
    M.scene = { type: "kickoff", t: 0 };
    recoverGuts(60);
    setTimeout(() => {
      if (!M || M.ended) return;
      M.half = 2; M.halfTime = 0;
      updateScoreboard();
      kickoff(M.opp, false);
    }, 2400);
  }

  function endRegulation() {
    if (M.user.score === M.opp.score) startPenalties();
    else endMatch("fulltime");
  }

  function checkClock() {
    if (!M || M.ended || M.pens) return;
    if (M.halfTime < HALF_SECONDS) return;
    // wait for a quiet moment
    if (M.phase !== "run" && M.phase !== "menu") return;
    if (M.half === 1) halfTime();
    else endRegulation();
  }

  // ---------------- Penalties ----------------
  function startPenalties() {
    hideMenu();
    M.pens = { round: 0, turn: "user", kicks: { user: [], opp: [] }, order: { user: [0, 1, 2, 3], opp: [0, 1, 2, 3] }, idx: { user: 0, opp: 0 } };
    M.phase = "pens";
    SFX.whistle();
    banner("ركلات الترجيح!", 2.2);
    say("تعادل في الوقت الأصلي! الكلاسيكو يُحسم بركلات الترجيح 🥅", true);
    updateScoreboard();
    setTimeout(() => nextPenalty(), 2400);
  }

  function penTaker(side) {
    const team = side === "user" ? M.user : M.opp;
    const order = M.pens.order[side];
    const i = order[M.pens.idx[side] % order.length];
    return team.players[i];
  }

  function nextPenalty() {
    if (!M || M.ended) return;
    const P = M.pens;
    const side = P.turn;
    const taker = penTaker(side);
    M.scene = { type: "pen", t: 0, side, taker, stage: "ready" };
    if (side === "user") {
      const opts = [
        { id: "L", label: "↖ يسار", sub: "زاوية يسار المرمى" },
        { id: "C", label: "⬆ وسط", sub: "في قلب المرمى" },
        { id: "R", label: "↗ يمين", sub: "زاوية يمين المرمى" }
      ];
      if (taker.guts >= COST.superShot && !["samba", "maestro"].includes(taker.fx)) opts.push({ id: "S", label: taker.icon + " " + taker.special, sub: "ركلة خارقة قوية جداً", special: true });
      showMenu("penShot", "🥅 ركلة ترجيح لـ" + taker.short + "! اختر مكان التسديد", opts);
    } else {
      const opts = [
        { id: "L", label: "🧤 اغطس يساراً", sub: "" },
        { id: "C", label: "🧤 ابقَ في الوسط", sub: "" },
        { id: "R", label: "🧤 اغطس يميناً", sub: "" }
      ];
      showMenu("penGk", "🧤 " + taker.short + " ينفذ ركلة الترجيح! أين يغطس " + gkOf(M.user).short + "؟", opts);
    }
  }

  function resolvePenShot(choice) {
    const taker = penTaker("user");
    const dir = choice === "S" ? pick(["L", "R"]) : choice;
    const gkDir = pick(["L", "C", "R"]);
    let goal;
    if (choice === "S") { taker.guts -= COST.superShot; goal = gkDir !== dir ? Math.random() < 0.97 : Math.random() < 0.6; }
    else if (gkDir === dir) goal = Math.random() < (dir === "C" ? 0.35 : 0.22);
    else goal = Math.random() < 0.92;
    playPenalty("user", taker, dir, gkDir, goal, choice === "S");
  }
  function resolvePenGk(choice) {
    const taker = penTaker("opp");
    const dir = pick(["L", "C", "R"]);
    let goal;
    if (choice === dir) goal = Math.random() < (dir === "C" ? 0.35 : 0.22);
    else goal = Math.random() < 0.92;
    playPenalty("opp", taker, dir, choice, goal, false);
  }

  function playPenalty(side, taker, dir, gkDir, goal, sup) {
    const P = M.pens;
    runSeq([
      { d: 0.8, f: () => { M.scene = { type: "pen", t: 0, side, taker, stage: "run", dir, gkDir, sup }; SFX.whistle(); say(taker.short + " يتقدم لتنفيذ الركلة..."); } },
      { d: 0.6, f: () => { M.scene.stage = "kick"; if (sup) SFX.blast(); else SFX.kick(); } },
      { d: 1.2, f: () => {
          M.scene.stage = "result"; M.scene.goal = goal;
          P.kicks[side].push(goal);
          const team = side === "user" ? M.user : M.opp;
          if (goal) { team.penScore++; taker.stats.goals++; SFX.goal(); banner("هدف! ⚽", 1.4); say("هدف! " + taker.short + " لا يخطئ! ✅"); }
          else { SFX.thud(); banner("صدّة! 🧤", 1.4); say("يتصدى لها الحارس! ❌"); }
          P.idx[side]++;
          updateScoreboard();
        } },
      { d: 1.8, f: () => {
          P.turn = side === "user" ? "opp" : "user";
          if (pensDecided()) { endMatch("pens"); return; }
          nextPenalty();
        } }
    ]);
  }

  function pensDecided() {
    const P = M.pens;
    const u = M.user.penScore, o = M.opp.penScore;
    const ku = P.kicks.user.length, ko = P.kicks.opp.length;
    if (ku <= 5 && ko <= 5) {
      if (u > o + (5 - ko)) return true;
      if (o > u + (5 - ku)) return true;
      if (ku === 5 && ko === 5) return u !== o;
      return false;
    }
    if (ku === ko) return u !== o;
    return false;
  }

  // ---------------- End & result ----------------
  function mvp() {
    let best = null, bs = -1;
    M.teams.forEach((t) => t.players.forEach((p) => {
      const s = p.stats;
      const v = s.goals * 5 + s.assists * 3 + s.saves * 3 + s.tackles * 1.5 + s.dribbles + (t === M.user ? 0.5 : 0);
      if (v > bs) { bs = v; best = p; }
    }));
    return best;
  }

  function endMatch(reason) {
    if (M.ended) return;
    M.ended = true; M.phase = "end";
    hideMenu();
    SFX.whistle();
    const u = M.user, o = M.opp;
    let userWon;
    if (M.pens) userWon = u.penScore > o.penScore; else userWon = u.score > o.score;
    setTimeout(() => showResult(userWon, reason), 1600);
  }

  function showResult(userWon, reason) {
    const u = M.user, o = M.opp;
    els.resEmoji.textContent = userWon ? "🏆" : "😤";
    els.resTitle.textContent = userWon ? "مبروك! فزت بالكلاسيكو 🏆" : "خسارة في الكلاسيكو... حاول مجدداً!";
    els.resTeamL.textContent = u.def.name; els.resTeamR.textContent = o.def.name;
    els.resScoreL.textContent = u.score; els.resScoreR.textContent = o.score;
    if (M.pens) { els.resPens.hidden = false; els.resPens.textContent = "ركلات الترجيح: " + u.penScore + " - " + o.penScore; }
    else els.resPens.hidden = true;
    els.resLine.textContent = reason === "first3" ? "حُسمت المباراة بالوصول إلى 3 أهداف!" : reason === "pens" ? "حُسم الكلاسيكو بركلات الترجيح!" : "نهاية المباراة بعد 90 دقيقة!";
    const m = mvp();
    els.resMvp.textContent = "⭐ رجل المباراة: " + m.name + " (" + TEAMS[m.teamId].name + ") — ⚽ " + m.stats.goals + " 🧤 " + m.stats.saves;
    const sum = (t, k) => t.players.reduce((a, p) => a + p.stats[k], 0);
    els.resStats.innerHTML =
      "<div>تسديداتك<b>" + sum(u, "shots") + "</b></div>" +
      "<div>مراوغاتك<b>" + sum(u, "dribbles") + "</b></div>" +
      "<div>صدّات حارسك<b>" + gkOf(u).stats.saves + "</b></div>";
    // record
    let rec = { w: 0, l: 0 };
    try { rec = Object.assign(rec, JSON.parse(store.get(LS.rec, "{}"))); } catch (_) {}
    if (userWon) rec.w++; else rec.l++;
    store.set(LS.rec, JSON.stringify(rec));
    showRecord();
    const pensTxt = M.pens ? " (بركلات الترجيح " + u.penScore + "-" + o.penScore + ")" : "";
    const text = (userWon ? "🏆 فزت بالكلاسيكو! " : "⚽ لعبت الكلاسيكو! ") + u.def.name + " " + u.score + " - " + o.score + " " + o.def.name + pensTxt +
      "\n⭐ رجل المباراة: " + m.short + "\n🎮 العب كلاسيكو الأتاري الآن:\n" + (location.protocol === "file:" ? "https://alaadin32.com/clasico/" : location.origin + location.pathname) + "\n\nتابعني 👈 @Alaadin32";
    els.share.href = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text);
    els.result.hidden = false;
    if (userWon) SFX.win(); else SFX.lose();
  }

  function showRecord() {
    try {
      const rec = JSON.parse(store.get(LS.rec, "{}"));
      if (rec.w || rec.l) els.record.textContent = "سجلك: " + (rec.w || 0) + " فوز • " + (rec.l || 0) + " خسارة";
    } catch (_) {}
  }

  els.again.addEventListener("click", () => { SFX.select(); startMatch(M.user.id); });
  els.switchBtn.addEventListener("click", () => {
    SFX.select();
    els.result.hidden = true; els.match.hidden = true; els.start.hidden = false;
    M = null;
  });

  // ---------------- Follow gate & team select ----------------
  let unlocked = false;
  function setUnlocked(v) {
    unlocked = v;
    els.gate.hidden = v;
    els.teams.classList.toggle("locked", !v);
    els.teams.setAttribute("aria-disabled", v ? "false" : "true");
  }
  function initGate() {
    if (store.get(LS.follow, "0") === "1") { setUnlocked(true); return; }
    setUnlocked(false);
    let clicked = false;
    els.followBtn.addEventListener("click", () => {
      if (clicked) return; clicked = true;
      els.followStatus.hidden = false;
      els.followStatus.textContent = "جاري التحقق من المتابعة...";
      setTimeout(() => {
        els.followStatus.textContent = "✅ تم! جاري فتح اللعبة...";
        setTimeout(() => { store.set(LS.follow, "1"); setUnlocked(true); SFX.unlock(); }, 600);
      }, 2200);
    });
  }
  els.teams.addEventListener("click", (e) => {
    const b = e.target.closest(".team-card"); if (!b || !unlocked) return;
    SFX.select();
    startMatch(b.dataset.team);
  });
  function updateMute() { els.mute.textContent = SFX.muted ? "🔇" : "🔊"; }
  els.mute.addEventListener("click", () => { SFX.muted = !SFX.muted; store.set(LS.mute, SFX.muted ? "1" : "0"); updateMute(); if (!SFX.muted) { SFX.ac(); SFX.blip(); } });

  // ---------------- Keyboard ----------------
  window.addEventListener("keydown", (e) => {
    if (!M || els.match.hidden) return;
    if (M.menu) {
      const n = M.menu.options.length;
      if (e.key >= "1" && e.key <= "9") { chooseOption(Number(e.key) - 1); e.preventDefault(); return; }
      if (e.key === "ArrowDown" || e.key === "ArrowLeft") { M.menuSel = (M.menuSel + 1) % n; highlightSel(); SFX.blip(); e.preventDefault(); }
      else if (e.key === "ArrowUp" || e.key === "ArrowRight") { M.menuSel = (M.menuSel - 1 + n) % n; highlightSel(); SFX.blip(); e.preventDefault(); }
      else if (e.key === "Enter" || e.key === " ") { chooseOption(M.menuSel); e.preventDefault(); }
    } else if ((e.key === " " || e.key === "Enter") && M.phase === "run" && M.poss === M.user) {
      requestAction(); e.preventDefault();
    }
  });

  // =====================================================================
  //  Rendering
  // =====================================================================
  const MW = 480, MH = 300;

  function rect(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  // Pixel footballer. (x, y) = feet center. s = pixel size. dir = 1 facing right, -1 left.
  function drawPlayer(ctx, x, y, p, o) {
    o = o || {};
    const s = o.s || 3;
    const dir = o.dir || 1;
    const kit = TEAMS[p.teamId].kit;
    const isGk = p.role === "gk";
    const pose = o.pose || "stand";
    const fr = Math.floor((o.anim != null ? o.anim : p.anim || 0)) % 2;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(dir, 1);
    const R = (a, b, w, h, c) => rect(ctx, a * s, b * s, w * s, h * s, c);
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(0, 0, 5 * s, 1.6 * s, 0, 0, Math.PI * 2); ctx.fill();

    if (pose === "dive") {
      // horizontal dive: body stretched along x
      ctx.rotate(-0.0);
      R(-7, -5, 4, 3, kit.socks);          // legs
      R(-3, -5.5, 4, 3.5, isGk ? kit.gkShorts : kit.shorts);
      R(1, -6, 6, 4, isGk ? kit.gk : kit.shirt); // torso
      R(7, -7.5, 3.5, 3.5, p.skin);          // head
      R(7, -8.2, 3.5, 1.2, p.hair);
      R(9.5, -6, 2.5, 2, isGk ? "#f8fafc" : p.skin); // arms/gloves reaching
      ctx.restore();
      return;
    }
    if (pose === "slide") {
      R(-8, -2.5, 5, 2, p.skin);
      R(-3, -3.5, 4, 3, kit.shorts);
      R(1, -5, 5, 3.5, kit.shirt);
      R(5.5, -7, 3.5, 3.5, p.skin);
      R(5.5, -7.8, 3.5, 1.2, p.hair);
      ctx.restore();
      return;
    }

    const run = pose === "run";
    const legA = run ? (fr ? 1 : -1) : 0;
    // legs
    R(-3 + (run ? -legA : 0), -4, 2, 3, p.skin);
    R(1 + (run ? legA : 0), -4, 2, 3, p.skin);
    // socks
    R(-3 + (run ? -legA : 0), -3, 2, 2, isGk ? kit.gkShorts : kit.socks);
    R(1 + (run ? legA : 0), -3, 2, 2, isGk ? kit.gkShorts : kit.socks);
    // boots
    R(-3.4 + (run ? -legA : 0), -1, 2.6, 1, "#111");
    R(0.8 + (run ? legA : 0), -1, 2.6, 1, "#111");
    // shorts
    R(-3.2, -7, 6.4, 3, isGk ? kit.gkShorts : kit.shorts);
    // shirt
    if (isGk) R(-3.6, -12, 7.2, 5.2, kit.gk);
    else if (kit.shirt2 !== kit.shirt) {
      R(-3.6, -12, 7.2, 5.2, kit.shirt);
      R(-2.2, -12, 1.5, 5.2, kit.shirt2); R(0.8, -12, 1.5, 5.2, kit.shirt2);
    } else { R(-3.6, -12, 7.2, 5.2, kit.shirt); R(-3.6, -12, 7.2, 0.8, kit.trim); }
    // arms
    if (pose === "kick") { R(-5.2, -11.5, 1.8, 4, p.skin); R(3.6, -12.5, 1.8, 3.4, p.skin); }
    else if (pose === "cheer") { R(-5.4, -15, 1.8, 4.2, p.skin); R(3.6, -15, 1.8, 4.2, p.skin); }
    else { const sw = run ? legA * 0.6 : 0; R(-5.2, -11.5 + sw, 1.8, 4, p.skin); R(3.6, -11.5 - sw, 1.8, 4, p.skin); }
    if (isGk) { R(-5.4, -8.2, 2.2, 1.8, "#f8fafc"); R(3.4, -8.2, 2.2, 1.8, "#f8fafc"); }
    // head
    R(-2.6, -17, 5.2, 5, p.skin);
    R(-2.8, -18, 5.6, 2, p.hair);
    R(-2.8, -17, 1, 2.2, p.hair);
    // eye
    R(1, -15.4, 0.9, 0.9, "#111");
    // kicking leg forward
    if (pose === "kick") { R(2.4, -3.2, 4, 1.8, p.skin); R(5.6, -3.4, 1.8, 2, "#111"); }
    ctx.restore();
  }

  function drawBall(ctx, x, y, r, spin) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#111"; ctx.lineWidth = Math.max(1, r * 0.18); ctx.stroke();
    ctx.fillStyle = "#111";
    const a = spin || 0;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25, r * 0.35, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const an = a + i * 2.1;
      ctx.fillRect(Math.cos(an) * r * 0.7 - r * 0.12, Math.sin(an) * r * 0.7 - r * 0.12, r * 0.25, r * 0.25);
    }
    ctx.restore();
  }

  // ---------- Radar ----------
  const RX = 20, RY = 14, RW = 440, RH = 124;
  function radarPos(p) { return { x: RX + (p.x / PW) * RW, y: RY + (p.y / PH) * RH }; }

  function drawRadar() {
    const ctx = rctx;
    rect(ctx, 0, 0, 480, 150, "#000");
    // pitch
    for (let i = 0; i < 10; i++) rect(ctx, RX + i * RW / 10, RY, RW / 10 + 1, RH, i % 2 ? "#2e9b3e" : "#35ad47");
    ctx.strokeStyle = "#e8ffe8"; ctx.lineWidth = 2;
    ctx.strokeRect(RX, RY, RW, RH);
    ctx.beginPath(); ctx.moveTo(RX + RW / 2, RY); ctx.lineTo(RX + RW / 2, RY + RH); ctx.stroke();
    ctx.beginPath(); ctx.arc(RX + RW / 2, RY + RH / 2, 18, 0, Math.PI * 2); ctx.stroke();
    // boxes
    ctx.strokeRect(RX, RY + RH / 2 - 32, 40, 64);
    ctx.strokeRect(RX + RW - 40, RY + RH / 2 - 32, 40, 64);
    ctx.strokeRect(RX, RY + RH / 2 - 16, 16, 32);
    ctx.strokeRect(RX + RW - 16, RY + RH / 2 - 16, 16, 32);
    // goals
    rect(ctx, RX - 6, RY + RH / 2 - 12, 6, 24, "#f8fafc");
    rect(ctx, RX + RW, RY + RH / 2 - 12, 6, 24, "#f8fafc");
    if (!M) return;
    // attack direction indicator
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "bold 10px Cairo, sans-serif";
    ctx.direction = "rtl"; ctx.textAlign = "center";
    const att = M.poss;
    ctx.fillText((att === M.user ? "هجمة " : "هجمة ") + att.def.name + (att.dir === 1 ? " ▶" : " ◀"), 240, 11);
    // players
    M.teams.forEach((t) => t.players.forEach((p) => {
      const q = radarPos(p);
      const kit = t.def.kit;
      ctx.fillStyle = p.role === "gk" ? kit.gk : (t.id === "rma" ? "#ffffff" : "#d6244f");
      ctx.beginPath(); ctx.arc(q.x, q.y, p === M.carrier ? 6 : 5, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = t.id === "rma" ? "#1e3a8a" : "#1d3f9e";
      if (t.id === "bar" && p.role !== "gk") ctx.strokeStyle = "#0b1f5e";
      ctx.stroke();
      if (p === M.carrier) {
        ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(q.x, q.y, 9 + Math.sin(performance.now() / 150) * 1.5, 0, Math.PI * 2); ctx.stroke();
      }
    }));
    // ball
    let bx = M.ball.x, by = M.ball.y;
    if (M.ball.owner) { bx = M.ball.owner.x + M.poss.dir * 12; by = M.ball.owner.y + 4; }
    const b = radarPos({ x: bx, y: by });
    drawBall(ctx, b.x, b.y - (M.ball.z || 0) * 0.1, 3.5, M.clock * 3);
  }

  // ---------- Main viewport backgrounds ----------
  function drawSky(ctx, t) {
    rect(ctx, 0, 0, MW, 70, "#3b6fd8");
    rect(ctx, 0, 40, MW, 30, "#5b8be6");
    // clouds
    for (let i = 0; i < 3; i++) {
      const cx = ((i * 190 + t * 8) % (MW + 80)) - 40;
      rect(ctx, cx, 14 + i * 9, 36, 8, "#f1f5ff"); rect(ctx, cx + 8, 9 + i * 9, 20, 6, "#f1f5ff");
    }
    // stands
    rect(ctx, 0, 62, MW, 44, "#2b2f55");
    for (let y = 66; y < 104; y += 6) {
      for (let x = (y % 12 === 0 ? 0 : 3); x < MW; x += 6) {
        const k = (x * 7 + y * 13) % 5;
        rect(ctx, x, y, 4, 4, ["#f8fafc", "#f87171", "#facc15", "#93c5fd", "#e2e8f0"][k]);
      }
    }
    rect(ctx, 0, 104, MW, 6, "#111827");
  }

  function drawSidePitch(ctx, scroll) {
    for (let i = -1; i < 14; i++) {
      const x = i * 40 - ((scroll || 0) % 80);
      rect(ctx, x, 110, 40, MH - 110 - 52, i % 2 ? "#2e9b3e" : "#35ad47");
    }
    rect(ctx, 0, 110, MW, 2, "#e8ffe8");
  }

  function drawDialogBox(ctx) {
    const top = MH - 52;
    rect(ctx, 0, top, MW, 52, "#000");
    ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 3;
    ctx.strokeRect(5, top + 4, MW - 10, 44);
    ctx.fillStyle = "#fff";
    ctx.font = "800 15px Cairo, sans-serif";
    ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    const lines = M ? M.commentary.slice(-2) : [];
    lines.forEach((l, i) => {
      ctx.fillStyle = i === lines.length - 1 ? "#fff" : "#93c5fd";
      ctx.fillText(l, MW - 16, top + (lines.length === 1 ? 26 : 16 + i * 19), MW - 32);
    });
    // blinking arrow
    if (M && M.phase === "menu" && Math.floor(performance.now() / 400) % 2 === 0) {
      ctx.fillStyle = "#fde047"; ctx.fillText("▼", 22, top + 36);
    }
  }

  function speedLines(ctx, cx, cy, t, col, n) {
    ctx.save();
    ctx.strokeStyle = col || "rgba(255,255,255,0.8)";
    for (let i = 0; i < (n || 40); i++) {
      const a = (i / (n || 40)) * Math.PI * 2 + (i % 3) * 0.07;
      const r1 = 70 + ((i * 37 + Math.floor(t * 600)) % 90);
      const r2 = r1 + 60 + (i % 4) * 30;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function lightning(ctx, x1, y1, x2, y2, col) {
    ctx.strokeStyle = col || "#fef08a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x1, y1);
    const segs = 6;
    for (let i = 1; i < segs; i++) {
      ctx.lineTo(lerp(x1, x2, i / segs) + rnd(-14, 14), lerp(y1, y2, i / segs) + rnd(-14, 14));
    }
    ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke();
  }

  function nameTag(ctx, text, x, y, col) {
    ctx.font = "800 12px Cairo, sans-serif"; ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 10;
    rect(ctx, x - w / 2, y - 9, w, 17, "rgba(0,0,0,0.7)");
    ctx.fillStyle = col || "#fff";
    ctx.fillText(text, x, y);
  }

  // side-view camera: maps pitch x to screen
  function sideCamera() {
    const c = M.carrier || M.user.players[0];
    const focus = M.scene && M.scene.focus ? M.scene.focus : c;
    return clamp(focus.x, 170, PW - 170);
  }

  function drawRunScene(ctx, t) {
    const cam = sideCamera();
    drawSky(ctx, M.clock);
    drawSidePitch(ctx, cam * 0.4);
    const groundY = MH - 52 - 18;
    const sx = (px) => MW / 2 + (px - cam) * 0.62;
    const sy = (py) => groundY - 40 + (py / PH) * 50;
    // goal if visible
    [0, PW].forEach((gx) => {
      const x = sx(gx);
      if (x > -60 && x < MW + 60) {
        const dir = gx === 0 ? -1 : 1;
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, groundY + 8); ctx.lineTo(x, groundY - 62); ctx.lineTo(x + dir * 26, groundY - 62); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 1;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + dir * i * 5, groundY - 62); ctx.lineTo(x + dir * i * 5, groundY + 8); ctx.stroke(); }
      }
    });
    // collect & sort by y for depth
    const list = [];
    M.teams.forEach((tm) => tm.players.forEach((p) => list.push(p)));
    list.sort((a, b) => a.y - b.y);
    list.forEach((p) => {
      const x = sx(p.x), y = sy(p.y);
      if (x < -30 || x > MW + 30) return;
      const tm = p.side === "L" ? M.user : M.opp;
      const moving = M.phase === "run";
      drawPlayer(ctx, x, y, p, { s: 3, dir: tm.dir, pose: moving ? "run" : "stand" });
      if (p === M.carrier) nameTag(ctx, p.short, x, y - 66, "#fde047");
    });
    // ball
    const b = M.ball.owner || M.carrier;
    if (b) {
      const tm = M.poss;
      drawBall(ctx, sx(b.x + tm.dir * 16), sy(b.y) - 4 + Math.abs(Math.sin(b.anim * 2)) * -3, 5, b.anim);
    }
    // face-off marker
    if (M.scene && M.scene.type === "faceoff") {
      const d = M.scene.defender;
      if (Math.floor(t * 6) % 2 === 0) {
        ctx.font = "900 30px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 4;
        const fx = d ? (sx(d.x) + sx(M.scene.focus.x)) / 2 : MW / 2;
        ctx.strokeText("! مواجهة", fx, 140); ctx.fillText("! مواجهة", fx, 140);
      }
    }
  }

  function drawFaceoffClose(ctx, t, attacker, defender, label) {
    // dramatic close-up: dark background with speed lines, big sprites
    rect(ctx, 0, 0, MW, MH - 52, "#0b1240");
    speedLines(ctx, MW / 2, 120, t * 0.3, "rgba(147,197,253,0.35)", 36);
    const groundY = MH - 52 - 22;
    rect(ctx, 0, groundY, MW, 22, "#2e9b3e");
    const attDir = attacker.side === "L" ? 1 : -1;
    const ax = MW / 2 - attDir * 80, dx = MW / 2 + attDir * 80;
    drawPlayer(ctx, ax, groundY + 4, attacker, { s: 7, dir: attDir, pose: "run", anim: t * 8 });
    if (defender) drawPlayer(ctx, dx, groundY + 4, defender, { s: 7, dir: -attDir, pose: "stand" });
    drawBall(ctx, ax + attDir * 34, groundY - 2, 10, t * 4);
    nameTag(ctx, attacker.short, ax, 40, "#fde047");
    if (defender) nameTag(ctx, defender.short, dx, 40, "#fca5a5");
    ctx.font = "900 34px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.direction = "rtl";
    ctx.lineWidth = 5; ctx.strokeStyle = "#000";
    ctx.strokeText(label || "مواجهة!", MW / 2, 92); ctx.fillStyle = "#fff"; ctx.fillText(label || "مواجهة!", MW / 2, 92);
  }

  function drawDribbleScene(ctx, t, sc) {
    const c = sc.c, d = sc.defender;
    drawFaceoffClose(ctx, t, c, d, sc.type === "superdribble" ? c.special + " " + c.icon : "مراوغة!");
    const groundY = MH - 52 - 18;
    const attDir = c.side === "L" ? 1 : -1;
    // overlay motion: dribbler moves across
    const k = clamp(t / 1.2, 0, 1);
    rect(ctx, 0, 0, MW, MH - 52, "#0b1240");
    if (sc.type === "superdribble") speedLines(ctx, MW / 2, 120, t, "rgba(251,146,60,0.7)", 48);
    else speedLines(ctx, MW / 2, 120, t * 0.4, "rgba(147,197,253,0.35)", 30);
    rect(ctx, 0, groundY, MW, MH - 52 - groundY, "#2e9b3e");
    const startX = MW / 2 - attDir * 120;
    const cx = sc.ok ? startX + attDir * k * 260 : startX + attDir * Math.min(k, 0.5) * 200;
    drawPlayer(ctx, cx, groundY + 4, c, { s: 6, dir: attDir, pose: "run", anim: t * 12 });
    drawBall(ctx, cx + attDir * 30, groundY - 2, 9, t * 10);
    if (d) {
      const tackled = !sc.ok && k > 0.5;
      drawPlayer(ctx, MW / 2 + attDir * 40 + (tackled ? -attDir * 10 : 0), groundY + 4, d, { s: 6, dir: -attDir, pose: tackled || (sc.def === "tackle" && k > 0.45) ? "slide" : "stand" });
    }
    if (sc.type === "superdribble" && Math.random() < 0.5) lightning(ctx, cx, groundY - 90, cx + rnd(-40, 40), groundY - 20, "#fdba74");
  }

  function drawPassScene(ctx, t, sc) {
    drawSky(ctx, M.clock);
    drawSidePitch(ctx, t * 60);
    const groundY = MH - 52 - 18;
    const team = sc.c.side === "L" ? M.user : M.opp;
    const dir = team.dir;
    const px0 = MW / 2 - dir * 150;
    const rx = MW / 2 + dir * 140;
    drawPlayer(ctx, px0, groundY + 10, sc.c, { s: 4, dir, pose: t < 0.3 ? "kick" : "run", anim: t * 8 });
    drawPlayer(ctx, rx, groundY - 6, sc.recv, { s: 4, dir, pose: "run", anim: t * 8 });
    if (sc.defender) drawPlayer(ctx, MW / 2 + (sc.ok ? dir * 20 : 0), groundY + 22, sc.ok ? sc.defender : (sc.interceptor || sc.defender), { s: 4, dir: -dir, pose: !sc.ok && t > 0.6 ? "slide" : "run", anim: t * 6 });
    const k = clamp(t / 0.9, 0, 1);
    let bx = lerp(px0 + dir * 16, rx - dir * 14, k), by = groundY - 10 - Math.sin(k * Math.PI) * 50;
    if (sc.type === "onetwo" && t > 0.9) {
      const k2 = clamp((t - 0.9) / 0.6, 0, 1);
      bx = lerp(rx - dir * 14, px0 + dir * 120, k2); by = groundY - 6;
    }
    if (!sc.ok && t > 0.7 && sc.defender) { bx = MW / 2; }
    if (sc.super) { speedLines(ctx, MW / 2, 120, t * 0.3, "rgba(253,224,71,0.45)", 30); }
    drawBall(ctx, bx, by, 7, t * 12);
    nameTag(ctx, sc.type === "onetwo" ? "ون-تو 🔁" : sc.super ? sc.c.special + " 🎯" : "تمرير 👟", MW / 2, 130, "#fde047");
  }

  function drawShotScene(ctx, t, sc) {
    const shot = sc.shot, c = shot.shooter;
    const dir = c.side === "L" ? 1 : -1;
    drawSky(ctx, M.clock);
    drawSidePitch(ctx, 0);
    const groundY = MH - 52 - 18;
    const cx = MW / 2 - dir * 60;
    const k = clamp(t / 0.7, 0, 1);
    drawPlayer(ctx, cx - dir * (1 - k) * 40, groundY + 6, c, { s: 5, dir, pose: k > 0.8 ? "kick" : "run", anim: t * 10 });
    if (shot.blocked && t > 0.7 && shot.defender) {
      drawPlayer(ctx, cx + dir * 70, groundY + 6, shot.defender, { s: 5, dir: -dir, pose: "slide" });
    } else if (shot.defender) {
      drawPlayer(ctx, cx + dir * 90, groundY + 6, shot.defender, { s: 5, dir: -dir, pose: "run", anim: t * 8 });
    }
    const bk = clamp((t - 0.55) / 0.6, 0, 1);
    drawBall(ctx, cx + dir * 24 + dir * bk * 120, groundY - 2 - bk * 40, 8, t * 14);
    nameTag(ctx, "تسديد! ⚽", MW / 2, 130, "#fde047");
  }

  function drawShotFlight(ctx, t, sc) {
    const shot = sc.shot;
    rect(ctx, 0, 0, MW, MH - 52, shot.super ? "#1e0b3a" : "#0b1240");
    speedLines(ctx, MW / 2, 120, t, shot.super ? "rgba(251,191,36,0.8)" : "rgba(255,255,255,0.5)", shot.super ? 60 : 36);
    const dir = shot.team.dir;
    const k = clamp(t / 0.9, 0, 1);
    const bx = dir === 1 ? lerp(60, 420, k) : lerp(420, 60, k);
    const by = 150 - Math.sin(k * Math.PI) * 40;
    for (let i = 1; i < 8; i++) {
      const tx = bx - dir * i * 16;
      ctx.globalAlpha = 0.5 - i * 0.06;
      drawBall(ctx, tx, by + i * 2, 12 - i * 0.6, t * 10);
    }
    ctx.globalAlpha = 1;
    if (shot.super && Math.random() < 0.7) lightning(ctx, bx - dir * 60, by + rnd(-50, 50), bx, by);
    drawBall(ctx, bx, by, shot.super ? 16 : 12, t * 20);
  }

  function drawSuperCharge(ctx, t, sc) {
    const c = sc.shot.shooter;
    const dir = c.side === "L" ? 1 : -1;
    const fx = c.fx;
    const bg = fx === "rocket" ? "#1a0b2e" : fx === "falcon" ? "#082f49" : fx === "curve" ? "#0f172a" : fx === "leftfoot" ? "#3b0764" : fx === "sniper" ? "#1c1917" : "#172554";
    rect(ctx, 0, 0, MW, MH - 52, bg);
    speedLines(ctx, MW / 2, 120, t, fx === "leftfoot" || fx === "captain" ? "rgba(248,113,113,0.75)" : "rgba(253,224,71,0.7)", 56);
    const groundY = MH - 52 - 20;
    rect(ctx, 0, groundY, MW, 20, "#2e9b3e");
    // aura
    const pulse = 50 + Math.sin(t * 14) * 8;
    ctx.strokeStyle = "rgba(253,224,71,0.6)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(MW / 2 - dir * 30, groundY - 50, pulse, pulse * 1.2, 0, 0, Math.PI * 2); ctx.stroke();
    drawPlayer(ctx, MW / 2 - dir * 30, groundY + 4 - Math.abs(Math.sin(t * 6)) * 30, c, { s: 8, dir, pose: t > 0.9 ? "kick" : "run", anim: t * 10 });
    drawBall(ctx, MW / 2 + dir * 30, groundY - 4, 12, t * 10);
    if (Math.random() < 0.6) lightning(ctx, rnd(0, MW), 0, MW / 2 - dir * 30 + rnd(-30, 30), groundY - 60, fx === "rocket" ? "#a5f3fc" : "#fef08a");
    // big skill name
    ctx.font = "900 30px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.direction = "rtl";
    ctx.lineWidth = 6; ctx.strokeStyle = "#000";
    const label = c.special + " " + c.icon;
    ctx.strokeText(label, MW / 2, 50); ctx.fillStyle = "#fde047"; ctx.fillText(label, MW / 2, 50);
    nameTag(ctx, c.short, MW / 2 - dir * 30 + dir * 120, 86, "#fff");
  }

  // Goal-front view (keeper showdown)
  function drawGoalFront(ctx, t, shot, stage) {
    // sky & stands
    rect(ctx, 0, 0, MW, 60, "#3b6fd8");
    rect(ctx, 0, 30, MW, 40, "#2b2f55");
    for (let y = 34; y < 68; y += 6) for (let x = (y % 12 ? 3 : 0); x < MW; x += 6) rect(ctx, x, y, 4, 4, ["#f8fafc", "#f87171", "#facc15", "#93c5fd"][(x + y) % 4]);
    // goal
    const gx = 70, gy = 72, gw = 340, gh = 120;
    const ripple = stage === "goal" ? Math.sin(t * 30) * 4 : 0;
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1;
    for (let x = gx; x <= gx + gw; x += 14) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + ripple * ((x - gx) / gw - 0.5), gy + gh); ctx.stroke(); }
    for (let y = gy; y <= gy + gh; y += 14) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y + ripple * 0.3); ctx.stroke(); }
    rect(ctx, gx - 6, gy - 6, gw + 12, 7, "#fff");
    rect(ctx, gx - 6, gy - 6, 7, gh + 6, "#fff");
    rect(ctx, gx + gw - 1, gy - 6, 7, gh + 6, "#fff");
    // ground
    for (let i = 0; i < 8; i++) rect(ctx, 0, gy + gh + i * 8, MW, 8, i % 2 ? "#2e9b3e" : "#35ad47");
    return { gx, gy, gw, gh };
  }

  function drawGkScene(ctx, t, sc) {
    const shot = sc.shot, gk = shot.gk || gkOf(other(shot.team));
    const stage = sc.phase === "result" ? (shot.result || "save") : "ready";
    const g = drawGoalFront(ctx, t, shot, stage === "goal" ? "goal" : "");
    const groundY = g.gy + g.gh;
    const cx = MW / 2;
    if (sc.phase !== "result") {
      // keeper ready, bouncing
      drawPlayer(ctx, cx, groundY + 6 + Math.sin(t * 10) * 2, gk, { s: 5, dir: 1, pose: "stand" });
      // ball approaching from bottom
      const k = clamp(t / 0.5, 0, 1);
      drawBall(ctx, cx + 60, MH - 60 - k * 10, 10 + k * 4, t * 10);
      nameTag(ctx, gk.short + " يستعد!", cx, g.gy + 20, "#fde047");
      return;
    }
    const k = clamp(t / 0.8, 0, 1);
    const side = shot.side || (shot._side = pick([-1, 1]));
    if (shot.result === "goal") {
      // keeper dives wrong way
      ctx.save();
      drawDive(ctx, cx - side * k * 110, groundY + 4 - Math.sin(k * Math.PI) * 30, gk, -side);
      ctx.restore();
      const bx = cx + side * 110, by = lerp(MH - 60, g.gy + 40, k);
      if (shot.super) speedLines(ctx, bx, by, t, "rgba(253,224,71,0.7)", 40);
      drawBall(ctx, bx, by, lerp(16, 9, k), t * 20);
    } else if (shot.result === "save") {
      drawDive(ctx, cx + side * k * 90, groundY + 4 - Math.sin(k * Math.PI) * 34, gk, side);
      const bx = cx + side * 90 + side * 20, by = groundY - 30 - Math.sin(k * Math.PI) * 20;
      if (shot.caught) drawBall(ctx, bx, by, 9, 0);
      else { const kk = clamp((t - 0.6) / 0.6, 0, 1); drawBall(ctx, bx + side * kk * 120, by - kk * 80, 9, t * 10); }
      if (shot.gkChoice === "special" && Math.random() < 0.6) lightning(ctx, cx, 0, cx + side * 90, groundY - 30, "#a5f3fc");
    } else {
      drawPlayer(ctx, cx, groundY + 6, gk, { s: 5, dir: side, pose: "stand" });
      drawBall(ctx, g.gx + g.gw + 30, lerp(MH - 60, g.gy + 20, k), 10, t * 10);
    }
  }

  function drawDive(ctx, x, y, gk, dir) {
    const kit = TEAMS[gk.teamId].kit;
    const s = 5;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(dir, 1);
    const R = (a, b, w, h, c) => rect(ctx, a * s, b * s, w * s, h * s, c);
    R(-9, -3.2, 3.2, 2, gk.skin);
    R(-9.4, -3.4, 1.4, 2.4, "#111");
    R(-8, -5.2, 3, 1.8, gk.skin);
    R(-6, -5.6, 3.2, 3.4, kit.gkShorts);
    R(-3, -6.4, 6, 4, kit.gk);
    R(2.6, -8.2, 4.2, 1.8, gk.skin);
    R(6.4, -8.8, 2, 2.4, "#f8fafc");
    R(3, -6.2, 3.6, 3.6, gk.skin);
    R(3, -6.8, 3.6, 1.2, gk.hair);
    R(5.6, -5, 0.8, 0.8, "#111");
    ctx.restore();
  }

  function drawGoalScene(ctx, t, sc) {
    const shot = sc.shot;
    const g = drawGoalFront(ctx, t, shot, "goal");
    const groundY = g.gy + g.gh;
    const gk = shot.gk || gkOf(other(shot.team));
    drawDive(ctx, MW / 2 - 120, groundY + 6, gk, -1);
    const k = clamp(t / 0.5, 0, 1);
    drawBall(ctx, MW / 2 + 80, lerp(MH - 60, g.gy + 70, k) + (t > 0.5 ? Math.abs(Math.sin(t * 8)) * 10 : 0), 9, t * 10);
    // celebration: scorer jumping
    const c = shot.shooter;
    drawPlayer(ctx, 60, MH - 60 - Math.abs(Math.sin(t * 6)) * 26, c, { s: 5, dir: 1, pose: "cheer" });
    if (Math.random() < 0.5) { for (let i = 0; i < 6; i++) rect(ctx, rnd(0, MW), rnd(0, 180), 4, 4, pick(["#fde047", "#f472b6", "#60a5fa", "#fff"])); }
  }

  function drawKickoffScene(ctx, t) {
    drawRunScene(ctx, t);
  }

  function drawPenScene(ctx, t, sc) {
    const taker = sc.taker;
    const shot = { super: sc.sup };
    const stage = sc.stage === "result" && sc.goal ? "goal" : "";
    const g = drawGoalFront(ctx, t, shot, stage);
    const groundY = g.gy + g.gh;
    const gkTeam = sc.side === "user" ? M.opp : M.user;
    const gk = gkOf(gkTeam);
    const dirMap = { L: -1, C: 0, R: 1 };
    if (sc.stage === "ready" || sc.stage === "run") {
      drawPlayer(ctx, MW / 2, groundY + 6, gk, { s: 5, dir: 1, pose: "stand" });
      drawPlayer(ctx, MW / 2 - 20, MH - 58, taker, { s: 5, dir: 1, pose: sc.stage === "run" ? "run" : "stand", anim: t * 8 });
      drawBall(ctx, MW / 2 + 30, groundY + 40, 8, 0);
    } else {
      const k = clamp(t / 0.7, 0, 1);
      const gd = dirMap[sc.gkDir] || 0;
      const bd = dirMap[sc.dir] || 0;
      if (gd === 0) drawPlayer(ctx, MW / 2, groundY + 6, gk, { s: 5, dir: 1, pose: "stand" });
      else drawDive(ctx, MW / 2 + gd * k * 110, groundY + 6 - Math.sin(k * Math.PI) * 30, gk, gd);
      drawPlayer(ctx, MW / 2 - 60, MH - 58, taker, { s: 5, dir: 1, pose: "kick" });
      const tx = MW / 2 + bd * 120, ty = g.gy + (bd === 0 ? 70 : 36);
      const bx = lerp(MW / 2 + 30, tx, k), by = lerp(groundY + 40, ty, k);
      if (sc.sup) speedLines(ctx, bx, by, t, "rgba(253,224,71,0.7)", 30);
      if (sc.stage === "result" && !sc.goal) {
        drawBall(ctx, bx + bd * 20, by + (t > 0.7 ? (t - 0.7) * 60 : 0), 9, t * 8);
      } else drawBall(ctx, bx, by, lerp(12, 8, k), t * 16);
    }
    // penalty score
    if (M.pens) {
      ctx.font = "800 13px Cairo, sans-serif"; ctx.direction = "rtl"; ctx.textAlign = "center";
      nameTag(ctx, "الترجيح: " + M.user.def.short + " " + M.user.penScore + " - " + M.opp.penScore + " " + M.opp.def.short, MW / 2, 16, "#fde047");
    }
  }

  function drawMain(dt) {
    const ctx = mctx;
    ctx.save();
    if (M && M.shake > 0) { ctx.translate(rnd(-4, 4), rnd(-4, 4)); M.shake -= dt; }
    rect(ctx, 0, 0, MW, MH, "#000");
    if (!M) { rect(ctx, 0, 0, MW, MH, "#050a2a"); ctx.restore(); return; }
    const sc = M.scene || { type: "run", t: 0 };
    sc.t = (sc.t || 0) + dt;
    const t = sc.t;
    switch (sc.type) {
      case "faceoff": drawFaceoffClose(ctx, t, sc.focus || M.carrier, sc.defender, "مواجهة!"); break;
      case "dribble": case "superdribble": drawDribbleScene(ctx, t, sc); break;
      case "pass": case "onetwo": drawPassScene(ctx, t, sc); break;
      case "shot": drawShotScene(ctx, t, sc); break;
      case "shotflight": case "superflight": drawShotFlight(ctx, t, sc); break;
      case "supercharge": drawSuperCharge(ctx, t, sc); break;
      case "gkready": case "gkdive": drawGkScene(ctx, t, sc); break;
      case "goal": drawGoalScene(ctx, t, sc); break;
      case "pen": drawPenScene(ctx, t, sc); break;
      default: drawRunScene(ctx, t);
    }
    if (M.flash > 0) { ctx.fillStyle = "rgba(255,255,255," + clamp(M.flash * 1.6, 0, 0.9) + ")"; ctx.fillRect(0, 0, MW, MH - 52); M.flash -= dt; }
    drawDialogBox(ctx);
    ctx.restore();
  }

  // ---------------- Main loop ----------------
  let last = performance.now();
  let hudT = 0;
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (M && !M.ended) {
      if ((M.phase === "run" || M.phase === "menu") && !M.pens && M.halfTime < HALF_SECONDS + 0.01) {
        M.clock += dt; M.halfTime += dt;
      }
      if (M.phase === "run") {
        updateRun(dt);
      } else if (M.phase === "seq") {
        advanceSeq(dt);
      }
      updateCommentary(dt);
      if (M.bannerT > 0) { M.bannerT -= dt; if (M.bannerT <= 0) els.banner.hidden = true; }
      checkClock();
      hudT += dt;
      if (hudT > 0.25) { hudT = 0; els.sbClock.textContent = clockString(); renderGuts(); }
    } else if (M && M.ended) {
      updateCommentary(dt);
      if (M.bannerT > 0) { M.bannerT -= dt; if (M.bannerT <= 0) els.banner.hidden = true; }
    }
    drawRadar();
    drawMain(dt);
    requestAnimationFrame(frame);
  }

  // ---------------- Init ----------------
  initGate();
  updateMute();
  showRecord();
  requestAnimationFrame(frame);

  // Debug/testing hook
  window.__retro = {
    get M() { return M; },
    start: startMatch,
    unlock() { store.set(LS.follow, "1"); setUnlocked(true); },
    action: requestAction,
    choose: chooseOption,
    state() {
      if (!M) return null;
      return { phase: M.phase, half: M.half, clock: clockString(), score: [M.user.score, M.opp.score], poss: M.poss.id, carrier: M.carrier && M.carrier.short, menu: M.menu && M.menu.kind, scene: M.scene && M.scene.type, pens: !!M.pens, ended: M.ended, halfTime: M.halfTime };
    }
  };
})();
