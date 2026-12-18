/* Floating header behaviour (FloatingHeader.astro). Ported from the WordPress snippet "Floating Header" v1.8.2.
   Homepage: rests open on Contact at the top, collapses to a pill on scroll. Other pages: rests collapsed,
   hover opens Contact, hovering "Projects" shows the project cards. */
(function () {
  'use strict';
  var CLOSE_DELAY = 250;

  var root = document.getElementById('fh-root');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = '1';
  var EMAIL = root.dataset.email;

  var circle = root.querySelector('.fh-circle');
  var panel = root.querySelector('.fh-panel');
  var tabs = [].slice.call(root.querySelectorAll('.fh-tab'));
  var track = root.querySelector('.fh-track');
  var emailBtn = root.querySelector('.fh-email');
  var emailLabel = root.querySelector('.fh-email__label');
  var live = root.querySelector('.fh-live');
  var closeTimer = null;
  var copyTimer = null;
  var skipFocusOpen = false;

  /* ---------- Round button: home icon morphs into a back arrow on hover ---------- */
  var MORPH = [
    ['M3 9L12 2L21 9', 'M12 19L5 12L12 5'], // roof turns into the arrowhead
    ['M3 9L3 20C3 20.53 3.21 21.04 3.59 21.41C3.96 21.79 4.47 22 5 22L19 22C19.53 22 20.04 21.79 20.41 21.41C20.79 21.04 21 20.53 21 20L21 9',
     'M5 12L5 12C5 12 5 12 5 12C5 12 5 12 5 12L19 12C19 12 19 12 19 12C19 12 19 12 19 12L19 12'], // walls collapse into the shaft
    ['M9 22L9 12L15 12L15 22', 'M9 12L9 12L15 12L15 12'] // door folds into the shaft
  ];
  var MORPH_MS = 120;
  var NUM = /-?\d*\.?\d+/g;
  var morphPaths = [].slice.call(circle.querySelectorAll('.fh-morph path'));
  var morphT = 0, morphGoal = 0, morphFrame = 0, morphLast = 0;
  function drawMorph(t) {
    var k = 1 - Math.pow(1 - t, 3); // ease-out
    morphPaths.forEach(function (path, i) {
      var to = MORPH[i][1].match(NUM);
      var n = 0;
      path.setAttribute('d', MORPH[i][0].replace(NUM, function (v) {
        var from = parseFloat(v);
        return (from + (parseFloat(to[n++]) - from) * k).toFixed(2);
      }));
    });
  }
  function morphStep(now) {
    var dt = (now - morphLast) / MORPH_MS;
    morphLast = now;
    morphT = morphGoal > morphT ? Math.min(morphGoal, morphT + dt) : Math.max(morphGoal, morphT - dt);
    drawMorph(morphT);
    morphFrame = morphT === morphGoal ? 0 : requestAnimationFrame(morphStep);
  }
  function morphTo(goal) {
    morphGoal = goal;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { morphT = goal; drawMorph(goal); return; }
    if (morphFrame || morphT === goal) return;
    morphLast = performance.now();
    morphFrame = requestAnimationFrame(morphStep);
  }
  if (document.body.classList.contains('home')) {
    circle.remove(); // homepage: no round button
  } else {
    circle.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') morphTo(1); });
    circle.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch' && document.activeElement !== circle) morphTo(0); });
    circle.addEventListener('focus', function () { if (circle.matches(':focus-visible')) morphTo(1); });
    circle.addEventListener('blur', function () { if (!circle.matches(':hover')) morphTo(0); });
    // While it shows the arrow it goes back within the site. Otherwise (home icon, or arriving from elsewhere) it follows the link to /.
    circle.addEventListener('click', function (e) {
      if (morphGoal !== 1 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var sameSite = false;
      try { sameSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) { sameSite = false; }
      if (sameSite && history.length > 1) { e.preventDefault(); history.back(); }
    });
  }

  /* ---------- State ---------- */
  function setState(next) {
    if (root.dataset.state === next) return;
    root.dataset.state = next;
    root.classList.toggle('is-open', next !== 'closed');
    tabs.forEach(function (t) { t.setAttribute('aria-expanded', String(t.dataset.tab === next)); });
    if (next === 'projects') loadProjects();
  }
  function cancelClose() { clearTimeout(closeTimer); closeTimer = null; }
  /* Homepage: at the very top the menu rests open on Contact inside the black band; once the page scrolls it
     rests collapsed. Everywhere else it rests collapsed. */
  var isHome = document.body.classList.contains('home');
  /* Hysteresis: once open at the top it stays open until the page is 60px down; once collapsed it only opens
     again within 10px of the top. No flicker around a single threshold. */
  var COLLAPSE_AT = 60, EXPAND_AT = 10;
  function restState() {
    if (!isHome) return 'closed';
    var limit = root.dataset.state === 'closed' ? EXPAND_AT : COLLAPSE_AT;
    return window.scrollY <= limit ? 'contact' : 'closed';
  }
  function scheduleClose() { cancelClose(); closeTimer = setTimeout(function () { setState(restState()); }, CLOSE_DELAY); }
  function isMouse(e) { return e.pointerType !== 'touch'; }

  /* ---------- Mouse ---------- */
  [circle, panel].forEach(function (el) {
    if (!el.isConnected) return;
    el.addEventListener('pointerenter', function (e) { if (isMouse(e)) cancelClose(); });
    el.addEventListener('pointerleave', function (e) {
      if (!isMouse(e) || root.dataset.state === 'closed') return;
      if (root.contains(document.activeElement) && document.activeElement.matches(':focus-visible')) return;
      scheduleClose();
    });
  });
  tabs.forEach(function (tab) {
    tab.addEventListener('pointerenter', function (e) { if (isMouse(e)) { cancelClose(); setState(tab.dataset.tab); } });
    /* ---------- Touch and keyboard Enter/Space: toggle. A mouse has already opened it on hover. ---------- */
    tab.addEventListener('click', function (e) {
      var viaMouse = e.pointerType === 'mouse' || (lastPointer === 'mouse' && e.detail > 0);
      if (viaMouse) { cancelClose(); setState(tab.dataset.tab); return; }
      setState(root.dataset.state === tab.dataset.tab ? 'closed' : tab.dataset.tab);
    });
    /* ---------- Keyboard: Tab focus opens ---------- */
    tab.addEventListener('focus', function () {
      if (skipFocusOpen || !tab.matches(':focus-visible')) return;
      cancelClose();
      setState(tab.dataset.tab);
    });
  });
  var lastPointer = '';
  document.addEventListener('pointerdown', function (e) {
    lastPointer = e.pointerType;
    if (!root.contains(e.target)) { cancelClose(); setState(restState()); }
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || root.dataset.state === 'closed') return;
    var active = root.querySelector('.fh-tab[data-tab="' + root.dataset.state + '"]');
    var hadFocus = root.contains(document.activeElement);
    cancelClose();
    setState('closed');
    if (hadFocus && active) {
      skipFocusOpen = true;
      active.focus();
      skipFocusOpen = false;
    }
  });
  root.addEventListener('focusout', function (e) {
    var to = e.relatedTarget;
    if (to && !root.contains(to)) { cancelClose(); setState(restState()); }
  });

  /* ---------- Hover anywhere on the menu: opens on Contact (every page) ----------
     The photo and the name count too. Projects only when its tab is hovered; Contact or the photo switch back. */
  var avatarEl = root.querySelector('.fh-avatar');
  panel.addEventListener('pointerenter', function (e) {
    if (!isMouse(e)) return;
    cancelClose();
    if (root.dataset.state === 'closed') setState('contact');
  });
  if (avatarEl) {
    avatarEl.addEventListener('pointerenter', function (e) { if (isMouse(e)) { cancelClose(); setState('contact'); } });
    // Touch: tapping the photo opens Contact, or switches back to it; a second tap on Contact closes.
    avatarEl.addEventListener('click', function (e) {
      if (lastPointer === 'touch') setState(root.dataset.state === 'contact' ? 'closed' : 'contact');
    });
  }

  /* ---------- Homepage: line the pill up with the content column ---------- */
  if (document.body.classList.contains('home')) {
    var placeHome = function () {
      var h = document.querySelector('.work__title') || document.querySelector('main h2');
      var left = h ? h.getBoundingClientRect().left : 24;
      root.style.setProperty('--fh-left', Math.max(16, Math.round(left)) + 'px');
    };
    placeHome();
    window.addEventListener('resize', placeHome);
    window.addEventListener('load', placeHome);

    /* Open on Contact at the top of the page, collapse to the pill once it scrolls past 60px, open again back at the top.
       While the pointer is on the menu, scrolling doesn't fight it. */
    var hovering = false;
    panel.addEventListener('pointerenter', function (e) { if (isMouse(e)) hovering = true; });
    panel.addEventListener('pointerleave', function (e) { if (isMouse(e)) hovering = false; });
    /* Scroll-driven open/close uses a slower, gentler morph (.fh-scrollmorph in scroll-morph.css): the contact details
       fade out first, then the card eases into the pill. Checked once per frame, never per scroll event. */
    var morphTimer = null;
    var scrollMorph = function (next) {
      root.classList.add('fh-scrollmorph');
      clearTimeout(morphTimer);
      morphTimer = setTimeout(function () { root.classList.remove('fh-scrollmorph'); }, 650);
      setState(next);
    };
    var applyScroll = function () {
      if (hovering) return;
      var rest = restState();
      if (rest === 'closed' && root.dataset.state !== 'closed') { cancelClose(); scrollMorph('closed'); }
      else if (rest === 'contact' && root.dataset.state === 'closed') scrollMorph('contact');
    };
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; applyScroll(); });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    // first paint: start open (or closed, if the page loads scrolled) without animating
    root.classList.add('fh-instant');
    var first = window.scrollY <= EXPAND_AT ? 'contact' : 'closed';
    if (root.dataset.state !== first) setState(first);
    tabs.forEach(function (t) { t.setAttribute('aria-expanded', String(t.dataset.tab === root.dataset.state)); });
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('fh-instant'); }); });
  }

  /* ---------- Carousel: the cards are already in the page (FloatingHeader.astro) ---------- */
  function loadProjects() {}

  /* ---------- Carousel input: wheel + mouse drag. Touch scrolls natively. ---------- */
  track.addEventListener('wheel', function (e) {
    var max = track.scrollWidth - track.clientWidth;
    if (max <= 0 || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return; // trackpad sideways swipes are already native
    if ((e.deltaY < 0 && track.scrollLeft <= 0) || (e.deltaY > 0 && track.scrollLeft >= max)) return; // at an end: let the page scroll
    e.preventDefault();
    var dir = e.deltaY > 0 ? 1 : -1;
    track.style.scrollSnapType = 'none';
    track.scrollLeft += e.deltaY;
    clearTimeout(track._snapTimer);
    // When the wheel stops, settle on the next card in the direction of travel, so even one small notch moves forward.
    track._snapTimer = setTimeout(function () {
      var step = cardStep();
      var pos = track.scrollLeft / step;
      var target = Math.min(max, (dir > 0 ? Math.ceil(pos - 0.01) : Math.floor(pos + 0.01)) * step);
      track.scrollTo({ left: target, behavior: reducedMotion() ? 'auto' : 'smooth' });
      setTimeout(function () { track.style.scrollSnapType = ''; }, reducedMotion() ? 0 : 320);
    }, 120);
  }, { passive: false });
  function cardStep() {
    var first = track.firstElementChild;
    return first ? first.getBoundingClientRect().width + 10 : 128;
  }
  function reducedMotion() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }

  var drag = null;
  var justDragged = false;
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: track.scrollLeft, moved: false, id: e.pointerId };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 5) return;
    if (!drag.moved) { drag.moved = true; track.classList.add('is-dragging'); }
    track.scrollLeft = drag.left - dx;
  });
  function endDrag() {
    if (!drag) return;
    var moved = drag.moved;
    drag = null;
    if (!moved) return;
    justDragged = true;
    setTimeout(function () { justDragged = false; }, 0);
    var step = cardStep();
    var target = Math.round(track.scrollLeft / step) * step;
    var reduced = reducedMotion();
    track.scrollTo({ left: target, behavior: reduced ? 'auto' : 'smooth' });
    setTimeout(function () { track.classList.remove('is-dragging'); }, reduced ? 0 : 320);
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  track.addEventListener('click', function (e) { if (justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);
  track.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* ---------- Copy email ---------- */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(ta);
    var focused = document.activeElement;
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    ta.remove();
    if (focused && focused.focus) focused.focus();
    return ok;
  }
  function copied(ok) {
    clearTimeout(copyTimer);
    emailLabel.textContent = ok ? 'Copied!' : EMAIL;
    live.textContent = ok ? 'Email address copied' : '';
    copyTimer = setTimeout(function () { emailLabel.textContent = 'Email'; live.textContent = ''; }, 1500);
  }
  emailBtn.addEventListener('click', function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(EMAIL).then(function () { copied(true); }, function () { copied(fallbackCopy(EMAIL)); });
    } else {
      copied(fallbackCopy(EMAIL));
    }
  });
})();

/* Project pages: line the floating header's round button up with the page column (the H1's left edge). See project-col.css. */
(function () {
  if (document.body.classList.contains('home')) return;
  var root = document.querySelector('.fh-root');
  if (!root) return;
  function place() {
    var h = document.querySelector('.page h1');
    if (!h) { root.classList.remove('fh-col'); return; }
    root.style.setProperty('--fh-left', Math.max(16, Math.round(h.getBoundingClientRect().left)) + 'px');
    root.classList.add('fh-col');
  }
  place();
  window.addEventListener('resize', place);
  window.addEventListener('load', place);
})();
