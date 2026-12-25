/* ==========================================================================
   SL MANGO EXOTIC TOURS — CEYLON SUBTLE THEMED ANIMATIONS
   Shared module loaded only on pages with themed visual effects.
   ========================================================================== */
(function () {
  'use strict';

  const reducedMotion = typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Pause CSS animations when tab is hidden */
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('cfx-tab-hidden', document.hidden);
  });

  /* Pause looping animations when element scrolls off-screen */
  function observePauseOffscreen(el) {
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        el.classList.toggle('cfx-paused', !entry.isIntersecting);
      });
    }, { rootMargin: '80px 0px' });
    io.observe(el);
  }

  function tKey(key, fallback) {
    if (window.I18N && typeof window.I18N.t === 'function') {
      const val = window.I18N.t(key, fallback);
      if (val && val !== key) return val;
    }
    return fallback;
  }

  function buildTrainCarsSvg(carCount) {
    let cars = '';
    for (let i = 0; i < carCount; i++) {
      const x = i * 84;
      cars += `<rect x="${x}" y="6" width="80" height="30" rx="5" fill="#1F5F9E"/>` +
        `<path d="M${x + 8} 13h12v10h-12zm18 0h12v10h-12zm18 0h12v10h-12zm18 0h10v10h-10z" fill="#FFE9B0"/>` +
        `<circle cx="${x + 16}" cy="37" r="5" fill="#102B26"/><circle cx="${x + 64}" cy="37" r="5" fill="#102B26"/>`;
    }
    return cars;
  }

  /* ------------------------------------------------------------------------
     1. INDEX: Map ambient effects (mist, birds, whale)
     ------------------------------------------------------------------------ */
  function initMapEffects() {
    if (reducedMotion) return;
    const img = document.querySelector('img[src*="ceylon-3d-map"]');
    if (!img) return;
    const box = img.parentElement;
    if (!box || box.querySelector('.cfx')) return;
    if (getComputedStyle(box).position === 'static') {
      box.style.position = 'relative';
    }

    const bird = (top, delay, extra) =>
      `<svg class="cfx-bird${extra ? ' cfx-bird--extra' : ''}" style="top:${top}%;animation-delay:${delay}s" viewBox="0 0 24 12">` +
      `<path d="M1 8Q7 0 12 7Q17 0 23 8" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/></svg>`;
    const mist = (left, top, delay, extra) =>
      `<i class="cfx-mist${extra ? ' cfx-mist--extra' : ''}" style="left:${left}%;top:${top}%;animation-delay:-${delay}s"></i>`;

    box.insertAdjacentHTML('beforeend',
      `<div class="cfx" aria-hidden="true">` +
      `${mist(24, 40, 0, false)}${mist(40, 58, 7, true)}${mist(50, 34, 12, false)}` +
      `${bird(18, 0, false)}${bird(21, 1.2, true)}${bird(16, 2.1, true)}${bird(62, 11, false)}` +
      `<svg class="cfx-whale" viewBox="0 0 100 70">` +
      `<path fill="#1D4F73" d="M46 62C47 40 40 30 5 22C22 8 42 14 50 30C58 14 78 8 95 22C60 30 53 40 56 62Z"/>` +
      `<ellipse cx="50" cy="63" rx="30" ry="5" fill="none" stroke="#FFFFFF" stroke-width="2" opacity=".7"/>` +
      `</svg></div>`
    );
    observePauseOffscreen(box.querySelector('.cfx'));
  }

  /* ------------------------------------------------------------------------
     2. INDEX: Scroll-triggered wildlife pop-ins + Sound on/off toggle
     ------------------------------------------------------------------------ */
  function initAnimalPopups() {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') return;
    if (document.querySelector('.cfx-sound-btn')) return;

    const triggers = [
      {
        id: 'peacock',
        side: 'right',
        img: 'assets/images/animals/peacock.webp',
        audio: 'assets/audio/peacock.mp3',
        target: () => document.getElementById('experiences')
      },
      {
        id: 'leopard',
        side: 'right',
        img: 'assets/images/animals/leopard.webp',
        audio: 'assets/audio/leopard.mp3',
        target: () => document.getElementById('destinations')
      },
      {
        id: 'elephant',
        side: 'left',
        img: 'assets/images/animals/elephant.webp',
        audio: 'assets/audio/elephant.mp3',
        target: () => {
          const h = document.getElementById('ef-heading');
          return h ? h.closest('section') : null;
        }
      }
    ];

    let soundOn = false;
    const soundBtn = document.createElement('button');
    soundBtn.type = 'button';
    soundBtn.className = 'cfx-sound-btn';
    soundBtn.setAttribute('aria-pressed', 'false');
    soundBtn.setAttribute('aria-label', 'Toggle wildlife sound effects');

    function renderSoundBtn() {
      soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
      soundBtn.innerHTML =
        `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
        `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>` +
        (soundOn
          ? `<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>`
          : `<line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>`) +
        `</svg><span>${soundOn ? 'Sound on' : 'Sound off'}</span>`;
    }

    renderSoundBtn();
    soundBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      renderSoundBtn();
    });
    document.body.appendChild(soundBtn);

    function playAnimalAudio(src) {
      if (!soundOn || !src) return;
      try {
        const audio = new Audio(src);
        audio.volume = 0.65;
        audio.addEventListener('error', () => {});
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
    }

    function showAnimal(cfg) {
      const wrap = document.createElement('div');
      wrap.className = `cfx-animal cfx-animal--${cfg.side}`;
      wrap.setAttribute('aria-hidden', 'true');
      wrap.innerHTML =
        `<div class="cfx-animal-body">` +
        `<img class="cfx-animal-img" src="${cfg.img}" alt="" loading="lazy" decoding="async">` +
        `<div class="cfx-roar-waves">` +
        `<span class="cfx-roar-ring cfx-roar-ring--1"></span>` +
        `<span class="cfx-roar-ring cfx-roar-ring--2"></span>` +
        `</div></div>`;
      document.body.appendChild(wrap);

      // Slide in with slight bounce
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          wrap.classList.add('is-entering');
        });
      });

      // Quick roar + sound-wave rings + optional audio
      setTimeout(() => {
        wrap.classList.add('is-roaring');
        playAnimalAudio(cfg.audio);
      }, 520);

      // Stay ~2.5s, then slide back out
      setTimeout(() => {
        wrap.classList.remove('is-entering', 'is-roaring');
        wrap.classList.add('is-leaving');
      }, 3050);

      setTimeout(() => {
        wrap.remove();
      }, 3650);
    }

    const played = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.getAttribute('data-cfx-animal');
        if (!id || played.has(id)) return;
        played.add(id);
        io.unobserve(entry.target);
        const cfg = triggers.find((t) => t.id === id);
        if (cfg) showAnimal(cfg);
      });
    }, { threshold: 0.25 });

    triggers.forEach((cfg) => {
      const el = cfg.target();
      if (!el) return;
      el.setAttribute('data-cfx-animal', cfg.id);
      io.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     3. INDEX: Surfer riding a wave above footer
     ------------------------------------------------------------------------ */
  function initFooterSurfer() {
    if (reducedMotion) return;
    const footer = document.querySelector('footer.site-footer');
    if (!footer || document.querySelector('.cfx-surf-strip')) return;

    const strip = document.createElement('div');
    strip.className = 'cfx-surf-strip';
    strip.setAttribute('aria-hidden', 'true');
    strip.innerHTML =
      `<svg class="cfx-surf-wave" viewBox="0 0 1200 44" preserveAspectRatio="none">` +
      `<path fill="rgba(23,59,53,0.16)" d="M0 24Q75 8 150 24T300 24T450 24T600 24T750 24T900 24T1050 24T1200 24V44H0Z"/>` +
      `<path fill="rgba(198,163,106,0.28)" d="M0 30Q75 16 150 30T300 30T450 30T600 30T750 30T900 30T1050 30T1200 30V44H0Z"/>` +
      `</svg>` +
      `<svg class="cfx-surfer" viewBox="0 0 48 34">` +
      `<ellipse cx="24" cy="28" rx="18" ry="3.2" fill="#C6A36A"/>` +
      `<path d="M18 26l4-9 6 2-3 7z" fill="#173B35"/>` +
      `<circle cx="24" cy="12" r="3" fill="#173B35"/>` +
      `<path d="M15 17l7-2 7 3" fill="none" stroke="#173B35" stroke-width="2.2" stroke-linecap="round"/>` +
      `</svg>`;
    footer.before(strip);
    observePauseOffscreen(strip);
  }

  /* ------------------------------------------------------------------------
     4. TOURS & TOUR DETAILS: Thin blue-train scroll divider
     ------------------------------------------------------------------------ */
  function initRailDivider() {
    if (reducedMotion) return;
    const anchor = document.getElementById('gallery-preview') || document.querySelector('footer.site-footer');
    if (!anchor || document.querySelector('.cfx-rail-divider')) return;

    const div = document.createElement('div');
    div.className = 'cfx-rail-divider';
    div.setAttribute('aria-hidden', 'true');
    div.innerHTML =
      `<div class="cfx-rail-track"></div>` +
      `<svg class="cfx-rail-train" viewBox="0 0 252 42">${buildTrainCarsSvg(3)}</svg>`;
    anchor.before(div);

    const train = div.querySelector('.cfx-rail-train');
    let raf = false;
    function update() {
      raf = false;
      const r = div.getBoundingClientRect();
      const span = window.innerHeight + r.height;
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / span));
      const w = train.getBoundingClientRect().width || 150;
      const tx = p * (div.clientWidth + w) - w;
      train.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
    }
    window.addEventListener('scroll', () => {
      if (!raf) { raf = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ------------------------------------------------------------------------
     5. SERVICES: Van silhouette driving along road line above fleet
     ------------------------------------------------------------------------ */
  function initFleetVan() {
    if (reducedMotion) return;
    const fleet = document.getElementById('vehicle-fleet');
    if (!fleet || document.querySelector('.cfx-van-divider')) return;

    const div = document.createElement('div');
    div.className = 'cfx-van-divider';
    div.setAttribute('aria-hidden', 'true');
    div.innerHTML =
      `<div class="cfx-van-road"></div>` +
      `<svg class="cfx-van-svg" viewBox="0 0 80 34">` +
      `<path d="M6 22V10c0-3 2-5 5-5h39c4 0 8 2 11 6l8 6c3 1 5 3 5 6v3H6z" fill="#173B35"/>` +
      `<rect x="12" y="9" width="12" height="7" rx="1.5" fill="#F7F5EF"/>` +
      `<rect x="27" y="9" width="12" height="7" rx="1.5" fill="#F7F5EF"/>` +
      `<path d="M43 9h9l7 7H43z" fill="#C6A36A"/>` +
      `<circle cx="20" cy="27" r="4.5" fill="#102B26" stroke="#C6A36A" stroke-width="1.5"/>` +
      `<circle cx="58" cy="27" r="4.5" fill="#102B26" stroke="#C6A36A" stroke-width="1.5"/>` +
      `</svg>`;
    fleet.before(div);

    const van = div.querySelector('.cfx-van-svg');
    let raf = false;
    function update() {
      raf = false;
      const r = div.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (window.innerHeight + r.height)));
      const w = van.getBoundingClientRect().width || 68;
      const tx = p * (div.clientWidth + w) - w;
      van.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;
    }
    window.addEventListener('scroll', () => {
      if (!raf) { raf = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ------------------------------------------------------------------------
     6. ABOUT: Drifting mist & birds in top banner
     ------------------------------------------------------------------------ */
  function initAboutBannerSky() {
    if (reducedMotion) return;
    const hero = document.querySelector('.hero-inner-page');
    if (!hero || hero.querySelector('.cfx-hero-sky')) return;

    const sky = document.createElement('div');
    sky.className = 'cfx-hero-sky';
    sky.setAttribute('aria-hidden', 'true');
    sky.innerHTML =
      `<i class="cfx-hero-mist" style="left:8%;top:20%;animation-delay:-2s"></i>` +
      `<i class="cfx-hero-mist cfx-hero-mist--extra" style="left:52%;top:48%;animation-delay:-9s"></i>` +
      `<svg class="cfx-hero-bird" style="top:24%;animation-delay:0s" viewBox="0 0 24 12">` +
      `<path d="M1 8Q7 0 12 7Q17 0 23 8" fill="none" stroke="#F7F5EF" stroke-width="2" stroke-linecap="round"/></svg>` +
      `<svg class="cfx-hero-bird cfx-hero-bird--extra" style="top:32%;animation-delay:-7s" viewBox="0 0 24 12">` +
      `<path d="M1 8Q7 0 12 7Q17 0 23 8" fill="none" stroke="#F7F5EF" stroke-width="2" stroke-linecap="round"/></svg>`;
    hero.prepend(sky);
    observePauseOffscreen(sky);
  }

  /* ------------------------------------------------------------------------
     7. GALLERY: Soft fade-in for photos only (visible by default without JS)
     ------------------------------------------------------------------------ */
  function initGalleryFade() {
    const mount = document.getElementById('gallery-grid-mount');
    if (!mount || reducedMotion || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.remove('cfx-fade-pending');
          entry.target.classList.add('cfx-fade-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '60px 0px', threshold: 0.05 });

    function wireCards() {
      const cards = mount.querySelectorAll('.gallery-card:not([data-cfx-wired])');
      cards.forEach((card) => {
        card.setAttribute('data-cfx-wired', '1');
        const rect = card.getBoundingClientRect();
        if (rect.top < window.innerHeight + 60) {
          card.classList.add('cfx-fade-in');
        } else {
          card.classList.add('cfx-fade-pending');
          io.observe(card);
        }
      });
    }

    wireCards();
    const mo = new MutationObserver(() => wireCards());
    mo.observe(mount, { childList: true });
  }

  /* ------------------------------------------------------------------------
     8. CONTACT: Gentle ocean waves along the bottom above footer
     ------------------------------------------------------------------------ */
  function initContactWaves() {
    if (reducedMotion) return;
    const footer = document.querySelector('footer.site-footer');
    if (!footer || document.querySelector('.cfx-waves-strip')) return;

    const strip = document.createElement('div');
    strip.className = 'cfx-waves-strip';
    strip.setAttribute('aria-hidden', 'true');
    strip.innerHTML =
      `<svg class="cfx-wave-layer cfx-wave-layer--back" viewBox="0 0 1200 46" preserveAspectRatio="none">` +
      `<path fill="#173B35" d="M0 24Q100 6 200 24T400 24T600 24T800 24T1000 24T1200 24V46H0Z"/></svg>` +
      `<svg class="cfx-wave-layer cfx-wave-layer--front" viewBox="0 0 1200 46" preserveAspectRatio="none">` +
      `<path fill="#C6A36A" d="M0 30Q100 14 200 30T400 30T600 30T800 30T1000 30T1200 30V46H0Z"/></svg>`;
    footer.before(strip);
    observePauseOffscreen(strip);
  }

  /* ------------------------------------------------------------------------
     BOOT BY PAGE
     ------------------------------------------------------------------------ */
  function boot() {
    const file = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (file === 'index.html' || file === '') {
      initAnimalPopups();
      initMapEffects();
      initFooterSurfer();
    } else if (file === 'tours.html' || file === 'tour-details.html') {
      initRailDivider();
    } else if (file === 'services.html') {
      initFleetVan();
    } else if (file === 'about.html') {
      initAboutBannerSky();
    } else if (file === 'gallery.html') {
      initGalleryFade();
    } else if (file === 'contact.html') {
      initContactWaves();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
