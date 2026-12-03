/* ═══ Sound layer — own code, built to the codeofsagar engine spec ═══
   Cached click on every link/button, whoosh when a new section arrives.
   Audio unlocks on the first user gesture, per browser policy. */
(function () {
  const cache = new Map();
  function sound(src, vol) {
    if (!cache.has(src)) { const a = new Audio(src); a.preload = 'auto'; cache.set(src, a); }
    const a = cache.get(src); a.volume = vol;
    try { a.currentTime = 0; a.play().catch(() => {}); } catch (e) {}
  }
  let unlocked = false;
  addEventListener('pointerdown', () => { unlocked = true; }, { once: true });
  document.addEventListener('click', e => {
    if (!unlocked) return;
    if (e.target.closest('a[href], button, [role="button"]')) sound('frontend/assets/audio/click.wav', .3);
  });
  const seen = new WeakSet();
  const io = new IntersectionObserver(es => {
    es.forEach(en => {
      if (en.isIntersecting && !seen.has(en.target)) {
        seen.add(en.target);
        if (unlocked) sound('frontend/assets/audio/whoosh.wav', .4);
      }
    });
  }, { threshold: .3 });
  document.querySelectorAll('main .sec, footer.sec').forEach(s => io.observe(s));
})();
