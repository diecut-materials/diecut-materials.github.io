/* Site · 前台交互 */
(function () {
  'use strict';
  function $(s, c) { return (c || document).querySelector(s); }
  function $all(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* 移动端菜单 */
  var toggle = $('#navToggle');
  var nav = $('#nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      document.body.classList.toggle('nav-open');
      toggle.classList.toggle('active');
      toggle.setAttribute('aria-expanded', document.body.classList.contains('nav-open') ? 'true' : 'false');
    });
    $all('#nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('nav-open');
        toggle.classList.remove('active');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* 导航高亮（多语种站群：路径首段若是语言代码则跳过，如 /es/products → products） */
  var langCodes = [];
  $all('.lang-switch a').forEach(function (a) {
    var m = /^\/([a-z]{2})(\/|$)/i.exec(a.getAttribute('href') || '');
    if (m) langCodes.push(m[1].toLowerCase());
  });
  var segs = location.pathname.replace(/^\//, '').split('/');
  if (segs.length > 1 && langCodes.indexOf(segs[0].toLowerCase()) >= 0) segs = segs.slice(1);
  var raw = (segs[0] || '').replace(/\.html$/, '');
  $all('#nav a[data-slug]').forEach(function (a) {
    var s = a.getAttribute('data-slug');
    var hit = (s === 'home' && (raw === '' || raw === 'index')) || (s !== 'home' && s === raw);
    if (hit) a.classList.add('active');
  });

  /* 头部阴影 + 回到顶部 */
  var header = $('.site-header');
  var backTop = $('#backTop');
  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 8);
    if (backTop) backTop.classList.toggle('show', window.scrollY > 420);
  }
  window.addEventListener('scroll', onScroll);
  onScroll();
  if (backTop) backTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* stage3: AJAX inquiry handler (rendered only when configured) */
  var form = $('#msgForm');
  if (form) {
    var submitBtn = form.querySelector('button[type="submit"]');
    var tip = $('#msgTip');
    var sendingText = form.getAttribute('data-msg-sending') || '';
    var successText = form.getAttribute('data-msg-success') || '';
    var errorText = form.getAttribute('data-msg-error') || '';
    var busy = false;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      busy = true;
      if (submitBtn) { submitBtn.disabled = true; submitBtn.setAttribute('aria-busy', 'true'); }
      if (tip) { tip.className = 'form-tip'; tip.textContent = sendingText; }
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
      fetch(form.getAttribute('action') || '', {
        method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' },
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        return res.text().then(function (txt) {
          var data = {};
          try { data = txt ? JSON.parse(txt) : {}; } catch (err) { data = {}; }
          if (!res.ok || data.success !== true) throw new Error('inquiry-failed');
          return data;
        });
      }).then(function () {
        if (tip) { tip.className = 'form-tip ok'; tip.textContent = successText; }
        form.reset();
      }).catch(function () {
        if (tip) { tip.className = 'form-tip err'; tip.textContent = errorText; }
      }).finally(function () {
        busy = false;
        if (submitBtn) { submitBtn.disabled = false; submitBtn.removeAttribute('aria-busy'); }
        if (timer) clearTimeout(timer);
      });
    });
  }

  /* 标题逐字动画：每个字插入视口时逐个闪现 */
  (function () {
    if (document.body && document.body.getAttribute('data-title-effect') === '0') return;
    if (document.documentElement.getAttribute('dir') === 'rtl') return; /* stage2: keep Arabic joined */
    var titles = $all('.hero-title, .sec-title, .page-title');
    if (!titles.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    titles.forEach(function (el) {
      if (reduce || el.getAttribute('data-split') === '1') return;
      el.setAttribute('data-split', '1');
      var chars = [];
      Array.prototype.slice.call(el.childNodes).forEach(function (node) {
        if (node.nodeType === 3) {
          for (var i = 0; i < node.nodeValue.length; i++) {
            var ch = node.nodeValue.charAt(i);
            var sp = document.createElement('span');
            sp.className = 'split-char';
            sp.textContent = ch === ' ' ? '\u00A0' : ch;
            chars.push(sp);
          }
        } else if (node.nodeType === 1) {
          chars.push(node);
        }
      });
      el.innerHTML = '';
      chars.forEach(function (c) { el.appendChild(c); });
      var sps = $all('.split-char', el);
      sps.forEach(function (sp, i) { sp.style.setProperty('--d', (i * 45) + 'ms'); });
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) { en.target.classList.add('play'); io.unobserve(en.target); }
          });
        }, { threshold: 0.3 });
        io.observe(el);
        /* 兜底：逐字符动画的初始态是 opacity:0，一旦 IntersectionObserver 没触发，
           标题就变成「隐形标题」（文字还在 DOM 里，但看不见）——SEO/GEO 渲染与无头浏览器
           会直接抓不到页面主题词。这里给 1.5 秒：元素已在视口内却还没播的，立刻补播。 */
        setTimeout(function () {
          if (el.classList.contains('play')) return;
          var r = el.getBoundingClientRect();
          var inView = r.top < (window.innerHeight || 800) && r.bottom > 0;
          if (inView) { el.classList.add('play'); io.unobserve(el); }
        }, 1500);
      } else {
        el.classList.add('play');
      }
    });
  })();

  /* 栏目分类筛选（产品/案例/方案） */
  $all('.cat-tabs').forEach(function (box) {
    box.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.cat-tab') : null;
      if (!btn) return;
      $all('.cat-tab', box).forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var cat = btn.getAttribute('data-cat') || '';
      $all('[data-cat]').forEach(function (card) {
        card.style.display = (!cat || card.getAttribute('data-cat') === cat) ? '' : 'none';
      });
    });
  });

  /* 悬浮微信二维码：悬停显示，触屏点击切换 */
  var wxBtn = $('.float-cta-wechat');
  if (wxBtn) {
    var wxBox = $('.float-cta-box', wxBtn);
    function showWx(v) { if (wxBox) wxBox.classList.toggle('show', v); }
    wxBtn.addEventListener('mouseenter', function () { showWx(true); });
    wxBtn.addEventListener('mouseleave', function () { showWx(false); });
    wxBtn.addEventListener('click', function (e) {
      e.preventDefault();
      showWx(wxBox ? !wxBox.classList.contains('show') : false);
    });
    document.addEventListener('click', function (e) {
      if (wxBox && !wxBtn.contains(e.target)) showWx(false);
    });
  }

  /* 视频位 facade：优先 data-src（站内 mp4，配 data-poster 封面图），
     其次 data-yt（YouTube 11 位 ID）。两者都没填则整块隐藏。
     点击后才加载视频，首屏不加载任何播放器脚本，不拖慢 LCP。 */
  $all('.yt-facade').forEach(function (box) {
    var src = (box.getAttribute('data-src') || '').trim();
    var yt = (box.getAttribute('data-yt') || '').trim();
    var poster = (box.getAttribute('data-poster') || '').trim();
    var title = (box.getAttribute('data-title') || window.BRAND_NAME || 'Video').replace(/"/g, '');
    if (!src && !/^[A-Za-z0-9_-]{11}$/.test(yt)) { box.style.display = 'none'; return; }
    var thumbHtml = '';
    if (src && poster) {
      thumbHtml = '<img class="yt-thumb" src="' + poster + '" alt="" loading="lazy">';
    } else if (yt) {
      thumbHtml = '<img class="yt-thumb" src="https://i.ytimg.com/vi/' + yt + '/maxresdefault.jpg" alt="" loading="lazy" ' +
        'onerror="this.onerror=null;this.src=\'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg\'">';
    }
    box.classList.add('is-ready');
    box.innerHTML = thumbHtml + '<button class="yt-play" type="button" aria-label="Play video"><i></i></button>';
    box.addEventListener('click', function () {
      if (src) {
        box.innerHTML = '<video controls autoplay playsinline preload="metadata" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000" ' +
          (poster ? 'poster="' + poster + '" ' : '') + '><source src="' + src + '" type="video/mp4"></video>';
      } else {
        box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + yt +
          '?autoplay=1&rel=0&modestbranding=1" title="' + title +
          '" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture;web-share" allowfullscreen></iframe>';
      }
      /* 修复：这里原本误删了 is-ready，导致容器 display:none ——
         视频在后台出声但画面不可见（线上已复现）。保留 is-ready 让容器保持显示。 */
    }, { once: true });
  });

})();