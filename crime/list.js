/* صفحة قائمة القضايا */
(function () {
  var box = document.getElementById("cfCases");
  var cases = window.CRIME_CASES || [];
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function best(id) { try { return Number(localStorage.getItem("crimefiles:best:" + id) || 0); } catch (e) { return 0; } }
  function progress(id) { try { var s = JSON.parse(localStorage.getItem("crimefiles:" + id) || "null"); if (!s || !s.started) return ""; return s.finished ? (s.solved ? " · ✅ محلولة" : " · انتهت المحاولات") : " · قيد التحقيق"; } catch (e) { return ""; } }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function render() {
    var now = Date.now();
    box.innerHTML = cases.map(function (c) {
      var released = c.status === "available" || (c.releaseAt && new Date(c.releaseAt).getTime() <= now && c.path);
      if (released && c.path) {
        var b = best(c.id);
        return '<article class="cf-case"><img src="' + esc(c.image) + '" alt="' + esc(c.title) + '" loading="lazy"><div class="body"><span class="cf-stamp">القضية ' + c.number + '</span><h3>' + esc(c.title) + '</h3><p class="cf-muted">' + esc(c.summary) + '</p><p class="cf-best">' + (b ? "أفضل نتيجة: " + b : "لم تُحل بعد") + progress(c.id) + '</p><a class="cf-btn" href="' + esc(c.path) + '">ابدأ التحقيق 🔍</a></div></article>';
      }
      var cd = "";
      if (c.releaseAt) {
        var d = Math.max(0, new Date(c.releaseAt).getTime() - now);
        var days = Math.floor(d / 86400000), h = Math.floor(d / 3600000) % 24, m = Math.floor(d / 60000) % 60, s = Math.floor(d / 1000) % 60;
        cd = d > 0 ? '<div class="cf-count" aria-label="العد التنازلي"><div><b>' + days + '</b><span>يوم</span></div><div><b>' + pad(h) + '</b><span>ساعة</span></div><div><b>' + pad(m) + '</b><span>دقيقة</span></div><div><b>' + pad(s) + '</b><span>ثانية</span></div></div>' : '<p class="cf-muted">تُنشر قريباً جداً</p>';
      }
      return '<article class="cf-case locked"><div class="ph" aria-hidden="true">🔒</div><div class="body"><span class="cf-stamp">قريباً</span><h3>' + esc(c.title) + '</h3><p class="cf-muted">' + esc(c.summary) + "</p>" + cd + "</div></article>";
    }).join("");
  }
  render();
  setInterval(render, 1000);
})();
