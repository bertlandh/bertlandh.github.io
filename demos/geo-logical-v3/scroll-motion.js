const preference = matchMedia('(prefers-reduced-motion: reduce)');
const active = new Set();

if ('IntersectionObserver' in window && 'animate' in Element.prototype) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (preference.matches || entry.target.contains(document.activeElement)) continue;

      const effect = entry.target.animate(
        [{ opacity: 0.72, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 460, easing: 'cubic-bezier(.2,.65,.3,1)' },
      );
      active.add(effect);
      const forget = () => active.delete(effect);
      effect.finished.then(forget, forget);
      entry.target.addEventListener('focusin', () => effect.finish(), { once: true });
    }
  }, { threshold: 0.16 });

  document.querySelectorAll('[data-reveal]').forEach(section => observer.observe(section));
  preference.addEventListener('change', () => {
    if (preference.matches) active.forEach(effect => effect.cancel());
  });
}
