/**
 * SL MANGO EXOTIC TOURS — CENTRALIZED INTERNATIONALIZATION (i18n) ENGINE
 *
 * Supports 12 languages: EN, DE, FR, ES, IT, RU, ZH, JA, HI, AR (RTL), CS, PL.
 * Features:
 * - Static HTML attribute translation (data-i18n, data-i18n-html, placeholder, title, alt, aria-label)
 * - Dynamic JS dataset overlay (TOURS_DATA, GALLERY_DATA, WONDERS, REVIEWS, ROADMAP)
 * - Safe fallback to English (never shows blank keys or undefined)
 * - localStorage persistence + first-visit browser detection + ?lang= URL preservation
 * - Arabic RTL layout & mixed-script font loading
 * - Accessible desktop & mobile language switcher dropdowns
 * - Dynamic SEO metadata, canonical & hreflang updates
 */
(function (window, document) {
  'use strict';

  const STORAGE_KEY = 'slmango_lang';
  const SUPPORTED_LANGUAGES = [
    { code: 'en', nativeName: 'English', short: 'EN', flag: '🇬🇧', dir: 'ltr' },
    { code: 'de', nativeName: 'Deutsch', short: 'DE', flag: '🇩🇪', dir: 'ltr' },
    { code: 'fr', nativeName: 'Français', short: 'FR', flag: '🇫🇷', dir: 'ltr' },
    { code: 'es', nativeName: 'Español', short: 'ES', flag: '🇪🇸', dir: 'ltr' },
    { code: 'it', nativeName: 'Italiano', short: 'IT', flag: '🇮🇹', dir: 'ltr' },
    { code: 'ru', nativeName: 'Русский', short: 'RU', flag: '🇷🇺', dir: 'ltr' },
    { code: 'zh', nativeName: '简体中文', short: 'ZH', flag: '🇨🇳', dir: 'ltr' },
    { code: 'ja', nativeName: '日本語', short: 'JA', flag: '🇯🇵', dir: 'ltr' },
    { code: 'hi', nativeName: 'हिन्दी', short: 'HI', flag: '🇮🇳', dir: 'ltr' },
    { code: 'ar', nativeName: 'العربية', short: 'AR', flag: '🇸🇦', dir: 'rtl' },
    { code: 'cs', nativeName: 'Čeština', short: 'CS', flag: '🇨🇿', dir: 'ltr' },
    { code: 'pl', nativeName: 'Polski', short: 'PL', flag: '🇵🇱', dir: 'ltr' }
  ];

  const LANG_MAP = {};
  SUPPORTED_LANGUAGES.forEach(l => { LANG_MAP[l.code] = l; });

  // Resolve project base URL cleanly from script tag
  let BASE_PATH = '';
  try {
    const scripts = document.querySelectorAll('script[src]');
    for (let i = scripts.length - 1; i >= 0; i--) {
      const src = scripts[i].getAttribute('src') || '';
      if (src.includes('js/i18n.js')) {
        BASE_PATH = src.replace(/js\/i18n\.js(?:\?.*)?$/, '');
        break;
      }
    }
  } catch (e) {}

  // Immutable English Snapshots (populated once before any mutation)
  let snapshotsTaken = false;
  let RAW_TOURS = null;
  let RAW_GALLERY = null;
  let RAW_MAP_COORDS = null;
  let RAW_WONDERS = null;
  let RAW_REVIEWS = null;
  let RAW_FLOATING = null;

  const loadedDicts = {};
  let activeLang = window.__INITIAL_LANG__ || 'en';
  if (!LANG_MAP[activeLang]) activeLang = 'en';

  let readyResolve;
  const readyPromise = new Promise(res => { readyResolve = res; });
  let domInitialized = false;
  let refreshHooks = [];

  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function ensureSnapshots() {
    if (snapshotsTaken) return;
    if (typeof window.TOURS_DATA !== 'undefined' && Array.isArray(window.TOURS_DATA)) {
      RAW_TOURS = cloneDeep(window.TOURS_DATA);
    }
    if (typeof window.GALLERY_DATA !== 'undefined' && Array.isArray(window.GALLERY_DATA)) {
      RAW_GALLERY = cloneDeep(window.GALLERY_DATA);
    }
    if (typeof window.MAP_COORDS !== 'undefined' && window.MAP_COORDS) {
      RAW_MAP_COORDS = cloneDeep(window.MAP_COORDS);
    }
    if (typeof window.WONDERS_OF_CEYLON_DATA !== 'undefined' && Array.isArray(window.WONDERS_OF_CEYLON_DATA)) {
      RAW_WONDERS = cloneDeep(window.WONDERS_OF_CEYLON_DATA);
    }
    if (typeof window.FLOATING_3D_REVIEWS !== 'undefined' && Array.isArray(window.FLOATING_3D_REVIEWS)) {
      RAW_REVIEWS = cloneDeep(window.FLOATING_3D_REVIEWS);
    }
    if (typeof window.FLOATING_3D_DESTINATIONS !== 'undefined' && Array.isArray(window.FLOATING_3D_DESTINATIONS)) {
      RAW_FLOATING = cloneDeep(window.FLOATING_3D_DESTINATIONS);
    }
    snapshotsTaken = true;
  }

  // Allow synchronous/script-tag loading seamlessly on file:// as well as fetch() on HTTP(S)
  const pendingScriptCallbacks = {};
  window.__registerTranslation = function (langCode, dictObj) {
    if (langCode && dictObj) {
      loadedDicts[langCode] = dictObj;
    }
    if (Array.isArray(pendingScriptCallbacks[langCode])) {
      pendingScriptCallbacks[langCode].forEach(cb => cb(dictObj));
      delete pendingScriptCallbacks[langCode];
    }
  };

  function loadScriptDictFallback(lang) {
    return new Promise((resolve) => {
      if (loadedDicts[lang]) return resolve(loadedDicts[lang]);
      pendingScriptCallbacks[lang] = pendingScriptCallbacks[lang] || [];
      pendingScriptCallbacks[lang].push(resolve);
      if (pendingScriptCallbacks[lang].length > 1) return; // already injecting
      const script = document.createElement('script');
      script.src = `${BASE_PATH}translations/${lang}.js`;
      script.async = true;
      script.onload = () => {
        if (!loadedDicts[lang] && pendingScriptCallbacks[lang]) {
          pendingScriptCallbacks[lang].forEach(cb => cb(null));
          delete pendingScriptCallbacks[lang];
        }
      };
      script.onerror = () => {
        if (pendingScriptCallbacks[lang]) {
          pendingScriptCallbacks[lang].forEach(cb => cb(null));
          delete pendingScriptCallbacks[lang];
        }
      };
      document.head.appendChild(script);
    });
  }

  async function fetchLanguageDict(lang) {
    if (loadedDicts[lang]) return loadedDicts[lang];

    // On file:// protocol, skip blocked fetch() and load translations/<lang>.js cleanly
    if (window.location.protocol !== 'file:') {
      const url = `${BASE_PATH}translations/${lang}.json`;
      try {
        const resp = await fetch(url, { cache: 'default' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        loadedDicts[lang] = data;
        return data;
      } catch (err) {
        // Fall through to .js script loader
      }
    }

    const scriptLoaded = await loadScriptDictFallback(lang);
    if (scriptLoaded) return scriptLoaded;

    if (lang !== 'en') return fetchLanguageDict('en');
    return null;
  }

  function loadScriptFonts(lang) {
    const families = {
      ar: 'Noto+Sans+Arabic:wght@400;500;600;700',
      hi: 'Noto+Sans+Devanagari:wght@400;500;600;700',
      zh: 'Noto+Sans+SC:wght@400;500;700',
      ja: 'Noto+Sans+JP:wght@400;500;700',
      ru: 'Noto+Sans:wght@400;500;600;700',
      cs: 'Noto+Sans:wght@400;500;600;700',
      pl: 'Noto+Sans:wght@400;500;600;700'
    };
    const fam = families[lang];
    if (!fam) return;
    const linkId = `i18n-font-${lang}`;
    if (document.getElementById(linkId)) return;
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${fam}&display=swap`;
    document.head.appendChild(link);
  }

  function getNested(obj, pathStr) {
    if (!obj || !pathStr) return undefined;
    const parts = pathStr.split('.');
    let cur = obj;
    for (let i = 0; i < parts.length; i++) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function interpolate(str, vars) {
    if (!vars || typeof str !== 'string') return str;
    return str.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, k) => (vars[k] !== undefined ? vars[k] : match));
  }

  function t(keyPath, fallback = '', vars = null) {
    const activeDict = loadedDicts[activeLang];
    const enDict = loadedDicts.en;
    let val;
    if (activeDict) {
      val = getNested(activeDict.dynamic || activeDict, keyPath);
      if (val === undefined) val = getNested(activeDict, keyPath);
    }
    if (val === undefined && enDict) {
      val = getNested(enDict.dynamic || enDict, keyPath);
      if (val === undefined) val = getNested(enDict, keyPath);
    }
    if (typeof val !== 'string' || !val) val = fallback || '';
    return vars ? interpolate(val, vars) : val;
  }

  function getPageSlug() {
    if (window.__PRESELECTED_TOUR__ || /\/tours\/[^/]+\/?$/i.test(window.location.pathname)) {
      return 'tour_details';
    }
    const file = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (!file || file === '/') return 'index';
    return file.replace('.html', '').replace(/-/g, '_');
  }

  function applyDomTranslations(dict) {
    const enDict = loadedDicts.en;
    const htmlMap = (dict && dict.html) || {};
    const enHtmlMap = (enDict && enDict.html) || {};

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      const val = htmlMap[k] || enHtmlMap[k];
      if (typeof val === 'string' && val.length > 0) {
        el.textContent = val;
      }
    });

    document.querySelectorAll('[data-i18n-html]').forEach(el => {
      const k = el.getAttribute('data-i18n-html');
      const val = htmlMap[k] || enHtmlMap[k];
      if (typeof val === 'string' && val.length > 0) {
        el.innerHTML = val;
      }
    });

    ['placeholder', 'title', 'alt', 'aria-label'].forEach(attr => {
      document.querySelectorAll(`[data-i18n-${attr}]`).forEach(el => {
        const k = el.getAttribute(`data-i18n-${attr}`);
        const val = htmlMap[k] || enHtmlMap[k];
        if (typeof val === 'string' && val.length > 0) {
          el.setAttribute(attr, val);
        }
      });
    });

    // Update current year span if reset by copyright data-i18n-html
    const yearEl = document.getElementById('current-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  function overlayDatasets(dict) {
    ensureSnapshots();
    const fallbackDict = loadedDicts.en || {};

    // 1. TOURS_DATA (overlay in place cleanly)
    if (RAW_TOURS && window.TOURS_DATA) {
      const localizedTours = (dict && dict.tours) || {};
      const enTours = fallbackDict.tours || {};
      window.TOURS_DATA.forEach((tour, idx) => {
        const orig = RAW_TOURS[idx];
        const lt = localizedTours[orig.slug] || enTours[orig.slug] || {};

        const simpleKeys = [
          'title', 'subtitle', 'collection', 'packageLevel', 'duration', 'durationNights',
          'category', 'badge', 'seoTitle', 'seoDescription', 'heroQuote', 'destinationsSummary',
          'pace', 'suitableFor', 'shortDescription', 'overview', 'routeOverview', 'exclusionsNote'
        ];
        simpleKeys.forEach(k => {
          if (lt[k] !== undefined) tour[k] = lt[k];
          else if (orig[k] !== undefined) tour[k] = orig[k];
        });

        ['activityBadges', 'highlights', 'inclusions', 'exclusions', 'importantTravelNotes'].forEach(arrK => {
          if (Array.isArray(lt[arrK]) && lt[arrK].length) tour[arrK] = lt[arrK].slice();
          else if (Array.isArray(orig[arrK])) tour[arrK] = orig[arrK].slice();
        });

        [
          'specialFeatures', 'honeymoonExperiences', 'personalCompanion',
          'accessibilityNotes', 'accommodationInfo', 'transportInfo',
          'guideOptions', 'faqs', 'enquiryConfig', 'communityGiving'
        ].forEach(objK => {
          if (lt[objK] !== undefined) tour[objK] = cloneDeep(lt[objK]);
          else if (orig[objK] !== undefined) tour[objK] = cloneDeep(orig[objK]);
        });

        // Localized roadmap stops labels if provided
        if (Array.isArray(orig.roadmapStops)) {
          const ltStops = Array.isArray(lt.roadmapStops) ? lt.roadmapStops : [];
          tour.roadmapStops = orig.roadmapStops.map((os, sIdx) => ({
            ...os,
            label: (ltStops[sIdx] && ltStops[sIdx].label) || os.label
          }));
        }

        // Days array
        if (Array.isArray(orig.days)) {
          const ltDays = Array.isArray(lt.days) ? lt.days : [];
          tour.days = orig.days.map((origDay, dIdx) => {
            const ld = ltDays.find(x => x.day === origDay.day) || ltDays[dIdx] || {};
            const mergedDay = cloneDeep(origDay);
            ['title', 'subtitle', 'destination', 'overnight', 'introduction', 'travelNotes', 'practicalNotes'].forEach(dk => {
              if (ld[dk] !== undefined) mergedDay[dk] = ld[dk];
            });
            if (Array.isArray(ld.optionalActivities)) mergedDay.optionalActivities = ld.optionalActivities.slice();
            if (Array.isArray(origDay.activities)) {
              const ldActs = Array.isArray(ld.activities) ? ld.activities : [];
              mergedDay.activities = origDay.activities.map((oa, aIdx) => {
                const la = ldActs[aIdx] || {};
                const actCopy = cloneDeep(oa);
                if (la.title) actCopy.title = la.title;
                if (la.timing) actCopy.timing = la.timing;
                if (la.description) actCopy.description = la.description;
                if (Array.isArray(oa.photos) && Array.isArray(la.photos)) {
                  actCopy.photos = oa.photos.map((op, pIdx) => ({
                    ...op,
                    caption: (la.photos[pIdx] && la.photos[pIdx].caption) || op.caption,
                    alt: (la.photos[pIdx] && la.photos[pIdx].alt) || op.alt
                  }));
                }
                return actCopy;
              });
            }
            if (Array.isArray(origDay.dayGallery) && Array.isArray(ld.dayGallery)) {
              mergedDay.dayGallery = origDay.dayGallery.map((og, gIdx) => ({
                ...og,
                caption: (ld.dayGallery[gIdx] && ld.dayGallery[gIdx].caption) || og.caption,
                alt: (ld.dayGallery[gIdx] && ld.dayGallery[gIdx].alt) || og.alt
              }));
            }
            return mergedDay;
          });
        }

        // Tour destinationGallery
        if (Array.isArray(orig.destinationGallery)) {
          const ldDg = Array.isArray(lt.destinationGallery) ? lt.destinationGallery : [];
          tour.destinationGallery = orig.destinationGallery.map((od, dgIdx) => {
            const ldg = ldDg[dgIdx] || {};
            return {
              ...od,
              title: ldg.title || od.title,
              categoryLabel: ldg.categoryLabel || od.categoryLabel,
              caption: ldg.caption || od.caption,
              alt: ldg.alt || od.alt
            };
          });
        }
      });
    }

    // 2. GALLERY_DATA
    if (RAW_GALLERY && window.GALLERY_DATA) {
      const locGal = (dict && dict.galleryData) || [];
      window.GALLERY_DATA.forEach((item, idx) => {
        const orig = RAW_GALLERY[idx];
        const lg = locGal.find(x => x.id === orig.id) || locGal[idx] || {};
        item.title = lg.title || orig.title;
        item.categoryLabel = lg.categoryLabel || orig.categoryLabel;
        item.location = lg.location || orig.location;
        item.alt = lg.alt || orig.alt;
        item.caption = lg.caption || orig.caption;
      });
    }

    // 3. FLOATING_3D_DESTINATIONS
    if (RAW_FLOATING && window.FLOATING_3D_DESTINATIONS) {
      const locFloat = (dict && dict.floatingDestinations) || [];
      window.FLOATING_3D_DESTINATIONS.forEach((item, idx) => {
        const orig = RAW_FLOATING[idx];
        const lf = locFloat.find(x => x.id === orig.id) || locFloat[idx] || {};
        item.title = lf.title || orig.title;
        item.region = lf.region || orig.region;
        item.pill = lf.pill || orig.pill;
        item.desc = lf.desc || orig.desc;
        item.caption = lf.caption || orig.caption;
      });
    }

    // 4. WONDERS_OF_CEYLON_DATA
    if (RAW_WONDERS && window.WONDERS_OF_CEYLON_DATA) {
      const locWonders = (dict && dict.wonders) || [];
      window.WONDERS_OF_CEYLON_DATA.forEach((item, idx) => {
        const orig = RAW_WONDERS[idx];
        const lw = locWonders.find(x => x.id === orig.id) || locWonders[idx] || {};
        item.name = lw.name || orig.name;
        item.categoryLabel = lw.categoryLabel || orig.categoryLabel;
        item.location = lw.location || orig.location;
        item.eyebrow = lw.eyebrow || orig.eyebrow;
        item.alt = lw.alt || orig.alt;
        item.desc = lw.desc || orig.desc;
        if (Array.isArray(lw.facts) && lw.facts.length === (orig.facts || []).length) {
          item.facts = cloneDeep(lw.facts);
        } else {
          item.facts = cloneDeep(orig.facts);
        }
      });
    }

    // 5. FLOATING_3D_REVIEWS
    if (RAW_REVIEWS && window.FLOATING_3D_REVIEWS) {
      const locRev = (dict && dict.reviews) || [];
      window.FLOATING_3D_REVIEWS.forEach((item, idx) => {
        const orig = RAW_REVIEWS[idx];
        const lr = locRev.find(x => x.id === orig.id) || locRev[idx] || {};
        item.countryName = lr.countryName || orig.countryName;
        item.sampleTag = lr.sampleTag || orig.sampleTag;
        item.aspect = lr.aspect || orig.aspect;
        item.quote = lr.quote || orig.quote;
        item.tourRoute = lr.tourRoute || orig.tourRoute;
      });
    }

    // 6. MAP_COORDS roadmap stops
    if (RAW_MAP_COORDS && window.MAP_COORDS) {
      const locStops = (dict && dict.roadmapStops) || {};
      Object.keys(RAW_MAP_COORDS).forEach(k => {
        const orig = RAW_MAP_COORDS[k];
        const ls = locStops[k] || {};
        if (window.MAP_COORDS[k]) {
          window.MAP_COORDS[k].label = ls.label || orig.label;
          window.MAP_COORDS[k].region = ls.region || orig.region;
        }
      });
    }
  }

  function updateSeoMetadata(lang, dict) {
    const slug = getPageSlug();
    const meta = (dict && dict.meta && dict.meta[slug]) || (loadedDicts.en && loadedDicts.en.meta && loadedDicts.en.meta[slug]);

    // Tour detail SEO is also updated by initTourDetailPage(); only set fallback/non-tour-detail metadata here
    if (slug !== 'tour_details' && meta) {
      if (meta.title) document.title = meta.title;
      const mDesc = document.querySelector('meta[name="description"]');
      if (mDesc && meta.description) mDesc.setAttribute('content', meta.description);
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle && meta.ogTitle) ogTitle.setAttribute('content', meta.ogTitle);
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc && meta.ogDescription) ogDesc.setAttribute('content', meta.ogDescription);
    }

    // Preserve query params (such as ?tour=...) or clean SEO paths cleanly inside canonical & hreflang tags
    try {
      const baseOrigin = 'https://slmangoexotictours.com';
      const fileName = (window.location.pathname.split('/').pop() || '');
      const cleanPath = window.__CANONICAL_PATH__ || ((fileName === 'index.html' || !fileName) ? '/' : `/${fileName}`);
      const params = new URLSearchParams(window.location.search);

      function buildUrlForLang(targetCode) {
        const p = new URLSearchParams(params.toString());
        if (targetCode) p.set('lang', targetCode);
        else p.delete('lang');
        const qs = p.toString();
        return `${baseOrigin}${cleanPath}${qs ? '?' + qs : ''}`;
      }

      const canonicalEl = document.querySelector('link[rel="canonical"]');
      if (canonicalEl) {
        canonicalEl.setAttribute('href', lang === 'en' ? buildUrlForLang(null) : buildUrlForLang(lang));
      }

      document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(link => {
        const hl = link.getAttribute('hreflang');
        if (hl === 'x-default') {
          link.setAttribute('href', buildUrlForLang(null));
        } else if (LANG_MAP[hl]) {
          link.setAttribute('href', buildUrlForLang(hl));
        }
      });
    } catch (e) {}
  }

  function updateLanguageUrlParam(lang) {
    try {
      const url = new URL(window.location.href);
      if (lang === 'en') url.searchParams.delete('lang');
      else url.searchParams.set('lang', lang);
      window.history.replaceState({}, '', url.toString());
    } catch (e) {}
  }

  function renderSwitcherControls() {
    const current = LANG_MAP[activeLang] || LANG_MAP.en;

    // 1. Desktop Switcher(s)
    document.querySelectorAll('[data-lang-switcher]').forEach(wrapper => {
      const btn = wrapper.querySelector('.lang-switcher-btn');
      const codeSpan = wrapper.querySelector('.lang-current-code');
      const dropdown = wrapper.querySelector('.lang-dropdown');
      if (!btn || !dropdown) return;

      btn.setAttribute('aria-label', t('langSwitcher.selectLanguage', 'Select website language'));
      dropdown.setAttribute('aria-label', t('langSwitcher.chooseLanguage', 'Choose Language'));
      if (codeSpan) {
        codeSpan.textContent = current.short;
      }

      dropdown.innerHTML = SUPPORTED_LANGUAGES.map(l => {
        const isSel = l.code === activeLang;
        return `
          <button type="button"
                  class="lang-option ${isSel ? 'is-selected' : ''}"
                  role="option"
                  data-lang-code="${l.code}"
                  aria-selected="${isSel ? 'true' : 'false'}"
                  lang="${l.code}"
                  dir="${l.dir}">
            <span class="lang-option-flag" aria-hidden="true">${l.flag}</span>
            <span class="lang-option-name">${l.nativeName}</span>
            <span class="lang-option-code">${l.short}</span>
          </button>
        `;
      }).join('');
    });

    // 2. Mobile Drawer Language Picker
    const mobileMount = document.getElementById('mobile-lang-switcher');
    if (mobileMount) {
      mobileMount.innerHTML = `
        <div class="mobile-lang-label">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="2" y1="12" x2="22" y2="12"></line>
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
          </svg>
          <span>${t('langSwitcher.languageLabel', 'Language')}</span>
        </div>
        <div class="mobile-lang-grid" role="listbox" aria-label="${t('langSwitcher.chooseLanguage', 'Choose Language')}">
          ${SUPPORTED_LANGUAGES.map(l => {
            const isSel = l.code === activeLang;
            return `
              <button type="button"
                      class="mobile-lang-option ${isSel ? 'is-selected' : ''}"
                      role="option"
                      data-lang-code="${l.code}"
                      aria-selected="${isSel ? 'true' : 'false'}"
                      lang="${l.code}"
                      dir="${l.dir}">
                <span aria-hidden="true">${l.flag}</span>
                <span>${l.nativeName}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    }
  }

  function closeAllDropdowns() {
    document.querySelectorAll('[data-lang-switcher]').forEach(w => {
      w.classList.remove('is-open');
      const b = w.querySelector('.lang-switcher-btn');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }

  function bindSwitcherEvents() {
    document.addEventListener('click', (e) => {
      const option = e.target.closest('[data-lang-code]');
      if (option) {
        const code = option.getAttribute('data-lang-code');
        closeAllDropdowns();
        // Also close mobile nav drawer if choosing language inside it
        const mobileNav = document.querySelector('.nav-menu.is-open');
        if (mobileNav && option.classList.contains('mobile-lang-option')) {
          const toggle = document.querySelector('.mobile-menu-toggle.is-active');
          if (toggle) toggle.click();
        }
        setLanguage(code, { userTriggered: true });
        return;
      }

      const btn = e.target.closest('.lang-switcher-btn');
      if (btn) {
        e.stopPropagation();
        const wrapper = btn.closest('[data-lang-switcher]');
        const willOpen = !wrapper.classList.contains('is-open');
        closeAllDropdowns();
        if (willOpen) {
          wrapper.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
          const activeOpt = wrapper.querySelector('.lang-option.is-selected') || wrapper.querySelector('.lang-option');
          if (activeOpt) setTimeout(() => activeOpt.focus(), 10);
        }
        return;
      }

      if (!e.target.closest('[data-lang-switcher]')) {
        closeAllDropdowns();
      }
    });

    // Keyboard Navigation
    document.addEventListener('keydown', (e) => {
      const openWrapper = document.querySelector('[data-lang-switcher].is-open');
      if (!openWrapper) return;
      const options = Array.from(openWrapper.querySelectorAll('.lang-option'));
      const currentIdx = options.indexOf(document.activeElement);

      if (e.key === 'Escape') {
        e.preventDefault();
        closeAllDropdowns();
        const btn = openWrapper.querySelector('.lang-switcher-btn');
        if (btn) btn.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = options[(currentIdx + 1) % options.length];
        if (next) next.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = options[(currentIdx - 1 + options.length) % options.length];
        if (prev) prev.focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        if (options[0]) options[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        if (options[options.length - 1]) options[options.length - 1].focus();
      }
    });
  }

  function refreshAllDynamicComponents() {
    // 1. Preserve UI state across live language switching
    const activeTourFilterEl = document.querySelector('.filter-btn.active[data-category]');
    const activeTourCat = activeTourFilterEl ? activeTourFilterEl.getAttribute('data-category') : 'all';

    const activeGalleryFilterEl = document.querySelector('.gallery-filter-btn.active[data-category]');
    const activeGalleryCat = activeGalleryFilterEl ? activeGalleryFilterEl.getAttribute('data-category') : 'all';

    const collapsedDays = Array.from(document.querySelectorAll('.itinerary-day-card.is-collapsed')).map(el => el.id);

    // 2. Refresh Core Components
    if (typeof window.initWondersOfCeylon === 'function') window.initWondersOfCeylon(true);
    if (typeof window.initFloating3DReviews === 'function') window.initFloating3DReviews(true);
    if (typeof window.initExecutiveFleet === 'function') window.initExecutiveFleet(true);
    if (typeof window.initHomeToursSection === 'function') window.initHomeToursSection();
    if (typeof window.initToursCatalog === 'function') {
      window.initToursCatalog(activeTourCat);
    }
    if (typeof window.initTourDetailPage === 'function') {
      window.initTourDetailPage();
      // Restore collapsed day cards cleanly
      collapsedDays.forEach(dayId => {
        const card = document.getElementById(dayId);
        if (card && typeof window.toggleDayCard === 'function' && !card.classList.contains('is-collapsed')) {
          window.toggleDayCard(card);
        }
      });
    } else if (typeof window.initSharedGalleryPreviews === 'function') {
      if (document.getElementById('moments-stream-mount') && typeof window.initMomentsStreamGallery === 'function') {
        window.initMomentsStreamGallery();
      }
      window.initFloating3DGallery(null, true);
    }

    if (typeof window.initGalleryPage === 'function') {
      window.initGalleryPage(activeGalleryCat);
    }

    refreshHooks.forEach(fn => {
      try { fn(activeLang); } catch (e) {}
    });
  }

  async function applyLanguage(lang, opts = {}) {
    if (!LANG_MAP[lang]) lang = 'en';
    activeLang = lang;

    const langMeta = LANG_MAP[lang];
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', langMeta.dir);
    loadScriptFonts(lang);

    // Always ensure English fallback dictionary is loaded alongside non-English active dict
    const dict = await fetchLanguageDict(lang);
    if (lang !== 'en' && !loadedDicts.en) {
      fetchLanguageDict('en'); // background prefetch fallback
    }

    if (dict) {
      overlayDatasets(dict);
      applyDomTranslations(dict);
      updateSeoMetadata(lang, dict);
    }

    renderSwitcherControls();

    if (opts.userTriggered) {
      try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
      updateLanguageUrlParam(lang);
      refreshAllDynamicComponents();
    }

    document.documentElement.classList.remove('i18n-loading');
    return lang;
  }

  async function setLanguage(lang, opts = { userTriggered: true }) {
    return applyLanguage(lang, opts);
  }

  async function init() {
    if (domInitialized) return readyPromise;
    domInitialized = true;
    bindSwitcherEvents();

    // Load initial language cleanly BEFORE dynamic JS renderers execute when possible
    await applyLanguage(activeLang, { userTriggered: false });
    readyResolve(activeLang);
    return activeLang;
  }

  // Expose public API
  const I18N_API = {
    SUPPORTED_LANGUAGES,
    getLanguage: () => activeLang,
    getDir: () => (LANG_MAP[activeLang] ? LANG_MAP[activeLang].dir : 'ltr'),
    setLanguage,
    t,
    ready: () => readyPromise,
    onLanguageChange: (fn) => { if (typeof fn === 'function') refreshHooks.push(fn); }
  };

  window.I18N = I18N_API;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { init(); });
  } else {
    init();
  }
})(window, document);
