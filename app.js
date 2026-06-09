/* KAMROC Landingpages — shared interactions (vanilla, no deps) */
(function () {
  'use strict';
  var nav = document.querySelector('.nav');
  var sticky = document.querySelector('.sticky');
  var hero = document.querySelector('.hero');

  /* --- Nav bg + sticky CTA on scroll --- */
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle('scrolled', y > 24);
    if (sticky) sticky.classList.toggle('show', y > (hero ? hero.offsetHeight * 0.65 : 600));
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* --- Hero video: muted autoplay loop + tap-for-sound --- */
  var heroVid = document.querySelector('.hero__media video');
  var soundBtn = document.querySelector('.hero__sound');
  if (heroVid) {
    var tryPlay = function () { var p = heroVid.play(); if (p && p.catch) p.catch(function(){}); };
    tryPlay();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) heroVid.pause(); else tryPlay();
    });
    if (soundBtn) {
      soundBtn.addEventListener('click', function () {
        heroVid.muted = !heroVid.muted;
        if (!heroVid.muted) tryPlay();
        soundBtn.dataset.on = heroVid.muted ? '' : '1';
        var label = soundBtn.querySelector('.lbl');
        if (label) label.textContent = heroVid.muted ? 'Ton an' : 'Ton aus';
      });
    }
  }

  /* --- Scroll reveal + count-up --- */
  function countUp(el) {
    var target = parseFloat(el.dataset.count);
    var dec = (el.dataset.count.indexOf('.') > -1) ? 1 : 0;
    var dur = 1100, t0 = null;
    var pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      var val = (target * e).toFixed(dec);
      el.firstChild ? (el.childNodes[0].nodeValue = pre + val) : (el.textContent = pre + val);
      el.innerHTML = pre + val + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var reveals = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        e.target.querySelectorAll && e.target.querySelectorAll('[data-count]').forEach(function (c) {
          if (!c.dataset.done) { c.dataset.done = '1'; countUp(c); }
        });
        if (e.target.matches('[data-count]') && !e.target.dataset.done) { e.target.dataset.done = '1'; countUp(e.target); }
        io.unobserve(e.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
    document.querySelectorAll('[data-count]').forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* --- Flip cards: tap to flip (mobile); hover handled by CSS --- */
  document.querySelectorAll('.flip').forEach(function (f) {
    f.addEventListener('click', function () { f.classList.toggle('flipped'); });
    f.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); f.classList.toggle('flipped'); }
    });
  });

  /* --- Testimonial-Lightbox: Poster antippen -> volles Video mit Ton --- */
  var vbox = document.getElementById('vbox');
  function openVbox(src, name, sub) {
    if (!vbox) return;
    var v = vbox.querySelector('.vbox__vid');
    var n = vbox.querySelector('.vbox__name'), s = vbox.querySelector('.vbox__sub');
    if (n) n.textContent = name || '';
    if (s) s.textContent = sub || '';
    v.src = src; v.currentTime = 0;
    vbox.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  function closeVbox() {
    if (!vbox) return;
    var v = vbox.querySelector('.vbox__vid');
    v.pause(); v.removeAttribute('src'); v.load();
    vbox.hidden = true;
    document.documentElement.style.overflow = '';
  }
  if (vbox) {
    vbox.addEventListener('click', function (e) { if (e.target.hasAttribute('data-close')) closeVbox(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !vbox.hidden) closeVbox(); });
  }

  /* --- Video reels: swipe carousel + Poster antippen -> Lightbox --- */
  var track = document.getElementById('reels');
  if (track) {
    var reels = [].slice.call(track.querySelectorAll('.reel'));
    var prevBtn = document.querySelector('.reelnav.prev');
    var nextBtn = document.querySelector('.reelnav.next');
    var cardW = function () { return reels[0] ? reels[0].offsetWidth + 12 : 300; };

    if (prevBtn) prevBtn.addEventListener('click', function () { track.scrollBy({ left: -cardW(), behavior: 'smooth' }); });
    if (nextBtn) nextBtn.addEventListener('click', function () { track.scrollBy({ left: cardW(), behavior: 'smooth' }); });
    function updateNav() {
      if (!prevBtn || !nextBtn) return;
      prevBtn.disabled = track.scrollLeft < 8;
      nextBtn.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 8;
    }
    track.addEventListener('scroll', function () { requestAnimationFrame(updateNav); }, { passive: true });

    reels.forEach(function (r) {
      var open = function () {
        var full = r.getAttribute('data-full');
        if (!full) return;
        var nm = r.querySelector('.reel__name'), rl = r.querySelector('.reel__role');
        openVbox(full, nm ? nm.textContent : '', rl ? rl.textContent : '');
      };
      r.addEventListener('click', open);
      r.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });

    // pause reels when carousel scrolls out of view
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (!e.isIntersecting) reels.forEach(function (r) { var v = r.querySelector('video'); if (v && !v.paused) { v.pause(); r.classList.remove('playing'); } }); });
      }, { threshold: 0 }).observe(track);
    }
    updateNav();
  }

  /* --- Bruno: rotate concept lines --- */
  var bLines = document.querySelectorAll('#brunoLines .bruno__line');
  var bDots = document.getElementById('brunoDots');
  var bSec = document.getElementById('bruno');
  if (bLines.length && bDots && bSec) {
    bLines.forEach(function (_, i) { var b = document.createElement('b'); if (i === 0) b.className = 'on'; bDots.appendChild(b); });
    var dots = bDots.querySelectorAll('b'), idx = 0, timer = null;
    function show(n) { bLines[idx].classList.remove('on'); dots[idx].classList.remove('on'); idx = n; bLines[idx].classList.add('on'); dots[idx].classList.add('on'); }
    function next() { show((idx + 1) % bLines.length); }
    function start() { if (!timer) timer = setInterval(next, 3300); }
    function stop() { clearInterval(timer); timer = null; }
    dots.forEach(function (d, i) { d.style.cursor = 'pointer'; d.addEventListener('click', function () { show(i); }); });
    bSec.addEventListener('mouseenter', stop);
    bSec.addEventListener('mouseleave', start);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.3 }).observe(bSec);
    } else { start(); }
  }

  /* --- Bruno reel: autoplay muted, tap for sound --- */
  var bReel = document.getElementById('brunoReel');
  if (bReel) {
    var bv = bReel.querySelector('video');
    if (bv) {
      var bpp = bv.play(); if (bpp && bpp.catch) bpp.catch(function () {});
      bReel.addEventListener('click', function () {
        var lbl = bReel.querySelector('.bruno2__sound span');
        bv.muted = !bv.muted;
        bReel.classList.toggle('unmuted', !bv.muted);
        if (lbl) lbl.textContent = bv.muted ? 'Ton an' : 'Ton aus';
        // Always (re)start playback on tap — Safari blocks autoplay, so the
        // first tap must actually start the video. Fall back to muted if the
        // unmuted play() is rejected by the autoplay policy.
        var p = bv.play();
        if (p && p.catch) p.catch(function () {
          bv.muted = true; bReel.classList.remove('unmuted'); if (lbl) lbl.textContent = 'Ton an';
          var p2 = bv.play(); if (p2 && p2.catch) p2.catch(function () {});
        });
      });
    }
  }

  /* --- FAQ: one open at a time --- */
  var faqItems = document.querySelectorAll('.faq__item');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (item.open) faqItems.forEach(function (o) { if (o !== item) o.open = false; });
    });
  });

  /* --- App phone: subtle scroll parallax --- */
  var appPhone = document.querySelector('.app__phone');
  var appPhoneImg = appPhone && appPhone.querySelector('img');
  if (appPhoneImg && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    var apTick = false;
    var park = function () {
      var r = appPhone.getBoundingClientRect();
      var p = (window.innerHeight - r.top) / (window.innerHeight + r.height); // 0..1 through viewport
      var off = (Math.max(0, Math.min(1, p)) - 0.5) * -34;
      appPhoneImg.style.transform = 'translateY(' + off.toFixed(1) + 'px)';
      apTick = false;
    };
    window.addEventListener('scroll', function () {
      if (apTick) return; apTick = true; requestAnimationFrame(park);
    }, { passive: true });
    park();
  }

  /* --- Custom cursor: green dot + trailing ring (fine pointers only) --- */
  if (matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    var cur = document.createElement('div');
    cur.className = 'cursor';
    cur.innerHTML = '<span class="cursor__dot"></span><span class="cursor__ring"></span>';
    document.body.appendChild(cur);
    document.body.classList.add('has-cursor');
    var dot = cur.querySelector('.cursor__dot'), ring = cur.querySelector('.cursor__ring');
    var mx = window.innerWidth / 2, my = window.innerHeight / 2, rx = mx, ry = my;
    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY; cur.classList.add('on');
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
    });
    document.addEventListener('mouseleave', function () { cur.classList.remove('on'); });
    document.addEventListener('mousedown', function () { cur.classList.add('down'); });
    document.addEventListener('mouseup', function () { cur.classList.remove('down'); });
    document.addEventListener('mouseover', function (e) {
      cur.classList.toggle('hover', !!(e.target.closest && e.target.closest('a,button,.flip,.reel,[role="button"],summary')));
    });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
      requestAnimationFrame(loop);
    })();
  }
})();
