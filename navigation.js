/* Native cross-document transitions, with intent-based low priority prefetch. */
(() => {
  'use strict';
  const root = document.documentElement;
  const campaignKey = url => url?.pathname.match(/\/campanas\/(ruido|nudo|trama)\.html$/)?.[1];
  const off = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('motion-paused');
  const home = () => !document.querySelector('.campaign-page');
  function classify(from, to, type) {
    if (!from || !to) return '';
    const a = campaignKey(from), b = campaignKey(to);
    if (!a && b) return 'open';
    if (a && !b && (to.hash === '#gallery-stage' || to.hash === '#trabajos' || to.searchParams.has('campana') || type === 'traverse')) return 'return';
    if (a && b && a !== b) return 'next';
    return '';
  }
  function start(event, from, to, type, incoming) {
    const vt = event.viewTransition;
    if (!vt) return;
    const mode = classify(from, to, type);
    if (off() || !mode) { vt.skipTransition(); return; }
    root.dataset.campaignTransition = mode;
    document.dispatchEvent(new Event('pulso-navigation-start'));
    if (home()) {
      const name = mode === 'open' ? campaignKey(to) : campaignKey(from);
      if (name) window.dispatchEvent(new CustomEvent('pulso-select-campaign',{detail:name}));
      // Explicit return links should reveal the gallery before the new snapshot.
      // Browser Back/Forward retains its own scroll restoration.
      if (incoming && mode === 'return' && type !== 'traverse' && to.hash === '#gallery-stage') {
        document.querySelector('#gallery-stage')?.scrollIntoView({block:'start',behavior:'instant'});
      }
    }
    vt.finished.catch(()=>{}).finally(()=>{delete root.dataset.campaignTransition;});
  }
  window.addEventListener('pageswap', e => {
    const to = e.activation?.entry?.url;
    start(e,new URL(location.href),to?new URL(to):null,e.activation?.navigationType,false);
  });
  window.addEventListener('pagereveal', e => {
    const activation = window.navigation?.activation;
    const from = activation?.from?.url;
    start(e,from?new URL(from):null,new URL(location.href),activation?.navigationType,true);
  });

  const prefetched = new Set();
  function warm(link) {
    if (!link || link.hidden || !navigator.onLine || navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || '')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol) || !campaignKey(url) || prefetched.has(url.href)) return;
    prefetched.add(url.href);
    const hint = document.createElement('link');
    hint.rel = 'prefetch'; hint.href = url.href; hint.fetchPriority = 'low';
    document.head.append(hint);
  }
  // Warm only the active campaign when the gallery is visible, or a link on intent.
  document.querySelectorAll('a[data-project]').forEach(link=>{
    link.addEventListener('pointerenter',()=>warm(link),{passive:true});
    link.addEventListener('focus',()=>warm(link));
  });
  const stage = document.querySelector('#gallery-stage');
  if (stage && 'IntersectionObserver' in window) {
    let visible = false, timer;
    const schedule = () => { clearTimeout(timer); if (visible && !document.hidden) timer = setTimeout(()=>warm(stage.querySelector('[data-card][data-position="0"] a[data-project]')),400); };
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();},{threshold:.2}).observe(stage);
    document.addEventListener('pulso-gallery-change',schedule);
    document.addEventListener('visibilitychange',schedule);
    window.addEventListener('pagehide',()=>clearTimeout(timer));
  }
})();
