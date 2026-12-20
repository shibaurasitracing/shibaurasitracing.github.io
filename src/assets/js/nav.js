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
