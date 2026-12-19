// 比較ページ：同じページを案ごとの枠（iframe）に並べ、同じページ・同じ位置を見比べられるようにする。
// 案は plans.json、ページは pages.json から（案を足すときは plans.json に1件足すだけ）。
(function () {
  "use strict";
  var plans = JSON.parse(document.getElementById("plans-data").textContent);
  var pages = JSON.parse(document.getElementById("pages-data").textContent);
  var framesEl = document.getElementById("frames");
  var tabsEl = document.getElementById("tabs");
  var pageSel = document.getElementById("pageSel");
  var devSeg = document.getElementById("devSeg");
  var syncChk = document.getElementById("syncChk");
  var hint = document.getElementById("hint");
  var root = document.body;
  var NARROW = 900;

  var q = new URLSearchParams(location.search);
  var state = {
    page: q.get("page") || "",
    dev: q.get("device") === "sp" ? "sp" : "pc",
    tab: 0
  };
  if (!pages.some(function (p) { return p.path === state.page; })) state.page = "";

  var base = (document.body.dataset.root || "/").replace(/\/?$/, "/"); // 公開サイト本体の場所（例 / ）
  var panes = []; // {plan, el, box, frame, w, h}

  function isNarrow() { return window.innerWidth < NARROW; }
  function url(plan, page) { return base + plan.path + page; }

  // ---- 枠をつくる ----
  plans.forEach(function (plan, i) {
    var pane = document.createElement("section");
    pane.className = "pane";
    pane.innerHTML =
      '<h3><span class="id">' + plan.id + '</span><span class="t">Plan ' + plan.id + "　" + plan.title +
      '</span><a target="_blank" rel="noopener">単独で開く ↗</a></h3>' +
      '<p class="desc"></p><div class="box"><iframe title="Plan ' + plan.id + '" loading="lazy"></iframe></div>';
    pane.querySelector(".desc").textContent = plan.desc;
    var o = { plan: plan, el: pane, box: pane.querySelector(".box"), frame: pane.querySelector("iframe"), link: pane.querySelector("h3 a") };
    framesEl.appendChild(pane);
    panes.push(o);

    var tab = document.createElement("button");
    tab.type = "button";
    tab.setAttribute("role", "tab");
    tab.textContent = "Plan " + plan.id;
    tab.addEventListener("click", function () { state.tab = i; layout(); });
    tabsEl.appendChild(tab);

    o.frame.addEventListener("load", function () { onFrameLoad(o); });
  });

  // ---- ページを切り替える ----
  function setPage(page, except) {
    state.page = page;
    pageSel.value = page;
    panes.forEach(function (o) {
      o.link.href = url(o.plan, page);
      if (o === except) return;
      var want = url(o.plan, page);
      var cur = "";
      try { cur = o.frame.contentWindow.location.pathname; } catch (e) {}
      if (cur !== want) o.frame.src = want;
    });
    var nq = new URLSearchParams();
    if (page) nq.set("page", page);
    if (state.dev === "sp") nq.set("device", "sp");
    var s = nq.toString();
    history.replaceState(null, "", location.pathname + (s ? "?" + s : "") + location.hash);
  }

  // 枠の中でリンクをたどったら、ほかの案も同じページへ
  function onFrameLoad(o) {
    var win, doc, rel = null;
    try { win = o.frame.contentWindow; doc = win.document; } catch (e) { return; }
    var prefix = base + o.plan.path;
    if (win.location.pathname.indexOf(prefix) === 0) rel = win.location.pathname.slice(prefix.length);
    // 比較用の枠の中では、左下の「Plan」札は不要
    var st = doc.createElement("style");
    st.textContent = ".plan-badge{display:none!important}";
    doc.head.appendChild(st);
    // スクロール連動
    win.addEventListener("scroll", function () { onScroll(o, win); }, { passive: true });
    if (rel !== null && rel !== state.page && pages.some(function (p) { return p.path === rel; })) setPage(rel, o);
  }

  // ---- スクロールを連動 ----
  var lock = false;
  function ratio(win) {
    var d = win.document.documentElement;
    var max = d.scrollHeight - win.innerHeight;
    return max > 0 ? win.scrollY / max : 0;
  }
  function onScroll(src, win) {
    if (lock || !syncChk.checked || isNarrow()) return;
    var r = ratio(win);
    lock = true;
    panes.forEach(function (o) {
      if (o === src) return;
      try {
        var w = o.frame.contentWindow;
        var max = w.document.documentElement.scrollHeight - w.innerHeight;
        w.scrollTo(0, r * Math.max(0, max));
      } catch (e) {}
    });
    setTimeout(function () { lock = false; }, 60);
  }

  // ---- 大きさを決める ----
  function layout() {
    var narrow = isNarrow();
    root.classList.toggle("narrow", narrow);
    root.classList.toggle("sp", state.dev === "sp" || narrow);
    var dev = narrow ? "sp" : state.dev;
    var n = panes.length;
    framesEl.style.gridTemplateColumns = narrow ? "1fr" : "repeat(" + n + ",minmax(0,1fr))";
    var avail = Math.max(280, framesEl.clientWidth);
    var colW = narrow ? avail : (avail - parseFloat(getComputedStyle(framesEl).columnGap || 0) * (n - 1)) / n;
    var viewH = Math.max(460, Math.min(window.innerHeight - 140, 900));

    panes.forEach(function (o, i) {
      o.el.classList.toggle("off", narrow && i !== state.tab);
      var naturalW = dev === "pc" ? 1280 : 390;
      var naturalH = dev === "pc" ? 820 : 800;
      var chrome = dev === "sp" ? 16 : 2; // 枠線ぶん
      var boxW = dev === "pc" ? colW : Math.min(colW, 390 + chrome);
      var scale = Math.min(1, (boxW - chrome) / naturalW);
      var boxH = dev === "pc" ? Math.min(viewH, naturalH * scale + 0) : Math.min(viewH, naturalH * scale + chrome);
      if (dev === "pc") boxH = viewH;
      o.box.style.width = boxW + "px";
      o.box.style.height = boxH + "px";
      o.frame.style.width = naturalW + "px";
      o.frame.style.height = (boxH - chrome) / scale + "px";
      o.frame.style.transform = "scale(" + scale + ")";
    });
    Array.prototype.forEach.call(tabsEl.children, function (t, i) {
      t.setAttribute("aria-selected", i === state.tab ? "true" : "false");
    });
    Array.prototype.forEach.call(devSeg.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.dataset.dev === state.dev ? "true" : "false");
    });
    hint.textContent = narrow
      ? "上のタブで案を切り替えられます。枠の中を指でスクロールして見てください。"
      : "枠の中を自由に操作できます（リンクをたどると、ほかの案も同じページに移ります）。";
  }

  pageSel.addEventListener("change", function () { setPage(pageSel.value); });
  devSeg.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-dev]");
    if (!b) return;
    state.dev = b.dataset.dev;
    setPage(state.page);
    layout();
  });
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(layout, 80); });

  setPage(state.page);
  layout();
})();
