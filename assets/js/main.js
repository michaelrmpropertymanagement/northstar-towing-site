/* ==========================================================================
   NorthStar Towing — site scripts
   Plain vanilla JS, no build step, no dependencies.
   ========================================================================== */
(function () {
  'use strict';

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------------------
     Motion pause control — stops the looping, decorative animation
     (marquee, driving trucks, twinkle) for anyone who finds it distracting.
     Other modules (like the review rotator) register callbacks so they
     pause on the same switch.
     ---------------------------------------------------------------------- */
  var motionPauseListeners = [];
  function isMotionPaused() { return document.body.classList.contains('motion-paused'); }

  var motionToggle = document.querySelector('.motion-toggle');
  if (motionToggle) {
    if (REDUCED) {
      motionToggle.hidden = true; // reduced-motion users already get a still page
    } else {
      motionToggle.addEventListener('click', function () {
        var paused = document.body.classList.toggle('motion-paused');
        motionToggle.setAttribute('aria-pressed', String(paused));
        motionToggle.setAttribute('aria-label', paused ? 'Resume animations' : 'Pause animations');
        motionPauseListeners.forEach(function (fn) { fn(paused); });
      });
    }
  }

  /* ----------------------------------------------------------------------
     Header: shrink once the page scrolls
     ---------------------------------------------------------------------- */
  var header = document.querySelector('.header');
  if (header) {
    var lastState = false;
    var onScroll = function () {
      var scrolled = window.scrollY > 10;
      if (scrolled !== lastState) {
        lastState = scrolled;
        header.classList.toggle('is-scrolled', scrolled);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ----------------------------------------------------------------------
     Mobile navigation
     ---------------------------------------------------------------------- */
  var toggle = document.querySelector('.hamburger');
  var nav = document.getElementById('site-nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        toggle.focus();
      }
    });

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (window.innerWidth > 1023) {
          toggle.setAttribute('aria-expanded', 'false');
          nav.classList.remove('is-open');
        }
      }, 120);
    });
  }

  /* ----------------------------------------------------------------------
     Hero drive-in: wheels spin & road moves while the truck enters,
     then everything parks.
     ---------------------------------------------------------------------- */
  var hero = document.querySelector('.hero--scene');
  if (hero) {
    var truck = hero.querySelector('.hero__truck');
    if (!REDUCED && truck) {
      hero.classList.add('is-driving');
      truck.addEventListener('animationend', function (e) {
        if (e.target === truck) {
          // Let the wheels coast for a beat after the truck stops
          setTimeout(function () { hero.classList.remove('is-driving'); }, 350);
        }
      });
      // Safety net in case animationend never fires
      setTimeout(function () { hero.classList.remove('is-driving'); }, 4200);
    }
  }

  /* ----------------------------------------------------------------------
     Scroll reveal — with per-group stagger via [data-stagger]
     ---------------------------------------------------------------------- */
  // Children of a [data-stagger] container become staggered reveals
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    var step = parseFloat(group.getAttribute('data-stagger')) || 0.09;
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.classList.add('reveal');
      child.style.setProperty('--rd', (i * step).toFixed(2) + 's');
    });
  });

  var revealables = document.querySelectorAll('.reveal, .steps');
  if (revealables.length && 'IntersectionObserver' in window && !REDUCED) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ----------------------------------------------------------------------
     Parallax — decorative [data-parallax] wrappers drift slightly on scroll.
     Transform-only, rAF-throttled, off on phones/reduced-motion/paused.
     ---------------------------------------------------------------------- */
  var plxEls = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  if (plxEls.length && !REDUCED) {
    var plxTicking = false;
    var plxUpdate = function () {
      plxTicking = false;
      // Width checked per-frame, not at init — handles rotation and resizes
      if (window.innerWidth <= 700) return;
      if (document.body.classList.contains('motion-paused')) return;
      var vh = window.innerHeight;
      plxEls.forEach(function (el) {
        var host = el.parentElement;
        if (!host) return;
        var r = host.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        var offset = (r.top + r.height / 2 - vh / 2);
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.1;
        el.style.transform = 'translate3d(0,' + (offset * speed).toFixed(1) + 'px,0)';
      });
    };
    var plxOnScroll = function () {
      if (!plxTicking) { plxTicking = true; requestAnimationFrame(plxUpdate); }
    };
    window.addEventListener('scroll', plxOnScroll, { passive: true });
    window.addEventListener('resize', plxOnScroll, { passive: true });
    plxUpdate();
  }

  /* ----------------------------------------------------------------------
     Scroll-driven tow truck — the truck drives across its road band in step
     with the page scroll, and the wheels turn at a rate matched to the
     distance actually travelled (so it never looks like it's skidding).
     ---------------------------------------------------------------------- */
  var roads = Array.prototype.slice.call(document.querySelectorAll('.road--scroll'));
  if (roads.length && !REDUCED) {
    var roadTicking = false;

    var roadUpdate = function () {
      roadTicking = false;
      if (document.body.classList.contains('motion-paused')) return;
      var vh = window.innerHeight;

      roads.forEach(function (road) {
        var truck = road.querySelector('.road__truck');
        if (!truck) return;

        var r = road.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;

        // 0 when the band first enters from below, 1 once it has fully passed
        var progress = (vh - r.top) / (vh + r.height);
        progress = Math.max(0, Math.min(1, progress));

        // NB: offsetWidth is undefined on SVG elements — measure the box instead
        var truckW = truck.getBoundingClientRect().width;
        if (!truckW) return;

        var travel = road.clientWidth + truckW;
        var x = -truckW + progress * travel;
        truck.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';

        // Wheel rotation from real distance: deg = px / circumference * 360.
        // Wheel radius is 33 units in a 660-unit viewBox.
        var scale = truckW / 660;
        var circumference = 2 * Math.PI * 33 * scale;
        var deg = (x / circumference) * 360;
        var wheels = truck.querySelectorAll('.t-wheel');
        for (var i = 0; i < wheels.length; i++) {
          wheels[i].style.transform = 'rotate(' + deg.toFixed(1) + 'deg)';
        }
      });
    };

    var roadOnScroll = function () {
      if (!roadTicking) { roadTicking = true; requestAnimationFrame(roadUpdate); }
    };
    window.addEventListener('scroll', roadOnScroll, { passive: true });
    window.addEventListener('resize', roadOnScroll, { passive: true });
    roadUpdate();
  }

  /* ----------------------------------------------------------------------
     Animated counters — [data-count] elements count up when visible
     ---------------------------------------------------------------------- */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length) {
    var runCounter = function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10);
      if (isNaN(target)) return;
      if (REDUCED) { el.textContent = String(target); return; }

      var duration = 1500;
      var start = null;
      var tick = function (ts) {
        if (start === null) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    if ('IntersectionObserver' in window && !REDUCED) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCounter(entry.target);
            cio.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      counters.forEach(function (el) { cio.observe(el); });
    } else {
      counters.forEach(runCounter);
    }
  }

  /* ----------------------------------------------------------------------
     FAQ accordion
     ---------------------------------------------------------------------- */
  var faqItems = document.querySelectorAll('.faq__item');
  if (faqItems.length) {
    faqItems.forEach(function (item) {
      var btn = item.querySelector('.faq__q');
      var panel = item.querySelector('.faq__a');
      if (!btn || !panel) return;

      btn.setAttribute('aria-expanded', 'false');

      btn.addEventListener('click', function () {
        var isOpen = item.classList.contains('is-open');

        // Close the others so only one answer is open at a time
        faqItems.forEach(function (other) {
          if (other !== item && other.classList.contains('is-open')) {
            other.classList.remove('is-open');
            other.querySelector('.faq__q').setAttribute('aria-expanded', 'false');
            other.querySelector('.faq__a').style.maxHeight = '0px';
          }
        });

        item.classList.toggle('is-open', !isOpen);
        btn.setAttribute('aria-expanded', String(!isOpen));
        panel.style.maxHeight = isOpen ? '0px' : panel.scrollHeight + 'px';
      });
    });

    // Keep open panels sized correctly if the viewport changes
    window.addEventListener('resize', function () {
      document.querySelectorAll('.faq__item.is-open .faq__a').forEach(function (panel) {
        panel.style.maxHeight = panel.scrollHeight + 'px';
      });
    });
  }

  /* ----------------------------------------------------------------------
     Review rotator (homepage) — with autoplay progress bar
     ---------------------------------------------------------------------- */
  var track = document.querySelector('.review-track');
  if (track) {
    var slides = Array.prototype.slice.call(track.querySelectorAll('.review'));
    var dotsBox = document.querySelector('.review-dots');
    var progress = document.querySelector('.review-progress');
    var progressBar = progress ? progress.querySelector('span') : null;
    var index = 0;
    var timer = null;
    var DELAY = 6500;

    if (progress) progress.style.setProperty('--review-delay', DELAY + 'ms');

    if (slides.length > 1 && dotsBox) {
      slides.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Show review ' + (i + 1));
        b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
        b.addEventListener('click', function () { show(i); restart(); });
        dotsBox.appendChild(b);
      });
    }

    function runProgress() {
      if (!progressBar || REDUCED) return;
      progressBar.classList.remove('run');
      void progressBar.offsetWidth; // restart the CSS animation
      progressBar.classList.add('run');
    }

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) { s.classList.toggle('is-active', n === index); });
      if (dotsBox) {
        Array.prototype.forEach.call(dotsBox.children, function (d, n) {
          d.setAttribute('aria-pressed', n === index ? 'true' : 'false');
        });
      }
      runProgress();
    }

    function next() { show(index + 1); }
    function restart() { clearInterval(timer); start(); }
    function start() {
      if (slides.length < 2 || REDUCED) return;
      timer = setInterval(next, DELAY);
    }
    function pause() {
      clearInterval(timer);
      if (progress) progress.classList.add('paused');
    }
    function resume() {
      if (progress) progress.classList.remove('paused');
      restart();
      runProgress();
    }

    track.addEventListener('mouseenter', pause);
    track.addEventListener('mouseleave', function () { if (!isMotionPaused()) resume(); });
    track.addEventListener('focusin', pause);
    track.addEventListener('focusout', function () { if (!isMotionPaused()) resume(); });

    // The global motion-pause switch stops the carousel too (WCAG 2.2.2)
    motionPauseListeners.push(function (paused) {
      if (paused) pause(); else resume();
    });

    // Background tabs throttle setInterval while the CSS progress bar keeps
    // its own clock — pause when hidden so they can't drift apart.
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { clearInterval(timer); }
      else if (!isMotionPaused()) { show(index); restart(); }
    });

    show(0);
    start();
  }


  /* ----------------------------------------------------------------------
     Tow request form

     No backend: the form validates, formats the details into a short
     message, and hands it to the visitor's own messaging app addressed to
     dispatch (603-508-2500), with email and clipboard as fallbacks.
     The customer taps send — nothing is transmitted from this page.
     ---------------------------------------------------------------------- */
  var form = document.getElementById('tow-form');
  if (!form) return;

  var DISPATCH_TEL = '+16035082500';
  var DISPATCH_EMAIL = 'northstartowingnh@gmail.com';

  var errorBox = document.getElementById('form-error');
  var panel = document.getElementById('send-panel');
  var preview = document.getElementById('send-preview');
  var smsLink = document.getElementById('send-sms');
  var emailLink = document.getElementById('send-email');
  var copyBtn = document.getElementById('send-copy');
  var editBtn = document.getElementById('send-edit');

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.classList.add('is-visible');
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function clearError() {
    if (errorBox) errorBox.classList.remove('is-visible');
  }

  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  // Short labels, one per line — built to be readable at a glance on a phone
  function buildMessage() {
    var vehicle = [val('year'), val('make'), val('model')].filter(Boolean).join(' ');
    var color = val('color');
    if (vehicle && color) vehicle += ' (' + color + ')';

    var rows = [
      ['Name', val('name')],
      ['Phone', val('phone')],
      ['Service', val('service')],
      ['Pickup', val('pickup')],
      ['Destination', val('dropoff')],
      ['Vehicle', vehicle],
      ['Notes', val('notes')]
    ];

    var body = rows
      .filter(function (r) { return r[1]; })
      .map(function (r) { return r[0] + ': ' + r[1]; })
      .join('\n');

    return 'NORTHSTAR TOW REQUEST\n' + body;
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function openPanel(message) {
    if (preview) preview.textContent = message;

    // iOS wants sms:number&body=, most others sms:number?body=
    if (smsLink) {
      smsLink.href = 'sms:' + DISPATCH_TEL + (isIOS() ? '&' : '?') +
        'body=' + encodeURIComponent(message);
    }
    if (emailLink) {
      emailLink.href = 'mailto:' + DISPATCH_EMAIL +
        '?subject=' + encodeURIComponent('Tow Request — ' + (val('name') || 'Website')) +
        '&body=' + encodeURIComponent(message);
    }

    form.style.display = 'none';
    panel.classList.add('is-visible');
    panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearError();

    // Bot trap — real people never fill this in
    var trap = form.querySelector('[name="_gotcha"]');
    if (trap && trap.value) return;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    openPanel(buildMessage());
  });

  if (editBtn) {
    editBtn.addEventListener('click', function () {
      panel.classList.remove('is-visible');
      form.style.display = '';
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var text = preview ? preview.textContent : buildMessage();
      var done = function () {
        var original = copyBtn.innerHTML;
        copyBtn.textContent = 'Copied ✓';
        setTimeout(function () { copyBtn.innerHTML = original; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          showError('Couldn’t copy automatically — select the details above and copy them manually.');
        });
      } else {
        // Older browsers: select the preview so the visitor can copy it
        var range = document.createRange();
        range.selectNodeContents(preview);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        done();
      }
    });
  }
})();
