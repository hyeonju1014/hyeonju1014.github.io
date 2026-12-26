/* 복습카드 상세 페이지 — 전체화면 확대 (탭해서 크게 보기) */
(function () {
  'use strict';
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
