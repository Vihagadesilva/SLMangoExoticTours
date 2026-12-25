/**
 * SL MANGO EXOTIC TOURS — GLOBAL APPLICATION SCRIPT
 * 
 * Handles global navigation, sticky header transitions, mobile menu drawer,
 * shared gallery preview rendering, toast notifications, and common utilities.
 */

const _appT = (path, fallback, vars) => (window.I18N && typeof window.I18N.t === 'function') ? window.I18N.t(path, fallback, vars) : fallback;

document.addEventListener('DOMContentLoaded', async () => {
  initBaseAnchorScroll();
  initHeader();
  initMobileNav();
  initHeroVideo();
  initFleetFilter();
  initCurrentYear();

  if (window.I18N && typeof window.I18N.ready === 'function') {
    await window.I18N.ready();
  }

  initWondersOfCeylon();
  initSharedGalleryPreviews();
  initFloating3DReviews();
  initHeroVideo(); // refresh video button aria/titles cleanly
});

/**
 * Ensures in-page hash links (#itinerary, #enquiry-section, etc.) stay on the
 * current page even when a clean-URL subpath page declares <base href="../../">.
 */
function initBaseAnchorScroll() {
  if (!document.querySelector('base')) return;
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    const targetEl = document.getElementById(href.slice(1));
    if (targetEl) {
      e.preventDefault();
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
}

/**
 * Sticky Header on Scroll
 */
function initHeader() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const handleScroll = () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll(); // Trigger initial state

  // Automatically synchronize active navigation indicator across pages
  updateActiveNavLink();
}

/**
 * Master Navbar: Automatically synchronizes active page underline indicator
 */
function updateActiveNavLink() {
  const path = window.location.pathname.toLowerCase();
  const navLinks = document.querySelectorAll('.nav-menu .nav-link');
  if (!navLinks.length) return;

  let currentPage = 'home';
  if (path.includes('tours.html') || path.includes('tour-details.html') || path.includes('/tours/')) {
    currentPage = 'tours';
  } else if (path.includes('services.html')) {
    currentPage = 'services';
  } else if (path.includes('gallery.html')) {
    currentPage = 'gallery';
  } else if (path.includes('about.html')) {
    currentPage = 'about';
  } else if (path.includes('contact.html')) {
    currentPage = 'contact';
  } else if (path.endsWith('/') || path.endsWith('index.html') || path === '') {
    currentPage = 'home';
  }

  navLinks.forEach(link => {
    const href = (link.getAttribute('href') || '').toLowerCase();
    let isMatch = false;

    if (currentPage === 'home' && (href === 'index.html' || href === './' || href === '/')) {
      isMatch = true;
    } else if (currentPage === 'tours' && href.includes('tours.html')) {
      isMatch = true;
    } else if (currentPage === 'services' && href.includes('services.html')) {
      isMatch = true;
    } else if (currentPage === 'gallery' && href.includes('gallery.html')) {
      isMatch = true;
    } else if (currentPage === 'about' && href.includes('about.html')) {
      isMatch = true;
    } else if (currentPage === 'contact' && href.includes('contact.html')) {
      isMatch = true;
    }

    if (isMatch) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    } else {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    }
  });
}

/**
 * Mobile Navigation Drawer & Backdrop
 */
function initMobileNav() {
  const toggleBtns = document.querySelectorAll('.mobile-menu-toggle');
  const navMenu = document.querySelector('.nav-menu');
  let backdrop = document.querySelector('.nav-backdrop');

  if (!toggleBtns.length || !navMenu) return;

  // Create backdrop element if not already in DOM
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);
  }

  const openMenu = () => {
    toggleBtns.forEach(btn => {
      btn.classList.add('is-active');
      btn.setAttribute('aria-expanded', 'true');
    });
    navMenu.classList.add('is-open');
    backdrop.classList.add('is-visible');
    document.body.classList.add('mobile-nav-open');
    document.documentElement.classList.add('mobile-nav-open');
  };

  const closeMenu = () => {
    toggleBtns.forEach(btn => {
      btn.classList.remove('is-active');
      btn.setAttribute('aria-expanded', 'false');
    });
    navMenu.classList.remove('is-open');
    backdrop.classList.remove('is-visible');
    document.body.classList.remove('mobile-nav-open');
    document.documentElement.classList.remove('mobile-nav-open');
  };

  toggleBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const isOpen = navMenu.classList.contains('is-open');
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });
  });

  backdrop.addEventListener('click', (e) => {
    e.preventDefault();
    closeMenu();
  });
  backdrop.addEventListener('touchstart', (e) => {
    closeMenu();
  }, { passive: true });

  // Prevent clicks inside navMenu from closing
  navMenu.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  // Close menu when clicking any nav link or drawer CTA
  navMenu.querySelectorAll('.nav-link, .mobile-drawer-cta').forEach(link => {
    link.addEventListener('click', () => {
      closeMenu();
    });
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navMenu.classList.contains('is-open')) {
      closeMenu();
    }
  });

  // Close on resize if transitioning above mobile breakpoint
  window.addEventListener('resize', () => {
    if (window.innerWidth > 991 && navMenu.classList.contains('is-open')) {
      closeMenu();
    }
  }, { passive: true });
}

/**
 * Curated Sri Lankan destinations for the Floating 3D Carousel
 */
const FLOATING_3D_DESTINATIONS = [
  {
    id: "3d-sigiriya",
    title: "Sigiriya Lion Rock Citadel",
    region: "Central Province",
    pill: "UNESCO World Heritage",
    image: "assets/images/destinations/sigiriya.jpg",
    desc: "A colossal 5th-century royal sky citadel rising 200 metres above emerald jungle canopies with ancient frescoes and landscaped water gardens.",
    caption: "The 5th-century royal sky fortress of King Kashyapa viewed through morning mist."
  },
  {
    id: "3d-ella",
    title: "The Nine Arch Bridge",
    region: "Central Highlands",
    pill: "Highland Pass",
    image: "assets/images/destinations/ella.jpg",
    desc: "Iconic colonial stone viaduct engineering hidden deep within the verdant tea valleys and mountain forests of Demodara.",
    caption: "Colonial stone engineering hidden deep within the verdant hills of Demodara."
  },
  {
    id: "3d-galle",
    title: "Galle Fort Ramparts",
    region: "Southern Coast",
    pill: "Colonial Bastion",
    image: "assets/images/destinations/galle.jpg",
    desc: "400-year-old living maritime fortifications enclosing cobblestone alleys, artisan studios, and panoramic Indian Ocean bastions.",
    caption: "17th-century Dutch maritime fortifications meeting the turquoise Indian Ocean."
  },
  {
    id: "3d-mirissa",
    title: "Coconut Tree Hill",
    region: "Southern Coast",
    pill: "Coastal Haven",
    image: "assets/images/destinations/mirissa.jpg",
    desc: "Picturesque red-earth bluff crowned by curving coconut palms overlooking the turquoise surf and golden beaches of Mirissa Bay.",
    caption: "Iconic ocean promontory overlooking the breaking surf of Mirissa Bay."
  },
  {
    id: "3d-nuwara-eliya",
    title: "Nuwara Eliya Tea Terraces",
    region: "Central Highlands",
    pill: "Ceylon Tea Country",
    image: "assets/images/destinations/nuwara-eliya.jpg",
    desc: "Cool mountain cloud forests wrapped in velvet emerald estates where pure Ceylon tea leaves are hand-plucked in morning mist.",
    caption: "High-grown Ceylon tea estates where the world's most aromatic tea leaves are nurtured."
  },
  {
    id: "3d-yala",
    title: "Wild Leopard in Yala",
    region: "Southern Province",
    pill: "Wildlife Safari",
    image: "assets/images/destinations/yala.jpg",
    desc: "Dry-zone forest and coastal scrublands hosting the world's highest density of wild leopards, Asian elephants, and sloth bears.",
    caption: "Panthera pardus kotiya, the apex predator of the island, camouflaged on a sunlit rock."
  },
  {
    id: "3d-train",
    title: "Highland Mountain Railway",
    region: "Kandy to Ella",
    pill: "Scenic Rail Journey",
    image: "assets/images/destinations/scenic-train.jpg",
    desc: "The world-famous scenic blue train journey curving through dramatic mountain ridges, eucalyptus cloud forests, and tea hills.",
    caption: "The world-famous rail route climbing through misty cloud forests and cascading waterfalls."
  }
];

/**
 * Initializes and mounts the Floating Cinematic 3D Horizontal Gallery Carousel
 */
function initFloating3DGallery(customItems, forceRefresh = false) {
  const mounts = document.querySelectorAll('.floating-3d-gallery-mount, .shared-gallery-preview-mount');
  if (!mounts.length) return;

  const rawItems = (Array.isArray(customItems) && customItems.length)
    ? customItems
    : (window.activeTourDestinationGallery && window.activeTourDestinationGallery.length)
      ? window.activeTourDestinationGallery
      : FLOATING_3D_DESTINATIONS;

  const items = rawItems.map(item => ({
    title: item.title,
    region: item.region || item.categoryLabel || _appT('gallery3d.defaultRegion', 'Sri Lanka'),
    pill: item.pill || item.category || _appT('gallery3d.defaultPill', 'Scenic Highlight'),
    desc: item.desc || item.caption || '',
    image: item.image || item.thumb || item.src,
    alt: item.alt || item.title
  }));
  const total = items.length;

  mounts.forEach(mount => {
    // Prevent duplicate mounting if already initialized unless forced
    if (mount.querySelector('.gallery-3d-stage')) {
      if (!forceRefresh && !customItems) return;
      mount.innerHTML = '';
    }

    let activeIndex = 0;
    let autoplayTimer = null;
    let isDragging = false;
    let dragStartX = 0;
    let dragDeltaX = 0;

    // Create 3D Stage Markup
    const stage = document.createElement('div');
    stage.className = 'gallery-3d-stage';
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-roledescription', 'carousel');
    stage.setAttribute('aria-label', _appT('gallery3d.regionAria', 'Sri Lanka Floating 3D Destination Gallery'));
    stage.tabIndex = 0;

    stage.innerHTML = `
      <button class="gallery-3d-nav-btn gallery-3d-nav-prev" aria-label="${_appT('gallery3d.prevDest', 'Previous destination')}" title="${_appT('gallery3d.prevDest', 'Previous destination')}">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </button>

      <div class="gallery-3d-viewport"></div>

      <button class="gallery-3d-nav-btn gallery-3d-nav-next" aria-label="${_appT('gallery3d.nextDest', 'Next destination')}" title="${_appT('gallery3d.nextDest', 'Next destination')}">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </button>

      <div class="gallery-3d-pagination" role="tablist" aria-label="${_appT('gallery3d.slidesAria', 'Destination slides')}"></div>
    `;

    const viewport = stage.querySelector('.gallery-3d-viewport');
    const pagination = stage.querySelector('.gallery-3d-pagination');
    const prevBtn = stage.querySelector('.gallery-3d-nav-prev');
    const nextBtn = stage.querySelector('.gallery-3d-nav-next');

    // Build Cards & Pagination Dots
    items.forEach((item, index) => {
      // 1. Card
      const card = document.createElement('article');
      card.className = 'gallery-3d-card';
      card.setAttribute('data-index', index);
      card.setAttribute('aria-label', `${item.title} — ${item.region}`);

      card.innerHTML = `
        <div class="gallery-3d-card-inner">
          <div class="gallery-3d-media-frame">
            <img src="${item.image}" alt="${item.title}" loading="lazy" width="400" height="520">
            <div class="gallery-3d-overlay"></div>
          </div>

          <div class="gallery-3d-badge-row">
            <span class="gallery-3d-tag">${item.region}</span>
            <span class="gallery-3d-pill">${item.pill}</span>
          </div>

          <div class="gallery-3d-content">
            <h3 class="gallery-3d-title">${item.title}</h3>
            <p class="gallery-3d-desc">${item.desc}</p>
            <div class="gallery-3d-footer">
              <span class="gallery-3d-action-btn" role="button" tabindex="0">
                <span>${_appT('gallery3d.viewFullPhoto', 'View Full Photo')}</span>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14M12 5l7 7-7 7"/>
                </svg>
              </span>
            </div>
          </div>
        </div>
      `;

      viewport.appendChild(card);

      // 2. Pagination Dot
      const dot = document.createElement('button');
      dot.className = `gallery-3d-dot ${index === 0 ? 'is-active' : ''}`;
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Go to destination ${index + 1}: ${item.title}`);
      dot.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
      dot.addEventListener('click', () => goTo(index));
      pagination.appendChild(dot);
    });

    const cardElements = viewport.querySelectorAll('.gallery-3d-card');
    const dotElements = pagination.querySelectorAll('.gallery-3d-dot');

    /**
     * Compute and apply 3D positions, rotations, scaling, and z-indices
     */
    function updateTransforms(tiltX = 0, tiltY = 0) {
      const isMobile = window.innerWidth <= 768;
      const spacingX = isMobile ? 74 : 64;
      const depthZ = isMobile ? 80 : 110;
      const rotY = isMobile ? 14 : 18;

      cardElements.forEach((card, i) => {
        let diff = i - activeIndex;

        // Circular loop offset calculation
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;

        const absDiff = Math.abs(diff);

        if (absDiff === 0) {
          // Center Active Card
          card.style.transform = `translateX(0%) translateZ(0px) scale(1)`;
          card.style.opacity = '1';
          card.style.zIndex = '12';
          card.style.filter = 'none';
          card.style.pointerEvents = 'auto';
          card.classList.add('is-active');
          card.setAttribute('aria-hidden', 'false');
        } else if (absDiff === 1) {
          // Immediate Flanking Cards
          const translateX = diff * spacingX;
          const rotateAngle = -diff * rotY;
          card.style.transform = `translateX(${translateX}%) translateZ(-${depthZ}px) rotateY(${rotateAngle}deg) scale(0.88)`;
          card.style.opacity = isMobile ? '0.65' : '0.78';
          card.style.zIndex = '8';
          card.style.filter = 'brightness(0.85)';
          card.style.pointerEvents = 'auto';
          card.classList.remove('is-active');
          card.setAttribute('aria-hidden', 'false');
        } else if (absDiff === 2) {
          // Secondary Flanking Cards
          const translateX = diff * (spacingX * 1.85);
          const rotateAngle = -diff * (rotY * 1.6);
          card.style.transform = `translateX(${translateX}%) translateZ(-${depthZ * 2}px) rotateY(${rotateAngle}deg) scale(0.76)`;
          card.style.opacity = isMobile ? '0' : '0.35';
          card.style.zIndex = '4';
          card.style.filter = 'brightness(0.65)';
          card.style.pointerEvents = isMobile ? 'none' : 'auto';
          card.classList.remove('is-active');
          card.setAttribute('aria-hidden', isMobile ? 'true' : 'false');
        } else {
          // Beyond visible horizon
          const dir = diff > 0 ? 1 : -1;
          card.style.transform = `translateX(${dir * 220}%) translateZ(-350px) scale(0.6)`;
          card.style.opacity = '0';
          card.style.zIndex = '1';
          card.style.pointerEvents = 'none';
          card.classList.remove('is-active');
          card.setAttribute('aria-hidden', 'true');
        }
      });

      // Update Pagination Dots
      dotElements.forEach((dot, idx) => {
        const isActive = idx === activeIndex;
        dot.classList.toggle('is-active', isActive);
        dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
    }

    function goTo(index) {
      activeIndex = (index + total) % total;
      updateTransforms();
    }

    function next() {
      goTo(activeIndex + 1);
    }

    function prev() {
      goTo(activeIndex - 1);
    }

    // Card Click: if active, open Lightbox; if flanking, center card
    cardElements.forEach((card, idx) => {
      card.addEventListener('click', (e) => {
        if (idx === activeIndex) {
          const item = items[idx];
          if (typeof openLightbox === 'function') {
            openLightbox(item.image, item.title, item.caption);
          }
        } else {
          e.preventDefault();
          goTo(idx);
        }
      });

      // Action button inside card
      const actionBtn = card.querySelector('.gallery-3d-action-btn');
      if (actionBtn) {
        actionBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const item = items[idx];
          if (typeof openLightbox === 'function') {
            openLightbox(item.image, item.title, item.caption);
          }
        });
      }
    });

    // Arrow Button Handlers
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      prev();
      pauseAutoplayBriefly();
    });

    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      next();
      pauseAutoplayBriefly();
    });

    // Keyboard Arrow Navigation
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
        pauseAutoplayBriefly();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
        pauseAutoplayBriefly();
      }
    });

    // Touch & Pointer Drag Gestures
    viewport.addEventListener('pointerdown', (e) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragDeltaX = 0;
      stopAutoplay();
    });

    viewport.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      dragDeltaX = e.clientX - dragStartX;
    });

    const handlePointerEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      if (dragDeltaX > 40) {
        prev();
      } else if (dragDeltaX < -40) {
        next();
      }
      pauseAutoplayBriefly();
    };

    viewport.addEventListener('pointerup', handlePointerEnd);
    viewport.addEventListener('pointercancel', handlePointerEnd);

    stage.addEventListener('mouseleave', startAutoplay);

    stage.addEventListener('mouseenter', stopAutoplay);
    stage.addEventListener('focusin', stopAutoplay);
    stage.addEventListener('focusout', startAutoplay);

    // Autoplay Engine (5.5s intervals)
    function startAutoplay() {
      stopAutoplay();
      autoplayTimer = setInterval(next, 5500);
    }

    function stopAutoplay() {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    }

    function pauseAutoplayBriefly() {
      stopAutoplay();
      clearTimeout(window.__gallery3dPauseTimeout);
      window.__gallery3dPauseTimeout = setTimeout(startAutoplay, 7000);
    }

    // Responsive window resize
    window.addEventListener('resize', () => {
      updateTransforms();
    }, { passive: true });

    // Mount to DOM
    mount.innerHTML = '';
    mount.appendChild(stage);

    // Initial 3D positioning & autoplay startup
    updateTransforms();
    startAutoplay();
  });
}

/**
 * Homepage "Authentic Sri Lankan Moments" Opposing 3D Photography Streams
 * Reuses verified local destination photography (zero watermarks, zero duplicates on disk).
 */
const MOMENTS_STREAM_UPPER = [
  {
    id: "moment-diyaluma",
    title: "Diyaluma Falls",
    location: "Koslanda, Uva Province",
    image: "assets/images/experiences/diyaluma-falls.jpg",
    alt: "Diyaluma Falls cascading over lush green cliffs in morning mist",
    caption: "Sri Lanka's second-highest waterfall surrounded by emerald highland forest.",
    size: "sm",
    pose: "pose-a",
    float: "moments-card--float"
  },
  {
    id: "moment-tea",
    title: "Nuwara Eliya Tea Terraces",
    location: "Central Highlands",
    image: "assets/images/destinations/nuwara-eliya.jpg",
    alt: "Terraced green Ceylon tea plantations in Nuwara Eliya under blue skies",
    caption: "Rolling emerald tea slopes producing pure high-grown Ceylon tea.",
    size: "md",
    pose: "pose-b"
  },
  {
    id: "moment-sigiriya",
    title: "Sigiriya Rock Fortress",
    location: "Sigiriya, Central Province",
    image: "assets/images/destinations/sigiriya.jpg",
    alt: "Ancient Sigiriya Lion Rock Fortress rising above green palace gardens",
    caption: "The iconic 5th-century UNESCO sky citadel framed by royal water gardens.",
    size: "lg",
    pose: "pose-c",
    float: "moments-card--float-alt"
  },
  {
    id: "moment-nine-arch",
    title: "Nine Arch Bridge",
    location: "Ella, Central Highlands",
    image: "assets/images/tours/ceylon-romance/ella-nine-arch-bridge.jpg",
    alt: "Blue passenger train crossing the historic Nine Arch Bridge in Ella",
    caption: "Colonial stone arches spanning dense forest as the hill-country train passes by.",
    size: "md",
    pose: "pose-d"
  },
  {
    id: "moment-galle",
    title: "Galle Fort Lighthouse",
    location: "Galle, Southern Coast",
    image: "assets/images/destinations/galle.jpg",
    alt: "Historic white lighthouse and palm trees on Galle Fort ramparts",
    caption: "17th-century coastal fortifications beside the turquoise Indian Ocean.",
    size: "sm",
    pose: "pose-e",
    float: "moments-card--float"
  },
  {
    id: "moment-horton",
    title: "Horton Plains Highlands",
    location: "Central Highlands",
    image: "assets/images/destinations/horton-plains.jpg",
    alt: "Misty mountain escarpment and valleys at World's End, Horton Plains",
    caption: "Dramatic cloud-forest cliffs opening above the southern valleys.",
    size: "md",
    pose: "pose-f"
  },
  {
    id: "moment-guest-airport",
    title: "Airport Arrival Welcome",
    location: "Bandaranaike International Airport",
    image: "assets/images/gallery/guests/airport-welcome-group.jpg",
    alt: "SL Mango Exotic Tours guide welcoming international travellers at Sri Lanka airport arrivals",
    caption: "Warm Sri Lankan welcome as our guided international group begins their island tour.",
    size: "md",
    pose: "pose-b",
    float: "moments-card--float"
  },
  {
    id: "moment-guest-dambulla",
    title: "Dambulla Temple Guided Visit",
    location: "Dambulla, Central Province",
    image: "assets/images/gallery/guests/dambulla-temple-group.jpg",
    alt: "National Tour Guide and international guests outside Dambulla Cave Temple",
    caption: "Exploring the ancient Dambulla Cave Sanctuary alongside Buddhist monks and local hosts.",
    size: "md",
    pose: "pose-d"
  }
];

const MOMENTS_STREAM_LOWER = [
  {
    id: "moment-guest-liptons",
    title: "Guests at Lipton's Seat",
    location: "Haputale, Hill Country",
    image: "assets/images/gallery/guests/liptons-seat-flag-group.jpg",
    alt: "Guide and international travellers holding the Sri Lankan flag at Lipton's Seat",
    caption: "Celebrating misty tea-country views at Lipton's Seat with our guided guests.",
    size: "md",
    pose: "pose-c",
    float: "moments-card--float"
  },
  {
    id: "moment-guest-safari",
    title: "4x4 Safari Convoy with Guests",
    location: "Minneriya & Kaudulla",
    image: "assets/images/gallery/guests/safari-jeeps-convoy-guests.jpg",
    alt: "Row of 4x4 safari jeeps with international guests exploring Sri Lankan wildlife",
    caption: "Private 4x4 wildlife safari convoy with visiting travellers from around the world.",
    size: "md",
    pose: "pose-a"
  },
  {
    id: "moment-leopard",
    title: "Wild Sri Lankan Leopard",
    location: "Yala National Park",
    image: "assets/images/destinations/yala-leopard.jpg",
    alt: "Wild Sri Lankan leopard resting calmly amid dry-zone foliage",
    caption: "Panthera pardus kotiya observed in its natural Sri Lankan dry-zone habitat.",
    size: "md",
    pose: "pose-e",
    float: "moments-card--float-alt"
  },
  {
    id: "moment-coconut-hill",
    title: "Coconut Tree Hill",
    location: "Mirissa, Southern Coast",
    image: "assets/images/destinations/mirissa.jpg",
    alt: "Curving coconut palms crowning a coastal red-earth bluff in Mirissa",
    caption: "Scenic palm-lined promontory overlooking Mirissa Bay.",
    size: "sm",
    pose: "pose-a"
  },
  {
    id: "moment-kandy",
    title: "Temple of the Sacred Tooth Relic",
    location: "Kandy, Central Province",
    image: "assets/images/destinations/kandy.jpg",
    alt: "Sri Dalada Maligawa temple complex reflecting in Kandy Lake",
    caption: "The revered royal Buddhist sanctuary beside tranquil Kandy Lake.",
    size: "lg",
    pose: "pose-c",
    float: "moments-card--float"
  },
  {
    id: "moment-elephants",
    title: "Wild Elephants in Minneriya",
    location: "Minneriya, North Central Province",
    image: "assets/images/destinations/minneriya-elephants.jpg",
    alt: "Herd of wild Asian elephants grazing on open grasslands in Minneriya",
    caption: "Iconic Sri Lankan elephant herds gathering across open reservoir plains.",
    size: "md",
    pose: "pose-b"
  },
  {
    id: "moment-beach",
    title: "Mirissa Bay Coastline",
    location: "Mirissa, Southern Coast",
    image: "assets/images/tours/ceylon-romance/mirissa-beach-palms.jpg",
    alt: "Golden beach and palm-fringed turquoise cove on Sri Lanka's southern coast",
    caption: "Warm ocean breezes and unspoiled sandy coves along the southern shore.",
    size: "sm",
    pose: "pose-d",
    float: "moments-card--float-alt"
  },
  {
    id: "moment-ella-valley",
    title: "Ella Valley & Mountain Rail",
    location: "Demodara, Ella",
    image: "assets/images/destinations/ella.jpg",
    alt: "Wide panoramic view of a blue train winding across green valleys in Ella",
    caption: "Emerald hills and tea valleys unfolding around Demodara and Ella.",
    size: "md",
    pose: "pose-f"
  }
];

function initMomentsStreamGallery() {
  const mount = document.getElementById('moments-stream-mount');
  if (!mount) return;

  const allItems = [...MOMENTS_STREAM_UPPER, ...MOMENTS_STREAM_LOWER];

  function buildCardMarkup(item, globalIndex, isClone) {
    const sizeCls = `moments-card--${item.size || 'md'}`;
    const poseCls = `moments-card--${item.pose || 'pose-b'}`;
    const floatCls = item.float ? ` ${item.float}` : '';
    const cloneCls = isClone ? ' is-clone' : '';
    const ariaAttrs = isClone
      ? 'aria-hidden="true" tabindex="-1"'
      : `aria-label="Open photograph: ${item.title} — ${item.location}"`;
    const altText = isClone ? '' : item.alt;

    return `
      <button
        type="button"
        class="moments-card ${sizeCls} ${poseCls}${floatCls}${cloneCls}"
        data-id="${item.id}"
        data-lightbox-index="${globalIndex}"
        ${ariaAttrs}
      >
        <img
          src="${item.image}"
          alt="${altText}"
          class="moments-card-img"
          loading="lazy"
          decoding="async"
          width="480"
          height="320"
        >
        <span class="moments-card-caption">${item.title}</span>
      </button>
    `;
  }

  const upperSetA = MOMENTS_STREAM_UPPER.map((item, i) => buildCardMarkup(item, i, false)).join('');
  const upperSetB = MOMENTS_STREAM_UPPER.map((item, i) => buildCardMarkup(item, i, true)).join('');
  const lowerOffset = MOMENTS_STREAM_UPPER.length;
  const lowerSetA = MOMENTS_STREAM_LOWER.map((item, i) => buildCardMarkup(item, lowerOffset + i, false)).join('');
  const lowerSetB = MOMENTS_STREAM_LOWER.map((item, i) => buildCardMarkup(item, lowerOffset + i, true)).join('');

  mount.innerHTML = `
    <div class="moments-stream-viewport">
      <div class="moments-stream-direction-hint" aria-hidden="true">
        <svg viewBox="0 0 64 16" width="54" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="2" y1="8" x2="60" y2="8"></line>
          <polyline points="54 2 61 8 54 14"></polyline>
        </svg>
      </div>

      <div class="moments-stream-row moments-stream-row--upper" aria-label="Upper Sri Lankan photography stream">
        <div class="moments-stream-track">
          ${upperSetA}
          ${upperSetB}
        </div>
      </div>

      <div class="moments-stream-row moments-stream-row--lower" aria-label="Lower Sri Lankan photography stream">
        <div class="moments-stream-track">
          ${lowerSetA}
          ${lowerSetB}
        </div>
      </div>

      <div class="moments-stream-direction-hint moments-stream-direction-hint--left" aria-hidden="true">
        <svg viewBox="0 0 64 16" width="54" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="62" y1="8" x2="4" y2="8"></line>
          <polyline points="10 2 3 8 10 14"></polyline>
        </svg>
      </div>
    </div>
  `;

  mount.querySelectorAll('.moments-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-lightbox-index'), 10);
      if (isNaN(idx) || !allItems[idx]) return;
      if (typeof openLightboxByIndex === 'function') {
        openLightboxByIndex(idx, allItems);
      } else if (typeof openLightbox === 'function') {
        const item = allItems[idx];
        openLightbox(item.image, item.title, item.caption || item.location);
      }
    });
  });
}

/**
 * Shared Gallery Preview initializer (bridges to 3D carousel or homepage streams)
 */
function initSharedGalleryPreviews() {
  initMomentsStreamGallery();
  initFloating3DGallery();
}

if (typeof window !== 'undefined') {
  window.FLOATING_3D_DESTINATIONS = FLOATING_3D_DESTINATIONS;
  window.initFloating3DGallery = initFloating3DGallery;
  window.initMomentsStreamGallery = initMomentsStreamGallery;
  window.initSharedGalleryPreviews = initSharedGalleryPreviews;
}

/**
 * Curated Collection of Sri Lanka's 12 Most Famous Attractions
 * "The Wonders of Ceylon" Editorial Travel Journal
 */
const WONDERS_OF_CEYLON_DATA = [
  {
    id: "sigiriya",
    number: "01",
    name: "Sigiriya Rock Fortress",
    category: "heritage",
    categoryLabel: "Heritage",
    location: "Central Province (Matale District)",
    eyebrow: "5th-Century Ancient Sky Citadel",
    image: "assets/images/destinations/sigiriya.jpg",
    alt: "Sigiriya Lion Rock Citadel rising above emerald forests",
    desc: "An astonishing 200-metre sheer granite column transformed by King Kashyapa in the 5th century into an audacious royal citadel, featuring ancient frescoes, polished mirror walls, and landscaped pleasure water gardens.",
    facts: [
      { value: "200 Metres", label: "CITADEL HEIGHT" },
      { value: "477–495 CE", label: "ERA FOUNDED" },
      { value: "UNESCO", label: "WORLD HERITAGE" }
    ],
    link: "tours.html?destination=sigiriya"
  },
  {
    id: "kandy-tooth",
    number: "02",
    name: "Temple of the Sacred Tooth Relic",
    category: "temples",
    categoryLabel: "Temples",
    location: "Central Province (Kandy)",
    eyebrow: "Sacred Shrine of the Buddha's Relic",
    image: "assets/images/destinations/kandy.jpg",
    alt: "Temple of the Sacred Tooth Relic beside Kandy Lake",
    desc: "Sri Lanka's most venerated Buddhist pilgrimage site, nestled beside tranquil Kandy Lake, preserving the sacred left canine tooth relic of Gautama Buddha within seven gold, jewel-encrusted reliquaries.",
    facts: [
      { value: "Sri Dalada", label: "SINHALESE NAME" },
      { value: "Last Kingdom", label: "ROYAL CAPITAL" },
      { value: "UNESCO", label: "WORLD HERITAGE" }
    ],
    link: "tours.html?destination=kandy"
  },
  {
    id: "nine-arch",
    number: "03",
    name: "Nine Arch Bridge, Ella",
    category: "mountains",
    categoryLabel: "Mountains",
    location: "Uva Province (Demodara, Ella)",
    eyebrow: "Iconic Colonial Viaduct in Cloud Forest",
    image: "assets/images/destinations/ella.jpg",
    alt: "Colonial stone Nine Arch Bridge curving through tea hills in Ella",
    desc: "A triumph of early 20th-century colonial railway engineering constructed entirely of hand-hewn stone, brick, and cement without structural steel, curving gracefully 300 feet through verdant mountain tea forests.",
    facts: [
      { value: "300 Feet", label: "SPAN LENGTH" },
      { value: "1921 CE", label: "COMMISSION YEAR" },
      { value: "Demodara Loop", label: "HIGHLAND RAIL" }
    ],
    link: "tours.html?destination=ella"
  },
  {
    id: "galle-fort",
    number: "04",
    name: "Galle Fort and Lighthouse",
    category: "heritage",
    categoryLabel: "Heritage",
    location: "Southern Province (Galle Bay)",
    eyebrow: "17th-Century Living Maritime Bastion",
    image: "assets/images/destinations/galle.jpg",
    alt: "Galle Fort Lighthouse and historic Dutch ocean ramparts",
    desc: "A living 400-year-old European maritime fortress where massive coral-stone ramparts and an iconic 1939 lighthouse enclose cobblestone alleys, Dutch colonial villas, and panoramic Indian Ocean bastions.",
    facts: [
      { value: "1663 CE", label: "DUTCH FORTRESS" },
      { value: "14 Bastions", label: "STONE DEFENSES" },
      { value: "UNESCO", label: "WORLD HERITAGE" }
    ],
    link: "tours.html?destination=galle"
  },
  {
    id: "dambulla",
    number: "05",
    name: "Dambulla Cave Temple",
    category: "temples",
    categoryLabel: "Temples",
    location: "Central Province (Matale District)",
    eyebrow: "Ancient Rock Cave Monasteries",
    image: "assets/images/destinations/dambulla.jpg",
    alt: "Dambulla Rock Cave Temple sanctuary and statues",
    desc: "The largest and best-preserved cave monastery complex in Sri Lanka, spanning five sanctuaries beneath a towering 160-metre rock overhang, housing 157 sacred statues and 2,100 square metres of vibrant ceiling murals.",
    facts: [
      { value: "5 Sanctuaries", label: "CAVE MONASTERIES" },
      { value: "1st Century BCE", label: "FOUNDING ERA" },
      { value: "UNESCO", label: "WORLD HERITAGE" }
    ],
    link: "tours.html?destination=dambulla"
  },
  {
    id: "adams-peak",
    number: "06",
    name: "Adam’s Peak (Sri Pada)",
    category: "mountains",
    categoryLabel: "Mountains",
    location: "Sabaragamuwa Province (Central Highlands)",
    eyebrow: "Sacred Mountain of the Sacred Footprint",
    image: "assets/images/destinations/adams-peak.jpg",
    alt: "Adam's Peak Sri Pada conical mountain pyramid at sunrise above clouds",
    desc: "A holy 2,243-metre pyramid mountain sacred to Buddhists, Hindus, Muslims, and Christians, famous for nighttime pilgrimage climbs through cloud forests and the surreal triangular shadow cast at dawn.",
    facts: [
      { value: "2,243 Metres", label: "SUMMIT PEAK" },
      { value: "5,500 Steps", label: "PILGRIMAGE PATH" },
      { value: "Sri Pada", label: "SACRED FOOTPRINT" }
    ],
    link: "tours.html?destination=adams-peak"
  },
  {
    id: "yala",
    number: "07",
    name: "Yala National Park",
    category: "wildlife",
    categoryLabel: "Wildlife",
    location: "Southern & Uva Provinces",
    eyebrow: "Realm of the Wild Sri Lankan Leopard",
    image: "assets/images/destinations/yala-leopard.jpg",
    alt: "Wild Sri Lankan leopard resting calmly in Yala National Park",
    desc: "Sri Lanka's premier wildlife sanctuary combining dry-zone forest, coastal lagoons, and rocky outcrops, holding the highest recorded density of wild leopards on Earth alongside Asian elephants and sloth bears.",
    facts: [
      { value: "978 sq km", label: "PROTECTED LAND" },
      { value: "Panthera kotiya", label: "APEX PREDATOR" },
      { value: "Ruhuna Block 1", label: "SAFARI CORRIDOR" }
    ],
    link: "tours.html?destination=yala"
  },
  {
    id: "mirissa",
    number: "08",
    name: "Mirissa Beach",
    category: "beaches",
    categoryLabel: "Beaches",
    location: "Southern Province (Matara District)",
    eyebrow: "Golden Surf Bay & Coconut Tree Hill",
    image: "assets/images/destinations/mirissa.jpg",
    alt: "Coconut Tree Hill overlooking turquoise surf in Mirissa Bay",
    desc: "A picturesque crescent-shaped tropical bay famed for warm golden sand, iconic red-cliff promontories at Coconut Tree Hill, vibrant surf breaks, and world-class blue whale watching expeditions.",
    facts: [
      { value: "Blue Whales", label: "MARINE SAFARI" },
      { value: "Coconut Bluff", label: "PANORAMIC POINT" },
      { value: "Southern Coast", label: "SURF HAVEN" }
    ],
    link: "tours.html?destination=mirissa"
  },
  {
    id: "polonnaruwa",
    number: "09",
    name: "Polonnaruwa Ancient City",
    category: "heritage",
    categoryLabel: "Heritage",
    location: "North Central Province",
    eyebrow: "Medieval Royal Capital & Gal Vihara",
    image: "assets/images/destinations/polonnaruwa.jpg",
    alt: "Colossal rock-hewn Buddha statues at Gal Vihara in Polonnaruwa",
    desc: "The monumental 11th-century medieval kingdom of Sri Lanka, celebrated for royal audience pavilions, the vast Parakrama Samudra reservoir, and the monumental rock-carved Buddha masterpieces of Gal Vihara.",
    facts: [
      { value: "11th Century", label: "MEDIEVAL REALM" },
      { value: "Gal Vihara", label: "STONE MASTERPIECE" },
      { value: "UNESCO", label: "WORLD HERITAGE" }
    ],
    link: "tours.html?destination=polonnaruwa"
  },
  {
    id: "ruwanwelisaya",
    number: "10",
    name: "Ruwanwelisaya Stupa, Anuradhapura",
    category: "temples",
    categoryLabel: "Temples",
    location: "North Central Province (Anuradhapura)",
    eyebrow: "The Great Golden Miracle Stupa",
    image: "assets/images/destinations/anuradhapura.jpg",
    alt: "Ancient Ruwanwelisaya white dome stupa rising in Anuradhapura",
    desc: "A colossal, brilliant white architectural marvel rising 103 metres, commissioned by King Dutugemunu in 140 BCE, enshrining the largest collection of Buddha relics in the world behind an elephant-guarded wall.",
    facts: [
      { value: "103 Metres", label: "STUPA HEIGHT" },
      { value: "140 BCE", label: "KING DUTUGEMUNU" },
      { value: "UNESCO", label: "WORLD HERITAGE" }
    ],
    link: "tours.html?destination=anuradhapura"
  },
  {
    id: "horton-plains",
    number: "11",
    name: "Horton Plains and World’s End",
    category: "mountains",
    categoryLabel: "Mountains",
    location: "Central Highlands (Nuwara Eliya District)",
    eyebrow: "Highland Cloud Forest & Sheer Precipice",
    image: "assets/images/destinations/horton-plains.jpg",
    alt: "Dramatic vertical cliff precipice of World's End at Horton Plains plunging into valleys",
    desc: "A windswept protected plateau 2,100 metres above sea level with montane cloud forests, culminating at World's End—a breathtaking sheer vertical abyss plunging 870 metres into lush tea plantation valleys.",
    facts: [
      { value: "870 Metres", label: "VERTICAL DROP" },
      { value: "2,100 Metres", label: "PLATEAU ALTITUDE" },
      { value: "UNESCO", label: "CENTRAL HIGHLANDS" }
    ],
    link: "tours.html?destination=horton-plains"
  },
  {
    id: "ravana-falls",
    number: "12",
    name: "Ravana Falls",
    category: "waterfalls",
    categoryLabel: "Waterfalls",
    location: "Uva Province (Ella Wildlife Sanctuary)",
    eyebrow: "Cascading Mountain Torrent of Ancient Legend",
    image: "assets/images/tours/ceylon-romance/ella-ravana-falls.jpg",
    alt: "Ravana Falls cascading over granite tiers amidst lush Ella forests",
    desc: "One of Sri Lanka's widest and most dramatic cascades, tumbling 25 metres over concave granite rock tiers amidst lush mountain forests, steeped in the ancient Ramayana legend of King Ravana.",
    facts: [
      { value: "25 Metres", label: "WATERFALL DROP" },
      { value: "Tiered Granite", label: "GEOLOGICAL FORM" },
      { value: "Ramayana Epic", label: "HISTORIC LEGEND" }
    ],
    link: "tours.html?destination=ella"
  }
];

/**
 * Percentage (x, y) pin positions on assets/images/map/ceylon-3d-map.jpg (1152x864)
 */
const CEYLON_MAP_PINS = {
  'sigiriya':      { x: 57.7, y: 35.5 },
  'kandy-tooth':   { x: 47.5, y: 50.5 },
  'nine-arch':     { x: 63.0, y: 60.0 },
  'galle-fort':    { x: 32.5, y: 80.0 },
  'dambulla':      { x: 51.8, y: 41.2 },
  'adams-peak':    { x: 39.2, y: 44.2 },
  'yala':          { x: 74.8, y: 68.5 },
  'mirissa':       { x: 51.0, y: 85.5 },
  'polonnaruwa':   { x: 65.0, y: 38.5 },
  'ruwanwelisaya': { x: 42.7, y: 28.0 },
  'horton-plains': { x: 53.5, y: 67.0 },
  'ravana-falls':  { x: 38.6, y: 67.5 }
};

let _wondersState = {
  currentCategory: 'all',
  activeId: null,
  boundUi: false,
  boundTilt: false
};

/**
 * Initializes "The Wonders of Ceylon" Interactive 3D-Style Illustrated Map
 * Reuses WONDERS_OF_CEYLON_DATA (localized by i18n.js), category filters,
 * percentage-positioned gold pins, mouse-only tilt, and responsive card display.
 */
function initWondersOfCeylon(forceRefresh = false) {
  const root = document.getElementById('wonders-cmap');
  if (!root || typeof WONDERS_OF_CEYLON_DATA === 'undefined' || !WONDERS_OF_CEYLON_DATA.length) return;

  const view = root.querySelector('.cmap-view');
  const stage = root.querySelector('.cmap-stage');
  const list = root.querySelector('.cmap-list');
  const card = root.querySelector('.cmap-card');
  const filterBtns = document.querySelectorAll('#destinations .wonders-cat-btn');
  if (!view || !stage || !list || !card) return;

  const items = WONDERS_OF_CEYLON_DATA;
  if (!forceRefresh) {
    _wondersState.currentCategory = 'all';
    _wondersState.activeId = items[0].id;
  }

  function renderCard(place) {
    const imgEl = card.querySelector('.cmap-card-media img');
    const titleEl = card.querySelector('h3');
    const descEl = card.querySelector('p');
    const linkEl = card.querySelector('a');
    if (imgEl) {
      imgEl.src = place.image;
      imgEl.alt = place.alt || place.name;
    }
    if (titleEl) titleEl.textContent = place.name;
    if (descEl) descEl.textContent = place.desc;
    if (linkEl) linkEl.href = place.link || 'tours.html';
  }

  function scrollChipIntoList(chip) {
    if (!chip || chip.hidden || !list) return;
    const calm = typeof window.matchMedia === 'function' &&
                 window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = calm ? 'auto' : 'smooth';
    if (window.innerWidth < 768) {
      if (list.scrollWidth <= list.clientWidth + 2) return;
      const targetLeft = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2;
      list.scrollTo({ left: Math.max(0, targetLeft), behavior });
      return;
    }
    if (list.scrollHeight <= list.clientHeight + 2) return;
    const chipTop = chip.offsetTop;
    const chipBottom = chipTop + chip.offsetHeight;
    if (chipTop < list.scrollTop) {
      list.scrollTo({ top: Math.max(0, chipTop - 8), behavior });
    } else if (chipBottom > list.scrollTop + list.clientHeight) {
      list.scrollTo({ top: chipBottom - list.clientHeight + 8, behavior });
    }
  }

  function selectPlace(id, opts) {
    const place = items.find(p => p.id === id) || items[0];
    if (!place) return;
    _wondersState.activeId = place.id;
    renderCard(place);
    let activeChip = null;
    root.querySelectorAll('[data-id]').forEach(btn => {
      const isMatch = btn.dataset.id === place.id;
      btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      if (isMatch && btn.classList.contains('cmap-chip')) {
        activeChip = btn;
      }
    });
    if (!(opts && opts.skipScroll)) {
      scrollChipIntoList(activeChip);
    }
  }

  function buildPinsAndChips() {
    stage.querySelectorAll('.cmap-pin').forEach(el => el.remove());
    list.innerHTML = '';

    const cat = _wondersState.currentCategory || 'all';
    items.forEach(place => {
      const coords = CEYLON_MAP_PINS[place.id];
      if (!coords) return;
      const visible = cat === 'all' || place.category === cat;

      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'cmap-pin';
      pin.dataset.id = place.id;
      pin.dataset.category = place.category;
      pin.style.left = coords.x + '%';
      pin.style.top = coords.y + '%';
      pin.setAttribute('aria-label', place.name);
      pin.setAttribute('aria-pressed', place.id === _wondersState.activeId ? 'true' : 'false');
      pin.hidden = !visible;
      const tip = document.createElement('span');
      tip.textContent = place.name;
      pin.appendChild(tip);
      pin.addEventListener('click', () => selectPlace(place.id));
      stage.appendChild(pin);

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'cmap-chip';
      chip.dataset.id = place.id;
      chip.dataset.category = place.category;
      chip.setAttribute('role', 'tab');
      chip.setAttribute('aria-pressed', place.id === _wondersState.activeId ? 'true' : 'false');
      chip.hidden = !visible;

      const thumb = document.createElement('img');
      thumb.className = 'cmap-chip-thumb';
      thumb.src = place.image;
      thumb.alt = '';
      thumb.loading = 'lazy';

      const textWrap = document.createElement('span');
      textWrap.className = 'cmap-chip-text';

      const nameEl = document.createElement('span');
      nameEl.className = 'cmap-chip-name';
      nameEl.textContent = place.name;

      const catEl = document.createElement('span');
      catEl.className = 'cmap-chip-cat';
      catEl.textContent = place.categoryLabel || place.category;

      textWrap.appendChild(nameEl);
      textWrap.appendChild(catEl);
      chip.appendChild(thumb);
      chip.appendChild(textWrap);
      chip.addEventListener('click', () => selectPlace(place.id));
      list.appendChild(chip);
    });
  }

  function applyFilter(cat) {
    _wondersState.currentCategory = cat;
    filterBtns.forEach(b => {
      const active = b.getAttribute('data-category') === cat;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const visibleItems = items.filter(p => cat === 'all' || p.category === cat);
    root.querySelectorAll('[data-id]').forEach(el => {
      const show = cat === 'all' || el.dataset.category === cat;
      el.hidden = !show;
    });

    const activeStillVisible = visibleItems.some(p => p.id === _wondersState.activeId);
    if (!activeStillVisible && visibleItems.length > 0) {
      selectPlace(visibleItems[0].id);
    }
  }

  if (!_wondersState.boundUi) {
    _wondersState.boundUi = true;
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        applyFilter(btn.getAttribute('data-category') || 'all');
      });
    });
  }

  if (!_wondersState.boundTilt) {
    _wondersState.boundTilt = true;
    const calm = typeof window.matchMedia === 'function' &&
                 window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm) {
      view.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || window.innerWidth < 768) return;
        const r = view.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        stage.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
        stage.style.setProperty('--rx', (3 - y * 8).toFixed(2) + 'deg');
      });
      view.addEventListener('pointerleave', () => {
        stage.style.removeProperty('--rx');
        stage.style.removeProperty('--ry');
      });
    }
  }

  buildPinsAndChips();
  selectPlace(_wondersState.activeId || items[0].id, { skipScroll: true });
}

if (typeof window !== 'undefined') {
  window.WONDERS_OF_CEYLON_DATA = WONDERS_OF_CEYLON_DATA;
  window.CEYLON_MAP_PINS = CEYLON_MAP_PINS;
  window.initWondersOfCeylon = initWondersOfCeylon;
}


/**
 * Updates dynamic year in footer
 */
function initCurrentYear() {
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

/**
 * Global Toast Notification
 */
function showToast(message, duration = 4500) {
  let toast = document.querySelector('.toast-notification');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.innerHTML = `
      <div class="toast-icon">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <path d="M12 16v-4M12 8h.01"></path>
        </svg>
      </div>
      <div class="toast-message"></div>
    `;
    document.body.appendChild(toast);
  }

  const messageBox = toast.querySelector('.toast-message');
  if (messageBox) messageBox.textContent = message;

  toast.classList.add('is-visible');

  clearTimeout(window.__toastTimeout);
  window.__toastTimeout = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, duration);
}

/**
 * Hero Background Video & Audio Controller (WCAG 2.2.2 Compliant)
 * Handles unmuted audio playback, cross-browser autoplay policy unlocking,
 * audio mute/unmute and video play/pause controls, tab visibility transitions,
 * and seamless poster crossfade.
 */
function initHeroVideo() {
  const video = document.querySelector('.hero-bg-video');
  if (!video) return;

  const toggleBtn = document.getElementById('heroVideoToggle');
  const audioToggleBtn = document.getElementById('heroAudioToggle');
  const iconPause = toggleBtn ? toggleBtn.querySelector('.icon-pause') : null;
  const iconPlay = toggleBtn ? toggleBtn.querySelector('.icon-play') : null;
  const iconAudioOn = audioToggleBtn ? audioToggleBtn.querySelector('.icon-audio-on') : null;
  const iconAudioMuted = audioToggleBtn ? audioToggleBtn.querySelector('.icon-audio-muted') : null;
  const poster = document.querySelector('.hero-bg-poster');

  function updateVideoUI(isPlaying) {
    if (!toggleBtn) return;
    if (isPlaying) {
      if (iconPause) iconPause.style.display = 'block';
      if (iconPlay) iconPlay.style.display = 'none';
      const lbl = _appT('heroVideo.pauseVideo', 'Pause background video');
      toggleBtn.setAttribute('aria-label', lbl);
      toggleBtn.setAttribute('title', lbl);
    } else {
      if (iconPause) iconPause.style.display = 'none';
      if (iconPlay) iconPlay.style.display = 'block';
      const lbl = _appT('heroVideo.playVideo', 'Play background video');
      toggleBtn.setAttribute('aria-label', lbl);
      toggleBtn.setAttribute('title', lbl);
    }
  }

  function updateAudioUI() {
    if (!audioToggleBtn) return;
    const isMuted = video.muted || video.volume === 0;
    if (iconAudioOn) iconAudioOn.style.display = isMuted ? 'none' : 'block';
    if (iconAudioMuted) iconAudioMuted.style.display = isMuted ? 'block' : 'none';
    const lbl = isMuted ? _appT('heroVideo.unmuteAudio', 'Unmute video audio') : _appT('heroVideo.muteAudio', 'Mute video audio');
    audioToggleBtn.setAttribute('aria-label', lbl);
    audioToggleBtn.setAttribute('title', lbl);
  }

  if (video.dataset.heroInit === '1') {
    updateVideoUI(!video.paused);
    updateAudioUI();
    return;
  }
  video.dataset.heroInit = '1';

  function hidePoster() {
    if (poster) {
      poster.classList.add('is-hidden');
      poster.style.opacity = '0';
      poster.style.pointerEvents = 'none';
    }
  }

  function showPoster() {
    if (poster) {
      poster.classList.remove('is-hidden');
      poster.style.opacity = '1';
    }
  }

  // Configure for audio-enabled playback
  video.playsInline = true;
  video.muted = false;
  video.defaultMuted = false;
  video.volume = 1.0;

  // React to playback events
  video.addEventListener('playing', () => {
    updateVideoUI(true);
    hidePoster();
  });

  video.addEventListener('play', () => {
    updateVideoUI(true);
  });

  video.addEventListener('pause', () => {
    updateVideoUI(false);
  });

  video.addEventListener('volumechange', () => {
    updateAudioUI();
  });

  video.addEventListener('error', () => {
    console.warn('Hero video failed to load, falling back to static poster.');
    showPoster();
    if (toggleBtn) toggleBtn.style.display = 'none';
    if (audioToggleBtn) audioToggleBtn.style.display = 'none';
  });

  // Autoplay handler with audio policy fallback & gesture unlock
  function startPlayback() {
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          updateVideoUI(true);
          updateAudioUI();
          hidePoster();
        })
        .catch(() => {
          // Modern browsers restrict unmuted autoplay without prior user interaction.
          // Fallback: Start playback muted so visuals are uninterrupted, then unmute on first gesture.
          video.muted = true;
          video.dataset.autoplayRestricted = 'true';
          updateAudioUI();

          video.play().then(() => {
            updateVideoUI(true);
            hidePoster();
          }).catch(() => {
            updateVideoUI(false);
          });

          const unlockAudioOnGesture = () => {
            if (video.dataset.autoplayRestricted === 'true') {
              video.muted = false;
              video.volume = 1.0;
              delete video.dataset.autoplayRestricted;
              updateAudioUI();
            }
            removeGestureListeners();
          };

          const gestureEvents = ['pointerdown', 'touchstart', 'click', 'keydown'];
          const removeGestureListeners = () => {
            gestureEvents.forEach(evt => {
              window.removeEventListener(evt, unlockAudioOnGesture);
            });
          };

          gestureEvents.forEach(evt => {
            window.addEventListener(evt, unlockAudioOnGesture, { passive: true, once: true });
          });
        });
    }
  }

  if (!video.paused && video.readyState >= 2) {
    updateVideoUI(true);
    updateAudioUI();
    hidePoster();
  } else {
    startPlayback();
  }

  // Audio Toggle Button listener
  if (audioToggleBtn) {
    audioToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      delete video.dataset.autoplayRestricted;
      if (video.muted || video.volume === 0) {
        video.muted = false;
        video.volume = 1.0;
        if (video.paused) {
          video.play().catch(() => { });
        }
      } else {
        video.muted = true;
      }
      updateAudioUI();
    });
  }

  // Video Play / Pause Toggle Button listener
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (video.paused) {
        if (video.dataset.autoplayRestricted === 'true') {
          video.muted = false;
          video.volume = 1.0;
          delete video.dataset.autoplayRestricted;
          updateAudioUI();
        }
        video.play().then(() => {
          updateVideoUI(true);
          hidePoster();
        }).catch(() => { });
      } else {
        video.pause();
        updateVideoUI(false);
      }
    });
  }

  // Tab visibility changes
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!video.paused) {
        video.pause();
        video.dataset.pausedByVisibility = 'true';
      }
    } else {
      if (video.dataset.pausedByVisibility === 'true') {
        delete video.dataset.pausedByVisibility;
        video.play().then(() => {
          updateVideoUI(true);
          hidePoster();
        }).catch(() => { });
      }
    }
  });

  updateVideoUI(!video.paused);
  updateAudioUI();
}

/**
 * Interactive Fleet Filter Bar (Services Page)
 */
function initFleetFilter() {
  const filterBtns = document.querySelectorAll('.fleet-filter-btn');
  const vehicleCards = document.querySelectorAll('.vehicles-grid [data-fleet-category]');
  if (!filterBtns.length || !vehicleCards.length) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetFilter = btn.getAttribute('data-fleet-filter');

      filterBtns.forEach(b => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');

      vehicleCards.forEach(card => {
        const cat = card.getAttribute('data-fleet-category');
        if (targetFilter === 'all' || cat === targetFilter) {
          card.classList.remove('is-hidden');
          card.style.opacity = '0';
          card.style.transform = 'translateY(10px)';
          requestAnimationFrame(() => {
            card.style.transition = 'opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          });
        } else {
          card.classList.add('is-hidden');
        }
      });
    });
  });
}


/**
 * --------------------------------------------------------------------------
 * Curated Dataset of International Guest Reviews with SVG Country Flags
 * --------------------------------------------------------------------------
 */
const FLOATING_3D_REVIEWS = [
  {
    id: "review-uk",
    countryKey: "uk",
    countryCode: "GB",
    countryName: "United Kingdom",
    flagSvg: `<svg class="country-flag-svg" viewBox="0 0 60 30" width="24" height="16" aria-hidden="true"><clipPath id="uk-flag-card"><path d="M0 0v30h60V0z"/></clipPath><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" clip-path="url(#uk-flag-card)" stroke="#C8102E" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></svg>`,
    guestName: "Arthur & Eleanor Pendelton",
    sampleTag: "Illustrative Sample Profile",
    rating: "5.0 / 5.0",
    aspect: "Transportation Comfort & Chauffeur Excellence",
    quote: "Our chauffeur's safe, courteous driving through the winding mountain roads from Kandy to Nuwara Eliya made our journey completely stress-free. The vehicle was immaculate every morning, with cool air-conditioning and plenty of space for our luggage. Exceptional professional care throughout.",
    tourRoute: "The Golden Pearl of Sri Lanka (14 Days)"
  },
  {
    id: "review-de",
    countryKey: "de",
    countryCode: "DE",
    countryName: "Germany",
    flagSvg: `<svg class="country-flag-svg" viewBox="0 0 5 3" width="24" height="16" aria-hidden="true"><rect width="5" height="1" y="0" fill="#000000"/><rect width="5" height="1" y="1" fill="#DD0000"/><rect width="5" height="1" y="2" fill="#FFCE00"/></svg>`,
    guestName: "Dr. Markus & Hanna Weber",
    sampleTag: "Illustrative Sample Profile",
    rating: "5.0 / 5.0",
    aspect: "Cultural Heritage & Ancient Architecture",
    quote: "Climbing Sigiriya Rock Fortress at sunrise and exploring the ancient Dambulla Cave Temples with our licensed guide brought Sri Lanka's deep history alive. Every hotel transfer was punctual, communication was flawless, and the daily pacing was thoughtful and respectful.",
    tourRoute: "Cultural Heritage & Ancient Wonders"
  },
  {
    id: "review-in",
    countryKey: "in",
    countryCode: "IN",
    countryName: "India",
    flagSvg: `<svg class="country-flag-svg" viewBox="0 0 225 150" width="24" height="16" aria-hidden="true"><rect width="225" height="50" fill="#FF9933"/><rect width="225" height="50" y="50" fill="#FFFFFF"/><rect width="225" height="50" y="100" fill="#128807"/><circle cx="112.5" cy="75" r="20" fill="none" stroke="#000080" stroke-width="3.5"/><circle cx="112.5" cy="75" r="4" fill="#000080"/></svg>`,
    guestName: "Rajesh & Priya Sundaram",
    sampleTag: "Illustrative Sample Profile",
    rating: "5.0 / 5.0",
    aspect: "Personalized Family Travel & Authentic Flavours",
    quote: "Travelling with elderly parents and young children required genuine flexibility. The team arranged comfortable vehicle transfers, reliable vegetarian dining options, and gentle scenic walks. The traditional village lunch in Habarana was an absolute highlight for our entire family.",
    tourRoute: "Bespoke Family Discovery Journey"
  },
  {
    id: "review-au",
    countryKey: "au",
    countryCode: "AU",
    countryName: "Australia",
    flagSvg: `<svg class="country-flag-svg" viewBox="0 0 60 30" width="24" height="16" aria-hidden="true"><rect width="60" height="30" fill="#00008B"/><path d="M0 0v15h30V0z" fill="#012169"/><path d="M0 0l30 15m0-15L0 15" stroke="#fff" stroke-width="3"/><path d="M0 0l30 15m0-15L0 15" stroke="#C8102E" stroke-width="2"/><path d="M15 0v15M0 7.5h30" stroke="#fff" stroke-width="5"/><path d="M15 0v15M0 7.5h30" stroke="#C8102E" stroke-width="3"/><circle cx="45" cy="7" r="1.8" fill="#fff"/><circle cx="50" cy="12" r="1.8" fill="#fff"/><circle cx="45" cy="21" r="1.8" fill="#fff"/><circle cx="40" cy="14" r="1.8" fill="#fff"/><circle cx="15" cy="22" r="3" fill="#fff"/></svg>`,
    guestName: "Liam & Chloe Campbell",
    sampleTag: "Illustrative Sample Profile",
    rating: "5.0 / 5.0",
    aspect: "Wildlife Safari & Mountain Adventures",
    quote: "Seeing wild elephant herds in Udawalawe at dusk and hiking Little Adam's Peak above the morning clouds in Ella exceeded all expectations. Having a dedicated private vehicle allowed us to stop spontaneously whenever we spotted scenic viewpoints and waterfalls.",
    tourRoute: "Silver Isle Explorer (10 Days)"
  },
  {
    id: "review-fr",
    countryKey: "fr",
    countryCode: "FR",
    countryName: "France",
    flagSvg: `<svg class="country-flag-svg" viewBox="0 0 3 2" width="24" height="16" aria-hidden="true"><rect width="1" height="2" x="0" fill="#002654"/><rect width="1" height="2" x="1" fill="#FFFFFF"/><rect width="1" height="2" x="2" fill="#CE1126"/></svg>`,
    guestName: "Camille & Julien Moreau",
    sampleTag: "Illustrative Sample Profile",
    rating: "5.0 / 5.0",
    aspect: "Scenic Train Journey & Coastal Serenity",
    quote: "The scenic train journey through emerald tea estates from Nanu Oya to Ella was magical. Our chauffeur met us directly on the station platform with our bags ready. Exploring the colonial architecture of Galle Fort and sunset in Mirissa were truly unforgettable.",
    tourRoute: "Tea Hills & Golden Southern Coast"
  },
  {
    id: "review-ca",
    countryKey: "ca",
    countryCode: "CA",
    countryName: "Canada",
    flagSvg: `<svg class="country-flag-svg" viewBox="0 0 20 10" width="24" height="16" aria-hidden="true"><rect width="5" height="10" fill="#FF0000"/><rect width="10" height="10" x="5" fill="#FFFFFF"/><rect width="5" height="10" x="15" fill="#FF0000"/><path d="M10 2l.8 1.8 1.8-.4-.8 1.4 1.4.8-1.7.5.3 1.9-1.3-.8-.5 1.8-.5-1.8-1.3.8.3-1.9-1.7-.5 1.4-.8-.8-1.4 1.8.4z" fill="#FF0000"/></svg>`,
    guestName: "David & Sarah Tremblay",
    sampleTag: "Illustrative Sample Profile",
    rating: "5.0 / 5.0",
    aspect: "Transparent Arrangements & Seamless Coordination",
    quote: "From our initial WhatsApp enquiry to our airport departure, every detail was handled with complete clarity. No hidden costs, no hurried detours to tourist shops—just honest, dependable coordination, superb hospitality, and unforgettable island memories.",
    tourRoute: "Complete Sri Lanka Grand Odyssey (12 Days)"
  },
  {
    id: "review-nl",
    countryKey: "nl",
    countryCode: "NL",
    countryName: "Netherlands",
    flagSvg: `<svg class="country-flag-svg" viewBox="0 0 9 6" width="24" height="16" aria-hidden="true"><rect width="9" height="2" y="0" fill="#AE1C28"/><rect width="9" height="2" y="2" fill="#FFFFFF"/><rect width="9" height="2" y="4" fill="#21468B"/></svg>`,
    guestName: "Bram & Sophie van der Meer",
    sampleTag: "Illustrative Sample Profile",
    rating: "5.0 / 5.0",
    aspect: "Eco-Tourism & Responsible Exploration",
    quote: "We deeply appreciated the strong emphasis on ethical wildlife observation and conservation-conscious excursions. The boat safari along the Madu River mangroves was peaceful, rich with biodiversity, and conducted with profound respect for the natural environment.",
    tourRoute: "Wildlife & Rainforest Expeditions"
  }
];

/**
 * Initializes and mounts the Floating Cinematic 3D Reviews Carousel with Country Flags
 */
let _reviewsActiveIdx = 0;

function initFloating3DReviews(forceRefresh = false) {
  const mount = document.getElementById('reviews-3d-mount') || document.querySelector('.reviews-3d-stage-mount');
  if (!mount) return;
  if (mount.querySelector('.reviews-3d-stage')) {
    if (!forceRefresh) return;
    mount.innerHTML = '';
  }

  const items = FLOATING_3D_REVIEWS;
  const total = items.length;
  let activeIndex = forceRefresh ? Math.min(_reviewsActiveIdx, total - 1) : 0;
  let autoplayTimer = null;
  let isDragging = false;
  let dragStartX = 0;
  let dragDeltaX = 0;

  // Create 3D Stage Markup
  const stage = document.createElement('div');
  stage.className = 'reviews-3d-stage';
  stage.setAttribute('role', 'region');
  stage.setAttribute('aria-roledescription', 'carousel');
  stage.setAttribute('aria-label', _appT('reviews3d.regionAria', 'International Guest Reviews Carousel'));
  stage.tabIndex = 0;

  stage.innerHTML = `
    <button class="reviews-3d-nav-btn reviews-3d-nav-prev" aria-label="${_appT('reviews3d.prevReview', 'Previous guest review')}" title="${_appT('reviews3d.prevReview', 'Previous guest review')}">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
    </button>

    <div class="reviews-3d-viewport"></div>

    <button class="reviews-3d-nav-btn reviews-3d-nav-next" aria-label="${_appT('reviews3d.nextReview', 'Next guest review')}" title="${_appT('reviews3d.nextReview', 'Next guest review')}">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="9 18 15 12 9 6"></polyline>
      </svg>
    </button>

    <div class="reviews-3d-pagination" role="tablist" aria-label="${_appT('reviews3d.paginationAria', 'Guest review pagination')}"></div>
  `;

  const viewport = stage.querySelector('.reviews-3d-viewport');
  const pagination = stage.querySelector('.reviews-3d-pagination');
  const prevBtn = stage.querySelector('.reviews-3d-nav-prev');
  const nextBtn = stage.querySelector('.reviews-3d-nav-next');
  const filterBtns = document.querySelectorAll('.reviews-filter-btn');

  // Build Review Cards & Pagination Dots
  items.forEach((item, index) => {
    const card = document.createElement('article');
    card.className = 'reviews-3d-card';
    card.setAttribute('data-index', index);
    card.setAttribute('data-country', item.countryKey);
    card.setAttribute('aria-label', _appT('reviews3d.reviewByTemplate', 'Review by {guest} from {country}', { guest: item.guestName, country: item.countryName }));

    card.innerHTML = `
      <div class="reviews-3d-card-inner">
        <div>
          <div class="reviews-3d-card-header">
            <div class="reviews-country-pill">
              ${item.flagSvg}
              <span class="reviews-country-code">${item.countryCode}</span>
              <span>${item.countryName}</span>
            </div>
            <div class="reviews-stars-row" aria-label="${_appT('reviews3d.starsAria', '5 out of 5 stars')}">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              <span class="reviews-rating-num">${item.rating}</span>
            </div>
          </div>

          <div class="reviews-guest-info">
            <h3 class="reviews-guest-title">${item.guestName}</h3>
            <span class="reviews-sample-badge">${item.sampleTag}</span>
          </div>

          <div class="reviews-aspect-pill">
            <span class="reviews-aspect-dot"></span>
            <span>${item.aspect}</span>
          </div>

          <p class="reviews-quote-text">
            &ldquo;${item.quote}&rdquo;
          </p>
        </div>

        <div class="reviews-3d-card-footer">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
          </svg>
          <span>${_appT('reviews3d.itineraryPrefix', 'Itinerary:')} ${item.tourRoute}</span>
        </div>
      </div>
    `;

    viewport.appendChild(card);

    // Pagination Dot
    const dot = document.createElement('button');
    dot.className = `reviews-3d-dot ${index === activeIndex ? 'is-active' : ''}`;
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', _appT('reviews3d.goToReviewTemplate', 'Go to review from {country}', { country: item.countryName }));
    dot.setAttribute('aria-selected', index === activeIndex ? 'true' : 'false');
    dot.addEventListener('click', () => goTo(index));
    pagination.appendChild(dot);
  });

  const cardElements = viewport.querySelectorAll('.reviews-3d-card');
  const dotElements = pagination.querySelectorAll('.reviews-3d-dot');

  /**
   * Calculates and applies 3D transforms, rotation angles, depth scaling and opacity
   */
  function updateTransforms() {
    const isMobile = window.innerWidth <= 768;
    const spacingX = isMobile ? 80 : 68;
    const depthZ = isMobile ? 95 : 125;
    const rotY = isMobile ? 14 : 18;

    cardElements.forEach((card, i) => {
      let diff = i - activeIndex;

      // Circular loop offset calculation
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;

      const absDiff = Math.abs(diff);

      if (absDiff === 0) {
        // Active Center Card
        card.style.transform = 'translateX(0%) translateZ(0px) rotateY(0deg) scale(1)';
        card.style.opacity = '1';
        card.style.zIndex = '12';
        card.style.filter = 'none';
        card.classList.add('is-active');
      } else if (absDiff === 1) {
        // Immediate Flanking Cards (Left & Right)
        const sign = Math.sign(diff);
        card.style.transform = `translateX(${sign * spacingX}%) translateZ(-${depthZ}px) rotateY(${-sign * rotY}deg) scale(0.86)`;
        card.style.opacity = '0.78';
        card.style.zIndex = '8';
        card.style.filter = 'blur(0.5px)';
        card.classList.remove('is-active');
      } else if (absDiff === 2) {
        // Outer Cards
        const sign = Math.sign(diff);
        card.style.transform = `translateX(${sign * spacingX * 1.68}%) translateZ(-${depthZ * 2.1}px) rotateY(${-sign * rotY * 1.4}deg) scale(0.72)`;
        card.style.opacity = '0.38';
        card.style.zIndex = '4';
        card.style.filter = 'blur(1.5px)';
        card.classList.remove('is-active');
      } else {
        // Hidden distant cards
        const sign = Math.sign(diff);
        card.style.transform = `translateX(${sign * spacingX * 2.1}%) translateZ(-${depthZ * 3.2}px) rotateY(${-sign * rotY * 1.6}deg) scale(0.58)`;
        card.style.opacity = '0';
        card.style.zIndex = '1';
        card.style.filter = 'blur(3px)';
        card.classList.remove('is-active');
      }
    });

    // Update pagination dots
    dotElements.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === activeIndex);
      dot.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
    });

    // Update filter toolbar buttons active state
    if (filterBtns.length) {
      const activeCountryKey = items[activeIndex].countryKey;
      filterBtns.forEach(btn => {
        const fKey = btn.getAttribute('data-country-filter');
        const isMatch = fKey === activeCountryKey;
        btn.classList.toggle('is-active', isMatch);
        btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      });
    }
  }

  function goTo(index) {
    activeIndex = ((index % total) + total) % total;
    _reviewsActiveIdx = activeIndex;
    updateTransforms();
    pauseAutoplayBriefly();
  }

  function next() {
    goTo(activeIndex + 1);
  }

  function prev() {
    goTo(activeIndex - 1);
  }

  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    prev();
  });

  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    next();
  });

  // Clicking flanking cards directly jumps to them
  cardElements.forEach((card, index) => {
    card.addEventListener('click', () => {
      if (index !== activeIndex) {
        goTo(index);
      }
    });
  });

  // Filter toolbar event handlers (smooth jump to country card)
  if (filterBtns.length) {
    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const filterKey = btn.getAttribute('data-country-filter');
        if (filterKey === 'all') {
          goTo(0);
        } else {
          const matchIdx = items.findIndex(item => item.countryKey === filterKey);
          if (matchIdx !== -1) {
            goTo(matchIdx);
          }
        }
      });
    });
  }

  // Keyboard navigation
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      prev();
    } else if (e.key === 'ArrowRight') {
      next();
    }
  });

  // Touch and Drag gestures
  stage.addEventListener('mousedown', (e) => {
    isDragging = true;
    dragStartX = e.clientX;
    stopAutoplay();
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    dragDeltaX = e.clientX - dragStartX;
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    if (dragDeltaX < -45) next();
    else if (dragDeltaX > 45) prev();
    dragDeltaX = 0;
    startAutoplay();
  });

  stage.addEventListener('touchstart', (e) => {
    isDragging = true;
    dragStartX = e.touches[0].clientX;
    stopAutoplay();
  }, { passive: true });

  stage.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    dragDeltaX = e.touches[0].clientX - dragStartX;
  }, { passive: true });

  stage.addEventListener('touchend', () => {
    if (!isDragging) return;
    isDragging = false;
    if (dragDeltaX < -45) next();
    else if (dragDeltaX > 45) prev();
    dragDeltaX = 0;
    startAutoplay();
  });

  // Autoplay (cycles every 6 seconds)
  function startAutoplay() {
    stopAutoplay();
    autoplayTimer = setInterval(next, 6000);
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
  }

  function pauseAutoplayBriefly() {
    stopAutoplay();
    clearTimeout(window.__reviews3dPauseTimeout);
    window.__reviews3dPauseTimeout = setTimeout(startAutoplay, 8000);
  }

  stage.addEventListener('mouseenter', stopAutoplay);
  stage.addEventListener('mouseleave', startAutoplay);

  window.addEventListener('resize', () => {
    updateTransforms();
  }, { passive: true });

  // Mount to DOM
  mount.innerHTML = '';
  mount.appendChild(stage);

  // Initialize positions & start
  updateTransforms();
  startAutoplay();
}

if (typeof window !== 'undefined') {
  window.FLOATING_3D_REVIEWS = FLOATING_3D_REVIEWS;
  window.initFloating3DReviews = initFloating3DReviews;
}

/**
 * Interactive Executive Fleet Showcase (#transport-preview)
 * Single source of truth: reads localized labels directly from the 4 selector buttons
 * (auto-translated by js/i18n.js across all 12 languages) and updates the main
 * featured branded vehicle photograph, details, features, and Explore Vehicle URL.
 */
function initExecutiveFleet(isLangRefresh = false) {
  const showcase = document.getElementById('ef-showcase');
  const selectorsWrap = document.getElementById('ef-selectors');
  if (!showcase || !selectorsWrap) return;

  const selectors = Array.from(selectorsWrap.querySelectorAll('.ef-selector'));
  if (!selectors.length) return;

  const mediaWrap = document.getElementById('ef-media-wrap');
  const mediaBackdrop = document.getElementById('ef-media-backdrop');
  const imgEl = document.getElementById('ef-featured-img');
  const panelEl = document.getElementById('ef-panel');
  const catEl = document.getElementById('ef-category');
  const titleEl = document.getElementById('ef-title');
  const capEl = document.getElementById('ef-capacity');
  const descEl = document.getElementById('ef-desc');
  const featuresEl = document.getElementById('ef-features');
  const exploreBtn = document.getElementById('ef-explore-btn');

  const featureIcons = [
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="2" y1="12" x2="22" y2="12"></line><line x1="12" y1="2" x2="12" y2="22"></line><path d="m20 16-4-4 4-4"></path><path d="m4 8 4 4-4 4"></path><path d="m16 4-4 4-4-4"></path><path d="m8 20 4-4 4 4"></path></svg>',
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg>',
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>'
  ];

  function populateFromSelector(btn, animate) {
    const src = btn.getAttribute('data-src') || '';
    const href = btn.getAttribute('data-href') || 'services.html#vehicle-fleet';
    const fit = btn.getAttribute('data-fit') || 'cover';
    const nameText = (btn.querySelector('.ef-selector-name') || {}).textContent || '';
    const srcWrap = btn.querySelector('.ef-source');
    const getTxt = (cls) => {
      const el = srcWrap ? srcWrap.querySelector(cls) : null;
      return el ? el.textContent.trim() : '';
    };

    selectors.forEach(s => {
      const isActive = s === btn;
      s.classList.toggle('is-active', isActive);
      s.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    const applyContent = () => {
      if (catEl) catEl.textContent = getTxt('.src-cat');
      if (titleEl) titleEl.textContent = nameText.trim();
      if (capEl) capEl.textContent = getTxt('.src-cap-full');
      if (descEl) descEl.textContent = getTxt('.src-desc');
      if (exploreBtn) exploreBtn.setAttribute('href', href);

      if (featuresEl) {
        const feats = [getTxt('.src-f1'), getTxt('.src-f2'), getTxt('.src-f3')].filter(Boolean);
        featuresEl.innerHTML = feats.map((text, idx) =>
          `<li class="ef-feature-item">${featureIcons[idx % featureIcons.length]}<span>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span></li>`
        ).join('');
      }

      if (imgEl && src) {
        imgEl.src = src;
        imgEl.alt = getTxt('.src-alt') || nameText.trim();
      }
      if (mediaWrap) {
        const isContain = fit === 'contain';
        mediaWrap.classList.toggle('is-contain', isContain);
        if (mediaBackdrop && isContain && src) {
          mediaBackdrop.style.backgroundImage = `url('${src}')`;
        }
      }
    };

    const reduceMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (animate && !reduceMotion && imgEl && panelEl) {
      imgEl.classList.add('is-swapping');
      panelEl.classList.add('is-swapping');
      setTimeout(() => {
        applyContent();
        imgEl.classList.remove('is-swapping');
        panelEl.classList.remove('is-swapping');
      }, 150);
    } else {
      applyContent();
    }
  }

  // Bind click & keyboard events once
  if (!selectorsWrap.dataset.efBound) {
    selectorsWrap.dataset.efBound = '1';
    selectors.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        window.__efActiveId = btn.getAttribute('data-vehicle-id');
        populateFromSelector(btn, true);
      });
      btn.addEventListener('keydown', (e) => {
        const isRtl = document.documentElement.getAttribute('dir') === 'rtl';
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const step = (e.key === 'ArrowRight' ? 1 : -1) * (isRtl ? -1 : 1);
          const next = selectors[(idx + step + selectors.length) % selectors.length];
          next.focus();
          window.__efActiveId = next.getAttribute('data-vehicle-id');
          populateFromSelector(next, true);
        }
      });
    });

    // Subtle scroll reveal
    if (!showcase.classList.contains('is-visible')) {
      if ('IntersectionObserver' in window && !(typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        const obs = new IntersectionObserver((entries, observer) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              showcase.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        }, { threshold: 0.14 });
        obs.observe(showcase);
      } else {
        showcase.classList.add('is-visible');
      }
    }
  }

  const activeBtn = selectors.find(s => s.getAttribute('data-vehicle-id') === window.__efActiveId) || selectors[0];
  populateFromSelector(activeBtn, !isLangRefresh && false);
}

if (typeof window !== 'undefined') {
  window.initExecutiveFleet = initExecutiveFleet;
}

document.addEventListener('DOMContentLoaded', () => {
  initExecutiveFleet(false);
});
