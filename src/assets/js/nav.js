// スマホ用の全画面メニュー（開閉ボタン）。PC表示では何もしない。
(function () {
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("gnav");
  if (!btn || !nav) return;
  var root = document.documentElement;
  var lbl = btn.querySelector(".lbl");

  function isOpen() { return root.classList.contains("nav-open"); }
  function set(open) {
    root.classList.toggle("nav-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    if (lbl) lbl.textContent = open ? "Close" : "Menu";
  }
  set(false);

  btn.addEventListener("click", function () { set(!isOpen()); });
  nav.addEventListener("click", function (e) {
    if (e.target.closest("a")) set(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) { set(false); btn.focus(); }
  });
  // 画面を広げてPC表示になったら閉じる
  var mq = window.matchMedia("(min-width: 961px)");
  var onChange = function (e) { if (e.matches) set(false); };
  if (mq.addEventListener) mq.addEventListener("change", onChange);
  else if (mq.addListener) mq.addListener(onChange);
})();

/* ページの一番上へ戻るボタン */
(function () {
  var b = document.querySelector(".to-top");
  if (!b) return;
  var tick = false;
  var upd = function () { tick = false; b.classList.toggle("show", window.scrollY > 500); };
  window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  b.addEventListener("click", function (e) {
    e.preventDefault();
    var rm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: rm ? "auto" : "smooth" });
  });
  upd();
})();

/* スクロールで、カード・写真・見出しがふわっと現れる */
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var els = document.querySelectorAll(".alt, .fig, .plan, .ev-step, .xp, .news-cards li, .x-tiles li, .ev-list li, .container.page h3:not(.xm), .champion, .honor, .gallery li");
  if (!els.length) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  var vh = window.innerHeight;
  els.forEach(function (el, i) {
    if (el.getBoundingClientRect().top < vh * 0.9) return; // 最初から見えているものは動かさない
    el.classList.add("rv");
    el.style.transitionDelay = (i % 3) * 70 + "ms";
    io.observe(el);
  });
})();

/* 見出しの後ろの黄色い「133」：スクロールに合わせて、少し流れて傾く */
(function () {
  var h = document.querySelector(".page-head:not(.home)");
  if (!h) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var t = false;
  var upd = function () {
    t = false;
    var p = Math.max(0, Math.min(1, window.scrollY / 450));
    h.style.setProperty("--s", p.toFixed(3));
  };
  window.addEventListener("scroll", function () { if (!t) { t = true; requestAnimationFrame(upd); } }, { passive: true });
  upd();
})();
