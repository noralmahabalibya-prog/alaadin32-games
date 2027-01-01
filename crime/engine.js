/* ملفات الجريمة — محرك التحقيق المشترك. كل قضية ملف بيانات window.CRIME_CASE */
(function () {
  "use strict";
  var C = window.CRIME_CASE;
  if (!C) return;
  var KEY = "crimefiles:" + C.id;
  var BEST = "crimefiles:best:" + C.id;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var clueById = {}; C.clues.forEach(function (c) { clueById[c.id] = c; });
  var susById = {}; C.suspects.forEach(function (s) { susById[s.id] = s; });

  function fresh() {
    return { started: false, startAt: 0, elapsed: 0, points: C.investigationPoints, unlocked: [], examined: [], asked: {}, pinned: [], notes: "", attempts: [], finished: false, solved: false, score: 0, tab: "case", suspect: null, hints: 0 };
  }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && typeof s === "object") return Object.assign(fresh(), s); } catch (e) {}
    return fresh();
  }
  var S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function best() { try { return Number(localStorage.getItem(BEST) || 0); } catch (e) { return 0; } }

  // unlocked at start
  C.clues.forEach(function (c) { if (c.unlock.kind === "start" && S.unlocked.indexOf(c.id) < 0) S.unlocked.push(c.id); });

  var tickStart = Date.now();
  function elapsed() { return S.elapsed + (S.started && !S.finished ? Date.now() - tickStart : 0); }
  function fmtTime(ms) { var t = Math.floor(ms / 1000); var m = Math.floor(t / 60), s = t % 60; return m + ":" + (s < 10 ? "0" : "") + s; }
  function commitTime() { if (S.started && !S.finished) { S.elapsed += Date.now() - tickStart; tickStart = Date.now(); } }

  function toast(msg) {
    var t = document.createElement("div"); t.className = "cf-toast"; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 350); }, 1100);
  }
  function unlock(id, silent) {
    if (S.unlocked.indexOf(id) < 0) { S.unlocked.push(id); if (!silent) toast("دليل جديد: " + clueById[id].title); }
  }
  function isUnlocked(id) { return S.unlocked.indexOf(id) >= 0; }

  var app = $("#cfApp");
  var TABS = [
    { id: "case", i: "📁", n: "القضية" },
    { id: "scene", i: "🕯️", n: "المسرح" },
    { id: "suspects", i: "🕵️", n: "المشتبه فيهم" },
    { id: "clues", i: "🔎", n: "الأدلة" },
    { id: "notes", i: "📓", n: "الدفتر" },
    { id: "accuse", i: "⚖️", n: "الاتهام" }
  ];

  function render() {
    if (S.finished) return renderEnd();
    if (!S.started) return renderIntro();
    var h = '<div class="cf-top"><a class="cf-back" href="../">→ كل القضايا</a><span class="t">' + esc(C.title) + '</span>' +
      '<span class="cf-pill">⏱️ <b id="cfTimer">' + fmtTime(elapsed()) + '</b></span>' +
      '<span class="cf-pill">نقاط التحقيق <b>' + S.points + '</b></span></div>';
    h += '<div id="cfView">' + view() + "</div>";
    app.innerHTML = h;
    var tabs = $("#cfTabs");
    tabs.hidden = false;
    if (S.tab === "scene") setupViewer(); else viewer = null;
    tabs.innerHTML = TABS.map(function (t) {
      var dot = t.id === "clues" ? '<span class="dot">' + S.unlocked.length + "</span>" : "";
      return '<button type="button" data-tab="' + t.id + '" class="' + (S.tab === t.id ? "on " : "") + (t.id === "accuse" ? "accuse" : "") + '">' + dot + '<span class="i" aria-hidden="true">' + t.i + "</span>" + t.n + "</button>";
    }).join("");
  }

  function renderIntro() {
    $("#cfTabs").hidden = true;
    var b = best();
    var h = '<a class="cf-back" href="../">→ كل القضايا</a><div class="cf-hero"><img src="' + esc(C.cover) + '" alt="' + esc(C.title) + '"><div class="ov"><span class="cf-stamp">' + esc(C.subtitle || "") + '</span><h1>' + esc(C.title) + "</h1><p>" + esc(C.location) + " · " + esc(C.date) + "</p></div></div>";
    h += '<div class="cf-card"><h2>ملف القضية</h2>' + C.intro.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      '<div class="cf-detail" style="margin-top:10px"><img src="' + esc(C.victim.image) + '" alt="' + esc(C.victim.name) + '"><div><b style="color:var(--gold2)">' + esc(C.victim.name) + "</b><div class=\"cf-muted\">" + esc(C.victim.age) + " عاماً · " + esc(C.victim.role) + "</div><p style=\"font-size:14px\">" + esc(C.victim.bio) + "</p></div></div>" +
      '<p class="cf-muted" style="font-size:13px">لديك ' + C.investigationPoints + " نقاط تحقيق لطلب تقارير الشرطة والمختبر والكاميرات، و" + (C.attempts || 3) + " محاولات اتهام. كلما حللت أسرع واستعملت نقاطاً أقل، ارتفعت نتيجتك.</p>" +
      '<button type="button" class="cf-btn wide" id="cfStart">ابدأ التحقيق 🔍</button>' +
      (b ? '<p class="cf-best" style="text-align:center">أفضل نتيجة: ' + b + "</p>" : "") + "</div>";
    app.innerHTML = h;
  }

  function view() {
    switch (S.tab) {
      case "scene": return vScene();
      case "suspects": return S.suspect ? vSuspect(S.suspect) : vSuspects();
      case "clues": return vClues();
      case "notes": return vNotes();
      case "accuse": return vAccuse();
      default: return vCase();
    }
  }

  function vCase() {
    return '<div class="cf-card"><h2>ملخص القضية</h2>' + C.intro.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</div>" +
      '<div class="cf-card"><h3>الضحية</h3><div class="cf-detail"><img src="' + esc(C.victim.image) + '" alt=""><div><b>' + esc(C.victim.name) + '</b><div class="cf-muted">' + esc(C.victim.age) + " عاماً · " + esc(C.victim.role) + "</div><p style=\"font-size:14px\">" + esc(C.victim.bio) + "</p></div></div></div>" +
      '<div class="cf-card"><h3>كيف تحقق؟</h3><ol><li>افحص مسرح الجريمة بالضغط على العلامات.</li><li>استجوب المشتبه فيهم واقرأ أقوالهم.</li><li>استعمل نقاط التحقيق لطلب التقارير والسجلات.</li><li>ثبّت الأدلة المهمة في دفترك واكتب ملاحظاتك.</li><li>حين تتأكد، قدّم اتهامك: الفاعل والدافع والوسيلة.</li></ol>' +
      '<button type="button" class="cf-btn sec small" id="cfReset">إعادة التحقيق من البداية</button></div>';
  }

  function sceneFound() { return C.scene.hotspots.filter(function (h) { return S.examined.indexOf(h.id) >= 0; }).length; }
  function progressText() { return "عثرت على " + sceneFound() + " من " + C.scene.hotspots.length + " أدلة في المكان"; }
  function vScene() {
    var sc = C.scene;
    var found = sc.hotspots.filter(function (hs) { return S.examined.indexOf(hs.id) >= 0; });
    var h = '<div class="cf-card sv-card"><div class="sv-head"><h2>مسرح الجريمة</h2><span class="cf-pill" id="svProgress">' + progressText() + "</span></div>" +
      '<div class="sv" id="sv"><div class="sv-stage" id="svStage"><img id="svImg" src="' + esc(sc.image) + '" alt="مسرح الجريمة" draggable="false" decoding="async">' +
      sc.hotspots.map(function (hs) {
        var done = S.examined.indexOf(hs.id) >= 0;
        var st = hs.w ? "left:" + hs.x + "%;top:" + hs.y + "%;width:" + hs.w + "%;height:" + hs.h + "%;" : "left:" + hs.x + "%;top:" + hs.y + "%;";
        return '<button type="button" class="shp' + (hs.w ? " box" : "") + (done ? " done" : "") + '" style="' + st + '" data-hs="' + esc(hs.id) + '" aria-label="' + esc(hs.label) + '"><span class="mk">' + (done ? "✓" : "") + "</span></button>";
      }).join("") + '</div>' +
      '<div class="sv-tools"><button type="button" class="sv-tool" data-zoom="in" aria-label="تكبير">+</button><button type="button" class="sv-tool" data-zoom="out" aria-label="تصغير">−</button><button type="button" class="sv-tool" data-zoom="reset" aria-label="إعادة الضبط">⟲</button></div>' +
      '<div class="sv-lens" id="svLens" hidden></div></div>' +
      '<div class="sv-bar"><p class="cf-muted sv-cap">' + esc(sc.caption || "") + '</p><button type="button" class="cf-btn sec small" id="svHint">💡 تلميح <small>(−' + hintCost() + ' نقطة)</small></button></div>' +
      '<div class="sv-found" id="svFound">' + found.map(foundChip).join("") + "</div></div>";
    return h;
  }
  function hintCost() { return (C.scene && C.scene.hintCost) || 20; }
  function foundChip(hs) {
    var c = hs.clue ? clueById[hs.clue] : null;
    return '<button type="button" class="chip' + (c ? "" : " flavor") + '" data-hs="' + esc(hs.id) + '">' + (c ? "🔎 " : "• ") + esc(c ? c.title : hs.label) + "</button>";
  }

  // ---- evidence card ----
  function openCard(id) {
    var hs = C.scene.hotspots.filter(function (x) { return x.id === id; })[0];
    if (!hs) return;
    var c = hs.clue ? clueById[hs.clue] : null;
    var img = hs.closeup || (c && c.image) || "";
    var old = $("#svModal"); if (old) old.remove();
    var m = document.createElement("div");
    m.id = "svModal"; m.className = "sv-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    var body = "";
    if (c) {
      var pinned = S.pinned.indexOf(c.id) >= 0;
      body = '<span class="type">' + esc(c.type) + "</span><h3>" + esc(c.title) + "</h3>" +
        (img ? '<img src="' + esc(img) + '" alt="' + esc(c.title) + '">' : "") +
        "<p>" + esc(c.text) + "</p>" + (c.list ? "<ul>" + c.list.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + (c.note ? "<p><b>" + esc(c.note) + "</b></p>" : "") +
        '<p class="nb">' + (pinned ? "📌 أُضيف إلى دفتر المحقق" : "") + "</p>";
    } else {
      body = '<span class="type">ملاحظة</span><h3>' + esc(hs.label) + "</h3>" + (img ? '<img src="' + esc(img) + '" alt="' + esc(hs.label) + '">' : "") + "<p>" + esc(hs.flavor || "لا شيء مهم هنا.") + "</p>";
    }
    m.innerHTML = '<div class="sv-modal-bg" data-close-card></div><div class="sv-modal-card"><button type="button" class="sv-close" data-close-card aria-label="إغلاق">✕</button>' + body + '<button type="button" class="cf-btn wide" data-close-card>متابعة الفحص</button></div>';
    document.body.appendChild(m);
    requestAnimationFrame(function () { m.classList.add("show"); });
  }
  function closeCard() { var m = $("#svModal"); if (m) { m.classList.remove("show"); setTimeout(function () { m.remove(); }, 200); } }

  function examineHotspot(id) {
    var hs = C.scene.hotspots.filter(function (x) { return x.id === id; })[0];
    if (!hs) return;
    var first = S.examined.indexOf(id) < 0;
    if (first) {
      S.examined.push(id);
      if (hs.clue) { unlock(hs.clue, true); if (S.pinned.indexOf(hs.clue) < 0) S.pinned.push(hs.clue); }
      save();
    }
    var btn = $('.shp[data-hs="' + id + '"]');
    if (btn) { btn.classList.add("done", "flash"); var mk = btn.querySelector(".mk"); if (mk) mk.textContent = "✓"; }
    var pr = $("#svProgress"); if (pr) pr.textContent = progressText();
    var fl = $("#svFound");
    if (fl && first) fl.insertAdjacentHTML("beforeend", foundChip(hs));
    var dot = $(".cf-tabs .dot"); if (dot) dot.textContent = S.unlocked.length;
    setTimeout(function () { openCard(id); }, first ? 420 : 0);
  }
  function useHint() {
    var left = C.scene.hotspots.filter(function (h) { return S.examined.indexOf(h.id) < 0; });
    if (!left.length) { toast("عثرت على كل شيء في المكان"); return; }
    var real = left.filter(function (h) { return h.clue; });
    var hs = (real.length ? real : left)[0];
    S.hints = (S.hints || 0) + 1; save();
    if (viewer) viewer.focus(hs);
    var btn = $('.shp[data-hs="' + hs.id + '"]');
    if (btn) { btn.classList.remove("hint"); void btn.offsetWidth; btn.classList.add("hint"); setTimeout(function () { btn.classList.remove("hint"); }, 2600); }
    toast("تلميح: انظر حول «" + hs.label + "» (−" + hintCost() + " نقطة)");
  }

  // ---- pan / zoom viewer ----
  var viewer = null;
  function setupViewer() {
    viewer = null;
    var vp = $("#sv"); if (!vp) return;
    var stage = $("#svStage"), img = $("#svImg"), lens = $("#svLens");
    var s = 1, tx = 0, ty = 0, base = 1, iw = 0, ih = 0;
    function layout() {
      var r = vp.getBoundingClientRect();
      var nw = img.naturalWidth || 1280, nh = img.naturalHeight || 720;
      // fit: contain on wide screens, fill height (pan sideways) on portrait phones
      var fit = Math.min(r.width / nw, r.height / nh);
      var cover = Math.max(r.width / nw, r.height / nh);
      base = (r.height > r.width * 0.9) ? cover : fit;
      iw = nw; ih = nh;
      stage.style.width = nw + "px"; stage.style.height = nh + "px";
    }
    function clamp() {
      var r = vp.getBoundingClientRect();
      var w = iw * s, h = ih * s;
      tx = w <= r.width ? (r.width - w) / 2 : Math.min(0, Math.max(r.width - w, tx));
      ty = h <= r.height ? (r.height - h) / 2 : Math.min(0, Math.max(r.height - h, ty));
    }
    function apply(anim) {
      clamp();
      stage.style.transition = anim ? "transform .35s ease" : "none";
      stage.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + s + ")";
      var inv = 1 / s;
      Array.prototype.forEach.call(stage.querySelectorAll(".shp .mk"), function (m) { m.style.transform = "translate(-50%,-50%) scale(" + inv + ")"; });
    }
    function reset(anim) { layout(); s = base; tx = 0; ty = 0; apply(anim); }
    function zoomAt(cx, cy, ns, anim) {
      ns = Math.max(base, Math.min(base * 4, ns));
      var k = ns / s;
      tx = cx - (cx - tx) * k; ty = cy - (cy - ty) * k; s = ns; apply(anim);
    }
    function rel(ev) { var r = vp.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
    img.onload = function () { reset(false); };
    reset(false);
    window.addEventListener("resize", function () { if (document.body.contains(vp)) reset(false); });

    var pts = {}, last = null, pinchD = 0, moved = false, downTarget = null, lastTap = 0, lastTapPos = null;
    vp.addEventListener("pointerdown", function (ev) {
      vp.setPointerCapture && vp.setPointerCapture(ev.pointerId);
      pts[ev.pointerId] = rel(ev);
      var n = Object.keys(pts).length;
      if (n === 1) { last = rel(ev); moved = false; downTarget = ev.target.closest("[data-hs]"); }
      if (n === 2) { var a = Object.values(pts); pinchD = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); moved = true; }
    });
    vp.addEventListener("pointermove", function (ev) {
      var p = rel(ev);
      if (lens && ev.pointerType === "mouse" && !(ev.buttons)) {
        lens.hidden = false; lens.style.left = p.x + "px"; lens.style.top = p.y + "px";
        var ix = (p.x - tx) / s, iy = (p.y - ty) / s;
        lens.style.backgroundImage = "url('" + img.src + "')";
        lens.style.backgroundSize = iw * s * 1.8 + "px " + ih * s * 1.8 + "px";
        lens.style.backgroundPosition = (-ix * s * 1.8 + 45) + "px " + (-iy * s * 1.8 + 45) + "px";
      }
      if (!(ev.pointerId in pts)) return;
      pts[ev.pointerId] = p;
      var ids = Object.keys(pts);
      if (ids.length === 2) {
        var a = pts[ids[0]], b = pts[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchD) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, s * d / pinchD, false);
        pinchD = d; return;
      }
      if (last) {
        var dx = p.x - last.x, dy = p.y - last.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
        if (moved) { tx += dx; ty += dy; apply(false); vp.classList.add("drag"); }
        last = p;
      }
    });
    function up(ev) {
      var wasMoved = moved;
      delete pts[ev.pointerId];
      var n = Object.keys(pts).length;
      if (n < 2) pinchD = 0;
      if (n === 1) { last = pts[Object.keys(pts)[0]]; return; }
      last = null; vp.classList.remove("drag");
      if (ev.type !== "pointerup" || wasMoved) return;
      var now = Date.now(), p = rel(ev);
      if (now - lastTap < 320 && lastTapPos && Math.hypot(p.x - lastTapPos.x, p.y - lastTapPos.y) < 30) {
        zoomAt(p.x, p.y, s > base * 1.2 ? base : base * 2.2, true); lastTap = 0; return;
      }
      lastTap = now; lastTapPos = p;
      var hsEl = downTarget;
      if (hsEl) examineHotspot(hsEl.getAttribute("data-hs"));
    }
    vp.addEventListener("pointerup", up);
    vp.addEventListener("pointercancel", up);
    vp.addEventListener("pointerleave", function () { if (lens) lens.hidden = true; });
    vp.addEventListener("wheel", function (ev) { ev.preventDefault(); var p = rel(ev); zoomAt(p.x, p.y, s * (ev.deltaY < 0 ? 1.15 : 1 / 1.15), false); }, { passive: false });
    vp.addEventListener("dblclick", function (ev) { ev.preventDefault(); });
    viewer = {
      zoom: function (dir) { var r = vp.getBoundingClientRect(); if (dir === "reset") return reset(true); zoomAt(r.width / 2, r.height / 2, s * (dir === "in" ? 1.4 : 1 / 1.4), true); },
      focus: function (hs) {
        var r = vp.getBoundingClientRect();
        var cx = (hs.w ? hs.x + hs.w / 2 : hs.x) / 100 * iw, cy = (hs.h ? hs.y + hs.h / 2 : hs.y) / 100 * ih;
        s = Math.max(s, base * 1.6);
        tx = r.width / 2 - cx * s; ty = r.height / 2 - cy * s; apply(true);
      }
    };
  }

  function vSuspects() {

    return '<div class="cf-card"><h2>المشتبه فيهم</h2><p class="cf-muted" style="font-size:13px">اضغط على أي شخص لقراءة ملفه واستجوابه.</p><div class="cf-people">' +
      C.suspects.map(function (s) {
        var n = (S.asked[s.id] || []).length;
        return '<button type="button" class="person" data-suspect="' + esc(s.id) + '"><img src="' + esc(s.image) + '" alt="' + esc(s.name) + '" loading="lazy"><div class="n"><b>' + esc(s.name) + "</b><span>" + esc(s.role) + "</span>" + (n ? '<br><span>أسئلة: ' + n + "/" + s.questions.length + "</span>" : "") + "</div></button>";
      }).join("") + "</div></div>";
  }

  function vSuspect(id) {
    var s = susById[id]; var asked = S.asked[id] || [];
    return '<div class="cf-card"><button type="button" class="cf-btn sec small" data-back-suspects>→ كل المشتبه فيهم</button>' +
      '<div class="cf-detail" style="margin-top:10px"><img src="' + esc(s.image) + '" alt="' + esc(s.name) + '"><div><h2 style="margin:0">' + esc(s.name) + '</h2><div class="cf-muted">' + s.age + " عاماً · " + esc(s.role) + "</div></div></div>" +
      "<p>" + esc(s.profile) + '</p><p style="font-size:14px"><b style="color:#ff8a7a">ما يثير الشك:</b> ' + esc(s.motiveHint) + "</p>" +
      "<h3>الاستجواب</h3>" + s.questions.map(function (q, i) {
        return '<div class="qa">' + (asked.indexOf(i) >= 0 ? "<b>" + esc(q.q) + '</b><div class="a">«' + esc(q.a) + "»</div>" : '<button type="button" class="cf-btn sec small" data-ask="' + i + '">❓ ' + esc(q.q) + "</button>") + "</div>";
      }).join("") + "</div>";
  }

  function clueHtml(c, inNotebook) {
    var pinned = S.pinned.indexOf(c.id) >= 0;
    return '<div class="clue' + (pinned ? " pinned" : "") + '" data-clue="' + esc(c.id) + '"><span class="type">' + esc(c.type) + "</span>" +
      '<button type="button" class="cf-btn small pin ' + (pinned ? "" : "sec") + '" data-pin="' + esc(c.id) + '">' + (pinned ? "📌 مثبّت" : "📌 ثبّت") + "</button>" +
      "<h3>" + esc(c.title) + "</h3>" + (c.image ? '<img src="' + esc(c.image) + '" alt="' + esc(c.title) + '" loading="lazy">' : "") +
      "<p>" + esc(c.text) + "</p>" + (c.list ? "<ul>" + c.list.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
      (c.note ? "<p><b>" + esc(c.note) + "</b></p>" : "") + "</div>";
  }

  function vClues() {
    var h = '<div class="cf-card"><h2>الأدلة</h2><p class="cf-muted" style="font-size:13px">نقاط التحقيق المتبقية: <b style="color:var(--gold2)">' + S.points + '</b>. الأدلة المقفلة تُفتح بالفحص أو بنقاط التحقيق.</p>';
    C.clues.forEach(function (c) {
      if (isUnlocked(c.id)) { h += clueHtml(c); return; }
      h += '<div class="clue locked" data-clue="' + esc(c.id) + '"><span class="type">' + esc(c.type) + "</span><h3>🔒 " + esc(c.title) + "</h3>";
      if (c.unlock.kind === "points") {
        h += '<p class="cf-muted">يتطلب ' + c.unlock.cost + ' من نقاط التحقيق.</p><button type="button" class="cf-btn small" data-buy="' + esc(c.id) + '"' + (S.points < c.unlock.cost ? " disabled" : "") + ">اطلب هذا الدليل (" + c.unlock.cost + ")</button>";
      } else {
        h += '<p class="cf-muted">' + esc(c.unlock.hint || "افحص مسرح الجريمة") + "</p>";
      }
      h += "</div>";
    });
    return h + "</div>";
  }

  function vNotes() {
    var pinned = S.pinned.filter(isUnlocked);
    return '<div class="cf-card"><h2>دفتر المحقق</h2><h3>ملاحظاتي</h3><div class="note-paper"><textarea id="cfNotes" placeholder="اكتب ملاحظاتك هنا..." aria-label="ملاحظات المحقق">' + esc(S.notes) + "</textarea></div>" +
      "<h3 style=\"margin-top:14px\">الأدلة المثبّتة (" + pinned.length + ")</h3>" +
      (pinned.length ? pinned.map(function (id) { return clueHtml(clueById[id], true); }).join("") : '<p class="cf-muted">لم تثبّت أي دليل بعد. اضغط «📌 ثبّت» على أي دليل.</p>') + "</div>";
  }

  var pick = { killer: null, motive: null, method: null };
  function vAccuse() {
    var A = C.accusation; var left = (C.attempts || 3) - S.attempts.length;
    var h = '<div class="cf-card"><h2>تقديم الاتهام</h2><p class="cf-muted">المحاولات المتبقية: <b style="color:#ff8a7a">' + left + "</b></p>";
    if (S.attempts.length) h += '<div class="feedback bad">آخر محاولة لم تكن صحيحة. راجع الأدلة قبل المحاولة التالية.</div>';
    h += "<h3>1. من الفاعل؟</h3>" + A.killers.map(function (id) { var s = susById[id]; return '<button type="button" class="opt' + (pick.killer === id ? " sel" : "") + '" data-pick="killer" data-val="' + id + '"><img class="por" src="' + esc(s.image) + '" alt="">' + esc(s.name) + "</button>"; }).join("");
    h += "<h3>2. ما الدافع؟</h3>" + A.motives.map(function (m) { return '<button type="button" class="opt' + (pick.motive === m.id ? " sel" : "") + '" data-pick="motive" data-val="' + m.id + '">' + esc(m.text) + "</button>"; }).join("");
    h += "<h3>3. ما الوسيلة؟</h3>" + A.methods.map(function (m) { return '<button type="button" class="opt' + (pick.method === m.id ? " sel" : "") + '" data-pick="method" data-val="' + m.id + '">' + esc(m.text) + "</button>"; }).join("");
    h += '<button type="button" class="cf-btn danger wide" id="cfAccuseBtn"' + (pick.killer && pick.motive && pick.method ? "" : " disabled") + ">قدّم الاتهام ⚖️</button></div>";
    return h;
  }

  function calcScore(solved) {
    if (!solved) return 0;
    var att = S.attempts.length; // includes the correct one
    var base = att === 1 ? 600 : att === 2 ? 450 : 300;
    var mins = elapsed() / 60000;
    var time = Math.round(Math.max(0, 250 * (1 - Math.max(0, mins - 5) / 25)));
    var spent = C.investigationPoints - S.points;
    var pts = Math.max(0, 150 - spent * 15);
    return Math.max(0, base + time + pts - (S.hints || 0) * hintCost());
  }

  function accuse() {
    commitTime();
    var sol = C.accusation.solution;
    var ok = pick.killer === sol.killer && pick.motive === sol.motive && pick.method === sol.method;
    S.attempts.push({ killer: pick.killer, motive: pick.motive, method: pick.method, ok: ok });
    if (ok || S.attempts.length >= (C.attempts || 3)) {
      S.finished = true; S.solved = ok; S.score = calcScore(ok); S.finalTime = S.elapsed;
      if (ok && S.score > best()) { try { localStorage.setItem(BEST, String(S.score)); } catch (e) {} }
      // Leaderboard hook: wire this to the database later (planned after the Neon migration).
      if (window.CrimeFilesLeaderboard && typeof window.CrimeFilesLeaderboard.submit === "function") {
        try { window.CrimeFilesLeaderboard.submit({ caseId: C.id, score: S.score, solved: ok, attempts: S.attempts.length, timeMs: S.elapsed, pointsLeft: S.points }); } catch (e) {}
      }
    }
    pick = { killer: null, motive: null, method: null };
    save(); render();
    window.scrollTo(0, 0);
    if (!S.finished) toast("الاتهام غير صحيح. بقيت " + ((C.attempts || 3) - S.attempts.length) + " محاولة");
  }

  function shareText() {
    return "🕵️ ملفات الجريمة — القضية " + C.number + ": " + C.title + "\n" +
      (S.solved ? "✅ حللت القضية في " + fmtTime(S.finalTime || S.elapsed) + " بـ " + S.attempts.length + " محاولة\n🏆 نتيجتي: " + S.score : "🔍 قضية غامضة تنتظر من يحلها") +
      "\nهل تستطيع حلها؟ " + location.origin + location.pathname.replace(/case-[^/]*\/?$/, "");
  }
  function renderEnd() {
    $("#cfTabs").hidden = true;
    var R = C.solution;
    var h = '<div class="cf-card" style="text-align:center"><span class="cf-stamp">' + (S.solved ? "قضية محلولة" : "قضية مغلقة") + "</span>" +
      '<div style="font-size:44px">' + (S.solved ? "🏆" : "🗂️") + "</div><h2>" + (S.solved ? "أحسنت أيها المحقق!" : "انتهت المحاولات") + "</h2>" +
      '<div class="score-big">' + S.score + '</div><div class="cf-muted">نقطة</div>' +
      '<div class="stats"><div><b>' + fmtTime(S.finalTime || S.elapsed) + '</b><span>الوقت</span></div><div><b>' + S.attempts.length + '</b><span>المحاولات</span></div><div><b>' + (C.investigationPoints - S.points) + '</b><span>نقاط تحقيق مستعملة</span></div></div>' +
      '<p class="cf-best">أفضل نتيجة: ' + best() + "</p>" +
      '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button type="button" class="cf-btn" id="cfShare">شارك نتيجتك 📤</button><button type="button" class="cf-btn sec" id="cfReplay">أعد التحقيق 🔁</button></div>' +
      '<p id="cfShareStatus" class="cf-muted" role="status"></p><textarea id="cfShareText" readonly hidden aria-label="نص المشاركة" style="width:100%"></textarea></div>';
    h += '<div class="cf-card"><h3>الحقيقة كاملة</h3><p class="reveal-h">' + esc(R.headline) + "</p><p>" + esc(R.summary) + "</p><h3>كيف تصل إلى الحل؟</h3><ol>" + R.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
      (R.cleared ? "<h3>لماذا الباقون أبرياء؟</h3><ul>" + R.cleared.map(function (c) { return "<li><b>" + esc(susById[c.id] ? susById[c.id].name : "") + ":</b> " + esc(c.text) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
    h += '<div class="cf-card" style="text-align:center"><div style="font-size:34px">🔒</div><h3>' + esc(C.nextCaseTeaser || "القضية القادمة بعد يومين") + '</h3><p class="cf-muted">تابع صفحة القضايا لتعرف موعد القضية الجديدة.</p><a class="cf-btn sec" href="../">كل القضايا</a></div>';
    app.innerHTML = h;
  }

  // events
  document.addEventListener("click", function (e) {
    var t = e.target.closest("button, a"); if (!t) return;
    if (t.hasAttribute("data-close-card")) { closeCard(); return; }
    var z = t.getAttribute("data-zoom"); if (z && viewer) { viewer.zoom(z); return; }
    if (t.id === "svHint") { useHint(); return; }
    if (t.id === "cfStart") { S.started = true; tickStart = Date.now(); save(); render(); return; }
    var tab = t.getAttribute("data-tab");
    if (tab) { S.tab = tab; if (tab !== "suspects") S.suspect = null; save(); render(); window.scrollTo(0, 0); return; }
    var hs = t.getAttribute("data-hs");
    if (hs) { if (!t.classList.contains("shp")) examineHotspot(hs); return; }
    var sp = t.getAttribute("data-suspect");
    if (sp) { S.suspect = sp; save(); render(); window.scrollTo(0, 0); return; }
    if (t.hasAttribute("data-back-suspects")) { S.suspect = null; render(); return; }
    var ask = t.getAttribute("data-ask");
    if (ask != null && S.suspect) { var arr = S.asked[S.suspect] || (S.asked[S.suspect] = []); if (arr.indexOf(+ask) < 0) arr.push(+ask); save(); render(); return; }
    var buy = t.getAttribute("data-buy");
    if (buy) { var c = clueById[buy]; if (S.points >= c.unlock.cost) { S.points -= c.unlock.cost; unlock(buy); save(); render(); } return; }
    var pin = t.getAttribute("data-pin");
    if (pin) { var i = S.pinned.indexOf(pin); if (i >= 0) S.pinned.splice(i, 1); else S.pinned.push(pin); save(); render(); return; }
    var pk = t.getAttribute("data-pick");
    if (pk) { pick[pk] = t.getAttribute("data-val"); render(); return; }
    if (t.id === "cfAccuseBtn") { accuse(); return; }
    if (t.id === "cfReset" || t.id === "cfReplay") {
      if (t.id === "cfReset" && !confirm("هل تريد إعادة التحقيق من البداية؟")) return;
      var b = best(); S = fresh(); tickStart = Date.now(); save(); render(); window.scrollTo(0, 0); return;
    }
    if (t.id === "cfShare") {
      var txt = shareText(); var st = $("#cfShareStatus");
      if (navigator.share) { navigator.share({ text: txt }).catch(function () {}); return; }
      var done = function () { st.textContent = "تم نسخ النتيجة ✅"; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback); else fallback();
      function fallback() { var ta = $("#cfShareText"); ta.hidden = false; ta.value = txt; ta.select(); try { document.execCommand("copy"); done(); } catch (e) { st.textContent = "انسخ النص أدناه"; } }
      return;
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCard(); });
  document.addEventListener("input", function (e) { if (e.target.id === "cfNotes") { S.notes = e.target.value; save(); } });
  window.addEventListener("pagehide", function () { commitTime(); save(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) { commitTime(); save(); } else { tickStart = Date.now(); } });
  setInterval(function () { var el = $("#cfTimer"); if (el) el.textContent = fmtTime(elapsed()); }, 1000);
  setInterval(function () { if (S.started && !S.finished && !document.hidden) { commitTime(); save(); } }, 5000);

  render();
})();
