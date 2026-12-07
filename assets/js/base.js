/* Utsavam shared store behaviour: nav, mobile menu, demo bag, newsletter, smooth scroll, reveals.
   Load after GSAP, ScrollTrigger and Lenis. Each page adds its own hero animation using window.Utsavam. */
window.Utsavam = (function () {
  var doc = document.documentElement;
  var motion = !!window.gsap && doc.classList.contains('anim');
  var api = { motion: motion, lenis: null, EASE: 'expo.out' };
  if (!window.gsap) doc.classList.remove('anim');

  // ---- nav border on scroll ----
  var nav = document.querySelector('.nav');
  var onScroll = function () { nav && nav.classList.toggle('scrolled', scrollY > 10); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---- mobile drawer ----
  var drawer = document.getElementById('drawer'), menuBtn = document.querySelector('.menu-btn');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('locked', open);
    if (api.lenis) open ? api.lenis.stop() : api.lenis.start();
    if (open) drawer.querySelector('.drawer-close').focus(); else menuBtn.focus();
  }
  if (drawer && menuBtn) {
    menuBtn.addEventListener('click', function () { setDrawer(true); });
    drawer.querySelector('.drawer-close').addEventListener('click', function () { setDrawer(false); });
    drawer.querySelector('.drawer-bg').addEventListener('click', function () { setDrawer(false); });
    drawer.querySelectorAll('nav a').forEach(function (a) { a.addEventListener('click', function () { setDrawer(false); }); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('open')) setDrawer(false); });
  }

  // ---- demo bag: count, toast and a dot that flies to the bag ----
  var bag = document.querySelector('.bag'), countEl = document.querySelector('.bag-count'), toast = document.querySelector('.toast');
  var count = 0, toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.querySelector('span').textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }
  function addToBag(btn) {
    count++;
    var done = function () {
      countEl.textContent = count; bag.setAttribute('aria-label', 'Bag, ' + count + (count === 1 ? ' item' : ' items'));
      if (motion) gsap.fromTo(countEl, { scale: 1.6 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    };
    showToast('Added to bag: ' + btn.dataset.name);
    if (!motion) return done();
    var a = btn.getBoundingClientRect(), b = bag.getBoundingClientRect();
    var dot = document.createElement('span'); dot.className = 'fly'; document.body.appendChild(dot);
    var x0 = a.left + a.width / 2 - 7, y0 = a.top + a.height / 2 - 7, x1 = b.left + b.width / 2 - 7, y1 = b.top + b.height / 2 - 7;
    gsap.set(dot, { x: x0, y: y0 });
    gsap.timeline({ onComplete: function () { dot.remove(); done(); } })
      .to(dot, { x: x1, duration: 0.7, ease: 'power1.inOut' }, 0)
      .to(dot, { y: Math.min(y0, y1) - 120, duration: 0.3, ease: 'power2.out' }, 0)
      .to(dot, { y: y1, duration: 0.4, ease: 'power2.in' }, 0.3)
      .to(dot, { scale: 0.4, duration: 0.2 }, 0.5);
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-add]'); if (btn) addToBag(btn);
  });

  // ---- newsletter (not connected to a mailing service yet) ----
  document.querySelectorAll('.news-form').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      f.querySelector('.news-msg').textContent = 'Thank you. You will hear about new colours first.';
      f.reset();
    });
  });

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  if (!motion) return api;

  // ---- smooth scroll on mouse/trackpad devices; phones keep native scrolling ----
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (matchMedia('(pointer:fine)').matches && window.Lenis) {
    api.lenis = new Lenis({ lerp: 0.1 });
    api.lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { api.lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var el = document.querySelector(id); if (!el) return;
      e.preventDefault();
      api.lenis ? api.lenis.scrollTo(el, { offset: -80 }) : el.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // ---- section entrances (play once; hero elements are animated by each page) ----
  api.reveals = function () {
    var outside = function (el) { return !el.closest('[data-hero]'); };
    var groups = new Set(gsap.utils.toArray('.m').filter(outside).map(function (l) { return l.parentElement; }));
    groups.forEach(function (g) {
      ScrollTrigger.create({ trigger: g, start: 'top 88%', once: true, onEnter: function () {
        gsap.to(g.querySelectorAll('.m>span'), { y: 0, duration: 1, stagger: 0.08, ease: api.EASE });
      }});
    });
    ScrollTrigger.batch(gsap.utils.toArray('.rv').filter(outside), { start: 'top 90%', once: true, onEnter: function (b) {
      gsap.to(b, { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, ease: api.EASE });
    }});
    ScrollTrigger.batch(gsap.utils.toArray('.mask').filter(outside), { start: 'top 88%', once: true, onEnter: function (b) {
      gsap.to(b, { clipPath: 'inset(0% 0 0 0)', duration: 1.1, stagger: 0.08, ease: 'expo.inOut' });
      b.forEach(function (el) { var img = el.querySelector('img'); if (img) gsap.fromTo(img, { scale: 1.1 }, { scale: 1, duration: 1.5, ease: api.EASE, clearProps: 'transform' }); });
    }});
  };
  addEventListener('load', function () { ScrollTrigger.refresh(); });
  return api;
})();
