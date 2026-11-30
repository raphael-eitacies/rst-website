(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const root = document.documentElement;
  // Freeze (rather than remove) SMIL motion so riders keep a sensible resting position.
  if (reduceMotion) document.querySelectorAll('.explainer-map, .app-map').forEach((svg) => svg.pauseAnimations?.());

  // Glass header once the page leaves the top.
  const header = document.querySelector('.site-header');
  if (header) {
    const syncHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', syncHeader, { passive: true });
    syncHeader();
  }

  // Mobile menu: toggle, close on link tap / outside tap / Escape / resize to desktop.
  const menuToggle = document.querySelector('.nav-toggle');
  const mainNav = document.querySelector('.main-nav');
  if (header && menuToggle && mainNav) {
    const headerCta = header.querySelector('.nav-cta');
    if (headerCta) {
      const menuCta = headerCta.cloneNode(true);
      menuCta.className = 'nav-menu-cta';
      mainNav.append(menuCta);
    }
    const isOpen = () => header.classList.contains('menu-open');
    const setMenu = (open) => {
      header.classList.toggle('menu-open', open);
      root.classList.toggle('menu-locked', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    menuToggle.addEventListener('click', () => setMenu(!isOpen()));
    mainNav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
    document.addEventListener('click', (event) => {
      if (isOpen() && !mainNav.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen()) { setMenu(false); menuToggle.focus(); }
    });
    window.matchMedia('(min-width: 1081px)').addEventListener('change', (event) => { if (event.matches) setMenu(false); });
  }

  // Scroll journey: side rail, background route, and story-art parallax.
  const rail = document.querySelector('.journey-rail');
  const storyArt = document.querySelectorAll('.story-art');
  const pageMap = document.querySelector('.page-map-background');
  if (pageMap) pageMap.style.height = `${root.scrollHeight}px`;

  if (rail) {
    const path = rail.querySelector('.journey-progress');
    const railMarker = rail.querySelector('.journey-marker');
    const pageRoute = pageMap?.querySelector('.page-route-progress');
    const backgroundMarker = pageMap?.querySelector('.page-route-marker');
    let frameRequested = false;
    const updateJourney = () => {
      const pageHeight = root.scrollHeight;
      const scrollable = pageHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      const pathLength = path.getTotalLength();
      const point = path.getPointAtLength(pathLength * progress);
      root.style.setProperty('--journey-length', `${pathLength}`);
      root.style.setProperty('--journey-dash', `${pathLength * (1 - progress)}`);
      railMarker.setAttribute('transform', `translate(${point.x} ${point.y})`);
      if (pageRoute && backgroundMarker) {
        const routeLength = pageRoute.getTotalLength();
        const routePoint = pageRoute.getPointAtLength(routeLength * progress);
        pageMap.style.height = `${pageHeight}px`;
        root.style.setProperty('--page-route-length', `${routeLength}`);
        root.style.setProperty('--page-route-dash', `${routeLength * (1 - progress)}`);
        root.style.setProperty('--page-map-drift', `${reduceMotion ? 0 : -progress * 90}px`);
        // The background SVG stretches non-uniformly; counter-scale the marker so it stays a round 13px dot.
        const scaleX = root.clientWidth / 1440;
        const scaleY = pageHeight / 1500;
        const size = 13 / 14;
        backgroundMarker.setAttribute('transform', `translate(${routePoint.x} ${routePoint.y}) scale(${size / scaleX} ${size / scaleY})`);
        backgroundMarker.style.opacity = progress < 0.02 ? '0' : '1';
      }
      if (!reduceMotion) {
        storyArt.forEach((art) => {
          const rect = art.getBoundingClientRect();
          const relative = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
          const shift = Math.max(-9, Math.min(9, relative * -13));
          art.style.setProperty('--art-parallax', `${shift}px`);
        });
      }
      frameRequested = false;
    };
    const requestJourneyUpdate = () => {
      if (frameRequested) return;
      frameRequested = true;
      window.requestAnimationFrame(updateJourney);
    };
    window.addEventListener('scroll', requestJourneyUpdate, { passive: true });
    window.addEventListener('resize', requestJourneyUpdate, { passive: true });
    updateJourney();
  }

  if (reduceMotion || !('IntersectionObserver' in window)) return;
  root.classList.add('motion-ready');

  // Staggered scroll reveals: siblings cascade in order.
  const targets = [...document.querySelectorAll([
    '.section-heading', '.purpose-heading', '.purpose-card', '.purpose-note',
    '.explainer-heading', '.explainer-stage', '.feature-card', '.feature-more-link',
    '.story-card', '.privacy-copy', '.privacy-list > div', '.community-copy', '.community-art',
    '.trip-flow-heading', '.flow-card', '.waitlist-card', '.closing-card', '.platforms-card',
    '.features-heading', '.feature-detail', '.idea-copy', '.idea-form',
    '.community-status-card', '.community-empty-feed', '.community-plans-card', '.community-bottom-card',
    '.safety-heading', '.safety-card', '.faq-heading', '.faq-list details',
  ].join(','))];
  const targetSet = new Set(targets);
  targets.forEach((element) => {
    const siblings = [...element.parentElement.children].filter((child) => targetSet.has(child));
    element.classList.add('scroll-reveal');
    element.style.setProperty('--reveal-delay', `${Math.min(siblings.indexOf(element), 5) * 95}ms`);
  });

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' });
  [...targets, ...document.querySelectorAll('.trip-flow')].forEach((element) => observer.observe(element));

  if (!finePointer) return;

  // Hero photo: a gentle 3D tilt with inner parallax and glare.
  const photoCard = document.querySelector('.hero-stage') || document.querySelector('.journey-photo-card');
  if (photoCard) {
    photoCard.addEventListener('pointermove', (event) => {
      const rect = photoCard.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      photoCard.style.setProperty('--tilt-y', `${x * 5}deg`);
      photoCard.style.setProperty('--tilt-x', `${y * -4}deg`);
      photoCard.style.setProperty('--photo-x', `${x * -16}px`);
      photoCard.style.setProperty('--photo-y', `${y * -12}px`);
      photoCard.style.setProperty('--glare-x', `${(x + 0.5) * 100}%`);
      photoCard.style.setProperty('--glare-y', `${(y + 0.5) * 100}%`);
    });
    photoCard.addEventListener('pointerleave', () => {
      ['--tilt-x', '--tilt-y', '--photo-x', '--photo-y'].forEach((name) => photoCard.style.removeProperty(name));
    });
  }

  // Primary buttons lean slightly toward the pointer.
  document.querySelectorAll('.button-primary, .button-dark, .nav-cta').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      const rect = button.getBoundingClientRect();
      const dx = (event.clientX - rect.left - rect.width / 2) * 0.16;
      const dy = (event.clientY - rect.top - rect.height / 2) * 0.3;
      button.style.translate = `${dx}px ${dy}px`;
    });
    button.addEventListener('pointerleave', () => { button.style.translate = ''; });
  });

  // Cards: soft light follows the pointer.
  document.querySelectorAll('.purpose-card, .feature-card, .feature-detail, .flow-card, .story-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      card.style.setProperty('--my', `${event.clientY - rect.top}px`);
    });
  });
})();
