(() => {
  "use strict";
  const players = window.GUESS_PLAYERS;
  const TOTAL = 10;
  const KEY = "alaadin32-guess-player-best";
  const $ = id => document.getElementById(id);
  let rounds = [], index = 0, clue = 1, score = 0, answered = false, history = [], best = 0, previous = [];

  try {
    const saved = Number(localStorage.getItem(KEY));
    if (Number.isFinite(saved) && saved >= 0 && saved <= 30) best = Math.floor(saved);
  } catch (_) {}

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function points(n) {
    if (n === 1) return "نقطة واحدة";
    if (n === 2) return "نقطتين";
    return n + " نقاط";
  }
  function updateBest() {
    document.querySelectorAll(".best-value").forEach(n => n.textContent = String(best));
  }
  function show(id) {
    ["startScreen", "gameScreen", "endScreen"].forEach(s => $(s).hidden = s !== id);
  }
  function toTop() { window.scrollTo({ top: 0, behavior: "instant" }); }

  function start() {
    const fresh = shuffle(players.filter(p => !previous.includes(p.name)));
    const rest = shuffle(players.filter(p => previous.includes(p.name)));
    rounds = fresh.concat(rest).slice(0, TOTAL).map(p => ({ p, choices: shuffle([p.name, ...p.wrong]) }));
    previous = rounds.map(r => r.p.name);
    index = 0; score = 0; history = [];
    show("gameScreen");
    renderRound();
    toTop();
    $("questionTitle").focus({ preventScroll: true });
  }

  function renderClues() {
    const p = rounds[index].p;
    const list = $("clues");
    list.replaceChildren();
    p.clues.forEach((text, i) => {
      const visible = answered || i < clue;
      const li = el("li", "clue" + (visible ? "" : " locked"));
      if (visible && !answered && i === clue - 1) li.classList.add("reveal");
      li.append(el("span", "clue-num", String(i + 1)));
      li.append(el("span", "clue-text", visible ? text : "تلميحة مقفلة"));
      list.append(li);
    });
  }

  function renderRound() {
    clue = 1; answered = false;
    const r = rounds[index];
    const card = $("questionCard");
    card.className = "g-card question-card enter";
    $("round").textContent = (index + 1) + " من " + TOTAL;
    $("score").textContent = String(score);
    $("progress").setAttribute("aria-valuenow", String(index + 1));
    $("progressBar").style.width = ((index + 1) / TOTAL * 100) + "%";
    $("mystery").textContent = "?";
    $("feedback").hidden = true;
    $("feedback").replaceChildren();
    $("nextBtn").hidden = true;
    $("choices").replaceChildren();
    r.choices.forEach((name, i) => {
      const b = el("button", "choice");
      b.type = "button";
      b.dataset.name = name;
      b.append(el("span", "choice-letter", ["أ", "ب", "ج", "د"][i]), el("span", "", name));
      b.addEventListener("click", () => answer(name, b));
      $("choices").append(b);
    });
    renderClues();
    updateControls();
  }

  function updateControls() {
    const value = 4 - clue;
    $("worth").textContent = answered ? "انتهت الجولة" : "الإجابة الصحيحة الآن تمنحك " + points(value);
    const reveal = $("revealBtn");
    reveal.hidden = answered || clue >= 3;
    if (!reveal.hidden) reveal.textContent = "💡 اكشف تلميحة أخرى (النقاط تصبح " + (value - 1) + ")";
  }

  function revealClue() {
    if (answered || clue >= 3) return;
    clue++;
    renderClues();
    updateControls();
    if (clue === 3) $("choices").querySelector("button").focus({ preventScroll: true });
  }

  function answer(name, button) {
    if (answered) return;
    answered = true;
    const p = rounds[index].p;
    const correct = name === p.name;
    const gained = correct ? 4 - clue : 0;
    score += gained;
    history.push({ name: p.name, correct, gained });
    $("score").textContent = String(score);
    $("choices").querySelectorAll("button").forEach(b => {
      b.disabled = true;
      if (b.dataset.name === p.name) {
        b.classList.add("correct");
        b.append(el("span", "mark", "✓"));
      } else if (b === button) {
        b.classList.add("wrong");
        b.append(el("span", "mark", "✕"));
      } else b.classList.add("dim");
    });
    const card = $("questionCard");
    card.classList.remove("enter");
    card.classList.add(correct ? "is-correct" : "is-wrong");
    $("mystery").textContent = correct ? "⚽" : "😞";
    const fb = $("feedback");
    fb.className = "feedback " + (correct ? "good" : "bad");
    fb.replaceChildren(
      el("strong", "", correct ? "هدف! إجابة صحيحة 🎉 +" + gained : "إجابة خاطئة!"),
      el("span", "", "اللاعب هو: " + p.name)
    );
    fb.hidden = false;
    renderClues();
    updateControls();
    const next = $("nextBtn");
    next.textContent = index === TOTAL - 1 ? "اعرض النتيجة النهائية 🏆" : "الجولة التالية ◀";
    next.hidden = false;
    next.focus({ preventScroll: true });
    fb.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  function next() {
    if (!answered) return;
    if (index < TOTAL - 1) {
      index++;
      renderRound();
      toTop();
      $("questionTitle").focus({ preventScroll: true });
    } else finish();
  }

  function finish() {
    answered = false;
    const isNew = score > best;
    if (isNew) {
      best = score;
      try { localStorage.setItem(KEY, String(best)); } catch (_) {}
    }
    updateBest();
    $("finalScore").textContent = String(score);
    $("correctCount").textContent = String(history.filter(h => h.correct).length);
    $("newBest").hidden = !isNew;
    const tier = score >= 25 ? ["🏆", "أسطورة كروية! معرفتك بالنجوم مذهلة."]
      : score >= 18 ? ["🥇", "أداء رائع! أنت خبير حقيقي في كرة القدم."]
      : score >= 10 ? ["👏", "نتيجة جيدة! لا تزال أمامك فرصة لتتحسن."]
      : ["⚽", "بداية الطريق! جرّب مرة أخرى وتحدَّ أصدقاءك."];
    $("endIcon").textContent = tier[0];
    $("endMessage").textContent = tier[1];
    $("history").replaceChildren(...history.map(h => {
      const li = el("li", h.correct ? "good" : "bad");
      li.append(el("span", "", (h.correct ? "✓ " : "✕ ") + h.name), el("strong", "", String(h.gained)));
      return li;
    }));
    $("shareStatus").textContent = "";
    $("shareText").hidden = true;
    show("endScreen");
    toTop();
    $("endTitle").focus({ preventScroll: true });
  }

  async function copy(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    const area = $("shareText");
    area.value = text;
    area.hidden = false;
    area.focus();
    area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (_) {}
    if (ok) area.hidden = true;
    return ok;
  }

  async function share() {
    const url = "https://alaadin32.com/guess/";
    const text = "حققت " + score + " من 30 نقطة في لعبة «خمّن اللاعب» ⚽ هل تستطيع التفوق عليّ؟";
    $("shareStatus").textContent = "";
    if (navigator.share) {
      try {
        await navigator.share({ title: "خمّن اللاعب | ألعاب علاء الدين", text, url });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    const ok = await copy(text + "\n" + url);
    $("shareStatus").textContent = ok ? "تم نسخ النتيجة، يمكنك إرسالها لأصدقائك ✅" : "انسخ النص التالي وأرسله لأصدقائك:";
  }

  $("startBtn").addEventListener("click", start);
  $("againBtn").addEventListener("click", start);
  $("revealBtn").addEventListener("click", revealClue);
  $("nextBtn").addEventListener("click", next);
  $("shareBtn").addEventListener("click", share);
  updateBest();
})();
