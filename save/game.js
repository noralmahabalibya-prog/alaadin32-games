/* صدّ ركلات الجزاء — Penalty Save */
(function () {
  "use strict";

  // ---------------- Keepers ----------------
  const KEEPERS = [
    { id: "courtois", name: "تيبو كورتوا", num: 1, flag: "🇧🇪", country: "بلجيكا", style: "العملاق صاحب الأذرع الطويلة", en: { name: "Thibaut Courtois", country: "Belgium", style: "The giant with the long arms" }, es: { name: "Thibaut Courtois", country: "Bélgica", style: "El gigante de brazos largos" }, shirt: "#111827", shirt2: "#f97316", shorts: "#111827", gloves: "#f97316", skin: "#f1c9a5", hair: "#6b4a2b" },
    { id: "lunin", name: "أندريه لونين", num: 13, flag: "🇺🇦", country: "أوكرانيا", style: "«لن أسمح لك بالتسجيل»", en: { name: "Andriy Lunin", country: "Ukraine", style: "“I won't let you score”" }, es: { name: "Andriy Lunin", country: "Ucrania", style: "«No te dejaré marcar»" }, shirt: "#3ddc84", shirt2: "#0f5132", shorts: "#0f5132", gloves: "#f97316", skin: "#ecc09c", hair: "#6b4a2b" },
    { id: "martinez", name: "إيميليانو مارتينيز", num: 23, flag: "🇦🇷", country: "الأرجنتين", style: "بطل ركلات الترجيح", en: { name: "Emiliano Martínez", country: "Argentina", style: "Penalty shootout hero" }, es: { name: "Emiliano Martínez", country: "Argentina", style: "Héroe de las tandas de penaltis" }, shirt: "#7c3aed", shirt2: "#fde047", shorts: "#1f1147", gloves: "#fde047", skin: "#d8a57c", hair: "#2b1d12" },
    { id: "buffon", name: "جانلويجي بوفون", num: 1, flag: "🇮🇹", country: "إيطاليا", style: "الأسطورة الإيطالية", en: { name: "Gianluigi Buffon", country: "Italy", style: "The Italian legend" }, es: { name: "Gianluigi Buffon", country: "Italia", style: "La leyenda italiana" }, shirt: "#facc15", shirt2: "#1f2937", shorts: "#1f2937", gloves: "#22c55e", skin: "#e0ac82", hair: "#2b1d12" },
    { id: "joangarcia", name: "خوان غارسيا", num: 1, flag: "🇪🇸", country: "إسبانيا", style: "ردة فعل خارقة", en: { name: "Joan García", country: "Spain", style: "Lightning reflexes" }, es: { name: "Joan García", country: "España", style: "Reflejos increíbles" }, shirt: "#0ea5e9", shirt2: "#0f172a", shorts: "#0f172a", gloves: "#38bdf8", skin: "#ecc39f", hair: "#3b2716" },
    { id: "trafford", name: "جيمس ترافورد", num: 1, flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", country: "إنجلترا", style: "متخصّص ركلات الجزاء", en: { name: "James Trafford", country: "England", style: "Penalty specialist" }, es: { name: "James Trafford", country: "Inglaterra", style: "Especialista en penaltis" }, shirt: "#22c55e", shirt2: "#111827", shorts: "#111827", gloves: "#ffffff", skin: "#f5d0b5", hair: "#c29258" },
    { id: "bono", name: "ياسين بونو", num: 1, flag: "🇲🇦", country: "المغرب", style: "بطل ركلات الترجيح", en: { name: "Yassine Bounou", country: "Morocco", style: "Shootout hero" }, es: { name: "Yassine Bounou", country: "Marruecos", style: "Héroe de los penaltis" }, shirt: "#c8102e", shirt2: "#006233", shorts: "#006233", gloves: "#fde047", skin: "#c88f62", hair: "#1a120c" }
  ];

  // ---------------- Takers ----------------
  const TAKERS = [
    { id: "messi", name: "ليونيل ميسي", en: "Lionel Messi", es: "Lionel Messi", num: 10, flag: "🇦🇷", shirt: "#75AADB", shirt2: "#ffffff", shorts: "#1b2a4a", stripes: true, skin: "#e0ac82", hair: "#4a2f1b", power: 0.95 },
    { id: "ronaldo", name: "كريستيانو رونالدو", en: "Cristiano Ronaldo", es: "Cristiano Ronaldo", num: 7, flag: "🇵🇹", shirt: "#c8102e", shirt2: "#0b6b3a", shorts: "#0b6b3a", skin: "#d9a276", hair: "#1c120c", power: 1.15 },
    { id: "mbappe", name: "كيليان مبابي", en: "Kylian Mbappé", es: "Kylian Mbappé", num: 9, flag: "🇫🇷", shirt: "#1d3f8f", shirt2: "#ffffff", shorts: "#ffffff", skin: "#8d5a3b", hair: "#15100c", power: 1.1 },
    { id: "haaland", name: "إيرلينغ هالاند", en: "Erling Haaland", es: "Erling Haaland", num: 9, flag: "🇳🇴", shirt: "#ba0c2f", shirt2: "#00205b", shorts: "#ffffff", skin: "#f1c9a5", hair: "#e8d38a", power: 1.2 },
    { id: "salah", name: "محمد صلاح", en: "Mohamed Salah", es: "Mohamed Salah", num: 11, flag: "🇪🇬", shirt: "#c8102e", shirt2: "#111111", shorts: "#111111", skin: "#a86b45", hair: "#1a120c", power: 1.0 },
    { id: "vini", name: "فينيسيوس جونيور", en: "Vinícius Júnior", es: "Vinícius Júnior", num: 7, flag: "🇧🇷", shirt: "#f7d417", shirt2: "#1f9d4d", shorts: "#1d3f8f", skin: "#7a4a2e", hair: "#15100c", power: 1.0 },
    { id: "bellingham", name: "جود بيلينغهام", en: "Jude Bellingham", es: "Jude Bellingham", num: 5, flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", shirt: "#ffffff", shirt2: "#1d3f8f", shorts: "#ffffff", skin: "#8d5a3b", hair: "#15100c", power: 1.0 },
    { id: "neymar", name: "نيمار", en: "Neymar", es: "Neymar", num: 10, flag: "🇧🇷", shirt: "#f7d417", shirt2: "#1f9d4d", shorts: "#1d3f8f", skin: "#b97a50", hair: "#2a1a10", power: 0.9 },
    { id: "lewa", name: "روبرت ليفاندوفسكي", en: "Robert Lewandowski", es: "Robert Lewandowski", num: 9, flag: "🇵🇱", shirt: "#ffffff", shirt2: "#dc143c", shorts: "#dc143c", skin: "#ecc09c", hair: "#6b4a2b", power: 1.0 },
    { id: "palmer", name: "كول بالمر", en: "Cole Palmer", es: "Cole Palmer", num: 20, flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", shirt: "#ffffff", shirt2: "#1d3f8f", shorts: "#1d3f8f", skin: "#f1c9a5", hair: "#6b4a2b", power: 0.9 },
    { id: "raphinha", name: "رافينها", en: "Raphinha", es: "Raphinha", num: 11, flag: "🇧🇷", shirt: "#ffdf00", shirt2: "#009c3b", shorts: "#002776", skin: "#c88a5b", hair: "#1a120c", power: 1.05 },
    { id: "debruyne", name: "كيفن دي بروين", en: "Kevin De Bruyne", es: "Kevin De Bruyne", num: 7, flag: "🇧🇪", shirt: "#c8102e", shirt2: "#fdda24", shorts: "#111111", skin: "#f5d0b5", hair: "#d98b3c", power: 1.1 },
    { id: "bernardo", name: "بيرناردو سيلفا", en: "Bernardo Silva", es: "Bernardo Silva", num: 20, flag: "🇵🇹", shirt: "#c8102e", shirt2: "#006847", shorts: "#006847", skin: "#ecc39f", hair: "#2b1d12", power: 0.9 }
  ];

  // Dive zones in goal-local coords (x: 0 left .. 1 right, y: 0 top .. 1 bottom)
  const ZONES = {
    tl: { x: 0.15, y: 0.27, label: "يسار فوق" },
    bl: { x: 0.15, y: 0.76, label: "يسار تحت" },
    c:  { x: 0.50, y: 0.55, label: "وسط" },
    tr: { x: 0.85, y: 0.27, label: "يمين فوق" },
    br: { x: 0.85, y: 0.76, label: "يمين تحت" }
  };
  const ZONE_KEYS = ["tl", "bl", "c", "tr", "br"];
  const KEYMAP = { KeyQ: "tl", KeyA: "bl", KeyW: "c", ArrowUp: "c", Space: "c", KeyS: "c", KeyE: "tr", KeyD: "br",
    Digit1: "tl", Digit2: "bl", Digit3: "c", Digit4: "tr", Digit5: "br",
    ArrowLeft: "bl", ArrowRight: "br" };

  const LS = { best: "penalty_save_best", mute: "penalty_save_muted", follow: "penalty_save_followed_x", keeper: "penalty_save_keeper", lang: "penalty_save_lang" };

  // ---------------- DOM ----------------
  const $ = (id) => document.getElementById(id);
  const els = {
    saves: $("saves"), best: $("best"), lives: $("lives"), mute: $("muteBtn"), bestSelect: $("bestSelect"),
    select: $("selectScreen"), play: $("playScreen"), result: $("resultScreen"),
    gate: $("followGate"), followBtn: $("followXBtn"), followStatus: $("followStatus"),
    grid: $("keepersGrid"), takersRow: $("takersRow"),
    keeperBar: $("keeperBar"), takerHud: $("takerHud"), canvas: $("game"), banner: $("banner"), flash: $("flash"),
    pad: $("divePad"), hint: $("hint"), back: $("backBtn"),
    card: $("resultCard"), rReason: $("resultReason"), rKeeper: $("resultKeeper"), rLine: $("resultLine"),
    resSaves: $("resSaves"), resBest: $("resBest"), newBest: $("newBest"), retry: $("retryBtn"), change: $("changeBtn"), share: $("shareBtn")
  };
  const ctx = els.canvas.getContext("2d");

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(k, String(v)); } catch (_) {} }
  };

  // ---------------- Languages (ar default, en, es) ----------------
  const I18N = {
    ar: {
      title: "صدّ ركلات الجزاء", docTitle: "صدّ ركلات الجزاء 🧤⚽",
      desc: "صدّ ركلات الجزاء — أنت الحارس! اقرأ ميلان المنفّذ واغطس في الزاوية الصحيحة قبل أن يسدّد ميسي ورونالدو ومبابي وغيرهم.",
      saves: "الصدّات", best: "الأفضل", lives: "الأرواح",
      mute: "كتم الصوت", unmute: "تشغيل الصوت",
      hook: "أنت الحارس! راقب ميلان جسم المنفّذ ونظرته، واغطس في الزاوية الصحيحة قبل أن يسدّد 👀🧤<br>كل هدف يدخل مرماك يكلّفك روحاً… 3 أهداف وتنتهي المباراة 💔",
      followMsg: "لفتح اللعبة واختيار حارسك، تابع حسابنا على X أولاً 👇", followBtn: "متابعة", onX: "على 𝕏",
      checking: "جاري التحقق من المتابعة...", unlocked: "✅ تم التحقق! جاري فتح اللعبة...",
      chooseKeeper: "اختر حارسك", keepersCount: "7 حراس", keepersList: "قائمة الحراس",
      takersTitle: "المنفّذون", takersCount: "13 نجماً", bestLine: "أفضل عدد صدّات:",
      canvasLabel: "مرمى ركلة الجزاء", diveZones: "زوايا الغطس",
      zone_tl: "يسار فوق", zone_tr: "يمين فوق", zone_bl: "يسار تحت", zone_br: "يمين تحت", zone_c: "وسط",
      hintIdle: "المس زاوية المرمى أو استخدم الأزرار لتغطس 🧤",
      hintEarly: "راقب ميلان جسم المنفّذ… ثم المس الزاوية التي سيذهب إليها 👀",
      hintDive: "غطست {zone}! 🧤",
      yourKeeper: "🧤 حارسك: {name} (#{num})",
      roundInfo: "⚽ الركلة {round} — المنفّذ: <b>{taker}</b>",
      introText: "استعد… المنفّذ سيتحرك قريباً 👀",
      bannerSave: "تصدي رائع! 🧤🔥", bannerTip: "صدّ بأطراف الأصابع! 🧤✨",
      bannerGoal: "هدف! ⚽💔", bannerNoDive: "هدف! لم تغطس ⚽💔",
      gameOver: "انتهت المباراة!", reason: "دخلت 3 أهداف في مرماك", reasonLast: " — آخرها من {name}",
      line0: "ولا صدّة واحدة… النجوم لم يرحموا! 😅", lineLow: "بداية لا بأس بها، حاول قراءة المنفّذين أفضل 👀",
      lineMid: "حارس قوي! صددت {n} ركلات 💪", lineHigh: "جدار بشري! {n} صدّات 🧱🧤", lineLegend: "أسطوري! لا أحد يسجّل فيك 🏆🧤",
      bestResult: "أفضل نتيجة", newRecord: "🏆 رقم قياسي جديد!", playAgain: "العب مجدداً 🔁", changeKeeper: "غيّر الحارس", share: "شارك نتيجتك على X 𝕏",
      shareText: "لعبت «صدّ ركلات الجزاء» 🧤⚽\nكنت الحارس {keeper} وصددت {n} ركلة{record}\nأفضل نتيجة: {best}\nهل تصد أكثر مني؟ جرّب 👇\n{url}\n@Alaadin32",
      shareRecord: " 🏆 رقم قياسي!"
    },
    en: {
      title: "Penalty Save", docTitle: "Penalty Save 🧤⚽",
      desc: "Penalty Save — you are the goalkeeper! Read the taker's body lean and dive to the right corner before Messi, Ronaldo, Mbappé and others shoot.",
      saves: "Saves", best: "Best", lives: "Lives",
      mute: "Mute sound", unmute: "Unmute sound",
      hook: "You are the goalkeeper! Watch the taker's body lean and eyes, and dive to the right corner before he shoots 👀🧤<br>Every goal conceded costs you a life… 3 goals and the match is over 💔",
      followMsg: "To unlock the game and pick your keeper, follow our account on X first 👇", followBtn: "Follow", onX: "on 𝕏",
      checking: "Checking your follow...", unlocked: "✅ Verified! Unlocking the game...",
      chooseKeeper: "Choose your keeper", keepersCount: "7 Keepers", keepersList: "Goalkeepers list",
      takersTitle: "Penalty takers", takersCount: "13 Stars", bestLine: "Best number of saves:",
      canvasLabel: "Penalty goal", diveZones: "Dive zones",
      zone_tl: "Top Left", zone_tr: "Top Right", zone_bl: "Bottom Left", zone_br: "Bottom Right", zone_c: "Center",
      hintIdle: "Tap a corner of the goal or use the buttons to dive 🧤",
      hintEarly: "Watch the taker's body lean… then tap the corner he will shoot to 👀",
      hintDive: "You dived {zone}! 🧤",
      yourKeeper: "🧤 Your keeper: {name} (#{num})",
      roundInfo: "⚽ Penalty {round} — Taker: <b>{taker}</b>",
      introText: "Get ready… the taker will move soon 👀",
      bannerSave: "Great save! 🧤🔥", bannerTip: "Fingertip save! 🧤✨",
      bannerGoal: "Goal! ⚽💔", bannerNoDive: "Goal! You didn't dive ⚽💔",
      gameOver: "Game Over!", reason: "3 goals went into your net", reasonLast: " — the last one by {name}",
      line0: "Not a single save… the stars showed no mercy! 😅", lineLow: "Not a bad start, try to read the takers better 👀",
      lineMid: "Strong keeper! You saved {n} penalties 💪", lineHigh: "Human wall! {n} saves 🧱🧤", lineLegend: "Legendary! Nobody scores against you 🏆🧤",
      bestResult: "Best score", newRecord: "🏆 New record!", playAgain: "Play Again 🔁", changeKeeper: "Change Keeper", share: "Share your score on X 𝕏",
      shareText: "I played “Penalty Save” 🧤⚽\nI was the keeper {keeper} and saved {n} penalties{record}\nBest score: {best}\nCan you save more than me? Try it 👇\n{url}\n@Alaadin32",
      shareRecord: " 🏆 New record!"
    },
    es: {
      title: "Para penaltis", docTitle: "Para penaltis 🧤⚽",
      desc: "Para penaltis — ¡tú eres el portero! Lee la inclinación del lanzador y lánzate a la esquina correcta antes de que Messi, Ronaldo, Mbappé y otros disparen.",
      saves: "Paradas", best: "Récord", lives: "Vidas",
      mute: "Silenciar sonido", unmute: "Activar sonido",
      hook: "¡Tú eres el portero! Observa la inclinación del cuerpo y la mirada del lanzador, y lánzate a la esquina correcta antes de que dispare 👀🧤<br>Cada gol que encajas te cuesta una vida… 3 goles y se acaba el partido 💔",
      followMsg: "Para desbloquear el juego y elegir tu portero, sigue primero nuestra cuenta en X 👇", followBtn: "Seguir a", onX: "en 𝕏",
      checking: "Comprobando que nos sigues...", unlocked: "✅ ¡Verificado! Desbloqueando el juego...",
      chooseKeeper: "Elige tu portero", keepersCount: "7 Porteros", keepersList: "Lista de porteros",
      takersTitle: "Lanzadores", takersCount: "13 Estrellas", bestLine: "Mejor número de paradas:",
      canvasLabel: "Portería del penalti", diveZones: "Zonas de estirada",
      zone_tl: "Arriba Izq.", zone_tr: "Arriba Der.", zone_bl: "Abajo Izq.", zone_br: "Abajo Der.", zone_c: "Centro",
      hintIdle: "Toca una esquina de la portería o usa los botones para lanzarte 🧤",
      hintEarly: "Observa la inclinación del lanzador… luego toca la esquina a la que va a disparar 👀",
      hintDive: "¡Te lanzaste {zone}! 🧤",
      yourKeeper: "🧤 Tu portero: {name} (#{num})",
      roundInfo: "⚽ Penalti {round} — Lanzador: <b>{taker}</b>",
      introText: "Prepárate… el lanzador se moverá pronto 👀",
      bannerSave: "¡Gran parada! 🧤🔥", bannerTip: "¡Parada con la punta de los dedos! 🧤✨",
      bannerGoal: "¡Gol! ⚽💔", bannerNoDive: "¡Gol! No te lanzaste ⚽💔",
      gameOver: "¡Fin del partido!", reason: "Entraron 3 goles en tu portería", reasonLast: " — el último de {name}",
      line0: "Ni una sola parada… ¡las estrellas no tuvieron piedad! 😅", lineLow: "No es mal comienzo, intenta leer mejor a los lanzadores 👀",
      lineMid: "¡Buen portero! Paraste {n} penaltis 💪", lineHigh: "¡Muro humano! {n} paradas 🧱🧤", lineLegend: "¡Legendario! Nadie te marca 🏆🧤",
      bestResult: "Mejor resultado", newRecord: "🏆 ¡Nuevo récord!", playAgain: "Jugar de nuevo 🔁", changeKeeper: "Cambiar portero", share: "Comparte tu resultado en X 𝕏",
      shareText: "Jugué «Para penaltis» 🧤⚽\nFui el portero {keeper} y paré {n} penaltis{record}\nMejor resultado: {best}\n¿Puedes parar más que yo? Pruébalo 👇\n{url}\n@Alaadin32",
      shareRecord: " 🏆 ¡Nuevo récord!"
    }
  };
  const LANGS = ["ar", "en", "es"];
  function detectLang() {
    try {
      const q = new URLSearchParams(location.search).get("lang");
      if (LANGS.includes(q)) { store.set(LS.lang, q); return q; }
    } catch (_) {}
    const sv = store.get(LS.lang, "ar");
    return LANGS.includes(sv) ? sv : "ar";
  }
  let LANG = "ar";
  function t(key, vars) {
    let str = (I18N[LANG] && I18N[LANG][key] !== undefined) ? I18N[LANG][key] : I18N.ar[key];
    if (str === undefined) return key;
    if (vars) for (const k in vars) str = str.split("{" + k + "}").join(String(vars[k]));
    return str;
  }
  function pName(p) { return LANG === "ar" ? p.name : ((typeof p[LANG] === "string" ? p[LANG] : (p[LANG] && p[LANG].name)) || p.name); }
  function kCountry(k) { return LANG === "ar" ? k.country : ((k[LANG] && k[LANG].country) || k.country); }
  function kStyle(k) { return LANG === "ar" ? k.style : ((k[LANG] && k[LANG].style) || k.style); }
  function zoneLabel(z) { return t("zone_" + z); }
  // Dynamic text currently on screen, so it can be re-rendered when the language changes
  const ui = { follow: null, hint: "idle", hintZone: null, banner: null, result: null };

  // ---------------- State ----------------
  const S = {
    screen: "select", phase: "idle", unlocked: false,
    keeper: null, taker: null, bag: [],
    saves: 0, goals: 0, lives: 3, round: 1, best: parseInt(store.get(LS.best, "0"), 10) || 0,
    t: 0, introT: 0, runDur: 2.2, flightDur: 0.8,
    shotZone: "c", feint: false, hintStrength: 1, dive: null, diveAt: null, outcome: null,
    keeperX: 0.5, netRipple: 0, shake: 0, particles: [], slowmo: 1, crowdMood: 0,
    muted: store.get(LS.mute, "0") === "1", settleT: 0, lastTaker: null
  };

  // ---------------- Audio ----------------
  let AC = null;
  function ac() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { AC = null; } }
    if (AC && AC.state === "suspended") AC.resume().catch(() => {});
    return AC;
  }
  function tone(freq, dur, type, gain, when, slideTo) {
    const a = ac(); if (!a || S.muted) return;
    const t0 = a.currentTime + (when || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.2, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, gain, filterFreq, when) {
    const a = ac(); if (!a || S.muted) return;
    const t0 = a.currentTime + (when || 0);
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = filterFreq || 1000; f.Q.value = 0.8;
    const g = a.createGain(); g.gain.value = gain || 0.3;
    src.connect(f).connect(g).connect(a.destination); src.start(t0);
  }
  const SFX = {
    whistle() { tone(2300, 0.18, "square", 0.08); tone(2450, 0.32, "square", 0.08, 0.22); },
    kick() { tone(140, 0.14, "sine", 0.6, 0, 50); noise(0.08, 0.35, 600); },
    gloves() { noise(0.1, 0.6, 1800); tone(180, 0.12, "sine", 0.45, 0, 70); noise(0.06, 0.3, 3200, 0.01); },
    roar() { noise(1.6, 0.55, 900); noise(1.2, 0.3, 1800, 0.1); tone(220, 0.8, "sawtooth", 0.04, 0.05, 330); },
    groan() { noise(1.0, 0.4, 450); tone(320, 0.9, "sawtooth", 0.06, 0.05, 150); },
    net() { noise(0.25, 0.25, 2500); },
    post() { tone(900, 0.4, "triangle", 0.3); tone(1500, 0.3, "sine", 0.15); },
    over() { tone(400, 0.3, "triangle", 0.2); tone(300, 0.35, "triangle", 0.2, 0.3); tone(200, 0.6, "triangle", 0.22, 0.65); },
    click() { tone(700, 0.06, "triangle", 0.15); },
    unlock() { tone(520, 0.12, "triangle", 0.2); tone(780, 0.18, "triangle", 0.2, 0.12); }
  };

  // ---------------- Jersey SVG ----------------
  function isLight(hex) {
    const c = hex.replace("#", ""); const r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 160;
  }
  function jerseySVG(p) {
    const dark = isLight(p.shirt) ? "#111" : "#fff";
    let pattern = "";
    if (p.stripes) pattern = '<path d="M22 14h6v40h-6zM36 14h6v40h-6zM50 14h6v40h-6z" fill="' + p.shirt2 + '" opacity=".95"/>';
    return '<svg class="jersey" viewBox="0 0 80 76" aria-hidden="true">' +
      '<path d="M26 8 L12 14 L4 30 L16 36 L20 28 L20 56 L60 56 L60 28 L64 36 L76 30 L68 14 L54 8 Q40 18 26 8Z" fill="' + p.shirt + '" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>' +
      pattern +
      '<path d="M26 8 Q40 18 54 8" fill="none" stroke="' + p.shirt2 + '" stroke-width="3"/>' +
      '<text x="40" y="44" text-anchor="middle" font-family="Cairo, sans-serif" font-weight="900" font-size="22" fill="' + dark + '">' + p.num + '</text>' +
      '<rect x="22" y="58" width="16" height="14" rx="2" fill="' + p.shorts + '"/>' +
      '<rect x="42" y="58" width="16" height="14" rx="2" fill="' + p.shorts + '"/>' +
      '</svg>';
  }

  // ---------------- Selection screens ----------------
  function renderGrid() {
    els.grid.innerHTML = "";
    KEEPERS.forEach((k) => {
      const b = document.createElement("button");
      b.className = "pcard"; b.type = "button"; b.dataset.id = k.id;
      b.setAttribute("aria-label", pName(k));
      b.innerHTML = jerseySVG(k) +
        '<div class="pname">' + pName(k) + '</div>' +
        '<div class="pmeta">' + k.flag + " " + kCountry(k) + " • #" + k.num + '</div>' +
        '<div class="pstyle">' + kStyle(k) + '</div>';
      b.addEventListener("click", () => { if (!S.unlocked) return; SFX.click(); ac(); startGame(k); });
      els.grid.appendChild(b);
    });
    els.takersRow.innerHTML = TAKERS.map((t) => '<span class="taker-chip">' + t.flag + " " + pName(t) + "</span>").join("");
  }

  // ---------------- Follow gate ----------------
  function setUnlocked(v) {
    S.unlocked = v;
    els.gate.hidden = v;
    els.grid.classList.toggle("locked", !v);
    els.grid.setAttribute("aria-disabled", v ? "false" : "true");
  }
  function initGate() {
    if (store.get(LS.follow, "0") === "1") { setUnlocked(true); return; }
    setUnlocked(false);
    let clicked = false;
    els.followBtn.addEventListener("click", () => {
      if (clicked) return; clicked = true;
      els.followStatus.hidden = false;
      ui.follow = "checking";
      els.followStatus.textContent = t("checking");
      setTimeout(() => {
        ui.follow = "unlocked";
        els.followStatus.textContent = t("unlocked");
        setTimeout(() => { store.set(LS.follow, "1"); setUnlocked(true); SFX.unlock(); }, 600);
      }, 2200);
    });
  }

  // ---------------- HUD ----------------
  function updateHud() {
    els.saves.textContent = S.saves;
    els.best.textContent = S.best;
    els.bestSelect.textContent = S.best;
    els.lives.textContent = "❤️".repeat(Math.max(0, S.lives)) + "🖤".repeat(Math.max(0, 3 - S.lives));
    els.mute.textContent = S.muted ? "🔇" : "🔊";
    const ml = S.muted ? t("unmute") : t("mute");
    els.mute.setAttribute("aria-label", ml); els.mute.title = ml;
  }
  els.mute.addEventListener("click", () => { S.muted = !S.muted; store.set(LS.mute, S.muted ? "1" : "0"); updateHud(); if (!S.muted) { ac(); SFX.click(); } });

  // ---------------- Game flow ----------------
  function showSelect() {
    S.screen = "select"; S.phase = "idle";
    els.select.hidden = false; els.play.hidden = true; els.result.hidden = true;
    hideBanner();
    updateHud();
  }

  function startGame(k) {
    S.keeper = k; store.set(LS.keeper, k.id);
    S.saves = 0; S.goals = 0; S.lives = 3; S.round = 1; S.bag = []; S.lastTaker = null;
    S.screen = "play";
    els.select.hidden = true; els.play.hidden = false; els.result.hidden = true;
    els.keeperBar.innerHTML = jerseySVG(k) + "<span>" + t("yourKeeper", { name: pName(k), num: k.num }) + "</span>";
    resize();
    updateHud();
    nextPenalty();
  }

  function nextTaker() {
    if (!S.bag.length) {
      S.bag = TAKERS.slice();
      for (let i = S.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [S.bag[i], S.bag[j]] = [S.bag[j], S.bag[i]]; }
      if (S.bag.length > 1 && S.bag[S.bag.length - 1] === S.lastTaker) { [S.bag[0], S.bag[S.bag.length - 1]] = [S.bag[S.bag.length - 1], S.bag[0]]; }
    }
    const t = S.bag.pop(); S.lastTaker = t;
    return t;
  }

  function difficulty() {
    const r = S.round - 1;
    return {
      runDur: Math.max(0.95, 2.3 - r * 0.1),
      flightDur: Math.max(0.42, 0.85 - r * 0.03),
      hint: Math.max(0.25, 1 - r * 0.06),
      feintChance: r < 3 ? 0 : Math.min(0.45, (r - 2) * 0.06)
    };
  }

  function pickShotZone() {
    // corners slightly more common than centre
    const r = Math.random();
    if (r < 0.14) return "c";
    const side = ["tl", "bl", "tr", "br"];
    return side[Math.floor(Math.random() * 4)];
  }

  function nextPenalty() {
    const d = difficulty();
    S.taker = nextTaker();
    S.phase = "intro"; S.introT = 0; S.t = 0;
    S.runDur = d.runDur; S.flightDur = d.flightDur / (S.taker.power > 1.1 ? 1.08 : 1); S.hintStrength = d.hint;
    S.shotZone = pickShotZone();
    S.feint = Math.random() < d.feintChance && S.shotZone !== "c";
    S.dive = null; S.diveAt = null; S.outcome = null;
    S.slowmo = 1; S.particles = [];
    hideBanner();
    els.pad.classList.remove("locked");
    clearPadActive();
    els.takerHud.innerHTML = t("roundInfo", { round: S.round, taker: S.taker.flag + " " + pName(S.taker) });
    ui.hint = S.round <= 2 ? "early" : "idle"; ui.hintZone = null;
    renderHint();
    SFX.whistle();
  }

  function startRun() {
    S.phase = "run"; S.t = 0;
  }

  function kick() {
    S.phase = "flight"; S.t = 0;
    SFX.kick();
    els.pad.classList.add("locked");
  }

  function sideOf(z) { return z === "c" ? 0 : (z[1] === "l" ? -1 : 1); }

  function resolve() {
    const shot = S.shotZone;
    const dive = S.dive;
    let saved = false, kind = "goal";
    if (dive) {
      if (dive === shot) { saved = true; kind = "catch"; }
      else if (shot !== "c" && dive !== "c" && sideOf(dive) === sideOf(shot)) {
        // same side, wrong height: fingertip save only if the dive was committed before the kick
        if (S.diveAt !== null && S.diveAt <= 0) { saved = Math.random() < 0.45; kind = saved ? "tip" : "goal"; }
      } else if (shot === "c" && dive !== "c" && dive[0] === "b") {
        // diving low to a side while ball goes centre-low-ish: legs sometimes block
        saved = false;
      }
    } else if (shot === "c") {
      saved = true; kind = "catch"; // keeper stayed in the middle
    }
    S.outcome = { saved, kind, shot, dive };
    if (saved) {
      S.saves += 1;
      S.crowdMood = 1;
      S.slowmo = 0.35;
      SFX.gloves();
      setTimeout(() => SFX.roar(), 180);
      flash();
      burst(shot, ["#fde047", "#ffffff", "#4ade80"]);
      showBanner(kind === "tip" ? "bannerTip" : "bannerSave", "save");
    } else {
      S.goals += 1; S.lives -= 1;
      S.crowdMood = -1;
      S.netRipple = 1;
      S.shake = 1;
      SFX.net();
      setTimeout(() => SFX.groan(), 150);
      showBanner(dive ? "bannerGoal" : "bannerNoDive", "goal");
    }
    updateHud();
    S.phase = "settle"; S.settleT = 0;
  }

  function afterSettle() {
    S.slowmo = 1;
    if (S.lives <= 0) { gameOver(); return; }
    S.round += 1;
    nextPenalty();
  }

  function gameOver() {
    S.phase = "over"; S.screen = "result";
    const newBest = S.saves > S.best;
    if (newBest) { S.best = S.saves; store.set(LS.best, S.best); }
    updateHud();
    SFX.over();
    ui.result = { newBest, saves: S.saves, best: S.best, keeper: S.keeper, last: S.taker };
    renderResult();
    els.result.hidden = false;
  }

  function renderResult() {
    const R = ui.result; if (!R) return;
    const k = R.keeper, last = R.last, newBest = R.newBest, saves = R.saves;
    els.rReason.textContent = t("reason") + (last ? t("reasonLast", { name: pName(last) }) : "") + ".";
    els.rKeeper.innerHTML = jerseySVG(k) + "<span>" + k.flag + " " + pName(k) + "</span>";
    els.rLine.textContent = saves === 0 ? t("line0") :
      saves < 4 ? t("lineLow") :
      saves < 8 ? t("lineMid", { n: saves }) :
      saves < 13 ? t("lineHigh", { n: saves }) : t("lineLegend");
    els.resSaves.textContent = saves;
    els.resBest.textContent = R.best;
    els.newBest.hidden = !newBest;
    els.card.classList.toggle("record", newBest);
    els.share.href = shareUrl(t("shareText", { keeper: pName(k), n: saves, record: newBest ? t("shareRecord") : "", best: R.best, url: liveUrl() }));
  }

  function renderHint() {
    if (ui.hint === "dive" && ui.hintZone) els.hint.textContent = t("hintDive", { zone: zoneLabel(ui.hintZone) });
    else els.hint.textContent = ui.hint === "early" ? t("hintEarly") : t("hintIdle");
  }

  function applyLanguage() {
    const rtl = LANG === "ar";
    document.documentElement.lang = LANG;
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    document.title = t("docTitle");
    const md = document.getElementById("metaDesc"); if (md) md.setAttribute("content", t("desc"));
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.getAttribute("data-i18n")); });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.getAttribute("data-i18n-html")); });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria"))); });
    document.querySelectorAll(".dive-btn").forEach((b) => { b.style.direction = rtl ? "rtl" : "ltr"; });
    document.querySelectorAll("#langSwitch button").forEach((b) => {
      const on = b.dataset.lang === LANG;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    if (ui.follow) els.followStatus.textContent = t(ui.follow);
    renderGrid();
    if (S.keeper) els.keeperBar.innerHTML = jerseySVG(S.keeper) + "<span>" + t("yourKeeper", { name: pName(S.keeper), num: S.keeper.num }) + "</span>";
    if (S.taker && S.screen !== "select") els.takerHud.innerHTML = t("roundInfo", { round: S.round, taker: S.taker.flag + " " + pName(S.taker) });
    renderHint();
    if (ui.banner && !els.banner.hidden) els.banner.textContent = t(ui.banner.key);
    renderResult();
    updateHud();
  }

  function setLanguage(l, updateUrl) {
    if (!LANGS.includes(l)) return;
    LANG = l;
    store.set(LS.lang, l);
    if (updateUrl) {
      try { const u = new URL(location.href); u.searchParams.set("lang", l); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (_) {}
    }
    applyLanguage();
  }
  document.querySelectorAll("#langSwitch button").forEach((b) => {
    b.addEventListener("click", () => { setLanguage(b.dataset.lang, true); SFX.click(); });
  });

  function shareUrl(text) { return "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text); }
  function liveUrl() { return location.origin + location.pathname + "?lang=" + LANG; }

  function showBanner(key, cls) { ui.banner = { key, cls }; els.banner.textContent = t(key); els.banner.className = "banner" + (cls ? " " + cls : ""); els.banner.hidden = false; }
  function hideBanner() { els.banner.hidden = true; ui.banner = null; }
  function flash() { els.flash.hidden = true; void els.flash.offsetWidth; els.flash.hidden = false; setTimeout(() => { els.flash.hidden = true; }, 500); }
  function clearPadActive() { els.pad.querySelectorAll(".dive-btn").forEach((b) => b.classList.remove("active")); }

  function burst(zone, colors) {
    const g = goalRect(); const z = ZONES[zone];
    const x = g.x + z.x * g.w, y = g.y + z.y * g.h;
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 220;
      S.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: 3 + Math.random() * 4, life: 1, c: colors[i % colors.length] });
    }
  }

  // ---------------- Input ----------------
  function canDive() { return S.screen === "play" && (S.phase === "intro" || S.phase === "run") && !S.dive; }

  function dive(zone) {
    if (!ZONE_KEYS.includes(zone) || !canDive()) return;
    if (S.phase === "intro") startRun();
    S.dive = zone;
    S.diveAt = 0; // committed before the kick
    els.pad.classList.add("locked");
    const btn = els.pad.querySelector('[data-zone="' + zone + '"]');
    if (btn) btn.classList.add("active");
    ui.hint = "dive"; ui.hintZone = zone;
    renderHint();
  }

  els.pad.querySelectorAll(".dive-btn").forEach((b) => {
    b.addEventListener("click", (e) => { e.preventDefault(); ac(); dive(b.dataset.zone); });
  });

  function zoneFromPoint(nx, ny) {
    const g = goalRect();
    // expand hit area a bit around the goal
    if (nx < g.x - 50 || nx > g.x + g.w + 50 || ny < g.y - 60 || ny > g.y + g.h + 90) {
      // tapping the lower pitch: choose by horizontal side, low
      if (ny > g.y + g.h) return nx < W * 0.38 ? "bl" : nx > W * 0.62 ? "br" : "c";
      return null;
    }
    const lx = (nx - g.x) / g.w, ly = (ny - g.y) / g.h;
    if (lx > 0.36 && lx < 0.64) return "c";
    const left = lx <= 0.5;
    const top = ly < 0.5;
    return (top ? "t" : "b") + (left ? "l" : "r");
  }

  function onCanvasPointer(e) {
    if (S.screen !== "play") return;
    e.preventDefault(); ac();
    const r = els.canvas.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * W;
    const ny = ((e.clientY - r.top) / r.height) * H;
    const z = zoneFromPoint(nx, ny);
    if (z) dive(z);
  }
  els.canvas.addEventListener("pointerdown", onCanvasPointer);

  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const z = KEYMAP[e.code];
    if (!z) return;
    if (S.screen !== "play") return;
    e.preventDefault(); ac();
    if (e.code === "ArrowLeft") { dive(e.shiftKey ? "tl" : "bl"); return; }
    if (e.code === "ArrowRight") { dive(e.shiftKey ? "tr" : "br"); return; }
    dive(z);
  });

  els.back.addEventListener("click", () => { SFX.click(); showSelect(); });
  els.change.addEventListener("click", () => { SFX.click(); showSelect(); });
  els.retry.addEventListener("click", () => { SFX.click(); if (S.keeper) startGame(S.keeper); else showSelect(); });

  // ---------------- Rendering ----------------
  let W = 600, H = 800, DPR = 1;
  function resize() {
    const r = els.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    els.canvas.width = Math.round(r.width * DPR);
    els.canvas.height = Math.round(r.height * DPR);
  }
  window.addEventListener("resize", resize);

  function goalRect() { return { x: 60, y: 140, w: 480, h: 220 }; }
  const BALL_START = { x: 300, y: 640 };

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawStadium(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, 140);
    sky.addColorStop(0, "#050b1a"); sky.addColorStop(1, "#0d2240");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 140);
    [[60, 26], [540, 26]].forEach(([x, y]) => {
      ctx.fillStyle = "#1f2937"; ctx.fillRect(x - 4, y, 8, 70);
      ctx.fillStyle = "#fffbe6"; ctx.shadowColor = "#fff7cc"; ctx.shadowBlur = 30;
      ctx.fillRect(x - 26, y - 12, 52, 16); ctx.shadowBlur = 0;
    });
    const mood = S.crowdMood;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 40; i++) {
        const x = 6 + i * 15 + (row % 2) * 7, y = 58 + row * 19;
        const hue = (i * 47 + row * 91) % 360;
        const speed = mood > 0 ? 90 : 320;
        const amp = mood > 0 ? 6 : mood < 0 ? 0.6 : 1.5;
        const bob = Math.sin(time / speed + i + row) * amp - (mood > 0 ? Math.abs(Math.sin(time / speed + i)) * 4 : 0);
        ctx.fillStyle = "hsl(" + hue + ",60%," + (38 + (i % 3) * 8) + "%)";
        ctx.beginPath(); ctx.arc(x, y + bob, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = "#0b3b8c"; ctx.fillRect(0, 126, W, 16);
    ctx.fillStyle = "#ffffff"; ctx.font = "900 11px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.direction = "ltr";
    ctx.fillText("@Alaadin32", 30, 138); ctx.fillText("@Alaadin32", 570, 138);

    const pitch = ctx.createLinearGradient(0, 140, 0, H);
    pitch.addColorStop(0, "#1f7a3a"); pitch.addColorStop(1, "#0f4d24");
    ctx.fillStyle = pitch; ctx.fillRect(0, 140, W, H - 140);
    for (let i = 0; i < 8; i++) {
      if (i % 2 === 0) { ctx.fillStyle = "rgba(255,255,255,0.035)"; ctx.fillRect(0, 140 + i * 84, W, 84); }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(30, 360); ctx.lineTo(0, 800); ctx.moveTo(570, 360); ctx.lineTo(600, 800); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30, 360); ctx.lineTo(570, 360); ctx.stroke();
    ctx.beginPath(); ctx.arc(300, 560, 110, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(BALL_START.x, BALL_START.y + 8, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawGoal(time) {
    const g = goalRect();
    ctx.fillStyle = "rgba(255,255,255,0.10)"; ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
    const ripple = S.netRipple;
    const hitX = S.outcome ? g.x + ZONES[S.outcome.shot].x * g.w : 300;
    for (let x = g.x; x <= g.x + g.w; x += 18) {
      ctx.beginPath();
      for (let y = g.y; y <= g.y + g.h; y += 8) {
        const off = ripple > 0 ? Math.sin(y / 14 + time / 40) * ripple * 6 * Math.max(0, 1 - Math.abs(x - hitX) / 160) : 0;
        if (y === g.y) ctx.moveTo(x + off, y); else ctx.lineTo(x + off, y);
      }
      ctx.stroke();
    }
    for (let y = g.y; y <= g.y + g.h; y += 18) {
      ctx.beginPath();
      for (let x = g.x; x <= g.x + g.w; x += 8) {
        const off = ripple > 0 ? Math.sin(x / 14 + time / 40) * ripple * 5 : 0;
        if (x === g.x) ctx.moveTo(x, y + off); else ctx.lineTo(x, y + off);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 9; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(g.x, g.y + g.h); ctx.lineTo(g.x, g.y); ctx.lineTo(g.x + g.w, g.y); ctx.lineTo(g.x + g.w, g.y + g.h); ctx.stroke();
  }

  function drawZones(time) {
    if (!(S.phase === "intro" || S.phase === "run") || S.dive) return;
    const g = goalRect();
    const pulse = 1 + Math.sin(time / 220) * 0.07;
    ZONE_KEYS.forEach((k) => {
      const z = ZONES[k];
      const x = g.x + z.x * g.w, y = g.y + z.y * g.h;
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(x, y, 27 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = k === "c" ? "rgba(74,222,128,0.28)" : "rgba(255,255,255,0.20)"; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = "#fde047"; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.direction = LANG === "ar" ? "rtl" : "ltr";
      const zl = zoneLabel(k);
      let fs = LANG === "ar" ? 14 : 12;
      ctx.font = "900 " + fs + "px Cairo, sans-serif";
      while (fs > 8 && ctx.measureText(zl).width > 48) { fs -= 1; ctx.font = "900 " + fs + "px Cairo, sans-serif"; }
      ctx.fillText(zl, x, y + 5);
      ctx.restore();
    });
  }

  // Keeper seen from behind (we stand behind the goal... actually camera behind taker). Draw keeper facing the taker = front view.
  function diveProgress() {
    if (!S.dive && !(S.phase === "flight" || S.phase === "settle")) return 0;
    if (S.phase === "run") return Math.min(0.25, S.t / S.runDur * 0.25); // slight lean anticipation after choosing
    if (S.phase === "flight") return Math.min(1, 0.25 + (S.t / S.flightDur) * 0.75);
    if (S.phase === "settle") return 1;
    return 0;
  }

  function drawKeeper(time) {
    const k = S.keeper; if (!k) return;
    const g = goalRect();
    const baseY = g.y + g.h;
    let kx = g.x + 0.5 * g.w, ky = baseY, rot = 0, armExt = 0, crouch = 0;
    const p = diveProgress();
    const target = S.dive ? ZONES[S.dive] : null;
    if (target && p > 0) {
      const tx = g.x + target.x * g.w;
      const ty = baseY - (1 - target.y) * g.h * 0.62;
      kx += (tx - kx) * p;
      ky += (ty - ky) * p;
      rot = (target.x - 0.5) * 1.7 * p;
      armExt = p;
      if (S.dive === "c") { crouch = p; rot = 0; }
    } else if (S.phase === "intro" || S.phase === "run") {
      kx += Math.sin(time / 240) * 16;
      ky += Math.abs(Math.sin(time / 240)) * 3;
    }
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(rot);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(0, 2, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
    // legs
    ctx.fillStyle = k.shorts;
    if (crouch > 0.3) {
      ctx.fillRect(-26, -30, 18, 30); ctx.fillRect(8, -30, 18, 30);
    } else {
      ctx.fillRect(-18, -42, 14, 42); ctx.fillRect(4, -42, 14, 42);
    }
    ctx.fillStyle = "#111"; ctx.fillRect(-20, -6, 18, 7); ctx.fillRect(2, -6, 18, 7);
    const bodyTop = crouch > 0.3 ? -84 : -100;
    // shirt
    ctx.fillStyle = k.shirt;
    roundRect(-26, bodyTop, 52, 62, 10); ctx.fill();
    // arms + gloves
    const reach = armExt * (target && target.x !== 0.5 ? 26 : 8);
    const lift = armExt * (target && target.y < 0.5 ? 50 : target && target.y > 0.6 ? 5 : 30);
    const dir = target ? Math.sign(target.x - 0.5) : 0;
    ctx.strokeStyle = k.shirt; ctx.lineWidth = 13; ctx.lineCap = "round";
    const lax = -44 - (dir < 0 ? reach : 0) - armExt * 6, lay = bodyTop + 30 - lift - (dir < 0 ? 10 : 0);
    const rax = 44 + (dir > 0 ? reach : 0) + armExt * 6, ray = bodyTop + 30 - lift - (dir > 0 ? 10 : 0);
    ctx.beginPath(); ctx.moveTo(-24, bodyTop + 8); ctx.lineTo(lax, lay); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(24, bodyTop + 8); ctx.lineTo(rax, ray); ctx.stroke();
    ctx.fillStyle = k.gloves;
    ctx.beginPath(); ctx.arc(lax, lay, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(rax, ray, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
    // number on chest
    ctx.fillStyle = isLight(k.shirt) ? "#111" : "#fff"; ctx.font = "900 26px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.direction = "ltr";
    ctx.fillText(String(k.num), 0, bodyTop + 42);
    // head
    const hy = bodyTop - 16;
    ctx.fillStyle = k.skin; ctx.beginPath(); ctx.arc(0, hy, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = k.hair; ctx.beginPath(); ctx.arc(0, hy - 5, 15, Math.PI, Math.PI * 2); ctx.fill();
    // eyes looking at taker
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(-5, hy + 1, 1.8, 0, Math.PI * 2); ctx.arc(5, hy + 1, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Shooter seen from behind, facing the goal. Lean telegraphs the shot side.
  function telegraphSide() {
    if (!(S.phase === "run" || S.phase === "intro")) return 0;
    if (S.phase === "intro") return 0;
    const prog = S.t / S.runDur;
    if (prog < 0.35) return 0;
    let zone = S.shotZone;
    if (S.feint && prog < 0.78) zone = S.shotZone[1] === "l" ? S.shotZone[0] + "r" : S.shotZone[0] + "l";
    return sideOf(zone);
  }
  function telegraphHeight() {
    if (S.phase !== "run") return 0;
    const prog = S.t / S.runDur;
    if (prog < 0.45 || S.shotZone === "c") return 0;
    return S.shotZone[0] === "t" ? -1 : 1;
  }

  function drawShooter(time) {
    const p = S.taker; if (!p) return;
    let run = 0;
    if (S.phase === "run") run = Math.min(1, S.t / S.runDur);
    if (S.phase === "flight" || S.phase === "settle") run = 1;
    const x = 222 + run * 48, y = 792 - run * 92;
    const lean = telegraphSide() * 0.30 * S.hintStrength * (S.phase === "run" ? 1 : 0.4);
    const kickLeg = S.phase === "flight" || S.phase === "settle" ? 1 : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.ellipse(0, 4, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
    // legs
    const stride = S.phase === "run" ? Math.sin(S.t * 22) * 0.5 : 0;
    ctx.fillStyle = p.skin;
    ctx.save(); ctx.translate(-12, -58); ctx.rotate(-stride); ctx.fillRect(-8, 0, 17, 58); ctx.restore();
    ctx.save(); ctx.translate(12, -58); ctx.rotate(stride - kickLeg * 0.9); ctx.fillRect(-8, 0, 17, 58); ctx.restore();
    // upper body leans
    ctx.save();
    ctx.rotate(lean);
    ctx.fillStyle = p.shorts; roundRect(-28, -92, 56, 36, 6); ctx.fill();
    ctx.fillStyle = p.shirt; roundRect(-36, -170, 72, 84, 12); ctx.fill();
    if (p.stripes) { ctx.fillStyle = p.shirt2; for (let i = -30; i < 34; i += 18) ctx.fillRect(i, -168, 8, 80); }
    ctx.strokeStyle = p.shirt; ctx.lineWidth = 16; ctx.lineCap = "round";
    const armSwing = S.phase === "run" ? Math.sin(S.t * 22) * 14 : 0;
    ctx.beginPath(); ctx.moveTo(-32, -160); ctx.lineTo(-54 - lean * 40, -110 + armSwing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(32, -160); ctx.lineTo(54 - lean * 40, -112 - armSwing); ctx.stroke();
    const dark = isLight(p.shirt) && !p.stripes ? "#111" : "#fff";
    ctx.fillStyle = dark; ctx.textAlign = "center"; ctx.direction = "ltr";
    ctx.font = "900 40px Cairo, sans-serif"; ctx.fillText(String(p.num), 0, -112);
    // head turns slightly toward the hinted side (glance)
    const glance = telegraphSide() * 9 * S.hintStrength;
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(glance, -190, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.hair; ctx.beginPath(); ctx.arc(glance, -194, 20, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.restore();
    ctx.restore();

    // name tag
    if (S.phase === "intro" || S.phase === "run") {
      const label = p.flag + " " + pName(p);
      ctx.font = "900 16px Cairo, sans-serif"; ctx.direction = LANG === "ar" ? "rtl" : "ltr"; ctx.textAlign = "center";
      const tw = ctx.measureText(label).width + 20;
      const ly = Math.min(y - 232, 770);
      ctx.fillStyle = "rgba(0,0,0,0.65)"; roundRect(x - tw / 2, ly - 15, tw, 24, 8); ctx.fill();
      ctx.fillStyle = "#fde68a"; ctx.fillText(label, x, ly + 2);
    }
  }

  function ballPos() {
    const g = goalRect();
    if (S.phase === "flight" || S.phase === "settle") {
      const z = ZONES[S.shotZone];
      let tx = g.x + z.x * g.w, ty = g.y + z.y * g.h;
      const p = S.phase === "settle" ? 1 : Math.min(1, S.t / S.flightDur);
      const e = 1 - Math.pow(1 - p, 1.5);
      let x = BALL_START.x + (tx - BALL_START.x) * e;
      let y = BALL_START.y + (ty - BALL_START.y) * e - Math.sin(p * Math.PI) * 30;
      let r = 19 - 8 * e;
      if (S.phase === "settle" && S.outcome) {
        const a = S.settleT;
        if (S.outcome.saved) {
          // rebound away from goal
          x += (S.outcome.shot === "c" ? 0.6 : sideOf(S.outcome.shot)) * Math.min(a, 0.8) * 90;
          y += Math.min(a, 1) * 200 - Math.sin(Math.min(1, a) * Math.PI) * 60;
        } else {
          y += Math.min(a, 0.3) * 50;
        }
      }
      return { x, y, r };
    }
    return { x: BALL_START.x, y: BALL_START.y, r: 19 };
  }

  function drawBall(time) {
    const b = ballPos();
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(b.x, b.y + b.r + 4, b.r * 0.9, b.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(b.x, b.y);
    ctx.rotate(time / 200);
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#222"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; const px = Math.cos(a) * b.r * 0.38, py = Math.sin(a) * b.r * 0.38; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * b.r * 0.85, Math.sin(a) * b.r * 0.85, b.r * 0.16, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles() {
    S.particles.forEach((pt) => {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.c;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawRunTimer() {
    if (S.phase !== "run" || S.dive) return;
    const p = Math.min(1, S.t / S.runDur);
    const w = 220, x = 300 - w / 2, y = 372;
    ctx.fillStyle = "rgba(0,0,0,0.45)"; roundRect(x, y, w, 10, 5); ctx.fill();
    ctx.fillStyle = p > 0.75 ? "#ef4444" : "#fde047"; roundRect(x, y, Math.max(8, w * (1 - p)), 10, 5); ctx.fill();
  }

  function drawIntroText() {
    if (S.phase !== "intro") return;
    ctx.save();
    ctx.globalAlpha = 0.65 + Math.sin(S.introT * 5) * 0.35;
    ctx.fillStyle = "#fff"; ctx.font = "900 22px Cairo, sans-serif"; ctx.textAlign = "center"; ctx.direction = LANG === "ar" ? "rtl" : "ltr";
    ctx.fillText(t("introText"), 300, 420);
    ctx.restore();
  }

  // ---------------- Update loop ----------------
  function update(dt) {
    if (S.screen !== "play") return;
    const sdt = dt * S.slowmo;
    if (S.phase === "intro") {
      S.introT += dt;
      if (S.introT >= 1.7) startRun();
    } else if (S.phase === "run") {
      S.t += dt;
      if (S.t >= S.runDur) kick();
    } else if (S.phase === "flight") {
      S.t += dt;
      if (S.t >= S.flightDur) resolve();
    } else if (S.phase === "settle") {
      S.settleT += sdt;
      if (S.settleT > 0.5) S.slowmo = 1;
      const wait = S.outcome && S.outcome.saved ? 2.0 : 1.7;
      if (S.settleT >= wait) afterSettle();
    }
    if (S.netRipple > 0) S.netRipple = Math.max(0, S.netRipple - dt * 0.6);
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 2);
    if (S.crowdMood !== 0 && (S.phase === "intro")) S.crowdMood = 0;
    S.particles.forEach((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 400 * dt; pt.life -= dt * 0.9; });
    S.particles = S.particles.filter((pt) => pt.life > 0);
  }

  function render(time) {
    if (els.play.hidden) return;
    if (!els.canvas.width) resize();
    ctx.setTransform(els.canvas.width / W, 0, 0, els.canvas.height / H, 0, 0);
    ctx.save();
    if (S.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * S.shake, (Math.random() - 0.5) * 10 * S.shake);
    drawStadium(time);
    drawGoal(time);
    const ballInNet = S.outcome && !S.outcome.saved && (S.phase === "settle");
    if (ballInNet) { drawBall(time); drawKeeper(time); }
    else { drawKeeper(time); }
    drawZones(time);
    drawShooter(time);
    if (!ballInNet) drawBall(time);
    drawParticles();
    drawRunTimer();
    drawIntroText();
    ctx.restore();
  }

  let last = performance.now();
  function loop(time) {
    const dt = Math.min(0.05, (time - last) / 1000); last = time;
    update(dt);
    render(time);
    requestAnimationFrame(loop);
  }

  // ---------------- Init ----------------
  LANG = detectLang();
  applyLanguage();
  initGate();
  updateHud();
  resize();
  requestAnimationFrame(loop);

  // Debug/testing hook
  window.__penaltySave = {
    state: S, keepers: KEEPERS, takers: TAKERS, zones: ZONES,
    start: (id) => { const k = KEEPERS.find((x) => x.id === id) || KEEPERS[0]; startGame(k); },
    dive,
    unlock: () => { store.set(LS.follow, "1"); setUnlocked(true); }
  };
})();
