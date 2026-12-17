/* American Turnkey Construction — site behavior (vanilla JS, no dependencies) */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Mobile nav toggle ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setNav(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setNav(false);
        toggle.focus();
      }
    });
    window.matchMedia('(min-width: 1280px)').addEventListener('change', function (mq) {
      if (mq.matches) setNav(false);
    });
  }

  /* ---------- Sticky header shrink ---------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Project grid filtering ----------
     Markup: buttons .filter-btn[data-filter="all|multifamily|..."]
             items [data-category="multifamily btr completed"] (space-separated) */
  var filterBtns = document.querySelectorAll('.filter-btn');
  if (filterBtns.length) {
    var items = document.querySelectorAll('.project-grid [data-category]');
    var status = document.getElementById('filter-status');
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        var shown = 0;
        items.forEach(function (item) {
          var cats = item.getAttribute('data-category').split(/\s+/);
          var match = f === 'all' || cats.indexOf(f) !== -1;
          item.classList.toggle('is-hidden', !match);
          if (match) shown++;
        });
        if (status) status.textContent = shown + (shown === 1 ? ' project' : ' projects') + ' shown';
      });
    });
  }

  /* ---------- Lightbox ----------
     Markup: <a class="js-lightbox" href="full.jpg" data-gallery="name"><img alt="..."></a> */
  var triggers = Array.prototype.slice.call(document.querySelectorAll('.js-lightbox'));
  if (triggers.length) {
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Image viewer');
    box.innerHTML =
      '<button class="lightbox__btn lightbox__close" type="button" aria-label="Close">×</button>' +
      '<button class="lightbox__btn lightbox__prev" type="button" aria-label="Previous image">‹</button>' +
      '<img alt="">' +
      '<button class="lightbox__btn lightbox__next" type="button" aria-label="Next image">›</button>' +
      '<p class="lightbox__caption"></p>';
    document.body.appendChild(box);

    var img = box.querySelector('img');
    var caption = box.querySelector('.lightbox__caption');
    var group = [];
    var index = 0;
    var lastFocus = null;

    var show = function (i) {
      index = (i + group.length) % group.length;
      var a = group[index];
      var thumb = a.querySelector('img');
      img.src = a.getAttribute('href');
      img.alt = thumb ? thumb.alt : '';
      caption.textContent = img.alt;
      var multi = group.length > 1;
      box.querySelector('.lightbox__prev').hidden = !multi;
      box.querySelector('.lightbox__next').hidden = !multi;
    };
    var open = function (a) {
      var name = a.getAttribute('data-gallery');
      group = name ? triggers.filter(function (t) { return t.getAttribute('data-gallery') === name; }) : [a];
      lastFocus = document.activeElement;
      show(group.indexOf(a));
      box.classList.add('is-open');
      document.body.classList.add('nav-open');
      box.querySelector('.lightbox__close').focus();
    };
    var close = function () {
      box.classList.remove('is-open');
      document.body.classList.remove('nav-open');
      if (lastFocus) lastFocus.focus();
    };

    triggers.forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); open(a); });
    });
    box.querySelector('.lightbox__close').addEventListener('click', close);
    box.querySelector('.lightbox__prev').addEventListener('click', function () { show(index - 1); });
    box.querySelector('.lightbox__next').addEventListener('click', function () { show(index + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
      if (e.key === 'Tab') {
        var f = Array.prototype.slice.call(box.querySelectorAll('button:not([hidden])'));
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Animated stat counters ----------
     Markup: <span class="stat__num" data-count="625" data-suffix="+">625+</span>
     The final value is in the HTML, so it reads correctly without JS. */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length && !reduceMotion && 'IntersectionObserver' in window) {
    var animate = function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var suffix = el.getAttribute('data-suffix') || '';
      var prefix = el.getAttribute('data-prefix') || '';
      var start = null;
      var duration = 1400;
      var step = function (ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + Math.round(target * eased).toLocaleString() + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animate(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Before / after sliders ----------
     Markup: figure.ba-slider > .ba-slider__frame > input.ba-slider__range (0-100).
     The range input is invisible and covers the photo, so drag, tap and arrow keys all work. */
  document.querySelectorAll('.ba-slider').forEach(function (fig) {
    var range = fig.querySelector('.ba-slider__range');
    if (!range) return;
    var set = function () { fig.style.setProperty('--pos', range.value + '%'); };
    range.addEventListener('input', set);
    set();
  });

  /* ---------- Contact form validation ----------
     Markup: <form class="js-validate" novalidate> with required inputs inside .form-field */
  document.querySelectorAll('form.js-validate').forEach(function (form) {
    var messageFor = function (input) {
      if (input.validity.valueMissing) return 'This field is required.';
      if (input.validity.typeMismatch && input.type === 'email') return 'Enter a valid email address.';
      if (input.validity.typeMismatch && input.type === 'tel') return 'Enter a valid phone number.';
      if (input.validity.patternMismatch) return input.getAttribute('data-pattern-msg') || 'Check the format.';
      if (input.validity.rangeUnderflow || input.validity.rangeOverflow) return 'Enter a number in range.';
      return '';
    };
    var check = function (input) {
      var field = input.closest('.form-field');
      if (!field) return true;
      var msg = messageFor(input);
      var err = field.querySelector('.form-error');
      if (!err) {
        err = document.createElement('p');
        err.className = 'form-error';
        err.id = (input.id || input.name) + '-error';
        field.appendChild(err);
      }
      err.textContent = msg;
      field.classList.toggle('has-error', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) input.setAttribute('aria-describedby', err.id);
      return !msg;
    };
    var inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(function (input) {
      input.addEventListener('blur', function () { check(input); });
    });
    form.addEventListener('submit', function (e) {
      var firstBad = null;
      inputs.forEach(function (input) {
        if (!check(input) && !firstBad) firstBad = input;
      });
      if (firstBad) {
        e.preventDefault();
        firstBad.focus();
      }
    });
  });
  /* ---------- Bid form: request type, prefill, submit ----------
     Sections marked [data-show-for="<type>"] show for the chosen request type, and their
     [data-required-for] fields become required. ?type=warranty or ?type=trade-partner preselects. */
  document.querySelectorAll('form.js-bid-form').forEach(function (form) {
    var radios = form.querySelectorAll('input[name="request_type"]');
    var status = form.querySelector('.form-status');
    var apply = function () {
      var checked = form.querySelector('input[name="request_type"]:checked');
      var type = checked ? checked.value : 'bid';
      form.querySelectorAll('[data-show-for]').forEach(function (el) {
        el.classList.toggle('is-shown', el.getAttribute('data-show-for') === type);
      });
      form.querySelectorAll('[data-required-for]').forEach(function (el) {
        el.required = el.getAttribute('data-required-for') === type;
      });
    };
    var match = /[?&]type=([a-z-]+)/.exec(window.location.search);
    if (match) {
      var pre = form.querySelector('input[name="request_type"][value="' + match[1] + '"]');
      if (pre) pre.checked = true;
    }
    radios.forEach(function (r) { r.addEventListener('change', apply); });
    apply();

    form.addEventListener('submit', function (e) {
      if (e.defaultPrevented) return; // validation failed
      e.preventDefault();
      var show = function (msg) { status.textContent = msg; status.hidden = false; };
      if (form.action.indexOf('YOUR_FORM_ID') !== -1) {
        show('This form is not connected yet. Please email seth@americanturnkey.com or call 615-290-9484.');
        return;
      }
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('bad status');
          form.reset(); apply();
          show('Thanks. Your request was sent, and we will be in touch.');
        })
        .catch(function () {
          show('Your request did not go through. Please email seth@americanturnkey.com or call 615-290-9484.');
        })
        .then(function () { btn.disabled = false; });
    });
  });
})();
