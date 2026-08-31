/* Bashi.com ランディングページの挙動
   元の BashiDirB.dc.html の DCLogic を素のDOM操作へ移植。
   - 入会フォームリンクの差し込み（data-join-form）
   - 実績カードの外部リンク差し込み・確認モーダル（data-work-link）
   - reading progress（スクロール進捗バー）
   - ナビのアクティブ表示
   - reveal-on-scroll（data-rv）+ 下線アニメ（data-uline）
   - カウンター（data-count / data-suffix）
   - モバイルメニュー開閉
   - FAQ アコーディオン */
(function () {
  'use strict';

  /* ▼ 入会用 Google Form のURL。ここに貼るだけで「入会する」系のボタン
     （HTML側で data-join-form が付いたリンク）がすべてフォームへの
     リンクになり、新しいタブで開きます。
     空文字のままなら、従来どおりページ内リンクとして動きます。 */
  var JOIN_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfv93DnFKDfqQBce8F_tWRE9RMZtyJOglarSwz1KtF5ZK9uHQ/viewform';

  /* ▼ 確認モーダルを挟んで開く外部リンク（実績カード・SNS ボタン共通）。
     URL を差し替えるだけで反映されます。
     キーは index.html の data-work-link="..." と対応します。
     空文字にすると、そのリンクは非表示になります。 */
  var WORK_LINKS = {
    bashikoma: {
      url: 'https://juken.hit-u.ac.jp/environment/bridges/076_01/',
      label: '一橋大学 受験生サイト',
      note: 'バシコマ開発者インタビュー記事'
    },
    hitpick: {
      url: 'https://hitpick-demo.ls-personal.workers.dev',
      label: '学生向け Web サービス（デモ版）',
      note: '履修登録支援アプリのデモ版'
    },
    contest: {
      url: 'https://bri-dge-ai.github.io/ai-business-contest-lp/',
      label: 'AI ビジネスコンテスト特設サイト',
      note: 'AI ビジネスコンテストの特設 LP'
    },
    'sns-x': {
      url: 'https://x.com/HitComputerClub',
      label: 'X（旧 Twitter）',
      note: '@HitComputerClub'
    },
    'sns-instagram': {
      url: 'https://www.instagram.com/bashicom_hit_u/',
      label: 'Instagram',
      note: '@bashicom_hit_u'
    },
    'sns-github': {
      url: 'https://github.com/bashi-com',
      label: 'GitHub',
      note: 'bashi-com organization'
    }
  };

  var root = document.getElementById('bb-root');
  var progress = document.getElementById('bb-progress');
  var SECTIONS = ['about', 'activities', 'works', 'join', 'partners', 'faq'];

  /* ---- 入会フォームリンク ---- */
  function initJoinLinks() {
    if (!JOIN_FORM_URL) return;
    document.querySelectorAll('a[data-join-form]').forEach(function (a) {
      a.href = JOIN_FORM_URL;
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ---- 実績カードの外部リンク・確認モーダル ---- */
  function initWorkLinks() {
    var modal = document.getElementById('work-link-modal');
    var modalLabel = document.getElementById('work-modal-label');
    var modalNote = document.getElementById('work-modal-note');
    var modalUrl = document.getElementById('work-modal-url');
    var openButton = document.getElementById('work-modal-open');
    var activeUrl = '';
    var activeLabel = '';
    var returnFocus = null;
    var bodyOverflow = '';
    var closeTimer = null;

    if (!modal || !modalLabel || !modalNote || !modalUrl || !openButton) return;

    function closeModal() {
      if (modal.hidden) return;
      modal.classList.remove('is-open');
      document.body.style.overflow = bodyOverflow;
      document.removeEventListener('keydown', onModalKeydown);
      activeUrl = '';
      activeLabel = '';
      closeTimer = window.setTimeout(function () {
        modal.hidden = true;
        closeTimer = null;
      }, 200);
      if (returnFocus) returnFocus.focus();
    }

    function onModalKeydown(event) {
      var focusable;
      var first;
      var last;

      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key !== 'Tab') return;

      focusable = modal.querySelectorAll('button:not([disabled])');
      if (!focusable.length) return;
      first = focusable[0];
      last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function openModal(link, config) {
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
      activeUrl = config.url;
      activeLabel = config.label || '';
      returnFocus = link;
      modalLabel.textContent = config.label || '外部サイト';
      modalNote.textContent = config.note || '';
      modalNote.hidden = !config.note;
      modalUrl.textContent = config.url;
      bodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      modal.hidden = false;
      window.requestAnimationFrame(function () {
        modal.classList.add('is-open');
        openButton.focus();
      });
      document.addEventListener('keydown', onModalKeydown);
    }

    document.querySelectorAll('a[data-work-link]').forEach(function (link) {
      var key = link.getAttribute('data-work-link');
      var config = WORK_LINKS[key];

      if (!config || !config.url) {
        link.hidden = true;
        return;
      }

      link.href = config.url;
      link.addEventListener('click', function (event) {
        event.preventDefault();
        openModal(link, config);
      });
    });

    modal.querySelectorAll('[data-work-modal-close]').forEach(function (button) {
      button.addEventListener('click', closeModal);
    });
    openButton.addEventListener('click', function () {
      var url = activeUrl;
      if (!url) return;
      /* 既定の遷移を止めているため GA4 の自動計測に乗らない。手動でイベントを送る。 */
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'work_link_open', { link_url: url, link_label: activeLabel });
      }
      window.open(url, '_blank', 'noopener');
      closeModal();
    });
  }

  /* ---- reading progress + ナビアクティブ ---- */
  function onScroll() {
    var doc = document.documentElement;
    var max = (doc.scrollHeight - doc.clientHeight) || 1;
    var pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
    if (progress) progress.style.width = pct + '%';

    if (!root) return;
    var active = null;
    var mid = window.innerHeight * 0.35;
    SECTIONS.forEach(function (id) {
      var sec = root.querySelector('#' + id);
      if (sec) {
        var r = sec.getBoundingClientRect();
        if (r.top <= mid && r.bottom >= mid) active = id;
      }
    });
    root.querySelectorAll('[data-navlink]').forEach(function (a) {
      a.classList.toggle('bb-active', a.getAttribute('data-navlink') === active);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---- reveal-on-scroll ---- */
  function initReveal() {
    if (!root || !('IntersectionObserver' in window)) { forceAll(); return; }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var el = e.target;
          var d = parseFloat(el.getAttribute('data-rv-delay') || '0');
          el.style.transitionDelay = d + 'ms';
          el.style.opacity = '1';
          el.style.transform = 'none';
          var u = el.querySelector ? el.querySelector('[data-uline]') : null;
          if (u) u.style.transform = 'scaleX(1)';
          obs.unobserve(el);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    root.querySelectorAll('[data-rv]').forEach(function (el) { obs.observe(el); });
  }

  /* ---- カウンター ---- */
  function initCounters() {
    if (!root || !('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var el = e.target;
          var target = parseFloat(el.getAttribute('data-count'));
          var suf = el.getAttribute('data-suffix') || '';
          var start = performance.now(), dur = 1100;
          var tick = function (now) {
            var p = Math.min(1, (now - start) / dur);
            var ease = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(target * ease) + suf;
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          obs.unobserve(el);
        }
      });
    }, { threshold: 0.6 });
    root.querySelectorAll('[data-count]').forEach(function (el) { obs.observe(el); });
  }

  /* ---- フォールバック（IO未発火時に全表示） ---- */
  function forceAll() {
    if (!root) return;
    root.querySelectorAll('[data-rv]').forEach(function (el) {
      el.style.opacity = '1'; el.style.transform = 'none';
    });
    root.querySelectorAll('[data-uline]').forEach(function (el) {
      el.style.transform = 'scaleX(1)';
    });
    root.querySelectorAll('[data-count]').forEach(function (el) {
      if (/^[1-9]/.test(el.textContent)) return;
      el.textContent = el.getAttribute('data-count') + (el.getAttribute('data-suffix') || '');
    });
  }

  /* ---- モバイルメニュー ---- */
  function initMenu() {
    var btn = document.getElementById('bb-menu-btn');
    var menu = document.getElementById('bb-mobile-menu');
    if (!btn || !menu) return;
    btn.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        menu.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---- FAQ アコーディオン（同時に1つだけ開く） ---- */
  function initFaq() {
    var container = document.getElementById('bb-faq');
    if (!container) return;
    var items = Array.prototype.slice.call(container.querySelectorAll('.bb-faq-item'));
    items.forEach(function (item) {
      var btn = item.querySelector('.bb-faq-q');
      var ans = item.querySelector('.bb-faq-a');
      var icon = item.querySelector('.bb-faq-icon');
      btn.addEventListener('click', function () {
        var isOpen = ans.style.display !== 'none';
        // すべて閉じる
        items.forEach(function (other) {
          other.querySelector('.bb-faq-a').style.display = 'none';
          other.querySelector('.bb-faq-icon').style.transform = 'rotate(0deg)';
          other.querySelector('.bb-faq-q').setAttribute('aria-expanded', 'false');
        });
        // クリックされたものを開く（閉じていた場合のみ）
        if (!isOpen) {
          ans.style.display = '';
          icon.style.transform = 'rotate(45deg)';
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  function init() {
    initJoinLinks();
    initWorkLinks();
    initReveal();
    initCounters();
    initMenu();
    initFaq();
    onScroll();
    // IO が発火しない環境のための保険
    setTimeout(forceAll, 1300);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
