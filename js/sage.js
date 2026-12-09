/* Sage — 스크롤 블러와 테마 전환. 배경 애니메이션 자체는 CSS 전용. */
(function () {
  /*
   * watchScroll(scroller, root, opts)
   *   opts.mode:      "depth"(기본) — 스크롤 거리만큼 블러가 점점 진해진다
   *                   "direction"   — 위로 올릴 때만 블러, 내릴 때 헤더 숨김
   *   opts.distance:  depth 모드에서 블러가 최대가 되는 거리(px), 기본 360
   *   opts.threshold: direction 판정 최소 이동(px), 기본 6
   * root에 남기는 것: --sb-p(0–1), data-scroll(top|up|down), data-scrolled(true|false), data-mode
   */
  function watchScroll(scroller, root, opts) {
    opts = opts || {};
    var mode = opts.mode === "direction" ? "direction" : "depth";
    var distance = opts.distance || 360;
    var threshold = opts.threshold || 6;
    var isWin = scroller === window;
    var target = isWin ? window : scroller;
    var ticking = false;

    function getY() { return isWin ? window.scrollY : scroller.scrollTop; }
    var last = getY();

    function update() {
      var y = getY();
      var d = y - last;
      var dir = root.dataset.scroll;
      if (y <= 8) { dir = "top"; last = y; }
      else if (Math.abs(d) >= threshold) { dir = d < 0 ? "up" : "down"; last = y; }
      root.dataset.scroll = dir;
      root.dataset.scrolled = y > 8 ? "true" : "false";
      var p = mode === "depth" ? Math.min(1, Math.max(0, y / distance)) : (dir === "up" ? 1 : 0);
      root.style.setProperty("--sb-p", p.toFixed(3));
      ticking = false;
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }

    root.dataset.mode = mode;
    root.dataset.scroll = "top";
    update();
    target.addEventListener("scroll", onScroll, { passive: true });
    return function stop() { target.removeEventListener("scroll", onScroll); };
  }

  function initThemeToggle(html) {
    var btn = document.querySelector("[data-sb-theme-toggle]");
    if (!btn) return;
    function label() {
      btn.setAttribute("aria-pressed", html.dataset.theme === "dark" ? "true" : "false");
      // 코드 하이라이트 CSS(giallo-light/dark)도 테마에 맞춰 하나만 켠다
      document.querySelectorAll("link[data-sb-hl]").forEach(function (l) {
        l.disabled = l.dataset.sbHl !== html.dataset.theme;
      });
    }
    label();
    btn.addEventListener("click", function () {
      html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("sb-theme", html.dataset.theme); } catch (e) {}
      label();
    });
  }

  /* garden 배경의 높이를 헤더부터 히어로(없으면 페이지 머리말) 아래 끝까지로 맞춘다 */
  function fitGarden() {
    var garden = document.querySelector(".sb-garden");
    var target = document.querySelector(".sb-hero, .sb-page-head");
    if (!garden || !target) return;
    function fit() {
      var bottom = target.getBoundingClientRect().bottom + window.scrollY;
      garden.style.setProperty("--gd-area", Math.round(bottom) + "px");
    }
    fit();
    if (window.ResizeObserver) new ResizeObserver(fit).observe(target);
    window.addEventListener("resize", fit);
  }

  /* 플로팅 이동 버튼. 보이고 숨는 것은 CSS 가 data-scrolled 로 처리한다. */
  function initFab() {
    var fab = document.querySelector("[data-sb-fab]");
    if (!fab) return;
    var smooth = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    fab.hidden = false;
    fab.querySelector("[data-sb-fab-top]").addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: smooth });
    });
    var toc = document.getElementById("sb-toc");
    var tocBtn = fab.querySelector("[data-sb-fab-toc]");
    if (toc && tocBtn) {
      tocBtn.hidden = false;
      tocBtn.addEventListener("click", function () {
        toc.open = true;
        toc.scrollIntoView({ behavior: smooth, block: "start" });
      });
    }
  }

  window.SageBlog = { watchScroll: watchScroll };

  var html = document.documentElement;
  watchScroll(window, html, {
    mode: html.dataset.blurMode,
    distance: parseInt(html.dataset.blurDistance, 10) || 360
  });
  initThemeToggle(html);
  fitGarden();
  initFab();
})();
