const photo = document.querySelector('.service-photo img');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let entrance;

if (!preference.matches && photo?.decode && photo.animate) {
  photo.decode().then(() => {
    if (preference.matches || document.hidden) return;
    entrance = photo.animate(
      [{ opacity: 0.52, transform: 'scale(1.09)' }, { opacity: 1, transform: 'scale(1)' }],
      { duration: 740, easing: 'cubic-bezier(.22,.65,.25,1)' },
    );
  }).catch(() => {});
}

preference.addEventListener('change', () => {
  if (preference.matches) entrance?.cancel();
});
