(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const rail = document.querySelector('.journey-rail');
  const storyArt = document.querySelectorAll('.story-art');
  const pageMap = document.querySelector('.page-map-background');
  if (pageMap) pageMap.style.height = `${root.scrollHeight}px`;

  if (!reduceMotion && rail) {
    let frameRequested = false;
    const updateJourney = () => {
      const scrollable = root.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      const path = rail.querySelector('.journey-progress');
      const pathLength = path.getTotalLength();
      const point = path.getPointAtLength(pathLength * progress);
      root.style.setProperty('--journey-length', `${pathLength}`);
      root.style.setProperty('--journey-dash', `${pathLength * (1 - progress)}`);
      rail.querySelector('.journey-dot-halo').setAttribute('cx', point.x);
      rail.querySelector('.journey-dot-halo').setAttribute('cy', point.y);
      rail.querySelector('.journey-dot').setAttribute('cx', point.x);
      rail.querySelector('.journey-dot').setAttribute('cy', point.y);
      if (pageMap) {
        const pageRoute = pageMap.querySelector('.page-route-progress');
        const routeLength = pageRoute.getTotalLength();
        const routePoint = pageRoute.getPointAtLength(routeLength * progress);
        pageMap.style.height = `${root.scrollHeight}px`;
        root.style.setProperty('--page-route-length', `${routeLength}`);
        root.style.setProperty('--page-route-dash', `${routeLength * (1 - progress)}`);
        root.style.setProperty('--page-map-drift', `${-progress * 90}px`);
        pageMap.querySelector('.page-route-dot').setAttribute('cx', routePoint.x);
        pageMap.querySelector('.page-route-dot').setAttribute('cy', routePoint.y);
      }
      storyArt.forEach((art) => {
        const rect = art.getBoundingClientRect();
        const relative = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
        const shift = Math.max(-9, Math.min(9, relative * -13));
        art.style.setProperty('--art-parallax', `${shift}px`);
      });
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

  const targets = document.querySelectorAll(
    '.section-heading, .feature-card, .story-card, .phone-preview, .privacy-copy, .privacy-list > div, .community-copy, .community-art, .closing-card'
  );
  targets.forEach((element, index) => {
    element.classList.add('scroll-reveal');
    element.style.setProperty('--reveal-delay', `${(index % 3) * 90}ms`);
  });

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -35px 0px' });

  targets.forEach((element) => observer.observe(element));
})();
