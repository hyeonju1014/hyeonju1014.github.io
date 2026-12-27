/* 복습카드 — 루트 해시(#guide-1) 리다이렉트 + 단원 상세 전체화면 확대 */
(function () {
  'use strict';

  /* 빌드할 때 공개된 단원 slug 목록으로 채워진다 (work/cards-page/build_cards.py) */
  var PUBLISHED_SLUGS = ["guide-1", "guide-2", "didim-1", "didim-2", "elite-1", "elite-2", "prime-1", "prime-2"];

  /* /cards/#guide-1 처럼 단원 해시로 들어오면 그 단원 카드 화면으로 바로 이동 */
  var h = location.hash.slice(1);
  if (h) {
    try { h = decodeURIComponent(h); } catch (e) { h = ''; }
    if (h && PUBLISHED_SLUGS.indexOf(h) !== -1) {
      location.replace(h + '.html' + location.search);
      return;
    }
  }

  /* 반별 카드 링크(?class=CODE)로 들어오면 `학습실 앱 열기 →`에도 같은 ?class=CODE를 전달.
     ?class=가 없으면 버튼 아래에 작은 안내를 붙인다(학습실 앱은 반별 링크로만 열려요). */
  (function () {
    var code = '';
    try { code = (new URLSearchParams(location.search).get('class') || '').trim(); } catch (e) {}
    var appBtn = document.querySelector('.btn-app');
    if (!appBtn) return;
    if (code) {
      var base = appBtn.getAttribute('href') || '';
      if (base) {
        appBtn.setAttribute('href', base + (base.indexOf('?') === -1 ? '?' : '&') + 'class=' + encodeURIComponent(code));
      }
      return;
    }
    var note = document.createElement('p');
    note.className = 'app-note';
    note.textContent = '문자로 받은 반별 링크로 열려요';
    appBtn.parentNode.insertAdjacentElement('afterend', note);
  })();

  var zoom = document.getElementById('zoom');
  var openBtn = document.getElementById('cardBtn');
  if (!zoom || !openBtn) return;

  var closeBtn = document.getElementById('zoomClose');
  var toggleBtn = document.getElementById('zoomToggle');
  var stage = document.getElementById('zoomStage');
  var zoomImg = document.getElementById('zoomImg');
  var lastFocus = null;

  function isOpen() { return !zoom.hidden; }

  function setBig(big) {
    zoom.classList.toggle('big', big);
    if (toggleBtn) {
      toggleBtn.textContent = big ? '맞춤 보기' : '확대 보기';
      toggleBtn.setAttribute('aria-pressed', big ? 'true' : 'false');
    }
    if (stage) { stage.scrollTop = 0; stage.scrollLeft = 0; }
  }

  function openZoom() {
    lastFocus = document.activeElement;
    zoom.hidden = false;
    setBig(false);
    document.documentElement.classList.add('zoom-open');
    document.body.classList.add('zoom-open');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeZoom() {
    if (!isOpen()) return;
    zoom.hidden = true;
    zoom.classList.remove('big');
    document.documentElement.classList.remove('zoom-open');
    document.body.classList.remove('zoom-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  }

  openBtn.addEventListener('click', openZoom);
  if (closeBtn) closeBtn.addEventListener('click', closeZoom);
  if (stage) {
    stage.addEventListener('click', function (e) {
      if (e.target === stage) closeZoom();
    });
  }
  if (zoomImg) {
    zoomImg.addEventListener('click', function () {
      if (!zoom.classList.contains('big')) setBig(true);
    });
  }
  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      setBig(!zoom.classList.contains('big'));
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) closeZoom();
  });
})();
