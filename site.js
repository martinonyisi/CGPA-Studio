/* CGPA Studio v2.0.3: splash screen, mobile overlay nav, theme toggle. Shared by all pages. */
(function () {
  'use strict';

  /* Splash: hide once the page is ready, with a CSS fallback if this never runs. */
  var splash = document.getElementById('splash');
  function hideSplash() {
    if (!splash || splash.classList.contains('splash-done')) return;
    splash.classList.add('splash-done');
    window.setTimeout(function () { splash.remove(); }, 500);
  }
  if (document.readyState === 'complete') window.setTimeout(hideSplash, 350);
  else window.addEventListener('load', function () { window.setTimeout(hideSplash, 350); });
  window.setTimeout(hideSplash, 2500);

  /* Theme toggle */
  var themeBtn = document.getElementById('themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('cgpa-studio-theme', next); } catch (e) {}
    });
  }

  /* Mobile overlay nav rail */
  var navBtn = document.getElementById('navBtn');
  var nav = document.getElementById('siteNav');
  var backdrop = document.getElementById('navBackdrop');
  if (!navBtn || !nav || !backdrop) return;

  function setNav(open) {
    nav.classList.toggle('nav-open', open);
    backdrop.hidden = !open;
    navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    navBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    document.body.classList.toggle('nav-locked', open);
    if (open) {
      var first = nav.querySelector('a');
      if (first) first.focus();
    }
  }
  function isOpen() { return nav.classList.contains('nav-open'); }

  navBtn.addEventListener('click', function () { setNav(!isOpen()); });
  backdrop.addEventListener('click', function () { setNav(false); navBtn.focus(); });
  nav.addEventListener('click', function (ev) {
    if (ev.target.closest('a')) setNav(false);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && isOpen()) { setNav(false); navBtn.focus(); }
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 720 && isOpen()) setNav(false);
  });
})();
