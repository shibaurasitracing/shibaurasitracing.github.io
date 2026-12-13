// 部員紹介の年度タブ。JSが動かないときは全年度を並べて表示する。
(function () {
  var tabs = document.querySelectorAll(".year-tabs button");
  var panels = document.querySelectorAll(".year-panel");
  if (!tabs.length) return;
  document.documentElement.classList.add("js");
  function select(year) {
    tabs.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-year") === year ? "true" : "false");
    });
    panels.forEach(function (p) {
      p.hidden = p.getAttribute("data-year") !== year;
    });
  }
  tabs.forEach(function (b) {
    b.addEventListener("click", function () {
      select(b.getAttribute("data-year"));
    });
  });
  select(tabs[0].getAttribute("data-year"));
})();
