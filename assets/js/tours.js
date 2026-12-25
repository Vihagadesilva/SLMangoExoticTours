/**
 * SL MANGO EXOTIC TOURS — TOURS ENGINE (ENHANCED)
 * 
 * Manages tour catalog rendering, category filtering, 3D card interactions,
 * and the dedicated long-form Tour Details experience with rich day-by-day itineraries,
 * expand/collapse day cards, activity photos, day galleries, interactive destination
 * photo galleries with lightbox controls, and seamless enquiry prefilling.
 */

const _tourT = (path, fallback, vars) => (window.I18N && typeof window.I18N.t === 'function') ? window.I18N.t(path, fallback, vars) : fallback;

document.addEventListener('DOMContentLoaded', async () => {
  if (window.I18N && typeof window.I18N.ready === 'function') {
    await window.I18N.ready();
  }

  // If on homepage with Editorial 3D Tour Card Deck mount
  initFeaturedToursDeck();

  // If on tours.html or legacy homepage with #featured-tours-mount or #tours-catalog-mount
  initToursCatalog();

  // If on tour-details.html or standalone tour page with #tour-detail-mount
  if (document.getElementById('tour-detail-mount')) {
    initTourDetailPage();
  }
});

function getTourDetailUrl(tour) {
  if (!tour) return 'tours.html';
  if (tour.cleanUrl && window.location.protocol !== 'file:') {
    return tour.cleanUrl;
  }
  return `tour-details.html?tour=${tour.slug}`;
}

/**
 * Renders tour cards in the catalog or homepage featured section
 */
function initToursCatalog(initialCategory = 'all') {
  const mount = document.getElementById('tours-catalog-mount') || document.getElementById('featured-tours-mount');
  if (!mount || typeof TOURS_DATA === 'undefined') return;

  const filterBtns = document.querySelectorAll('.filter-btn[data-category]');
  const searchInput = document.getElementById('tours-search-input');
  const searchClear = document.getElementById('tours-search-clear');
  const urlParams = new URLSearchParams(window.location.search);

  let activeCat = (initialCategory || 'all').toLowerCase();
  const paramCat = (urlParams.get('category') || '').toLowerCase().trim();
  const paramQuery = (urlParams.get('q') || urlParams.get('destination') || '').trim();
  if (paramCat && activeCat === 'all') {
    activeCat = paramCat;
  }

  let activeSearch = (searchInput && searchInput.value ? searchInput.value : paramQuery).trim();
  if (searchInput && paramQuery && !searchInput.value) {
    searchInput.value = paramQuery;
  }

  function applyCatalogFilters() {
    const query = activeSearch.toLowerCase();
    if (searchClear) {
      searchClear.hidden = !activeSearch.length;
    }

    if (filterBtns.length) {
      filterBtns.forEach(b => {
        const isMatch = (b.getAttribute('data-category') || '').toLowerCase() === activeCat;
        b.classList.toggle('active', isMatch);
        b.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      });
    }

    const filtered = TOURS_DATA.filter(t => {
      let matchesCat = activeCat === 'all';
      if (!matchesCat) {
        const catSlug = (t.categorySlug || '').toLowerCase();
        const catName = (t.category || '').toLowerCase();
        const hasBadge = t.activityBadges && t.activityBadges.some(b => b.toLowerCase().includes(activeCat));
        matchesCat = catSlug === activeCat || catName.includes(activeCat) || Boolean(hasBadge);
      }
      if (!matchesCat) return false;

      if (!query) return true;
      const haystack = [
        t.title, t.subtitle, t.category, t.collection, t.duration,
        t.destinationsSummary, t.shortDescription, t.overview, t.suitableFor,
        ...(t.highlights || []),
        ...(t.activityBadges || []),
        ...((t.days || []).flatMap(d => [d.title, d.subtitle, d.destination, d.introduction]))
      ].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(query);
    });

    if (!filtered.length) {
      renderTourCards(mount, []);
    } else {
      renderTourCards(mount, filtered);
    }

    if (typeof window.refreshMotionReveals === 'function') {
      setTimeout(() => window.refreshMotionReveals(), 50);
    }
    if (typeof ScrollTrigger !== 'undefined') {
      setTimeout(() => ScrollTrigger.refresh(), 100);
    }
  }

  applyCatalogFilters();

  // Filter tabs on tours.html (bind listeners once)
  if (filterBtns.length) {
    filterBtns.forEach(btn => {
      if (btn.dataset.i18nBound) return;
      btn.dataset.i18nBound = '1';
      btn.addEventListener('click', () => {
        activeCat = (btn.getAttribute('data-category') || 'all').toLowerCase();
        applyCatalogFilters();
      });
    });
  }

  // Search box listener on tours.html (bind once)
  if (searchInput && !searchInput.dataset.searchBound) {
    searchInput.dataset.searchBound = '1';
    searchInput.addEventListener('input', () => {
      activeSearch = searchInput.value.trim();
      applyCatalogFilters();
    });
  }
  if (searchClear && !searchClear.dataset.searchBound) {
    searchClear.dataset.searchBound = '1';
    searchClear.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      activeSearch = '';
      applyCatalogFilters();
      if (searchInput) searchInput.focus();
    });
  }
}

/**
 * Editorial 3D Tour Card Deck for Homepage ("Signature Sri Lankan Journeys")
 * Pulls live directly from TOURS_DATA (zero duplicated package data).
 * Supports: click supporting card to activate, prev/next buttons, 01 / 05 counter,
 * Left/Right keyboard arrows when focused, touch swipe on mobile, and subtle
 * desktop mouse-following 3D tilt (+-3.5deg max) on the active card only.
 */
function initFeaturedToursDeck() {
  const deck = document.getElementById('featured-tours-deck-mount');
  if (!deck || typeof TOURS_DATA === 'undefined' || !TOURS_DATA.length) return;

  const stage = document.getElementById('sj-stage-wrap');
  const prevBtn = document.getElementById('sj-prev-btn');
  const nextBtn = document.getElementById('sj-next-btn');
  const counterEl = document.getElementById('sj-counter');
  const layoutEl = document.querySelector('#featured-tours .sj-layout');

  const tours = TOURS_DATA.slice(0, 5);
  const total = tours.length;
  let activeIndex = Number.isInteger(window.__sjActiveIndex) ? (window.__sjActiveIndex % total + total) % total : 0;

  // Map preferred 3 key destination indices from each tour's real destinationsSummary
  // (keeps indices valid & naturally translated in all 12 languages)
  const keyDestIndices = {
    'golden-pearl-of-sri-lanka': [1, 2, 4],           // Sigiriya, Kandy, Ella
    'silver-isle-explorer': [6, 5, 10],               // Kandy, Riverston, Galle
    'the-serendib-heritage-highland-escape': [1, 4, 6], // Kandy, Nuwara Eliya, Bentota
    'ceylon-romance': [0, 2, 3],                      // Kandy, Ella, Mirissa
    'accessible-assisted-sri-lanka': [1, 6, 10]       // Pinnawala, Kandy, Galle
  };

  function getRouteSummary(tour) {
    // Deduplicate real itinerary destinations while preserving order
    const seen = new Set();
    const unique = [];
    (tour.destinationsSummary || '').split(/\s*[•·]\s*/).forEach(item => {
      const clean = item.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(clean);
      }
    });
    const idxs = keyDestIndices[tour.slug];
    const picked = (idxs && idxs.every(i => unique[i])) ? idxs.map(i => unique[i]) : unique.slice(0, 3);
    const remaining = Math.max(0, unique.length - picked.length);
    return {
      shownText: picked.join(' · '),
      remainingCount: remaining
    };
  }

  function formatCounter(idx) {
    const cur = String(idx + 1).padStart(2, '0');
    const max = String(total).padStart(2, '0');
    return `${cur} / ${max}`;
  }

  const viewJourneyText = _tourT('sj_view_journey', 'View Journey');
  const exploreRouteText = _tourT('sj_explore_route', 'EXPLORE THE ROUTE');
  const selectTourText = _tourT('sj_select_tour', 'Preview Tour');
  deck.innerHTML = '';

  tours.forEach((tour, idx) => {
    const card = document.createElement('article');
    card.className = 'sj-card';
    card.setAttribute('data-index', String(idx));
    card.setAttribute('data-slug', tour.slug);
    card.setAttribute('aria-roledescription', 'slide');
    card.setAttribute('aria-label', `${idx + 1} / ${total}: ${tour.title}`);

    const durationText = tour.durationNights || tour.duration || `${tour.durationDays || ''} Days`;
    const routeInfo = getRouteSummary(tour);
    const moreLabel = routeInfo.remainingCount > 0
      ? _tourT('sj_more_destinations', `+ ${routeInfo.remainingCount} More Destinations`, { count: routeInfo.remainingCount })
      : '';
    const tourHref = getTourDetailUrl(tour);

    card.innerHTML = `
      <div class="sj-card-media">
        <img src="${tour.heroImage}" alt="${escapeHtml(tour.title)}" class="sj-card-img" loading="${idx === 0 ? 'eager' : 'lazy'}" width="600" height="400">
      </div>
      <div class="sj-card-body">
        <h3 class="sj-card-title">${escapeHtml(tour.title)}</h3>
        <span class="sj-card-rule" aria-hidden="true"></span>
        <div class="sj-card-duration">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          <span>${escapeHtml(durationText)}</span>
        </div>
        <p class="sj-card-desc">${escapeHtml(tour.shortDescription || '')}</p>
        <div class="sj-route-block">
          <span class="sj-route-eyebrow">${escapeHtml(exploreRouteText)}</span>
          <div class="sj-route-line">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span>${escapeHtml(routeInfo.shownText)}</span>
          </div>
          ${moreLabel ? `<span class="sj-route-more">${escapeHtml(moreLabel)}</span>` : ''}
        </div>
        <div class="sj-card-footer">
          <a href="${tourHref}" class="sj-view-btn">
            <span>${escapeHtml(viewJourneyText)}</span>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12h14"></path>
              <path d="m12 5 7 7-7 7"></path>
            </svg>
          </a>
          <span class="sj-select-cue" aria-hidden="true">
            <span class="sj-select-arrow">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12h14"></path>
                <path d="m12 5 7 7-7 7"></path>
              </svg>
            </span>
            <span>${escapeHtml(selectTourText)}</span>
          </span>
        </div>
      </div>
    `;

    // Clicking a supporting card brings it forward; active card's link navigates normally
    card.addEventListener('click', (e) => {
      const rel = (idx - activeIndex + total) % total;
      if (rel !== 0) {
        e.preventDefault();
        setActive(idx);
      }
    });

    // Subtle desktop mouse-following 3D tilt (max ±3.5°) on active card only
    const canTilt = typeof window.matchMedia === 'function' &&
                    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
                    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (canTilt) {
      card.addEventListener('mousemove', (e) => {
        if (card.getAttribute('data-rel') !== '0') return;
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        const rotY = (nx * 7).toFixed(2);
        const rotX = (-ny * 6).toFixed(2);
        card.classList.add('is-tilting');
        card.style.setProperty('--sj-tilt-y', `${rotY}deg`);
        card.style.setProperty('--sj-tilt-x', `${rotX}deg`);
      });
      card.addEventListener('mouseleave', () => {
        card.classList.remove('is-tilting');
        card.style.removeProperty('--sj-tilt-y');
        card.style.removeProperty('--sj-tilt-x');
      });
    }

    deck.appendChild(card);
  });

  function updatePositions() {
    window.__sjActiveIndex = activeIndex;
    const cards = deck.querySelectorAll('.sj-card');
    cards.forEach((c, idx) => {
      const rel = (idx - activeIndex + total) % total;
      c.setAttribute('data-rel', String(rel));
      c.setAttribute('aria-hidden', rel === 0 ? 'false' : 'true');
      const link = c.querySelector('.sj-view-btn');
      if (link) link.setAttribute('tabindex', rel === 0 ? '0' : '-1');
      if (rel !== 0) {
        c.classList.remove('is-tilting');
        c.style.removeProperty('--sj-tilt-y');
        c.style.removeProperty('--sj-tilt-x');
      }
    });
    if (counterEl) counterEl.textContent = formatCounter(activeIndex);
  }

  function setActive(newIdx) {
    activeIndex = (newIdx % total + total) % total;
    updatePositions();
  }

  // Bind navigation listeners once per page load (safe across i18n re-renders)
  if (!deck.dataset.sjBound) {
    deck.dataset.sjBound = '1';
    if (prevBtn) prevBtn.addEventListener('click', () => setActive(activeIndex - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => setActive(activeIndex + 1));

    if (stage) {
      stage.addEventListener('keydown', (e) => {
        const isRtl = document.documentElement.getAttribute('dir') === 'rtl';
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setActive(activeIndex + (isRtl ? -1 : 1));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setActive(activeIndex + (isRtl ? 1 : -1));
        }
      });

      // Touch swipe navigation on mobile
      let touchStartX = 0;
      let touchStartY = 0;
      stage.addEventListener('touchstart', (e) => {
        if (!e.touches || !e.touches.length) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        if (!e.changedTouches || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
          const isRtl = document.documentElement.getAttribute('dir') === 'rtl';
          setActive(activeIndex + ((dx < 0 ? 1 : -1) * (isRtl ? -1 : 1)));
        }
      }, { passive: true });
    }
  }

  updatePositions();

  // Scroll reveal (safe fallback if IntersectionObserver unavailable)
  if (layoutEl && !layoutEl.classList.contains('is-visible')) {
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const obs = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            layoutEl.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.14 });
      obs.observe(layoutEl);
    } else {
      layoutEl.classList.add('is-visible');
    }
  }
}

window.initToursCatalog = initToursCatalog;
window.initFeaturedToursDeck = initFeaturedToursDeck;
window.initHomeToursSection = function () {
  initFeaturedToursDeck();
  initToursCatalog();
};

/**
 * Helper to render an array of tour cards into a mount container
 */
function renderTourCards(container, toursList) {
  container.innerHTML = '';
  container.classList.remove('tours-grid--2x2', 'tours-grid--single');
  if (toursList.length === 4) {
    container.classList.add('tours-grid--2x2');
  } else if (toursList.length === 1) {
    container.classList.add('tours-grid--single');
  }

  if (!toursList.length) {
    container.innerHTML = `<div class="tours-empty-state"><p style="margin:0; color:var(--color-muted);">${_tourT('tourCards.noToursFound', 'No tour packages matched your search or category filter.')}</p></div>`;
    return;
  }

  toursList.forEach(tour => {
    const card = document.createElement('article');
    const isGold = tour.slug === 'golden-pearl-of-sri-lanka' || Boolean(tour.isGoldPackage);
    const isSilver = tour.slug === 'silver-isle-explorer' || Boolean(tour.isSilverPackage);
    const isHeritage = tour.slug === 'the-serendib-heritage-highland-escape' || Boolean(tour.isHeritagePackage);
    const isHoneymoon = tour.slug === 'ceylon-romance' || Boolean(tour.isHoneymoonPackage);
    const isAccessible = tour.slug === 'accessible-assisted-sri-lanka' || Boolean(tour.isAccessiblePackage);

    let packageClass = 'tour-card-standard';
    if (isGold) packageClass = 'tour-card-premium tour-card-gold-package';
    else if (isSilver) packageClass = 'tour-card-premium tour-card-silver-package';
    else if (isHeritage) packageClass = 'tour-card-premium tour-card-heritage-package';
    else if (isHoneymoon) packageClass = 'tour-card-premium tour-card-honeymoon-package';
    else if (isAccessible) packageClass = 'tour-card-premium tour-card-accessible-package';

    card.className = `tour-card ${packageClass}`;
    card.setAttribute('data-category', tour.categorySlug || 'all');

    // Button label
    let buttonLabel = _tourT('tourCards.exploreTour', 'Explore Tour');
    if (isSilver) buttonLabel = _tourT('tourCards.viewTour', 'View Tour');
    if (isHoneymoon) buttonLabel = _tourT('tourCards.explorePackage', 'Explore Package');
    const tourLink = getTourDetailUrl(tour);

    // 1 & 2: Standardized Package Badge
    let badgeHtml = '';
    if (isGold) {
      const goldLbl = _tourT('tourCards.goldBadgeLabel', 'GOLD PACKAGE · GRAND DISCOVERY');
      badgeHtml = `
        <span class="tour-card-badge tour-badge-gold" aria-label="${escapeHtml(goldLbl)}">
          <svg class="tour-badge-icon gold-crown-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M3 17L2 7L7 10L12 4L17 10L22 7L21 17H3Z" fill="url(#goldCrownFill-${tour.slug})" stroke="#8D6516" stroke-width="0.75" stroke-linejoin="round"/>
            <circle cx="2" cy="7" r="1.1" fill="#FEF08A"/>
            <circle cx="7" cy="10" r="1.1" fill="#FEF08A"/>
            <circle cx="12" cy="4" r="1.3" fill="#FFFFFF"/>
            <circle cx="17" cy="10" r="1.1" fill="#FEF08A"/>
            <circle cx="22" cy="7" r="1.1" fill="#FEF08A"/>
            <rect x="3" y="17.5" width="18" height="2" rx="0.5" fill="url(#goldCrownFill-${tour.slug})" stroke="#8D6516" stroke-width="0.5"/>
            <defs>
              <linearGradient id="goldCrownFill-${tour.slug}" x1="2" y1="4" x2="22" y2="20" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#FFF3B0"/>
                <stop offset="35%" stop-color="#FFD700"/>
                <stop offset="70%" stop-color="#D4AF37"/>
                <stop offset="100%" stop-color="#8D6516"/>
              </linearGradient>
            </defs>
          </svg>
          <span class="tour-badge-text">${goldLbl}</span>
        </span>
      `;
    } else if (isSilver) {
      const silverLbl = _tourT('tourCards.silverBadgeLabel', 'SILVER PACKAGE · ISLE EXPLORER');
      badgeHtml = `
        <span class="tour-card-badge tour-badge-silver" aria-label="${escapeHtml(silverLbl)}">
          <svg class="tour-badge-icon silver-coin-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="12" cy="12" r="10" stroke="url(#silverCoinStroke-${tour.slug})" stroke-width="1.5" fill="url(#silverCoinFill-${tour.slug})"/>
            <circle cx="12" cy="12" r="7.2" stroke="#94A3B8" stroke-width="0.75" stroke-dasharray="1.5 1.5" fill="none"/>
            <path d="M12 5.5L13.7 9.2L17.5 9.8L14.7 12.5L15.4 16.3L12 14.5L8.6 16.3L9.3 12.5L6.5 9.8L10.3 9.2L12 5.5Z" fill="url(#silverStarFill-${tour.slug})"/>
            <defs>
              <linearGradient id="silverCoinStroke-${tour.slug}" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#FFFFFF"/>
                <stop offset="50%" stop-color="#CBD5E1"/>
                <stop offset="100%" stop-color="#94A3B8"/>
              </linearGradient>
              <linearGradient id="silverCoinFill-${tour.slug}" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#334155"/>
                <stop offset="100%" stop-color="#0F172A"/>
              </linearGradient>
              <linearGradient id="silverStarFill-${tour.slug}" x1="6" y1="5" x2="18" y2="17" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#FFFFFF"/>
                <stop offset="60%" stop-color="#E2E8F0"/>
                <stop offset="100%" stop-color="#94A3B8"/>
              </linearGradient>
            </defs>
          </svg>
          <span class="tour-badge-text">${silverLbl}</span>
        </span>
      `;
    } else if (isHeritage) {
      const heritageLbl = _tourT('tourCards.heritageBadgeLabel', 'HERITAGE & NATURE EXPERIENCE');
      badgeHtml = `
        <span class="tour-card-badge tour-badge-heritage" aria-label="${escapeHtml(heritageLbl)}">
          <svg class="tour-badge-icon heritage-badge-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 2a9 9 0 0 1 9 9c0 7-9 11-9 11S3 18 3 11a9 9 0 0 1 9-9z"></path>
            <path d="M12 2v20"></path>
          </svg>
          <span class="tour-badge-text">${heritageLbl}</span>
        </span>
      `;
    } else if (isHoneymoon) {
      const honeymoonLbl = _tourT('tourCards.honeymoonBadgeLabel', 'HONEYMOON SPECIAL');
      badgeHtml = `
        <span class="tour-card-badge tour-badge-honeymoon" aria-label="${escapeHtml(honeymoonLbl)}">
          <svg class="tour-badge-icon honeymoon-badge-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
          <span class="tour-badge-text">${honeymoonLbl}</span>
        </span>
      `;
    } else if (isAccessible) {
      const accLbl = _tourT('tourCards.accessibleBadgeLabel', 'ACCESSIBLE & ASSISTED');
      badgeHtml = `
        <span class="tour-card-badge tour-badge-accessible" aria-label="${escapeHtml(accLbl)}">
          <svg class="tour-badge-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="5" r="2"></circle>
            <path d="M9 12h6m-3-3v8m-3 4 3-4 3 4"></path>
          </svg>
          <span class="tour-badge-text">${accLbl}</span>
        </span>
      `;
    } else {
      const badgeName = (tour.badge || 'SIGNATURE').toUpperCase();
      const prefix = _tourT('tourCards.curatedPrefix', 'CURATED ·');
      badgeHtml = `
        <span class="tour-card-badge tour-badge-standard" aria-label="${escapeHtml(prefix)} ${escapeHtml(tour.badge || 'Signature')}">
          <svg class="tour-badge-icon standard-compass-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="#C6A36A" stroke="none"></polygon>
          </svg>
          <span class="tour-badge-text">${prefix} ${badgeName}</span>
        </span>
      `;
    }

    // 6. Subtitle
    const subtitleText = tour.subtitle || `${tour.duration} ${_tourT('tourCards.privateTourSuffix', 'Curated Private Tour')}`;

    // 8. Experience Highlights (properly separated with · )
    let highlightsList = [];
    if (tour.activityBadges && tour.activityBadges.length) {
      highlightsList = tour.activityBadges;
    } else if (tour.highlights && tour.highlights.length) {
      highlightsList = tour.highlights.slice(0, 4);
    }
    const visibleHighlights = highlightsList.slice(0, 4);
    let highlightsText = visibleHighlights.join(' · ');
    if (highlightsList.length > 4) {
      highlightsText += ` · +${highlightsList.length - 4} ${_tourT('tourCards.moreSuffix', 'More')}`;
    }

    // 10. Existing inclusions / package features (3 bullets)
    const featuresHtml = (tour.highlights || []).slice(0, 3).map(feat => `
      <div class="tour-card-feature-item" title="${escapeHtml(feat)}">
        <svg class="feature-bullet-icon" viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="4 10 8 14 16 6"></polyline>
        </svg>
        <span class="feature-bullet-text">${feat}</span>
      </div>
    `).join('');

    // Mandatory 11-step structure in exact specified order:
    // 1. Tour destination image
    // 2. Package category badge (top-left 14px)
    // 3. Tour duration badge (bottom-right 14px)
    // 4. Experience category labels
    // 5. Main tour package title
    // 6. Tour subtitle
    // 7. Destination itinerary with location icon
    // 8. Tour experience highlights
    // 9. Short tour description
    // 10. Existing inclusions or package features
    // 11. Existing call-to-action buttons
    card.innerHTML = `
      <div class="tour-card-media">
        <img src="${tour.heroImage}" alt="${tour.title} in Sri Lanka" loading="lazy" width="600" height="230" onerror="this.onerror=null;this.src='assets/images/destinations/sigiriya.jpg';">
        ${badgeHtml}
        <span class="tour-card-duration" aria-label="Duration: ${tour.duration}">
          <svg class="tour-duration-icon" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span>${tour.duration}</span>
        </span>
      </div>
      <div class="tour-card-body">
        <div class="tour-card-category">${tour.category}</div>
        <h3 class="tour-card-title">${tour.title}</h3>
        <div class="tour-card-subtitle">${subtitleText}</div>
        <div class="tour-card-route">
          <svg class="tour-route-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          <span class="tour-route-text">${tour.destinationsSummary}</span>
        </div>
        <div class="tour-card-experience-highlights">
          <span class="experience-highlights-text">${highlightsText}</span>
        </div>
        <p class="tour-card-desc">${tour.shortDescription}</p>
        <div class="tour-card-features">
          ${featuresHtml}
        </div>
        <div class="tour-card-footer">
          <a href="${tourLink}" class="btn btn-navy btn-sm btn-icon-arrow tour-explore-btn">
            <span>${buttonLabel}</span>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </a>
        </div>
      </div>
    `;

    container.appendChild(card);
  });
}

const DEFAULT_COMMUNITY_GIVING = {
  title: "A Journey That Gives Back",
  tagline: "Thoughtful community support woven into your Sri Lankan travel story",
  description: "Along the way, SL Mango Exotic Tours can help arrange a respectful community-support visit to a rural school or village, where travellers may donate useful educational supplies such as exercise books, pens, pencils, crayons and other school essentials. This optional charitable activity should be coordinated with the school or a trusted local contact to understand what is genuinely needed.",
  disclaimer: "We encourage guests to contribute items requested by the school, respect local customs and privacy, and seek permission before taking photographs of children or sharing images. Visits depend on school schedules, community consent and prior arrangements; donations are voluntary and are not guaranteed to be part of the standard tour price.",
  items: [
    "Exercise books and ruled notebooks",
    "Pens, pencils, erasers and sharpeners",
    "Colour pencils, crayons and basic art supplies",
    "Rulers, geometry sets and other requested classroom essentials"
  ]
};

/**
 * Checks whether a tour includes the Nanu Oya to Ella scenic train journey.
 * Evaluates slug, day destinations, day titles, activities, and inclusions.
 *
 * @param {Object} tour
 * @returns {boolean}
 */
function hasNanuOyaTrainJourney(tour) {
  if (!tour) return false;
  if (tour.slug === 'golden-pearl-of-sri-lanka' || tour.slug === 'ceylon-romance') return true;

  if (tour.days && Array.isArray(tour.days)) {
    for (const d of tour.days) {
      const dest = (d.destination || '').toLowerCase();
      const title = (d.title || '').toLowerCase();
      if ((dest.includes('nanu oya') || dest.includes('nanuoya')) && dest.includes('ella')) return true;
      if ((title.includes('nanu oya') || title.includes('nanuoya')) && title.includes('ella')) return true;
      if (d.activities && Array.isArray(d.activities)) {
        for (const act of d.activities) {
          const atitle = (act.title || '').toLowerCase();
          const adesc = (act.description || '').toLowerCase();
          if ((atitle.includes('nanu oya') || adesc.includes('nanu oya')) && (atitle.includes('ella') || adesc.includes('ella') || atitle.includes('train') || adesc.includes('train'))) {
            return true;
          }
        }
      }
    }
  }

  if (tour.inclusions && Array.isArray(tour.inclusions)) {
    for (const inc of tour.inclusions) {
      const linc = inc.toLowerCase();
      if (linc.includes('nanu oya') && linc.includes('ella')) return true;
    }
  }

  return false;
}

/**
 * Renders the dedicated, visually prominent "IMPORTANT TRAIN BOOKING NOTICE"
 * section for tours containing the Nanu Oya to Ella scenic train journey.
 *
 * Requirements:
 * - Dedicated visually prominent section titled "IMPORTANT TRAIN BOOKING NOTICE"
 * - Elegant golden or warm amber accent
 * - Small train icon and subtle calendar icon
 * - "35 DAYS IN ADVANCE" highlighted using a noticeable visual element
 * - Slightly more prominent than standard inclusions/exclusions
 * - Soft warm background, thin gold border, rounded corners, clean typography
 * - Preserves existing notice wording
 *
 * @param {Object} tour
 * @param {Object} [options]
 * @returns {string} HTML markup
 */
function renderTrainBookingNotice(tour, options = {}) {
  if (!hasNanuOyaTrainJourney(tour)) return '';

  const isDayNotice = Boolean(options.inDay);
  let trainDayNum = tour && tour.slug === 'ceylon-romance' ? 3 : 7;
  if (tour && Array.isArray(tour.days) && tour.slug !== 'ceylon-romance' && tour.slug !== 'golden-pearl-of-sri-lanka') {
    const matchedDay = tour.days.find(d =>
      (d.destination && /nanu\s*oya/i.test(d.destination) && /ella/i.test(d.destination)) ||
      (d.title && /nanu\s*oya/i.test(d.title) && /ella/i.test(d.title)) ||
      (d.activities && d.activities.some(a => /nanu\s*oya/i.test(a.title) || /nanu\s*oya.*ella/i.test(a.description)))
    );
    if (matchedDay && matchedDay.day) trainDayNum = matchedDay.day;
  }

  return `
    <section class="train-booking-notice-wrapper ${isDayNotice ? 'in-day-card' : 'in-inclusions-section'}" aria-label="${escapeHtml(_tourT('tourDetail.importantTrainTitle', 'IMPORTANT TRAIN BOOKING NOTICE'))}">
      <div class="train-booking-notice-card">
        <!-- Notice Header -->
        <div class="train-notice-header">
          <div class="train-notice-title-group">
            <div class="train-notice-icon-box" aria-hidden="true">
              <!-- Small Train Icon -->
              <svg class="train-svg-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="4" y="3" width="16" height="16" rx="2"></rect>
                <path d="M4 11h16"></path>
                <path d="M12 3v8"></path>
                <path d="m8 19-2 3"></path>
                <path d="m16 19 2 3"></path>
                <circle cx="8" cy="15" r="1.2" fill="currentColor"></circle>
                <circle cx="16" cy="15" r="1.2" fill="currentColor"></circle>
              </svg>
            </div>
            <div class="train-notice-title-text">
              <span class="train-notice-eyebrow">${_tourT('tourDetail.importantTrainEyebrow', 'Sri Lanka Railways · Essential Travel Requirement')}</span>
              <h3 class="train-notice-title">${_tourT('tourDetail.importantTrainTitle', 'IMPORTANT TRAIN BOOKING NOTICE')}</h3>
            </div>
          </div>

          <!-- Prominent Visual Element: 35 DAYS IN ADVANCE Badge -->
          <div class="train-notice-badge-wrapper">
            <div class="train-advance-badge" role="note" aria-label="${escapeHtml(_tourT('tourDetail.advance35DaysBadge', '35 DAYS IN ADVANCE'))}">
              <!-- Subtle Calendar Icon -->
              <svg class="train-calendar-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <span class="train-badge-prefix">${_tourT('tourDetail.reservationRequiredPrefix', 'RESERVATION REQUIRED:')}</span>
              <span class="train-badge-highlight">${_tourT('tourDetail.advance35DaysBadge', '35 DAYS IN ADVANCE')}</span>
            </div>
          </div>
        </div>

        <!-- Notice Content -->
        <div class="train-notice-body">
          <div class="train-notice-lead-banner">
            <svg class="train-notice-lead-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            <p class="train-notice-lead-text">
              ${_tourT('tourDetail.trainLeadTemplate', 'Nanu Oya to Ella Scenic Mountain Train Journey (Day {day}): Planning note: Train tickets and preferred seating should be arranged in advance, subject to Sri Lanka Railways ticket reservation availability.', { day: trainDayNum })}
            </p>
          </div>

          <div class="train-notice-grid">
            <div class="train-notice-col">
              <div class="train-bullet-head">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                  <circle cx="12" cy="15" r="2"></circle>
                </svg>
                <h4>${_tourT('tourDetail.trainWindowTitle', 'Strict 35-Day Booking Window')}</h4>
              </div>
              <p>
                ${_tourT('tourDetail.trainWindowBodyBefore', 'The Government Department of Sri Lanka Railways officially opens seat reservations strictly')} <mark class="train-pill-tag">${_tourT('tourDetail.advance35DaysBadge', '35 DAYS IN ADVANCE')}</mark>${_tourT('tourDetail.trainWindowBodyAfter', '. Because reserved seats on the iconic blue train sell out almost immediately upon system release, all train ticket arrangements and advance payments must be finalized ahead of this 35-day window to secure confirmation.')}
              </p>
            </div>

            <div class="train-notice-col">
              <div class="train-bullet-head">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                </svg>
                <h4>${_tourT('tourDetail.trainLuggageTitle', 'Luggage Transfer & Platform Meet')}</h4>
              </div>
              <p>
                ${_tourT('tourDetail.trainLuggageBody', 'Travellers enjoy the panoramic mountain journey unencumbered with only a light daypack. Your dedicated chauffeur securely transfers all main luggage by private vehicle directly from Nuwara Eliya to Ella, greeting you directly at Ella Railway Station upon your arrival.')}
              </p>
            </div>

            <div class="train-notice-col train-notice-col-wide">
              <div class="train-bullet-head">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  <polyline points="9 12 11 14 15 10"></polyline>
                </svg>
                <h4>${_tourT('tourDetail.trainContingencyTitle', 'Railway Contingency & Route Continuity')}</h4>
              </div>
              <p>
                ${_tourT('tourDetail.trainContingencyBody', 'In the rare event of government railway schedule changes, track maintenance, or sudden ticket unavailability by Sri Lanka Railways, executive private road transport along scenic mountain passes is seamlessly provided without disruption to your tour schedule.')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;
}

/**
 * Hydrates the long-form Tour Details Page (tour-details.html)
 */
function initTourDetailPage() {
  if (typeof TOURS_DATA === 'undefined') return;

  const urlParams = new URLSearchParams(window.location.search);
  let slug = urlParams.get('tour') || window.__PRESELECTED_TOUR__ || '';
  if (!slug) {
    const pathMatch = window.location.pathname.match(/\/tours\/([a-z0-9-]+)\/?$/i);
    if (pathMatch) slug = pathMatch[1];
  }
  if (!slug) slug = 'golden-pearl-of-sri-lanka';

  // Find matching tour (defaults to Golden Pearl)
  let tour = TOURS_DATA.find(t => t.slug === slug);
  if (!tour) {
    tour = TOURS_DATA[0];
  }

  const isGoldenPearl = tour.slug === 'golden-pearl-of-sri-lanka' || tour.isGoldPackage;
  const isSilverExplorer = tour.slug === 'silver-isle-explorer' || tour.isSilverPackage;
  const isHeritageEscape = tour.slug === 'the-serendib-heritage-highland-escape' || tour.isHeritagePackage;
  const isHoneymoon = tour.slug === 'ceylon-romance' || Boolean(tour.isHoneymoonPackage);
  const isAccessible = tour.slug === 'accessible-assisted-sri-lanka' || Boolean(tour.isAccessiblePackage);
  const hasNanuOyaTrain = hasNanuOyaTrainJourney(tour);

  // Toggle theme classes on hero and detail container cleanly
  const detailMountEl = document.getElementById('tour-detail-mount');
  const heroSectionEl = document.querySelector('.hero-tour-detail');
  if (detailMountEl) {
    detailMountEl.classList.toggle('tour-detail-honeymoon', isHoneymoon);
    detailMountEl.classList.toggle('tour-detail-accessible', isAccessible);
  }
  if (heroSectionEl) {
    heroSectionEl.classList.toggle('hero-tour-honeymoon', isHoneymoon);
    heroSectionEl.classList.toggle('hero-tour-accessible', isAccessible);
  }

  // Update localized page title & meta tags
  document.title = tour.seoTitle || `${tour.title} — ${tour.subtitle || tour.duration} | SL Mango Exotic Tours`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.setAttribute('content', tour.seoDescription || `${tour.title}: ${tour.shortDescription}`);
  }

  // Update Open Graph Metadata
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', tour.seoTitle || `${tour.title} — ${tour.subtitle || tour.duration}`);
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', tour.seoDescription || tour.shortDescription);
  const ogImage = document.querySelector('meta[property="og:image"]');
  if (ogImage) ogImage.setAttribute('content', tour.heroImage);

  // Inject or Update Schema.org TouristTrip JSON-LD
  let schemaScript = document.getElementById('tour-schema-jsonld');
  if (!schemaScript) {
    schemaScript = document.createElement('script');
    schemaScript.id = 'tour-schema-jsonld';
    schemaScript.type = 'application/ld+json';
    document.head.appendChild(schemaScript);
  }
  const tripSchema = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    "name": tour.title,
    "description": tour.shortDescription,
    "touristType": tour.suitableFor,
    "itinerary": {
      "@type": "ItemList",
      "numberOfItems": tour.days.length,
      "itemListElement": tour.days.map((d, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "item": {
          "@type": "TouristAttraction",
          "name": `Day ${d.day}: ${d.title}`,
          "description": d.introduction
        }
      }))
    },
    "offers": {
      "@type": "Offer",
      "priceCurrency": "EUR",
      "availability": "https://schema.org/InStock",
      "url": window.location.href
    },
    "provider": {
      "@type": "TravelAgency",
      "name": "SL Mango Exotic Tours",
      "url": "https://slmangoexotictours.com/"
    }
  };
  schemaScript.textContent = JSON.stringify(tripSchema, null, 2);

  // Inject or Update FAQPage JSON-LD when FAQs exist
  const existingFaqSchema = document.getElementById('tour-faq-jsonld');
  if (Array.isArray(tour.faqs) && tour.faqs.length) {
    const faqScript = existingFaqSchema || document.createElement('script');
    faqScript.id = 'tour-faq-jsonld';
    faqScript.type = 'application/ld+json';
    faqScript.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": tour.faqs.map(item => ({
        "@type": "Question",
        "name": item.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": item.answer
        }
      }))
    }, null, 2);
    if (!existingFaqSchema) document.head.appendChild(faqScript);
  } else if (existingFaqSchema) {
    existingFaqSchema.remove();
  }

  // 1. Hydrate Cinematic Hero
  const heroTitle = document.getElementById('detail-hero-title');
  const heroBadge = document.getElementById('detail-hero-badge');
  const heroDuration = document.getElementById('detail-hero-duration');
  const heroLead = document.getElementById('detail-hero-lead');
  const heroBg = document.getElementById('detail-hero-bg');
  const heroCta = document.getElementById('detail-hero-cta');

  if (heroTitle) {
    heroTitle.setAttribute('aria-label', tour.title);
    heroTitle.innerHTML = `<span class="mask-line" aria-hidden="true"><span class="mask-line-inner">${tour.title}</span></span>`;
  }
  if (heroBadge) {
    if (isSilverExplorer) {
      heroBadge.className = 'badge badge-silver tour-card-badge-silver';
      heroBadge.innerHTML = `
        <img src="assets/images/silver-coin-emblem.svg" alt="${escapeHtml(tour.title)}" class="silver-coin-badge-icon">
        <span>${_tourT('tourDetail.silverCollectionLabel', 'Silver Collection')} &bull; ${tour.subtitle || ''}</span>
      `;
    } else if (isGoldenPearl || tour.isGoldPackage) {
      heroBadge.className = 'badge badge-gold tour-card-badge-gold';
      heroBadge.innerHTML = `
        <svg class="gold-badge-crown-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M4 16L2 7L7.5 10.5L12 5L16.5 10.5L22 7L20 16H4Z" fill="url(#heroGoldCrownGrad)" stroke="#8D6516" stroke-width="0.75" stroke-linejoin="round"/>
          <circle cx="2" cy="7" r="1.3" fill="#FFF9A6" stroke="#8D6516" stroke-width="0.5"/>
          <circle cx="7.5" cy="10.5" r="1.1" fill="#FFF9A6" stroke="#8D6516" stroke-width="0.5"/>
          <circle cx="12" cy="5" r="1.6" fill="#FFFFFF" stroke="#8D6516" stroke-width="0.5"/>
          <circle cx="16.5" cy="10.5" r="1.1" fill="#FFF9A6" stroke="#8D6516" stroke-width="0.5"/>
          <circle cx="22" cy="7" r="1.3" fill="#FFF9A6" stroke="#8D6516" stroke-width="0.5"/>
          <path d="M4 18H20C20.55 18 21 18.45 21 19C21 19.55 20.55 20 20 20H4C3.45 20 3 19.55 3 19C3 18.45 3.45 18 4 18Z" fill="url(#heroGoldCrownGrad)" stroke="#8D6516" stroke-width="0.5"/>
          <defs>
            <linearGradient id="heroGoldCrownGrad" x1="2" y1="5" x2="22" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FFF3B0"/>
              <stop offset="25%" stop-color="#FFD700"/>
              <stop offset="60%" stop-color="#D4AF37"/>
              <stop offset="100%" stop-color="#8D6516"/>
            </linearGradient>
          </defs>
        </svg>
        <span>${_tourT('tourDetail.goldCollectionBadge', 'Gold Package • Grand Discovery')}</span>
      `;
    } else if (isHeritageEscape) {
      heroBadge.className = 'badge tour-card-badge-heritage';
      heroBadge.innerHTML = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#D6AD68" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle; margin-right: 6px;">
          <path d="M12 2a9 9 0 0 1 9 9c0 7-9 11-9 11S3 18 3 11a9 9 0 0 1 9-9z"></path>
          <path d="M12 2v20"></path>
        </svg>
        <span style="color: #FFFFFF; font-weight: 600; letter-spacing: 0.04em;">${_tourT('tourDetail.heritageExperienceLabel', 'Heritage & Nature Experience')}</span>
      `;
    } else if (isHoneymoon) {
      heroBadge.className = 'badge tour-card-badge-honeymoon';
      heroBadge.innerHTML = `
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle; margin-right: 6px;">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
        </svg>
        <span>${_tourT('tourDetail.honeymoonSpecialLabel', 'Honeymoon Special')} &bull; ${tour.packageLevel || ''}</span>
      `;
    } else if (isAccessible) {
      heroBadge.className = 'badge tour-badge-accessible';
      heroBadge.innerHTML = `
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle; margin-right: 6px;">
          <circle cx="12" cy="5" r="2"></circle>
          <path d="M9 12h6m-3-3v8m-3 4 3-4 3 4"></path>
        </svg>
        <span>${tour.badge || _tourT('tourCards.accessibleBadgeLabel', 'Assisted Travel')} &bull; ${tour.packageLevel || ''}</span>
      `;
    } else {
      heroBadge.textContent = tour.category;
    }
  }
  if (heroDuration) heroDuration.textContent = tour.duration;
  if (heroLead) heroLead.textContent = tour.shortDescription;
  if (heroBg) {
    heroBg.src = tour.heroImage;
    heroBg.alt = tour.title;
  }

  // Add/update subtitle & activity badges inside hero content cleanly
  const heroContent = document.querySelector('.hero-tour-detail .hero-content');
  if (heroContent) {
    let subtitleBlock = document.getElementById('detail-hero-subtitle-block');
    if (!subtitleBlock) {
      subtitleBlock = document.createElement('div');
      subtitleBlock.id = 'detail-hero-subtitle-block';
      if (heroTitle && heroTitle.nextSibling) {
        heroContent.insertBefore(subtitleBlock, heroTitle.nextSibling);
      }
    }
    
    let badgesMarkup = '';
    if (tour.activityBadges && tour.activityBadges.length) {
      badgesMarkup = `
        <div class="hero-badges-strip">
          ${tour.activityBadges.map(b => `<span class="hero-activity-pill">${b}</span>`).join('')}
        </div>
      `;
    }

    let coinMedallionMarkup = '';
    if (isSilverExplorer) {
      coinMedallionMarkup = `
        <div class="silver-hero-coin-container" style="margin-bottom: 1rem;">
          <img src="assets/images/silver-coin-emblem.svg" alt="${escapeHtml(tour.title)}" class="silver-hero-coin-img">
          <div class="silver-hero-coin-text">
            <span class="silver-hero-coin-collection">${_tourT('tourDetail.silverCollectionLabel', 'Silver Collection')}</span>
            <span class="silver-hero-coin-title">${_tourT('tourDetail.silverHeroTitle', 'Silver Isle Explorer • 10-Day Discovery Journey')}</span>
          </div>
        </div>
      `;
    }

    const subtitleColor = isSilverExplorer ? '#E2E8F0' : (isHoneymoon ? '#F5DEC2' : 'var(--color-ceylon-gold)');
    const quoteHtml = tour.heroQuote
      ? `<p class="hero-romantic-quote">"${tour.heroQuote}"</p>`
      : '';

    subtitleBlock.innerHTML = `
      ${coinMedallionMarkup}
      ${tour.subtitle ? `<div style="font-family: var(--font-heading); font-size: clamp(1.1rem, 2vw, 1.45rem); font-weight: 500; color: ${subtitleColor}; margin-top: -0.25rem; margin-bottom: 0.65rem; letter-spacing: 0.03em;">${tour.subtitle}</div>` : ''}
      ${quoteHtml}
      ${badgesMarkup}
    `;
  }

  // Configure Hero buttons
  const heroActions = document.querySelector('.hero-tour-detail .hero-actions');
  if (heroActions) {
    heroActions.innerHTML = `
      <a href="#itinerary" class="btn btn-outline-white btn-lg" id="detail-hero-itinerary-btn">
        <span>${_tourT('tourDetail.exploreItinerary', 'Explore the Itinerary')}</span>
      </a>
      <a href="#enquiry-section" class="btn btn-primary btn-lg btn-icon-arrow" id="detail-hero-cta">
        <span>${_tourT('tourDetail.requestYourTour', 'Request Your Tour')}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
      </a>
    `;
  }

  // 2. Hydrate Meta Strip
  const metaStripMount = document.getElementById('detail-meta-strip');
  if (metaStripMount) {
    metaStripMount.innerHTML = `
      <div class="tour-meta-block">
        <span class="tour-meta-label">${_tourT('tourDetail.durationLabel', 'Duration')}</span>
        <span class="tour-meta-value">${tour.duration}</span>
      </div>
      ${tour.packageLevel ? `
      <div class="tour-meta-block">
        <span class="tour-meta-label">${_tourT('tourDetail.packageCategoryLevelLabel', 'Package Category & Level')}</span>
        <span class="tour-meta-value">${tour.badge || _tourT('tourDetail.curatedLabel', 'Curated')} &bull; ${tour.packageLevel}</span>
      </div>` : ''}
      <div class="tour-meta-block">
        <span class="tour-meta-label">${_tourT('tourDetail.travelStyleLabel', 'Travel Style')}</span>
        <span class="tour-meta-value">${tour.pace}</span>
      </div>
      <div class="tour-meta-block">
        <span class="tour-meta-label">${_tourT('tourDetail.suitableForLabel', 'Suitable For')}</span>
        <span class="tour-meta-value">${tour.suitableFor}</span>
      </div>
      <div class="tour-meta-block">
        <span class="tour-meta-label">${_tourT('tourDetail.destinationsLabel', 'Destinations')}</span>
        <span class="tour-meta-value">${tour.destinationsSummary}</span>
      </div>
    `;
  }

  // 3. Hydrate Overview & Special Features
  const overviewMount = document.getElementById('detail-overview-mount');
  if (overviewMount) {
    const highlightsList = tour.highlights.map(h => `
      <li>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>${h}</span>
      </li>
    `).join('');

    let specialFeaturesHtml = '';
    if (tour.specialFeatures && tour.specialFeatures.length) {
      const featureIcons = {
        'Culture & Heritage': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v4M12 14v4M16 14v4"/></svg>',
        'Wildlife & Nature': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a9 9 0 0 1 9 9c0 7-9 11-9 11S3 18 3 11a9 9 0 0 1 9-9z"/><circle cx="12" cy="10" r="3"/></svg>',
        'Authentic Local Experiences': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/></svg>',
        'Scenic Hill Country': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>',
        'Coastal Adventures': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12h20M2 16h20M2 20h20M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>',
        'Community Giving': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
        'Dedicated Personal Companion': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        'Verified Venues & Hotels': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
        'Private Flexible Pacing': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
        'Transparent Access Guidance': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
        'Hill Country Romance': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>',
        'Scenic Highland Train': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><circle cx="8" cy="15" r="1.2" fill="currentColor"/><circle cx="16" cy="15" r="1.2" fill="currentColor"/></svg>',
        'Southern Beach Bliss': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12h20M2 16h20M2 20h20M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>',
        'Comfortable Mid-Range Stays': '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 20v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8"/><path d="M5 10V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4"/><path d="M3 16h18"/></svg>'
      };

      const featureEyebrow = isHoneymoon ? _tourT('tourDetail.romanticPillarsTag', 'Romantic Journey Pillars') : (isGoldenPearl ? _tourT('tourDetail.grandPillarsTag', 'Grand Discovery Pillars') : _tourT('tourDetail.packagePillarsTag', 'Package Pillars'));
      const featureTitle = isHoneymoon
        ? _tourT('tourDetail.whyLoveCeylonRomance', 'Why Couples Love Ceylon Romance')
        : (isGoldenPearl ? _tourT('tourDetail.whyGoldSpecial', 'What Makes This Gold Package Special?') : _tourT('tourDetail.whyPackageSpecial', 'What Makes This Package Special?'));

      specialFeaturesHtml = `
        <div class="special-features-section" style="margin-top: 2.5rem;">
          <div class="section-header text-left" style="margin-bottom: 1rem;">
            <span class="section-tag">${featureEyebrow}</span>
            <h3 class="h3" style="color: var(--color-ocean-navy);">${featureTitle}</h3>
            <span class="accent-line"></span>
          </div>
          <div class="special-features-grid">
            ${tour.specialFeatures.map(f => `
              <div class="special-feature-card">
                <div class="special-feature-icon">
                  ${featureIcons[f.title] || '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>'}
                </div>
                <h4 class="special-feature-title">${f.title}</h4>
                <p class="special-feature-desc">${f.desc}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // Dedicated Honeymoon Special Experiences Showcase Section
    let honeymoonExperiencesHtml = '';
    if (tour.honeymoonExperiences && Array.isArray(tour.honeymoonExperiences.items)) {
      const hx = tour.honeymoonExperiences;
      const romanceIcons = {
        bed: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/></svg>',
        cake: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 4h.01"/><path d="M17 4h.01"/></svg>',
        candle: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c1.5 2 2.5 3.5 1.5 5a2 2 0 0 1-3 0C9.5 6.5 10.5 5 12 3z"/><rect x="9" y="10" width="6" height="11" rx="1"/><path d="M7 21h10"/></svg>',
        camera: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
        beach: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="4"/><path d="M2 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>',
        spa: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c4-4 6-8 6-12a6 6 0 0 0-12 0c0 4 2 8 6 12z"/><path d="M12 12c-2-2-5-3-8-2 0 3 1.5 6 4 8"/><path d="M12 12c2-2 5-3 8-2 0 3-1.5 6-4 8"/></svg>'
      };

      honeymoonExperiencesHtml = `
        <section class="honeymoon-experiences-section" id="honeymoon-experiences" aria-label="Honeymoon Special Experiences">
          <div class="honeymoon-exp-header">
            <span class="honeymoon-exp-eyebrow">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
              <span>${_tourT('tourDetail.romanticTouchesTag', 'Romantic Touches & Surprises')}</span>
            </span>
            <h3 class="honeymoon-exp-title">${hx.title || _tourT('tourDetail.honeymoonExpDefaultTitle', 'Honeymoon Special Experiences')}</h3>
            <p class="honeymoon-exp-subtitle">${hx.subtitle || ''}</p>
          </div>
          <div class="honeymoon-exp-grid">
            ${hx.items.map(item => `
              <div class="honeymoon-exp-card">
                <div class="honeymoon-exp-icon" aria-hidden="true">
                  ${romanceIcons[item.icon] || romanceIcons.bed}
                </div>
                <div class="honeymoon-exp-content">
                  <h4 class="honeymoon-exp-card-title">${item.title}</h4>
                  <p class="honeymoon-exp-card-desc">${item.desc}</p>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      `;
    }

    // Dedicated Personal Travel Companion Section (Accessible & Assisted Sri Lanka)
    let personalCompanionHtml = '';
    if (tour.personalCompanion && tour.personalCompanion.title) {
      const pc = tour.personalCompanion;
      personalCompanionHtml = `
        <section class="companion-showcase-section" id="personal-companion-section" aria-label="${escapeHtml(pc.title)}">
          <div class="companion-showcase-grid">
            <div>
              <span class="companion-eyebrow">${pc.eyebrow || _tourT('tourDetail.companionEyebrow', 'Dedicated Personal Travel Assistance')}</span>
              <h3 class="companion-heading">${pc.title}</h3>
              <div class="companion-intro">
                ${(pc.paragraphs || []).map(p => `<p>${p}</p>`).join('')}
              </div>
              ${(pc.points && pc.points.length) ? `
                <ul class="companion-points-list">
                  ${pc.points.map(pt => `
                    <li>
                      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                      <span>${pt}</span>
                    </li>
                  `).join('')}
                </ul>
              ` : ''}
            </div>
            <div>
              ${pc.image ? `
                <figure class="companion-media-figure">
                  <div class="companion-media-frame">
                    <img src="${pc.image}" alt="${escapeHtml(pc.imageAlt || pc.title)}" loading="lazy" width="600" height="450">
                  </div>
                  ${pc.imageCaption ? `<figcaption class="companion-media-caption">${pc.imageCaption}</figcaption>` : ''}
                </figure>
              ` : ''}
            </div>
          </div>
          ${pc.disclaimerText ? `
            <div class="companion-disclaimer-box" role="note">
              <h4 class="companion-disclaimer-title">${pc.disclaimerTitle || _tourT('tourDetail.companionDisclaimerTitle', 'Important Service Clarification')}</h4>
              <p>${pc.disclaimerText}</p>
            </div>
          ` : ''}
        </section>
      `;
    }

    // Honest Accessibility & Travel Considerations Section
    let accessibilityNotesHtml = '';
    if (tour.accessibilityNotes && Array.isArray(tour.accessibilityNotes.items)) {
      const an = tour.accessibilityNotes;
      accessibilityNotesHtml = `
        <section class="accessibility-notes-section" id="accessibility-considerations" aria-label="${escapeHtml(an.title)}">
          <div class="accessibility-section-header">
            <span class="companion-eyebrow">${an.eyebrow || _tourT('tourDetail.accessibilityEyebrow', 'Honest Access Planning')}</span>
            <h3 class="companion-heading">${an.title}</h3>
            ${an.intro ? `<p class="accessibility-section-intro">${an.intro}</p>` : ''}
          </div>
          <div class="accessibility-considerations-grid">
            ${an.items.map(item => `
              <div class="accessibility-consideration-item">
                <h4 class="accessibility-consideration-label">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                  <span>${item.title}</span>
                </h4>
                <p>${item.text}</p>
              </div>
            `).join('')}
          </div>
          ${an.consultationNote ? `
            <div class="accessibility-consultation-banner">
              ${an.consultationNote}
            </div>
          ` : ''}
        </section>
      `;
    }

    // Guide Selection Section
    let guideSectionHtml = '';
    if (tour.guideOptions && tour.guideOptions.optionA && tour.guideOptions.optionB) {
      const go = tour.guideOptions;
      guideSectionHtml = `
        <div class="guide-selection-section" id="guide-selection">
          <div class="section-header text-left" style="margin-bottom: 0.75rem;">
            <span class="section-tag" style="background: rgba(140, 153, 168, 0.18); color: #4A5568;">${_tourT('tourDetail.dedicatedGuidanceTag', 'Dedicated Expert Guidance')}</span>
            <h3 class="h3" style="color: var(--color-ocean-navy);">${go.title}</h3>
            <span class="accent-line" style="background: #8C99A8;"></span>
          </div>
          <p style="font-size: 0.95rem; color: var(--color-text-main); margin-bottom: 1rem; line-height: 1.6;">
            ${_tourT('tourDetail.guideIntroText', 'To ensure your Sri Lankan journey matches your personal travel preferences, SL Mango Exotic Tours offers two distinct guide services. Please indicate your preferred option in your booking enquiry:')}
          </p>
          <div class="guide-options-grid">
            <div class="guide-option-card">
              <div class="guide-option-header">
                <div class="guide-option-icon">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a9 9 0 0 1 9 9c0 7-9 11-9 11S3 18 3 11a9 9 0 0 1 9-9z"/><circle cx="12" cy="10" r="3"/></svg>
                </div>
                <div>
                  <span class="guide-option-badge">${go.optionA.badge}</span>
                  <h4 class="guide-option-title">${go.optionA.name}</h4>
                </div>
              </div>
              <ul class="guide-option-list">
                ${go.optionA.features.map(f => `<li>${f}</li>`).join('')}
              </ul>
            </div>

            <div class="guide-option-card">
              <div class="guide-option-header">
                <div class="guide-option-icon">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
                </div>
                <div>
                  <span class="guide-option-badge">${go.optionB.badge}</span>
                  <h4 class="guide-option-title">${go.optionB.name}</h4>
                </div>
              </div>
              <ul class="guide-option-list">
                ${go.optionB.features.map(f => `<li>${f}</li>`).join('')}
              </ul>
            </div>
          </div>
          <div class="guide-option-notice">
            <strong>${_tourT('tourDetail.importantNoticeLabel', 'Important Notice:')}</strong> ${go.notice}
          </div>
        </div>
      `;
    }

    // Accommodation Section
    let accommodationSectionHtml = '';
    if (tour.accommodationInfo) {
      const acc = tour.accommodationInfo;
      const tiersList = Array.isArray(acc.tiers) ? acc.tiers : [];
      const staysList = Array.isArray(acc.stays) ? acc.stays : [];
      const title = acc.title || _tourT('tourDetail.accomDefaultTitle', 'Curated Accommodation — Minimum 3-Star Standard');
      const desc = acc.description || (Array.isArray(acc) ? acc.join(' • ') : '');

      const staysHtml = staysList.length ? `
        <div class="accommodation-stays-wrap">
          <div class="accommodation-stays-label">${acc.staysLabel || _tourT('tourDetail.plannedDistributionLabel', 'Planned 6-Night Distribution')}</div>
          <div class="accommodation-stays-grid">
            ${staysList.map(s => `
              <div class="accommodation-stay-card">
                <div class="accommodation-stay-top">
                  <span class="accommodation-stay-city">${s.location}</span>
                  <span class="accommodation-stay-nights">${s.nights}</span>
                </div>
                <p class="accommodation-stay-exp">${s.experience}</p>
              </div>
            `).join('')}
          </div>
        </div>
      ` : '';

      const tiersHtml = tiersList.length ? `
        <div class="accommodation-tier-grid">
          ${tiersList.map((t, idx) => `
            <div class="accommodation-tier-card ${idx === 0 ? 'included' : ''}">
              <span class="accommodation-tier-tag ${idx === 0 ? 'included-tag' : 'upgrade-tag'}">${t.tag || (idx === 0 ? _tourT('tourDetail.includedInPackageTag', 'Included in Package') : _tourT('tourDetail.optionalUpgradeTag', 'Optional Upgrade'))}</span>
              <h4 class="accommodation-tier-title">${t.name}</h4>
              <p class="accommodation-tier-desc">${t.desc}</p>
            </div>
          `).join('')}
        </div>
      ` : (Array.isArray(acc) ? `
        <ul style="list-style: disc; padding-left: 1.25rem; margin-bottom: 1.25rem; color: var(--color-text-main); font-size: 0.95rem; line-height: 1.6;">
          ${acc.map(item => `<li>${item}</li>`).join('')}
        </ul>
      ` : '');

      accommodationSectionHtml = `
        <div class="accommodation-section-box" id="accommodation-section">
          <div class="section-header text-left" style="margin-bottom: 0.75rem;">
            <span class="section-tag" style="background: rgba(140, 153, 168, 0.18); color: #4A5568;">${_tourT('tourDetail.curatedHospitalityTag', 'Curated Hospitality')}</span>
            <h3 class="h3" style="color: var(--color-ocean-navy);">${title}</h3>
            <span class="accent-line" style="background: #8C99A8;"></span>
          </div>
          <p style="font-size: 0.95rem; color: var(--color-text-main); margin-bottom: 1.25rem; line-height: 1.6;">
            ${desc}
          </p>
          ${staysHtml}
          ${tiersHtml}
          <div class="pricing-guidance-box">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            <div class="pricing-guidance-content">
              <strong>${_tourT('tourDetail.transparentPolicyPrefix', 'Transparent Booking Policy:')}</strong> ${_tourT('tourDetail.transparentPolicyBody', 'Hotel names, exact room categories, and any upgrade adjustments will be confirmed in your final written quotation. Custom accommodation upgrades may involve additional charges.')}
            </div>
          </div>
        </div>
      `;
    }

    // Transportation & Mobility Equipment Suitability Box
    let transportSectionHtml = '';
    if (tour.transportInfo && Array.isArray(tour.transportInfo.items)) {
      const ti = tour.transportInfo;
      transportSectionHtml = `
        <div class="transport-suitability-box" id="transport-suitability-section">
          <div class="section-header text-left" style="margin-bottom: 0.75rem;">
            <span class="section-tag" style="background: rgba(23, 59, 53, 0.1); color: var(--color-primary);">${_tourT('tourDetail.transportTag', 'Private Vehicle & Equipment Fit')}</span>
            <h3 class="h3" style="color: var(--color-ocean-navy);">${ti.title || _tourT('tourDetail.transportDefaultTitle', 'Transportation & Mobility Equipment Planning')}</h3>
            <span class="accent-line"></span>
          </div>
          <ul class="tour-highlights-list" style="margin-top: 0.75rem;">
            ${ti.items.map(item => `
              <li>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span>${item}</span>
              </li>
            `).join('')}
          </ul>
        </div>
      `;
    }

    const overviewParagraphs = (tour.overview || '')
      .split('\n\n')
      .filter(p => p.trim().length > 0)
      .map(p => `<p>${p.trim()}</p>`)
      .join('');

    overviewMount.innerHTML = `
      <div class="tour-narrative-overview">
        <span class="section-tag">${_tourT('tourDetail.tourOverviewTag', 'Tour Overview')}</span>
        <h2 class="h2" style="margin-bottom: 1.25rem;">${_tourT('tourDetail.aboutJourneyTitle', 'About This Handcrafted Journey')}</h2>
        ${!isHoneymoon ? `<p class="lead">${tour.shortDescription}</p>` : ''}
        ${overviewParagraphs}
        <p><strong>${_tourT('tourDetail.routeCircuitLabel', 'Route Circuit:')}</strong> ${tour.routeOverview}</p>

        <div class="tour-highlights-box">
          <h4>${_tourT('tourDetail.signatureHighlightsTitle', 'Signature Highlights Included in This Route')}</h4>
          <ul class="tour-highlights-list">
            ${highlightsList}
          </ul>
        </div>

        ${personalCompanionHtml}
        ${honeymoonExperiencesHtml}
        ${specialFeaturesHtml}
        ${accessibilityNotesHtml}
        ${guideSectionHtml}
        ${accommodationSectionHtml}
        ${transportSectionHtml}
      </div>
    `;
  }

  // 4. Hydrate Day-by-Day Itinerary (Interactive Expand/Collapse with Photos)
  const itineraryMount = document.getElementById('detail-itinerary-mount');
  if (itineraryMount) {
    itineraryMount.innerHTML = '';

    // Helper function to determine if photo caption adds valuable distinct context not already in paragraph
    function shouldDisplayPhotoCaption(caption, description) {
      if (!caption || !caption.trim()) return false;
      if (!description || !description.trim()) return true;
      const cleanCap = caption.trim().toLowerCase().replace(/[^\w\s]/g, '');
      const cleanDesc = description.trim().toLowerCase().replace(/[^\w\s]/g, '');
      return cleanDesc !== cleanCap && !cleanDesc.includes(cleanCap);
    }

    // Render Itinerary Header Controls (Expand All / Collapse All)
    let controlsBar = document.getElementById('itinerary-controls-bar');
    if (!controlsBar) {
      controlsBar = document.createElement('div');
      controlsBar.id = 'itinerary-controls-bar';
      controlsBar.className = 'itinerary-header-bar';
      itineraryMount.parentElement.insertBefore(controlsBar, itineraryMount);
    }
    controlsBar.innerHTML = `
      <div class="itinerary-header-info">
        <span class="itinerary-header-tag">${_tourT('tourDetail.interactiveItineraryTag', 'Interactive Itinerary')}</span>
        <div class="itinerary-header-sub">${_tourT('tourDetail.exploreAllDaysTemplate', 'Explore all {days} days with verified destination photography & timings.', { days: tour.days.length })}</div>
      </div>
      <div class="itinerary-controls">
        <button type="button" class="btn-itinerary-expand active" id="btn-expand-all" aria-label="${escapeHtml(_tourT('tourDetail.expandAllDays', 'Expand All Days'))}">
          <svg class="itinerary-ctrl-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#C6A36A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="7 13 12 18 17 13"></polyline>
            <polyline points="7 6 12 11 17 6"></polyline>
          </svg>
          <span>${_tourT('tourDetail.expandAllDays', 'Expand All Days')}</span>
        </button>
        <button type="button" class="btn-itinerary-collapse" id="btn-collapse-all" aria-label="${escapeHtml(_tourT('tourDetail.collapseAllDays', 'Collapse All Days'))}">
          <svg class="itinerary-ctrl-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#173B35" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="17 11 12 6 7 11"></polyline>
            <polyline points="17 18 12 13 7 18"></polyline>
          </svg>
          <span>${_tourT('tourDetail.collapseAllDays', 'Collapse All Days')}</span>
        </button>
      </div>
    `;

    tour.days.forEach(day => {
      const dayEl = document.createElement('div');
      dayEl.className = 'itinerary-day-card';
      dayEl.id = `day-${day.day}`;

      const formattedDayNum = String(day.day).padStart(2, '0');

      // Activities HTML with dedicated photos and clean captions below
      const activitiesHtml = day.activities.map(act => {
        const actPhotosHtml = act.photos && act.photos.length ? `
          <div class="activity-photos-grid">
            ${act.photos.map(p => {
              const showCaption = shouldDisplayPhotoCaption(p.caption, act.description);
              return `
                <div class="activity-photo-wrapper">
                  <div class="activity-photo-item" onclick="openLightbox('${p.src}', '${escapeHtml(p.caption)}', '${escapeHtml(p.alt)}')" role="button" tabindex="0" aria-label="View photo: ${escapeHtml(p.caption)}">
                    <img src="${p.src}" alt="${p.alt}" loading="lazy" width="400" height="250" onerror="this.onerror=null;this.src='assets/images/destinations/sigiriya.jpg';">
                  </div>
                  ${showCaption ? `<div class="photo-caption-below">${escapeText(p.caption)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        ` : '';

        return `
          <div class="activity-block">
            <div class="activity-header">
              <h4 class="activity-title">${act.title}</h4>
              ${act.timing ? `<span class="activity-timing">${act.timing}</span>` : ''}
            </div>
            <p class="activity-desc">${act.description}</p>
            ${actPhotosHtml}
          </div>
        `;
      }).join('');

      // Dedicated Day Visual Highlights (Day Gallery) with clean captions below
      let dayGalleryHtml = '';
      if (day.dayGallery && day.dayGallery.length) {
        if (tour.cleanGalleryCaptions) {
          const cleanItems = day.dayGallery.map(img => {
            const imgSrc = img.src || img.image || 'assets/images/destinations/sigiriya.jpg';
            return `
              <figure class="day-gallery-clean-figure" onclick="openLightbox('${imgSrc}', '${escapeHtml(img.caption)}', '${escapeHtml(img.alt)}')" role="button" tabindex="0" aria-label="View photo: ${escapeHtml(img.caption)}">
                <div class="day-gallery-clean-img-wrap">
                  <img src="${imgSrc}" alt="${escapeHtml(img.alt || img.caption || '')}" loading="lazy" width="600" height="375" onerror="this.onerror=null;this.src='assets/images/destinations/sigiriya.jpg';">
                </div>
                ${img.caption ? `<figcaption class="day-gallery-clean-caption">${escapeText(img.caption)}</figcaption>` : ''}
              </figure>
            `;
          }).join('');

          dayGalleryHtml = `
            <div class="day-gallery-container">
              <div class="day-gallery-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <span>${_tourT('tourDetail.visualHighlightsSuffix', 'Day {day} Visual Highlights', { day: formattedDayNum })}</span>
              </div>
              <div class="day-gallery-clean">
                ${cleanItems}
              </div>
            </div>
          `;
        } else {
          const galleryItems = day.dayGallery.map((img, idx) => {
            const imgSrc = img.src || img.image || 'assets/images/destinations/sigiriya.jpg';
            return `
              <div class="day-gallery-card ${idx === 0 ? 'featured' : 'secondary'}">
                <div class="day-gallery-item" onclick="openLightbox('${imgSrc}', '${escapeHtml(img.caption)}', '${escapeHtml(img.alt)}')" role="button" tabindex="0" aria-label="View photo: ${escapeHtml(img.caption)}">
                  <img src="${imgSrc}" alt="${img.alt}" loading="lazy" width="600" height="375" onerror="this.onerror=null;this.src='assets/images/destinations/sigiriya.jpg';">
                </div>
                ${img.caption ? `<div class="photo-caption-below">${escapeText(img.caption)}</div>` : ''}
              </div>
            `;
          }).join('');

          dayGalleryHtml = `
            <div class="day-gallery-container">
              <div class="day-gallery-label">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <span>${_tourT('tourDetail.visualHighlightsSuffix', 'Day {day} Visual Highlights', { day: formattedDayNum })}</span>
              </div>
              <div class="day-gallery-grid">
                ${galleryItems}
              </div>
            </div>
          `;
        }
      }

      // Day 8 Safety Callout Notice (Diyaluma Pools - Golden Pearl only)
      let safetyNoticeHtml = '';
      if (tour.slug === 'golden-pearl-of-sri-lanka' && day.day === 8) {
        safetyNoticeHtml = `
          <div class="day-safety-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <div>
              <strong>${_tourT('tourDetail.waterfallNoticeTitle', 'Important Waterfall Safety Notice:')}</strong> ${_tourT('tourDetail.waterfallNoticeBody', 'Access to natural waterfall pools and certain upper hiking ledges is strictly governed by daily weather, mountain rainfall, and water level conditions. Swimming or traversing natural pools is permitted only when approved as safe by your licensed guide. Rocky trails can be slippery; suitable footwear is required.')}
            </div>
          </div>
        `;
      }

      // Day Train Booking Notice (for Nanu Oya to Ella train journey day)
      let dayTrainNoticeHtml = '';
      const isTrainDay = (tour.slug === 'golden-pearl-of-sri-lanka' && day.day === 7) ||
                         (tour.slug === 'ceylon-romance' && day.day === 3) ||
                         (day.destination && /nanu\s*oya/i.test(day.destination) && /ella/i.test(day.destination)) ||
                         (day.title && /nanu\s*oya/i.test(day.title) && /ella/i.test(day.title)) ||
                         (day.activities && day.activities.some(a => /nanu\s*oya/i.test(a.title) || /nanu\s*oya.*ella/i.test(a.description)));
      if (isTrainDay) {
        dayTrainNoticeHtml = renderTrainBookingNotice(tour, { inDay: true });
      }

      // Teaser preview images for collapsed state
      const previewThumbnails = (day.dayGallery && day.dayGallery.length) 
        ? day.dayGallery.slice(0, 3).map(img => `<img src="${img.src}" alt="${img.alt}" class="day-preview-thumb" loading="lazy">`).join('')
        : '';

      dayEl.innerHTML = `
        <div class="day-marker">
          <div class="day-marker-node">
            <span class="node-day">${_tourT('tourDetail.dayWord', 'DAY')}</span>
            <span class="node-num">${formattedDayNum}</span>
          </div>
        </div>
        <div class="day-content-card">
          <div class="day-header" role="button" tabindex="0" aria-expanded="true" aria-controls="day-body-${day.day}">
            <div class="day-header-top">
              <div class="day-header-info">
                <div class="day-meta-tags">
                  <span class="badge badge-gold">${_tourT('tourDetail.dayWord', 'DAY')} ${formattedDayNum}</span>
                  <span class="badge badge-navy">${day.destination}</span>
                  ${day.overnight ? `<span class="badge" style="background:#F7F5EF; color:#173B35; border:1px solid #E7E8E3; font-weight:500;">${_tourT('tourDetail.overnightPrefix', 'Overnight:')} ${day.overnight}</span>` : ''}
                </div>
                <h3 class="day-title">${day.title}</h3>
                ${day.subtitle ? `<div class="day-subtitle">${day.subtitle}</div>` : ''}
              </div>
              <button class="day-toggle-btn" type="button" aria-label="${escapeHtml(_tourT('tourDetail.collapseDayLabel', 'Collapse Day {day} details', { day: formattedDayNum }))}">
                <svg class="day-toggle-chevron" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#C6A36A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>
            </div>
          </div>

          <div class="day-expandable-body" id="day-body-${day.day}">
            <div class="day-expandable-inner">
              <p class="day-intro">${day.introduction}</p>

              <div class="day-activities-list">
                ${activitiesHtml}
              </div>

              ${dayTrainNoticeHtml}

              ${safetyNoticeHtml}

              ${dayGalleryHtml}

              <div class="day-practical-footer">
                <div class="practical-chip">
                  <span class="practical-chip-label">Overnight Location</span>
                  <span class="practical-chip-val">${day.overnight}</span>
                </div>
                <div class="practical-chip">
                  <span class="practical-chip-label">Travel Notes</span>
                  <span class="practical-chip-val">${day.travelNotes}</span>
                </div>
                ${day.optionalActivities ? `
                  <div class="practical-chip">
                    <span class="practical-chip-label">Optional Experiences</span>
                    <span class="practical-chip-val">${day.optionalActivities}</span>
                  </div>
                ` : ''}
                ${day.practicalNotes ? `
                  <div class="practical-chip">
                    <span class="practical-chip-label">Visitor Guidance</span>
                    <span class="practical-chip-val">${day.practicalNotes}</span>
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        </div>
      `;

      // Attach expand/collapse toggle listener
      const headerEl = dayEl.querySelector('.day-header');
      headerEl.addEventListener('click', (e) => {
        // Prevent toggle if clicking on interactive elements inside header
        if (e.target.closest('a')) return;
        toggleDayCard(dayEl);
      });

      headerEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          if (e.target.closest('button')) return;
          e.preventDefault();
          toggleDayCard(dayEl);
        }
      });

      itineraryMount.appendChild(dayEl);
    });

    // Expand All / Collapse All functionality
    const btnExpandAll = document.getElementById('btn-expand-all');
    const btnCollapseAll = document.getElementById('btn-collapse-all');

    if (btnExpandAll && btnCollapseAll) {
      btnExpandAll.addEventListener('click', () => {
        document.querySelectorAll('.itinerary-day-card').forEach(card => {
          card.classList.remove('is-collapsed');
          const header = card.querySelector('.day-header');
          if (header) header.setAttribute('aria-expanded', 'true');
          const toggleBtn = card.querySelector('.day-toggle-btn');
          const dayNum = card.id ? card.id.replace('day-', '') : '';
          if (toggleBtn) {
            toggleBtn.setAttribute('aria-expanded', 'true');
            toggleBtn.setAttribute('aria-label', `Collapse Day ${dayNum} details`);
          }
        });
        btnExpandAll.classList.add('active');
        btnCollapseAll.classList.remove('active');
      });

      btnCollapseAll.addEventListener('click', () => {
        document.querySelectorAll('.itinerary-day-card').forEach(card => {
          card.classList.add('is-collapsed');
          const header = card.querySelector('.day-header');
          if (header) header.setAttribute('aria-expanded', 'false');
          const toggleBtn = card.querySelector('.day-toggle-btn');
          const dayNum = card.id ? card.id.replace('day-', '') : '';
          if (toggleBtn) {
            toggleBtn.setAttribute('aria-expanded', 'false');
            toggleBtn.setAttribute('aria-label', `Expand Day ${dayNum} details`);
          }
        });
        btnCollapseAll.classList.add('active');
        btnExpandAll.classList.remove('active');
      });
    }
  }

  // 4b. Hydrate Tour Roadmap (Interactive Sri Lanka Map)
  const roadmapMount = document.getElementById('tour-roadmap-mount');
  if (roadmapMount && typeof renderTourRoadmap === 'function') {
    renderTourRoadmap(roadmapMount, tour);
  }

  // 5. Hydrate Inclusions & Exclusions & Community Giving
  const inclusionsMount = document.getElementById('detail-inclusions-mount');
  if (inclusionsMount) {
    const incHtml = (tour.inclusions || []).map(i => `
      <li>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--color-jungle-green)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>${i}</span>
      </li>
    `).join('');

    const excHtml = (tour.exclusions || []).map(e => `
      <li>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#B25353" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
        <span>${e}</span>
      </li>
    `).join('');

    const cg = tour.communityGiving || DEFAULT_COMMUNITY_GIVING;
    let communityGivingHtml = '';
    if (cg) {
      const donationItems = (cg.items && cg.items.length) ? cg.items : DEFAULT_COMMUNITY_GIVING.items;
      const disclaimerText = cg.disclaimer || DEFAULT_COMMUNITY_GIVING.disclaimer;
      communityGivingHtml = `
        <div class="community-giving-box">
          <div class="community-giving-header">
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="var(--color-jungle-green)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            <div>
              <span class="community-giving-tag">${_tourT('tourDetail.communityTag', 'Community Giving & Responsible Travel')}</span>
              <h3 class="community-giving-title">${cg.title}</h3>
            </div>
          </div>
          <p style="font-size: 0.95rem; line-height: 1.65; color: var(--color-text-main); margin-bottom: 1rem;">
            ${cg.description}
          </p>

          <h5 class="community-donation-subtitle">
            ${_tourT('tourDetail.communitySubtitle', 'Suggested Educational Donation Items:')}
          </h5>
          <div class="community-donation-items-grid">
            ${donationItems.map(item => `
              <div class="community-donation-item">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
                <span>${item}</span>
              </div>
            `).join('')}
          </div>

          <p class="community-disclaimer">
            ${disclaimerText}
          </p>
        </div>
      `;
    }

    const trainNoticeHtml = hasNanuOyaTrain ? renderTrainBookingNotice(tour, { inInclusions: true }) : '';

    let travelNotesHtml = '';
    if (Array.isArray(tour.importantTravelNotes) && tour.importantTravelNotes.length) {
      travelNotesHtml = `
        <div class="important-travel-notes-box" id="important-travel-info" style="margin-top: 2rem;">
          <div class="travel-notes-header">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            <div>
              <span class="travel-notes-eyebrow">${_tourT('tourDetail.essentialGuidelinesTag', 'Essential Guidelines')}</span>
              <h4 class="travel-notes-title">${_tourT('tourDetail.importantTravelInfoTitle', 'Important Travel Information')}</h4>
            </div>
          </div>
          <ul class="travel-notes-list">
            ${tour.importantTravelNotes.map(note => `<li>${note}</li>`).join('')}
          </ul>
        </div>
      `;
    }

    // Tour FAQ Accordion Section (when FAQs exist on the tour)
    let faqsHtml = '';
    if (Array.isArray(tour.faqs) && tour.faqs.length) {
      faqsHtml = `
        <section class="tour-faq-section" id="tour-faq-section" aria-label="${escapeHtml(_tourT('tourDetail.faqSectionTitle', 'Frequently Asked Questions'))}">
          <span class="companion-eyebrow">${_tourT('tourDetail.faqEyebrow', 'Helpful Answers Before You Enquire')}</span>
          <h3 class="companion-heading">${_tourT('tourDetail.faqSectionTitle', 'Frequently Asked Questions')}</h3>
          <div class="tour-faq-list">
            ${tour.faqs.map((item, fIdx) => `
              <div class="tour-faq-item ${fIdx === 0 ? 'is-open' : ''}">
                <button type="button" class="tour-faq-trigger" aria-expanded="${fIdx === 0 ? 'true' : 'false'}" aria-controls="tour-faq-panel-${fIdx}">
                  <span>${item.question}</span>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>
                <div class="tour-faq-panel" id="tour-faq-panel-${fIdx}">
                  <p style="margin:0;">${item.answer}</p>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      `;
    }

    const exclusionsNoteHtml = tour.exclusionsNote
      ? `<p class="tour-exclusions-note">${tour.exclusionsNote}</p>`
      : '';

    inclusionsMount.innerHTML = `
      ${trainNoticeHtml}

      <div class="inclusions-exclusions-grid">
        <div class="inclusions-box">
          <h3>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="var(--color-jungle-green)" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${_tourT('tourDetail.whatIncludedTitle', 'What Is Included')}</span>
          </h3>
          <ul class="check-list">
            ${incHtml}
          </ul>
        </div>
        <div class="exclusions-box">
          <h3>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#B25353" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
            <span>${_tourT('tourDetail.whatExcludedTitle', 'What Is Excluded')}</span>
          </h3>
          <ul class="cross-list">
            ${excHtml}
          </ul>
          ${exclusionsNoteHtml}
        </div>
      </div>

      ${travelNotesHtml}
      ${faqsHtml}

      <!-- Luxury Upgrade Banner -->
      <div class="tour-highlights-box" style="margin-top: 2rem; background: #FFFFFF; border-left: 4px solid var(--color-ceylon-gold);">
        <h4 style="color: var(--color-ocean-navy); margin-bottom: 0.4rem;">${isHoneymoon ? _tourT('tourDetail.customizeHoneymoonTitle', 'Customize Your Honeymoon Stays?') : _tourT('tourDetail.luxuriousStayTitle', 'Want a More Luxurious Stay?')}</h4>
        <p style="font-size: 0.92rem; color: var(--color-text-muted); margin-bottom: 0;">
          ${isHoneymoon
            ? _tourT('tourDetail.customizeHoneymoonBody', 'Carefully selected mid-range hotels (Medium / Comfort) are included in the Ceylon Romance package, subject to availability. Couples who wish to upgrade to 4-star boutique retreats, luxury tea bungalows, or private beachfront villas can contact SL Mango Exotic Tours to tailor stays to your exact preferences and budget.')
            : _tourT('tourDetail.luxuriousStayBody', 'Accommodation at hotels meeting a minimum 3-star standard is included in the package, subject to availability. Guests who prefer 4-star or 5-star hotels, luxury resorts, or private boutique villas can contact SL Mango Exotic Tours. We are delighted to customize the package to your preferred hotel category, travel style, and budget. Upgrades may incur additional charges.')}
        </p>
      </div>

      ${communityGivingHtml}
    `;

    // Interactive FAQ accordion toggles
    inclusionsMount.querySelectorAll('.tour-faq-trigger').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.tour-faq-item');
        if (!item) return;
        const willOpen = !item.classList.contains('is-open');
        item.classList.toggle('is-open', willOpen);
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    });
  }

  // 6. Hydrate Interactive Destination Photo Gallery
  renderDedicatedDestinationGallery(tour);

  // 7. Hydrate Tour Enquiry Section ("Let Your Sri Lankan Story Begin")
  renderTourEnquirySection(tour);

  // 8. Hydrate Sticky Sidebar
  const sidebarMount = document.getElementById('detail-sidebar-mount');
  if (sidebarMount) {
    let sidebarBadge = `<span class="badge badge-gold">${tour.badge || _tourT('tourDetail.tailoredPrivateTour', 'Tailored Private Tour')}</span>`;
    let sidebarEmblem = `<img src="assets/images/logo.png" alt="SL Mango Exotic Tours Emblem" style="width:46px; height:auto;">`;
    let guideRowText = _tourT('tourDetail.sidebarGuideNational', 'National Tourist Guide throughout');

    if (isSilverExplorer) {
      sidebarBadge = `
        <span class="badge badge-silver tour-card-badge-silver" style="font-size:0.75rem; padding:0.35rem 0.75rem;">
          <img src="assets/images/silver-coin-emblem.svg" alt="${escapeHtml(tour.title)}" class="silver-coin-badge-icon" style="width:18px;height:18px;">
          <span>${tour.badge || _tourT('tourDetail.silverCollectionLabel', 'Silver Collection')}</span>
        </span>
      `;
      sidebarEmblem = `<img src="assets/images/silver-coin-emblem.svg" alt="${escapeHtml(tour.title)}" style="width:48px; height:48px;">`;
      guideRowText = _tourT('tourDetail.sidebarGuideChoice', 'Choice of National Guide or Chauffeur Guide');
    } else if (isHeritageEscape) {
      sidebarBadge = `
        <span class="badge tour-badge-heritage" style="font-size:0.75rem; padding:0.35rem 0.75rem; display: inline-flex; align-items: center; gap: 0.35rem;">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2a9 9 0 0 1 9 9c0 7-9 11-9 11S3 18 3 11a9 9 0 0 1 9-9z"></path>
            <path d="M12 2v20"></path>
          </svg>
          <span>${tour.badge || _tourT('tourDetail.heritageExperienceLabel', 'Heritage & Nature Experience')}</span>
        </span>
      `;
      sidebarEmblem = `<img src="assets/images/logo.png" alt="SL Mango Exotic Tours Emblem" style="width:46px; height:auto;">`;
      guideRowText = _tourT('tourDetail.sidebarGuideSpecialist', 'Specialist Guide or Chauffeur Guide');
    } else if (isHoneymoon) {
      sidebarBadge = `
        <span class="badge tour-badge-honeymoon" style="font-size:0.75rem; padding:0.35rem 0.85rem;">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
          <span>${_tourT('tourDetail.honeymoonSpecialLabel', 'Honeymoon Special')}</span>
        </span>
      `;
      sidebarEmblem = `<img src="assets/images/logo.png" alt="SL Mango Exotic Tours Emblem" style="width:46px; height:auto;">`;
      guideRowText = _tourT('tourDetail.sidebarGuideChauffeur', 'English-speaking Chauffeur Guide');
    } else if (isAccessible) {
      sidebarBadge = `
        <span class="badge tour-badge-accessible" style="font-size:0.75rem; padding:0.35rem 0.85rem; display:inline-flex; align-items:center; gap:0.35rem;">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="5" r="2"></circle>
            <path d="M9 12h6m-3-3v8m-3 4 3-4 3 4"></path>
          </svg>
          <span>${tour.badge || _tourT('tourCards.accessibleBadgeLabel', 'Assisted Travel')}</span>
        </span>
      `;
      sidebarEmblem = `<img src="assets/images/logo.png" alt="SL Mango Exotic Tours Emblem" style="width:46px; height:auto;">`;
      guideRowText = _tourT('tourDetail.sidebarGuideNational', 'National Tourist Guide throughout');
    }

    sidebarMount.innerHTML = `
      <div class="enquiry-card-sticky">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.85rem;">
          ${sidebarBadge}
          ${sidebarEmblem}
        </div>
        <h3 class="enquiry-card-title">${tour.title}</h3>
        <p class="enquiry-card-subtitle">${tour.duration} • ${tour.subtitle || _tourT('tourDetail.tailoredPrivateTour', 'Tailored Private Tour')}</p>

        <div class="sidebar-features-list">
          <div class="sidebar-feature-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${guideRowText}</span>
          </div>
          <div class="sidebar-feature-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${_tourT('tourDetail.sidebarPrivateAc', 'Private air-conditioned vehicle')}</span>
          </div>
          <div class="sidebar-feature-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${isAccessible ? _tourT('tourDetail.sidebarCustomMeals', 'Meal plan confirmed in final quotation') : _tourT('tourDetail.sidebarBreakfast', 'Daily breakfast included')}</span>
          </div>
          <div class="sidebar-feature-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${isHoneymoon ? _tourT('tourDetail.sidebarHotelIncluded', 'Selected Mid-Range Hotels included') : (isAccessible ? _tourT('tourDetail.sidebarHotel3StarPlus', '3-Star Standard+ Hotels (4 & 5-Star Upgrades)') : _tourT('tourDetail.sidebarHotel3Star', '3-Star Standard Hotels included'))}</span>
          </div>
          ${isAccessible ? `
          <div class="sidebar-feature-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${_tourT('tourDetail.sidebarCompanionOption', 'Dedicated Personal Travel Companion option')}</span>
          </div>` : ''}
          ${isHoneymoon ? `
          <div class="sidebar-feature-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${_tourT('tourDetail.sidebarHoneymoonTouches', 'Romantic candlelight dinner & room touches')}</span>
          </div>` : ''}
          <div class="sidebar-feature-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>${_tourT('tourDetail.sidebarDirectOperator', 'Direct tour operator (No middlemen)')}</span>
          </div>
          ${hasNanuOyaTrain ? `
            <div class="sidebar-feature-row sidebar-feature-train">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#C6A36A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="4" y="3" width="16" height="16" rx="2"></rect>
                <path d="M4 11h16"></path>
                <path d="M12 3v8"></path>
                <circle cx="8" cy="15" r="1.2" fill="#C6A36A"></circle>
                <circle cx="16" cy="15" r="1.2" fill="#C6A36A"></circle>
              </svg>
              <span>${_tourT('tourDetail.sidebarTrainAdvance', '<strong>Scenic Train:</strong> Reserved 35 days in advance')}</span>
            </div>
          ` : ''}
        </div>

        <a href="#enquiry-section" class="btn btn-primary btn-lg" style="width: 100%; text-align: center; margin-bottom: 0.75rem;">
          ${_tourT('tourDetail.requestThisTourBtn', 'Request This Tour')}
        </a>

        <a href="https://wa.me/${SITE_CONFIG.contact.whatsappNumber}?text=${encodeURIComponent(`Hello SL Mango Exotic Tours, I am interested in booking / customizing "${tour.title}" (${tour.duration}). Could you please share more details?`)}" 
           target="_blank" rel="noopener noreferrer" 
           class="btn btn-secondary btn-sm" style="width: 100%; text-align: center;">
          ${_tourT('tourDetail.chatWhatsappBtn', 'Chat on WhatsApp')}
        </a>

        <div class="sidebar-contact-direct">
          ${_tourT('tourDetail.preferSpeakDirectly', 'Prefer to speak directly? Call us at')} <br>
          <a dir="ltr" href="tel:${SITE_CONFIG.contact.phoneTel}">${SITE_CONFIG.contact.phoneDisplay}</a>
        </div>
      </div>
    `;
  }

  // 9. Hydrate Related Tours
  const relatedMount = document.getElementById('detail-related-mount');
  if (relatedMount) {
    const relatedTours = TOURS_DATA.filter(t => t.slug !== tour.slug).slice(0, 3);
    renderTourCards(relatedMount, relatedTours);
  }
}

window.initTourDetailPage = initTourDetailPage;
window.toggleDayCard = toggleDayCard;

/**
 * Toggles a day card between expanded and collapsed states
 */
function toggleDayCard(dayCardEl) {
  const isCollapsed = dayCardEl.classList.toggle('is-collapsed');
  const header = dayCardEl.querySelector('.day-header');
  const toggleBtn = dayCardEl.querySelector('.day-toggle-btn');
  const dayNum = dayCardEl.id ? dayCardEl.id.replace('day-', '') : '';

  if (header) {
    header.setAttribute('aria-expanded', !isCollapsed);
  }
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-expanded', !isCollapsed);
    const lbl = isCollapsed
      ? _tourT('tourDetail.expandDayLabel', 'Expand Day {day} details', { day: dayNum })
      : _tourT('tourDetail.collapseDayLabel', 'Collapse Day {day} details', { day: dayNum });
    toggleBtn.setAttribute('aria-label', lbl);
  }

  // Synchronize global Expand/Collapse controls
  const allCards = document.querySelectorAll('.itinerary-day-card');
  const totalCards = allCards.length;
  const collapsedCards = document.querySelectorAll('.itinerary-day-card.is-collapsed').length;
  const btnExpandAll = document.getElementById('btn-expand-all');
  const btnCollapseAll = document.getElementById('btn-collapse-all');

  if (btnExpandAll && btnCollapseAll && totalCards > 0) {
    if (collapsedCards === 0) {
      btnExpandAll.classList.add('active');
      btnCollapseAll.classList.remove('active');
    } else if (collapsedCards === totalCards) {
      btnCollapseAll.classList.add('active');
      btnExpandAll.classList.remove('active');
    } else {
      btnExpandAll.classList.remove('active');
      btnCollapseAll.classList.remove('active');
    }
  }
}

/**
 * Renders the dedicated destination gallery (Floating 3D Coverflow Carousel or fallback)
 */
function renderDedicatedDestinationGallery(tour) {
  // 1. If page has 3D floating gallery mount, activate 3D carousel
  const mount3d = document.querySelector('.floating-3d-gallery-mount, .shared-gallery-preview-mount');
  if (mount3d) {
    if (typeof initFloating3DGallery === 'function') {
      const tourGallery = (tour.destinationGallery && tour.destinationGallery.length) ? tour.destinationGallery : null;
      initFloating3DGallery(tourGallery, true);
    }
    const heading = document.getElementById('tour-gallery-heading') || mount3d.closest('section')?.querySelector('.section-title');
    if (heading && tour && tour.title) {
      heading.textContent = _tourT('tourDetail.scenesAlongJourney', 'Scenes Along the Journey');
    }
    return;
  }

  let galleryMount = document.getElementById('tour-destination-gallery-mount');
  if (!galleryMount) return;

  // Update section title if existing in HTML
  const gallerySection = galleryMount.closest('section');
  if (gallerySection) {
    const titleEl = gallerySection.querySelector('.section-title');
    if (titleEl && tour.title) {
      titleEl.textContent = _tourT('tourDetail.scenesFromTour', 'Scenes from {title}', { title: tour.title });
    }
  }

  // Get gallery items (custom tour gallery or fallback to global GALLERY_DATA)
  let galleryItems = (tour.destinationGallery && tour.destinationGallery.length) 
    ? tour.destinationGallery 
    : (typeof GALLERY_DATA !== 'undefined' && Array.isArray(GALLERY_DATA) ? GALLERY_DATA : []);
  
  if ((!galleryItems || !galleryItems.length) && typeof window !== 'undefined' && window.GALLERY_DATA) {
    galleryItems = window.GALLERY_DATA;
  }

  if (!galleryItems || !galleryItems.length) return;

  // Active gallery dataset for Lightbox navigation
  window.activeTourGallerySet = [...galleryItems];

  const allHighlightsLbl = _tourT('tourDetail.allHighlights', 'All Highlights');
  const categoryLabels = {
    all: allHighlightsLbl,
    culture: _tourT('tourDetail.catCulture', 'Culture & Heritage'),
    heritage: _tourT('tourDetail.catCulture', 'Culture & Heritage'),
    wildlife: _tourT('tourDetail.catWildlife', 'Wildlife Safari'),
    highlands: _tourT('tourDetail.catHighlands', 'Hill Country & Tea'),
    waterfalls: _tourT('tourDetail.catWaterfalls', 'Waterfalls & Adventure'),
    train: _tourT('tourDetail.catTrain', 'Scenic Train Journey'),
    beaches: _tourT('tourDetail.catBeaches', 'Tropical Beaches'),
    coast: _tourT('tourDetail.catCoast', 'Coast & Waterways'),
    coastlines: _tourT('tourDetail.catBeaches', 'Tropical Beaches'),
    experiences: _tourT('tourDetail.catExperiences', 'Local Experiences')
  };

  // Determine which categories actually exist in this gallery
  const presentKeys = new Set(galleryItems.map(item => item.category).filter(Boolean));
  const categories = [{ key: 'all', label: allHighlightsLbl }];

  const preferredOrder = ['culture', 'heritage', 'wildlife', 'highlands', 'waterfalls', 'train', 'beaches', 'coastlines', 'experiences'];
  const seenLabels = new Set([allHighlightsLbl]);

  preferredOrder.forEach(key => {
    if (presentKeys.has(key)) {
      const label = categoryLabels[key] || (key.charAt(0).toUpperCase() + key.slice(1));
      if (!seenLabels.has(label)) {
        categories.push({ key, label });
        seenLabels.add(label);
      }
    }
  });

  presentKeys.forEach(key => {
    const label = categoryLabels[key] || (key.charAt(0).toUpperCase() + key.slice(1));
    if (!seenLabels.has(label)) {
      categories.push({ key, label });
      seenLabels.add(label);
    }
  });

  galleryMount.innerHTML = `
    <div class="tour-gallery-filter-tabs" role="tablist" aria-label="Filter destination gallery">
      ${categories.map((c, i) => `
        <button class="tour-gallery-filter-btn ${i === 0 ? 'active' : ''}" data-cat="${c.key}" role="tab" aria-selected="${i === 0}">
          ${c.label}
        </button>
      `).join('')}
    </div>
    <div class="tour-gallery-grid" id="tour-gallery-grid-inner"></div>
  `;

  const gridInner = document.getElementById('tour-gallery-grid-inner');
  renderDestinationGalleryCards(gridInner, galleryItems, categoryLabels);

  // Tab click listeners
  const tabBtns = galleryMount.querySelectorAll('.tour-gallery-filter-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      const cat = btn.getAttribute('data-cat');
      const filtered = cat === 'all' 
        ? galleryItems 
        : galleryItems.filter(item => {
            if (item.category === cat) return true;
            if (cat === 'culture' && item.category === 'heritage') return true;
            if (cat === 'heritage' && item.category === 'culture') return true;
            if (cat === 'beaches' && item.category === 'coastlines') return true;
            if (cat === 'coastlines' && item.category === 'beaches') return true;
            return false;
          });

      window.activeTourGallerySet = filtered;
      renderDestinationGalleryCards(gridInner, filtered, categoryLabels);
    });
  });
}

function renderDestinationGalleryCards(container, items, categoryLabels = {}) {
  container.innerHTML = '';
  if (!items.length) {
    container.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:var(--color-text-muted);">${_tourT('tourDetail.noPhotosCategory', 'No photographs found in this category.')}</p>`;
    return;
  }

  items.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'tour-gallery-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `${_tourT('tourDetail.viewPhotoPrefix', 'View photo:')} ${item.title}`);

    const catLabel = item.categoryLabel || categoryLabels[item.category] || item.category;

    card.innerHTML = `
      <img src="${item.thumb || item.image}" alt="${item.alt || item.title}" loading="lazy" width="600" height="450" onerror="this.onerror=null;this.src='assets/images/destinations/sigiriya.jpg';">
      <div class="tour-gallery-card-overlay">
        <span class="tour-gallery-category-tag">${catLabel}</span>
        <h4 class="tour-gallery-card-title">${item.title}</h4>
        <p class="tour-gallery-card-caption">${item.caption || item.location || ''}</p>
      </div>
    `;

    card.addEventListener('click', () => {
      if (typeof openLightboxByIndex === 'function') {
        openLightboxByIndex(index, window.activeTourGallerySet);
      } else if (typeof openLightbox === 'function') {
        openLightbox(item.image, item.title, item.caption);
      }
    });

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });

    container.appendChild(card);
  });
}

/**
 * Renders the Tour Enquiry Section at the bottom of the page
 */
function renderTourEnquirySection(tour) {
  let enquirySection = document.getElementById('enquiry-section');
  if (!enquirySection) {
    // Insert before footer
    const footer = document.querySelector('.site-footer');
    if (footer) {
      enquirySection = document.createElement('section');
      enquirySection.className = 'tour-enquiry-section';
      enquirySection.id = 'enquiry-section';
      footer.parentNode.insertBefore(enquirySection, footer);
    }
  }

  if (!enquirySection) return;

  const isSilver = tour.slug === 'silver-isle-explorer' || tour.isSilverPackage;
  const isHoneymoon = tour.slug === 'ceylon-romance' || Boolean(tour.isHoneymoonPackage);
  const isAccessible = tour.slug === 'accessible-assisted-sri-lanka' || Boolean(tour.isAccessiblePackage);
  const enqCfg = tour.enquiryConfig || {};
  const tourSubtitle = tour.subtitle || `${tour.duration} Handcrafted Itinerary`;

  const enquiryTag = isHoneymoon
    ? _tourT('tourDetail.honeymoonEnquiryTag', 'Honeymoon Special Booking & Tailoring')
    : (isAccessible
      ? _tourT('tourDetail.accessibleEnquiryTag', 'Assisted Travel Consultation & Needs Review')
      : (isSilver ? _tourT('tourDetail.silverEnquiryTag', 'Silver Collection Booking & Tailoring') : _tourT('tourDetail.defaultEnquiryTag', 'Start Planning Your Ceylon Journey')));

  const enquiryTitle = enqCfg.heading || _tourT('tourDetail.enquireAboutTitle', 'Enquire About {title}', { title: tour.title });
  const enquiryLead = enqCfg.description || (isHoneymoon
    ? _tourT('tourDetail.honeymoonEnquiryLead', 'Share your preferred wedding or travel dates, accommodation style, and romantic wishes. Our tour director reviews every honeymoon enquiry directly and prepares a personalized quotation within a few hours.')
    : _tourT('tourDetail.defaultEnquiryLead', 'Share your preferred dates, party size, and travel style. Our tour director reviews all enquiries directly and returns a comprehensive, transparent quotation with confirmed hotel categories within a few hours.'));

  const showAccFields = Boolean(enqCfg.showAccessibilityFields || isAccessible);

  enquirySection.innerHTML = `
    <div class="container">
      <div class="tour-enquiry-card ${isHoneymoon ? 'tour-enquiry-card-honeymoon' : ''}">
        <div class="tour-enquiry-header">
          <span class="section-tag">${enquiryTag}</span>
          <h2 class="tour-enquiry-title">${enquiryTitle}</h2>
          <div class="tour-enquiry-subtitle">${isHoneymoon ? _tourT('tourDetail.honeymoonEnquirySub', 'Seven days. Six nights. A thousand beautiful memories.') : _tourT('tourDetail.defaultEnquirySub', '{duration}. Countless authentic experiences. One seamless private journey.', { duration: tour.duration })}</div>
          <p style="color: var(--color-text-muted); font-size: 0.95rem; margin-top: 0.5rem; margin-bottom: 0;">
            ${enquiryLead}
          </p>
        </div>

        <form id="tour-package-enquiry-form" class="tour-enquiry-form" novalidate>
          <input type="hidden" id="enq-tour-package" name="tourPackage" value="${escapeHtml(tour.title)}">
          <div class="tour-enquiry-grid">
            <div class="form-group tour-enquiry-full">
              <label for="enq-selected-package" class="form-label">${_tourT('tourDetail.selectedTourPackageLabel', 'Selected Tour Package')}</label>
              <input type="text" id="enq-selected-package" class="form-control" value="${escapeHtml(tour.title)} (${escapeHtml(tour.duration)})" readonly>
            </div>
            <div class="form-group">
              <label for="enq-name" class="form-label">${_tourT('tourDetail.formFullName', 'Full Name')} <span style="color:#d9534f;">*</span></label>
              <input type="text" id="enq-name" name="name" class="form-control" placeholder="${escapeHtml(_tourT('tourDetail.formNamePlaceholder', 'e.g. David & Sarah Jenkins'))}" required>
              <span class="form-field-error">${_tourT('tourDetail.formNameErr', 'Please provide your full name.')}</span>
            </div>

            <div class="form-group">
              <label for="enq-email" class="form-label">${_tourT('tourDetail.formEmail', 'Email Address')} <span style="color:#d9534f;">*</span></label>
              <input type="email" id="enq-email" name="email" class="form-control" placeholder="${escapeHtml(_tourT('tourDetail.formEmailPlaceholder', 'e.g. david.jenkins@example.com'))}" required>
              <span class="form-field-error">${_tourT('tourDetail.formEmailErr', 'Please provide a valid email address.')}</span>
            </div>

            <div class="form-group">
              <label for="enq-phone" class="form-label">${_tourT('tourDetail.formWhatsapp', 'WhatsApp Number')} <span style="font-size:0.8rem; color:var(--color-text-muted); font-weight:normal;">${_tourT('tourDetail.formRecommended', '(Recommended)')}</span></label>
              <input type="tel" id="enq-phone" name="phone" class="form-control" placeholder="${escapeHtml(_tourT('tourDetail.formWhatsappPlaceholder', 'e.g. +44 7911 123456'))}">
            </div>

            <div class="form-group">
              <label for="enq-country" class="form-label">${_tourT('tourDetail.formCountry', 'Country of Residence')}</label>
              <input type="text" id="enq-country" name="country" class="form-control" placeholder="${escapeHtml(_tourT('tourDetail.formCountryPlaceholder', 'e.g. United Kingdom, Germany, Australia, USA'))}">
            </div>

            <div class="form-group">
              <label for="enq-dates" class="form-label">${_tourT('tourDetail.formDates', 'Preferred Travel Date')}</label>
              <input type="text" id="enq-dates" name="dates" class="form-control" placeholder="${escapeHtml(_tourT('tourDetail.formDatesPlaceholder', 'e.g. November 2026 or Flexible'))}">
            </div>

            <div class="form-group">
              <label class="form-label">${_tourT('tourDetail.formPartySize', 'Party Size')}</label>
              <div class="form-row-2col">
                <div>
                  <label for="enq-adults" style="font-size:0.8rem; color:var(--color-text-muted); display:block; margin-bottom:0.25rem;">${_tourT('tourDetail.formAdults', 'Adults')}</label>
                  <select id="enq-adults" name="adults" class="form-control">
                    <option value="1 Adult">${_tourT('tourDetail.adult1', '1 Adult')}</option>
                    <option value="2 Adults" selected>${_tourT('tourDetail.adult2', '2 Adults')}</option>
                    <option value="3 Adults">${_tourT('tourDetail.adult3', '3 Adults')}</option>
                    <option value="4 Adults">${_tourT('tourDetail.adult4', '4 Adults')}</option>
                    <option value="5 Adults">${_tourT('tourDetail.adult5', '5 Adults')}</option>
                    <option value="6+ Adults (Group)">${_tourT('tourDetail.adult6Plus', '6+ Adults')}</option>
                  </select>
                </div>
                <div>
                  <label for="enq-children" style="font-size:0.8rem; color:var(--color-text-muted); display:block; margin-bottom:0.25rem;">${_tourT('tourDetail.formChildren', 'Children (<12 yrs)')}</label>
                  <select id="enq-children" name="children" class="form-control">
                    <option value="0 Children" selected>${_tourT('tourDetail.child0', '0 Children')}</option>
                    <option value="1 Child">${_tourT('tourDetail.child1', '1 Child')}</option>
                    <option value="2 Children">${_tourT('tourDetail.child2', '2 Children')}</option>
                    <option value="3+ Children">${_tourT('tourDetail.child3Plus', '3+ Children')}</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="form-group">
              <label for="enq-accommodation" class="form-label">${_tourT('tourDetail.formAccomCat', 'Preferred Accommodation Category')}</label>
              <select id="enq-accommodation" name="accommodation" class="form-control">
                <option value="3-Star Standard (Included in Package)" selected>${_tourT('tourDetail.accom3Star', '3-Star Standard (Included in Package)')}</option>
                <option value="4-Star Premium Comfort (Upgrade Request)">${_tourT('tourDetail.accom4Star', '4-Star Premium Comfort (Upgrade Request)')}</option>
                <option value="5-Star Luxury & Boutique (Upgrade Request)">${_tourT('tourDetail.accom5Star', '5-Star Luxury & Boutique (Upgrade Request)')}</option>
                <option value="Luxury Private Villas & Exclusive Hideaways">${_tourT('tourDetail.accomVilla', 'Luxury Private Villas & Exclusive Hideaways')}</option>
              </select>
            </div>

            <div class="form-group">
              <label for="enq-guide" class="form-label">${_tourT('tourDetail.formGuideExp', 'Preferred Guide Experience')}</label>
              <select id="enq-guide" name="guide" class="form-control">
                <option value="Option A – National Tourist Guide (In-depth culture & heritage)" selected>${_tourT('tourDetail.guideOptA', 'Option A – National Tourist Guide (In-depth culture & heritage)')}</option>
                <option value="Option B – Chauffeur Guide (Flexible, traveler-led guidance)">${_tourT('tourDetail.guideOptB', 'Option B – Chauffeur Guide (Flexible, traveler-led guidance)')}</option>
              </select>
            </div>

            ${showAccFields ? `
            <div class="form-group tour-enquiry-full enq-accessible-fieldset">
              <div class="enq-accessible-fieldset-title">${_tourT('tourDetail.accNeedsFieldsetTitle', 'Mobility, Equipment & Personal Assistance Details')}</div>
              <div class="tour-enquiry-grid">
                <div class="form-group">
                  <label for="enq-mobility" class="form-label">${_tourT('tourDetail.formMobility', 'Mobility or Accessibility Requirements')}</label>
                  <input type="text" id="enq-mobility" name="mobility" class="form-control" placeholder="${escapeHtml(_tourT('tourDetail.formMobilityPlaceholder', 'e.g. Step-free ground-floor room preference, limited walking stamina, step assistance'))}">
                </div>
                <div class="form-group">
                  <label for="enq-equipment" class="form-label">${_tourT('tourDetail.formEquipment', 'Wheelchair or Mobility Equipment (if applicable)')}</label>
                  <input type="text" id="enq-equipment" name="equipment" class="form-control" placeholder="${escapeHtml(_tourT('tourDetail.formEquipmentPlaceholder', 'e.g. Manual folding wheelchair + folded dimensions, walking frame, none'))}">
                </div>
                <div class="form-group tour-enquiry-full">
                  <label for="enq-assistance" class="form-label">${_tourT('tourDetail.formAssistance', 'Personal Assistance Requirements')}</label>
                  <select id="enq-assistance" name="assistance" class="form-control">
                    <option value="Full-day Dedicated Personal Travel Companion (Non-clinical)">${_tourT('tourDetail.assistanceFull', 'Dedicated Personal Travel Companion (Non-clinical travel assistance)')}</option>
                    <option value="Selected Excursions & Transfers Companion Support">${_tourT('tourDetail.assistanceSelected', 'Assistance for selected sightseeing days & transfers')}</option>
                    <option value="Family-assisted (Hotel & vehicle accessibility coordination only)">${_tourT('tourDetail.assistanceFamily', 'Family-assisted (Hotel & vehicle coordination only)')}</option>
                    <option value="Discuss requirements by phone / email">${_tourT('tourDetail.assistanceDiscuss', 'Discuss individual assistance options before confirming')}</option>
                  </select>
                </div>
              </div>
            </div>` : ''}

            <div class="form-group tour-enquiry-full">
              <label for="enq-requests" class="form-label">${_tourT('tourDetail.formRequests', 'Additional Requirements or Tailoring Preferences')}</label>
              <textarea id="enq-requests" name="requests" class="form-control" rows="4" placeholder="${escapeHtml(_tourT('tourDetail.formRequestsPlaceholder', 'Share any specific wishes: e.g. hot-air balloon ride booking, dietary preferences, extra beach leisure, room types, or community school visit participation...'))}"></textarea>
            </div>
          </div>

          <div class="enquiry-action-row">
            <button type="submit" class="btn btn-primary btn-lg btn-icon-arrow" id="btn-submit-enquiry">
              <span>${_tourT('tourDetail.submitTourEnquiryBtn', 'Submit Tour Enquiry')}</span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </button>

            <a href="https://wa.me/${SITE_CONFIG.contact.whatsappNumber}?text=${encodeURIComponent(`Hello SL Mango Exotic Tours, I am interested in booking / customizing "${tour.title}" (${tour.duration}). Could you please share more details?`)}" 
               target="_blank" rel="noopener noreferrer" 
               class="btn btn-whatsapp-enquiry btn-lg" id="btn-whatsapp-enquiry">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
              </svg>
              <span>${_tourT('tourDetail.chatWhatsappDirectBtn', 'Chat on WhatsApp Directly')}</span>
            </a>
          </div>

          <div class="tour-enquiry-guarantee">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>${_tourT('tourDetail.guaranteeStrip', 'Direct Sri Lankan tour operator • Fully customizable itineraries • Transparent quotes • No hidden reservation charges')}</span>
          </div>
        </form>
      </div>
    </div>
  `;

  // Bind Form Submission
  const form = document.getElementById('tour-package-enquiry-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let isValid = true;

      const nameInput = document.getElementById('enq-name');
      const emailInput = document.getElementById('enq-email');
      const phoneInput = document.getElementById('enq-phone');
      const countryInput = document.getElementById('enq-country');
      const datesInput = document.getElementById('enq-dates');
      const adultsSelect = document.getElementById('enq-adults');
      const childrenSelect = document.getElementById('enq-children');
      const accomSelect = document.getElementById('enq-accommodation');
      const guideSelect = document.getElementById('enq-guide');
      const mobilityInput = document.getElementById('enq-mobility');
      const equipmentInput = document.getElementById('enq-equipment');
      const assistanceSelect = document.getElementById('enq-assistance');
      const requestsInput = document.getElementById('enq-requests');

      // Validation
      if (!nameInput.value.trim()) {
        nameInput.closest('.form-group').classList.add('has-error');
        isValid = false;
      } else {
        nameInput.closest('.form-group').classList.remove('has-error');
      }

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailInput.value.trim() || !emailPattern.test(emailInput.value.trim())) {
        emailInput.closest('.form-group').classList.add('has-error');
        isValid = false;
      } else {
        emailInput.closest('.form-group').classList.remove('has-error');
      }

      if (!isValid) return;

      const payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        phone: phoneInput && phoneInput.value.trim() ? phoneInput.value.trim() : 'Not provided',
        country: countryInput && countryInput.value.trim() ? countryInput.value.trim() : 'Not specified',
        dates: datesInput && datesInput.value.trim() ? datesInput.value.trim() : 'Flexible',
        adults: adultsSelect ? adultsSelect.value : '2 Adults',
        children: childrenSelect ? childrenSelect.value : '0 Children',
        accommodation: accomSelect ? accomSelect.value : '3-Star Standard',
        guide: guideSelect ? guideSelect.value : 'Option A',
        mobility: mobilityInput && mobilityInput.value.trim() ? mobilityInput.value.trim() : '',
        equipment: equipmentInput && equipmentInput.value.trim() ? equipmentInput.value.trim() : '',
        assistance: assistanceSelect ? assistanceSelect.value : '',
        requests: requestsInput && requestsInput.value.trim() ? requestsInput.value.trim() : 'None specified',
        interest: tour.title
      };

      const accDetailsBlock = (payload.mobility || payload.equipment || payload.assistance) ? `
*Mobility Requirements:* ${payload.mobility || 'To be discussed'}
*Mobility Equipment:* ${payload.equipment || 'Not specified'}
*Personal Assistance:* ${payload.assistance || 'To be discussed'}` : '';

      const formattedText = 
`*NEW TOUR ENQUIRY — SL MANGO EXOTIC TOURS*
----------------------------------------
*Tour Package:* ${tour.title} (${tour.duration})
*Collection:* ${tour.collection || (tour.isSilverPackage ? 'Silver Collection' : (tour.isGoldPackage ? 'Gold Collection' : 'Curated Private Journey'))}
*Client Name:* ${payload.name}
*Email:* ${payload.email}
*WhatsApp Number:* ${payload.phone}
*Country of Residence:* ${payload.country}
*Preferred Travel Date:* ${payload.dates}
*Party Size:* ${payload.adults}, ${payload.children}
*Preferred Guide Experience:* ${payload.guide}
*Preferred Accommodation:* ${payload.accommodation}${accDetailsBlock}

*Special Requests & Notes:*
${payload.requests}
----------------------------------------
(Sent via slmangoexotictours.com package booking engine)`;

      // Trigger honest handoff modal from forms.js
      if (typeof showSubmissionActionModal === 'function') {
        showSubmissionActionModal(payload, formattedText);
      } else {
        // Fallback directly to WhatsApp
        const waUrl = `https://wa.me/${SITE_CONFIG.contact.whatsappNumber}?text=${encodeURIComponent(formattedText)}`;
        window.open(waUrl, '_blank');
      }
    });

    // Clear errors on typing
    form.querySelectorAll('input, select, textarea').forEach(field => {
      field.addEventListener('input', () => {
        const group = field.closest('.form-group');
        if (group) group.classList.remove('has-error');
      });
    });
  }
}

function escapeHtml(text) {
  if (!text) return '';
  return text.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function escapeText(text) {
  if (!text) return '';
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
