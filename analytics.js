import { goatcounterCode } from './analytics-config.js?v=1';

// Cookieless, aggregate analytics: page views plus which homepage sections are seen.
// Off unless a GoatCounter code is configured, and off for visitors who ask not to be
// tracked (Do Not Track or Global Privacy Control). Never sends form contents or emails.
(() => {
  const optedOut = navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  const isLocalPreview = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!goatcounterCode || optedOut || isLocalPreview) return;

  const endpoint = `https://${encodeURIComponent(goatcounterCode)}.goatcounter.com/count`;
  window.goatcounter = { no_onload: false };
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = endpoint;
  document.head.appendChild(script);

  // Count each section once per visit when at least 40% of it is on screen.
  const sections = document.querySelectorAll('main section[id]');
  if (!sections.length || !('IntersectionObserver' in window)) return;
  const pageName = location.pathname.replace(/\/$/, '/index.html').split('/').pop() || 'index.html';
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      const id = entry.target.id;
      const send = () => window.goatcounter?.count?.({ path: `section/${pageName}#${id}`, title: `Section: ${id}`, event: true });
      // count.js may still be loading; retry briefly.
      if (window.goatcounter?.count) send(); else setTimeout(send, 2500);
    });
  }, { threshold: 0.4 });
  sections.forEach((section) => observer.observe(section));
})();
