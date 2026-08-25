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
     ---------------------------------------------------------------------- */
  var form = document.getElementById('tow-form');
  if (!form) return;

  /* --- "Use my location" helper: drops a GPS pin into the pickup field --- */
  var geoBtn = document.getElementById('use-location');
  var pickupField = document.getElementById('pickup');
  if (geoBtn && pickupField) {
    if (!('geolocation' in navigator)) {
      geoBtn.hidden = true;
    } else {
      geoBtn.addEventListener('click', function () {
        // Restore innerHTML (not textContent) so the pin icon survives
        var original = geoBtn.innerHTML;
        geoBtn.disabled = true;
        geoBtn.textContent = 'Locating…';
        navigator.geolocation.getCurrentPosition(
          function (pos) {
            var lat = pos.coords.latitude.toFixed(5);
            var lng = pos.coords.longitude.toFixed(5);
            pickupField.value = 'GPS: ' + lat + ', ' + lng +
              ' (https://maps.google.com/?q=' + lat + ',' + lng + ')';
            geoBtn.textContent = 'Location added ✓';
            setTimeout(function () {
              geoBtn.disabled = false;
              geoBtn.innerHTML = original;
            }, 2500);
          },
          function () {
            geoBtn.disabled = false;
            geoBtn.innerHTML = original;
            showError('We couldn’t read your location — no problem. Type the nearest ' +
                      'address, cross street, or highway exit instead.');
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
        );
      });
    }
  }

  /* --- Conditional follow-up questions --- */
  // A group can drive more than one panel — e.g. "Passengers?" opens a count
  // field on Yes and a free-text field on Other.
  function syncPanels(input, clearHidden) {
    var panels = form.querySelectorAll('[data-conditional-for="' + input.name + '"]');
    Array.prototype.forEach.call(panels, function (panel) {
      var openOn = (panel.getAttribute('data-show-when') || '').split('|');
      var isOpen = openOn.indexOf(input.value) !== -1;
      panel.classList.toggle('is-open', isOpen);

      if (!isOpen) {
        panel.querySelectorAll('input, textarea, select').forEach(function (f) {
          if (clearHidden) f.value = ''; // don't submit stale values
          f.removeAttribute('required');
        });
      } else {
        panel.querySelectorAll('[data-require-when-open]').forEach(function (f) {
          f.setAttribute('required', '');
        });
      }
    });
  }

  form.addEventListener('change', function (e) {
    if (e.target.type === 'radio') syncPanels(e.target, true);
  });

  // Browsers restore radio state on back-navigation/reload without firing
  // change events — re-sync the panels so restored answers stay visible.
  function syncAllPanels() {
    form.querySelectorAll('input[type="radio"]:checked').forEach(function (r) {
      syncPanels(r, false); // keep restored values, just fix visibility
    });
  }
  syncAllPanels();
  window.addEventListener('pageshow', syncAllPanels);

  /* --- Photo upload with previews --- */
  var dropzone = document.getElementById('dropzone');
  var fileInput = document.getElementById('photos');
  var fileList = document.getElementById('file-list');
  var MAX_FILES = 6;
  var MAX_SIZE = 10 * 1024 * 1024; // 10 MB per file
  var chosen = [];

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return Math.round(bytes / 1024) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  }

  function renderFiles() {
    if (!fileList) return;
    fileList.innerHTML = '';

    chosen.forEach(function (file, i) {
      var li = document.createElement('li');

      var img = document.createElement('img');
      img.alt = '';
      img.src = URL.createObjectURL(file);
      img.addEventListener('load', function () { URL.revokeObjectURL(img.src); });

      var name = document.createElement('span');
      name.className = 'name';
      name.textContent = file.name;

      var size = document.createElement('span');
      size.className = 'size';
      size.textContent = fmtSize(file.size);

      var remove = document.createElement('button');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Remove ' + file.name);
      remove.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
      remove.addEventListener('click', function () {
        chosen.splice(i, 1);
        syncInput();
        renderFiles();
      });

      li.appendChild(img);
      li.appendChild(name);
      li.appendChild(size);
      li.appendChild(remove);
      fileList.appendChild(li);
    });
  }

  // Keep the real <input type="file"> in sync so a normal form POST carries the files
  function syncInput() {
    if (!fileInput || typeof DataTransfer === 'undefined') return;
    var dt = new DataTransfer();
    chosen.forEach(function (f) { dt.items.add(f); });
    fileInput.files = dt.files;
  }

  function addFiles(list) {
    Array.prototype.forEach.call(list, function (file) {
      if (chosen.length >= MAX_FILES) return;
      if (!file.type.startsWith('image/')) return;
      if (file.size > MAX_SIZE) {
        showError('"' + file.name + '" is larger than 10 MB and was skipped. Try a smaller photo.');
        return;
      }
      var dupe = chosen.some(function (f) { return f.name === file.name && f.size === file.size; });
      if (!dupe) chosen.push(file);
    });
    syncInput();
    renderFiles();
  }

  if (dropzone && fileInput) {
    dropzone.addEventListener('click', function () { fileInput.click(); });
    dropzone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });

    fileInput.addEventListener('change', function () { addFiles(fileInput.files); });

    ['dragenter', 'dragover'].forEach(function (evt) {
      dropzone.addEventListener(evt, function (e) {
        e.preventDefault();
        dropzone.classList.add('is-drag');
      });
    });
    ['dragleave', 'drop'].forEach(function (evt) {
      dropzone.addEventListener(evt, function (e) {
        e.preventDefault();
        dropzone.classList.remove('is-drag');
      });
    });
    dropzone.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
    });
  }

  /* --- Submission --- */
  var errorBox = document.getElementById('form-error');
  var successBox = document.getElementById('form-success');
  var submitBtn = document.getElementById('submit-btn');

  function showError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.classList.add('is-visible');
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function clearError() {
    if (errorBox) errorBox.classList.remove('is-visible');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearError();

    // Bot trap — real people never fill this in
    if (form.querySelector('[name="_gotcha"]').value) return;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var endpoint = form.getAttribute('action');

    // Not wired to a real inbox yet — say so plainly instead of pretending it sent.
    if (!endpoint || endpoint.indexOf('REPLACE_WITH') !== -1) {
      showError('This form is not connected to an inbox yet, so nothing was sent. ' +
                'Please call us directly and we will get a truck moving.');
      return;
    }

    var original = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = 'Sending…';

    fetch(endpoint, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('Request failed with status ' + res.status);
        form.style.display = 'none';
        if (successBox) {
          successBox.classList.add('is-visible');
          successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      })
      .catch(function () {
        submitBtn.disabled = false;
        submitBtn.innerHTML = original;
        showError('Something went wrong sending your request. Please call us directly so we can help right away.');
      });
  });
})();
