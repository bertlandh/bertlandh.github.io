const scene = document.querySelector('.logo-scene');
const video = scene.querySelector('video');
const control = scene.querySelector('button');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let attemptedAutoplay = false;

function updateControl() {
  const playing = !video.paused && !video.ended;
  control.dataset.playing = String(playing);
  control.setAttribute('aria-label', playing ? 'Pause logo animation' : 'Play logo animation');
}

async function playLogo() {
  if (reducedMotion.matches || document.hidden) return;
  video.muted = true;
  try {
    await video.play();
  } catch {
    updateControl();
  }
}

video.addEventListener('playing', () => {
  video.hidden = reducedMotion.matches;
  updateControl();
});
video.addEventListener('pause', updateControl);
video.addEventListener('ended', () => {
  video.hidden = true;
  updateControl();
});
video.addEventListener('error', () => {
  video.hidden = true;
  control.hidden = true;
});

control.hidden = false;
control.addEventListener('click', () => {
  attemptedAutoplay = true;
  if (video.paused || video.ended) void playLogo();
  else video.pause();
});

reducedMotion.addEventListener('change', () => {
  attemptedAutoplay = true;
  if (reducedMotion.matches) {
    video.pause();
    video.hidden = true;
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) video.pause();
});

const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) video.pause();
  else if (!attemptedAutoplay && !reducedMotion.matches) {
    attemptedAutoplay = true;
    void playLogo();
  }
}, { threshold: 0.15 });
observer.observe(scene);
