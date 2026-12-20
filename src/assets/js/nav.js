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
    var d = Math.max(240, Math.min(450, h.offsetHeight));
    var p = Math.max(0, Math.min(1, window.scrollY / d));
    h.style.setProperty("--s", p.toFixed(3));
  };
  window.addEventListener("scroll", function () { if (!t) { t = true; requestAnimationFrame(upd); } }, { passive: true });
  upd();
})();

/* 画面の上端で引っ張る（スマホの「引っ張って更新」／PCは上へホイール）と、
   黄色い「133」が粒になって集まり、部のエンブレム（黒）に変形する。手を離すとバネで戻る。 */
(function () {
  var head = document.querySelector(".page-head:not(.home)");
  var mark = document.querySelector(".logo .mark");
  if (!head || !mark || !document.createElement("canvas").getContext) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.documentElement.style.overscrollBehaviorY = "contain";
  var cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none;display:none";
  head.appendChild(cv);
  var ctx = cv.getContext("2d");
  var img = new Image();
  img.src = mark.currentSrc || mark.src;

  var parts = null, W = 0, H = 0, dpr = 1, cell = 4, S = 200, cx = 0, cy = 0, EW = 0, EH = 0, ey = 0;
  var pull = 0, p = 0, v = 0, touching = false, wheelOn = false, wheelAcc = 0, wt = 0, y0 = 0;
  var holdUntil = 0, running = false, last = 0, reached = false, popT = -1;

  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  function grab(data, w, h, step) {
    var out = [], d = data.data;
    for (var y = Math.floor(step / 2); y < h; y += step) {
      for (var x = Math.floor(step / 2); x < w; x += step) {
        if (d[(y * w + x) * 4 + 3] > 128) out.push({ x: x, y: y });
      }
    }
    var col = step * 2;
    out.sort(function (a, b) { var ca = Math.floor(a.x / col), cb = Math.floor(b.x / col); return ca - cb || a.y - b.y; });
    return out;
  }

  function prepare() {
    if (!img.complete || !img.naturalWidth) return false;
    var r = head.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    if (W < 10 || H < 10) return false;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var cs = getComputedStyle(head, "::before");
    S = parseFloat(cs.fontSize) || 200;
    cx = W / 2; cy = H * 0.66;
    cell = Math.max(2, Math.round(S / 120));

    var t = document.createElement("canvas"); t.width = W; t.height = H;
    var tc = t.getContext("2d");
    tc.font = S + "px " + cs.fontFamily;
    tc.textAlign = "center"; tc.textBaseline = "alphabetic";
    if ("letterSpacing" in tc) tc.letterSpacing = (0.02 * S) + "px";
    var m = tc.measureText("133");
    var asc = m.fontBoundingBoxAscent || S * 0.8, desc = m.fontBoundingBoxDescent || S * 0.2;
    tc.fillStyle = "#000";
    tc.fillText("133", cx, cy - (asc + desc) / 2 + asc);
    var A = grab(tc.getImageData(0, 0, W, H), W, H, cell);

    EH = Math.min(S * 1.05, H - 8);
    EW = EH * img.naturalWidth / img.naturalHeight;
    ey = Math.min(Math.max(cy, EH / 2 + 4), H - EH / 2 - 4);
    var e = document.createElement("canvas"); e.width = W; e.height = H;
    var ec = e.getContext("2d");
    ec.drawImage(img, cx - EW / 2, ey - EH / 2, EW, EH);
    var B = grab(ec.getImageData(0, 0, W, H), W, H, cell);
    if (A.length < 50 || B.length < 50) return false;

    var N = Math.min(A.length, B.length, 7000);
    parts = [];
    for (var i = 0; i < N; i++) {
      var a = A[Math.floor(i * A.length / N)], b = B[Math.floor(i * B.length / N)];
      parts.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, d: Math.random() * 0.26 + 0.24 * (i / N), s: Math.random() * 2 - 1 });
    }
    return true;
  }

  function draw(now) {
    var q0 = Math.max(0, Math.min(1, p));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var crisp = smooth(0.86, 1, q0);
    var pa = 1 - crisp;
    if (pa > 0.001) {
      for (var i = 0; i < parts.length; i++) {
        var o = parts[i];
        var q = Math.max(0, Math.min(1, (q0 - o.d) / 0.5));
        var k = q * q * (3 - 2 * q);
        var dx = o.x1 - o.x0, dy = o.y1 - o.y0;
        var arc = Math.sin(Math.PI * k) * 0.38 * o.s;
        var x = o.x0 + dx * k - dy * arc, y = o.y0 + dy * k + dx * arc;
        var r = Math.round(255 + (17 - 255) * k), g = Math.round(201 + (17 - 201) * k), b = Math.round(26 + (17 - 26) * k);
        var sz = cell * (1.2 - 0.3 * Math.sin(Math.PI * k));
        ctx.globalAlpha = (0.55 + 0.25 * k) * pa;
        ctx.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
        ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      }
    }
    var pop = 1;
    if (popT >= 0) {
      var t = (now - popT) / 620;
      if (t < 1) {
        pop = 1 + 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t);
        ctx.globalAlpha = 0.55 * (1 - t);
        ctx.strokeStyle = "#FFC91A"; ctx.lineWidth = 3 + 5 * (1 - t);
        ctx.beginPath(); ctx.arc(cx, ey, EH * (0.28 + 0.62 * t), 0, Math.PI * 2); ctx.stroke();
      } else popT = -1;
    }
    if (crisp > 0.001) {
      ctx.globalAlpha = 0.8 * crisp;
      var w = EW * pop, h = EH * pop;
      ctx.drawImage(img, cx - w / 2, ey - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    var dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now;
    var neg = Math.min(1, Math.max(0, -window.scrollY) / 120);
    var tgt = Math.max(pull, neg);
    var active = touching || wheelOn || neg > 0.001;
    if (active) {
      p += (tgt - p) * Math.min(1, dt * 16); v = 0;
      if (p > 0.97) holdUntil = now + 650;
    } else if (now < holdUntil && p > 0.05) {
      /* エンブレムのまま少し見せる */
    } else {
      v += (-196 * p - 15.4 * v) * dt;
      p += v * dt;
    }
    if (p > 0.985 && !reached) { reached = true; popT = now; }
    if (p < 0.9) reached = false;
    var on = p > 0.004;
    if (on) {
      if (cv.style.display === "none") { cv.style.display = "block"; head.setAttribute("data-morph", "1"); }
      draw(now);
    }
    if (!on && !active && Math.abs(v) < 0.05) {
      cv.style.display = "none"; head.removeAttribute("data-morph");
      p = 0; v = 0; running = false; return;
    }
    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    if (!parts || W !== Math.round(head.getBoundingClientRect().width)) { parts = null; if (!prepare()) return; }
    running = true; last = performance.now(); requestAnimationFrame(frame);
  }

  window.addEventListener("resize", function () { parts = null; }, { passive: true });
  window.addEventListener("touchstart", function (e) {
    if (window.scrollY <= 1 && e.touches.length === 1) { touching = true; y0 = e.touches[0].clientY; pull = 0; }
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (e.touches.length !== 1) return;
    var y = e.touches[0].clientY;
    if (window.scrollY > 1) { y0 = y; touching = false; pull = 0; return; }
    if (!touching) { touching = true; y0 = y; }
    pull = Math.max(0, Math.min(1, (y - y0) / 130));
    if (pull > 0.01) { start(); if (e.cancelable && y > y0) e.preventDefault(); }
  }, { passive: false });
  function release() { touching = false; pull = 0; }
  window.addEventListener("touchend", release, { passive: true });
  window.addEventListener("touchcancel", function () { holdUntil = performance.now() + 500; release(); }, { passive: true });
  window.addEventListener("scroll", function () { if (window.scrollY < -1) start(); }, { passive: true });
  window.addEventListener("wheel", function (e) {
    if (window.scrollY > 0.5 || e.deltaY >= 0) { wheelAcc = 0; return; }
    wheelAcc += -e.deltaY; pull = Math.min(1, wheelAcc / 520); wheelOn = true;
    clearTimeout(wt); wt = setTimeout(function () { wheelOn = false; wheelAcc = 0; pull = 0; }, 170);
    start();
  }, { passive: true });
  /* 動作確認用: ?morph=1 でも試せる */
  window.__sitrMorph = function (x) { pull = x; touching = x > 0; start(); };
})();
