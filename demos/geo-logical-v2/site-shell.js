const header = document.querySelector('[data-site-header]');
const root = document.documentElement;
const menu = header.querySelector('.service-menu');
const trigger = menu.querySelector('summary');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

let readingFrame = 0;
let closeTimer = 0;
let hoverOpened = false;

function updateReadingState() {
  readingFrame = 0;
  const remaining = root.scrollHeight - root.clientHeight;
  const progress = remaining > 0 ? Math.max(0, Math.min(1, scrollY / remaining)) : 0;
  header.style.setProperty('--reading-progress', progress);
  header.classList.toggle('is-scrolled', scrollY > 16);
}

function scheduleReadingState() {
  if (!readingFrame) readingFrame = requestAnimationFrame(updateReadingState);
}

function closeMenu(restoreFocus = false) {
  clearTimeout(closeTimer);
  menu.open = false;
  hoverOpened = false;
  if (restoreFocus) trigger.focus({ preventScroll: true });
}

const sizeObserver = new ResizeObserver(([entry]) => {
  root.style.setProperty('--site-header-height', entry.target.getBoundingClientRect().height + 'px');
  scheduleReadingState();
});
sizeObserver.observe(header);
window.addEventListener('scroll', scheduleReadingState, { passive: true });
window.addEventListener('resize', scheduleReadingState);
window.addEventListener('pageshow', scheduleReadingState);
document.fonts?.ready.then(scheduleReadingState);
updateReadingState();

menu.addEventListener('pointerenter', event => {
  if (!finePointer.matches || event.pointerType !== 'mouse') return;
  clearTimeout(closeTimer);
  if (!menu.open) {
    hoverOpened = true;
    menu.open = true;
  }
});

menu.addEventListener('pointerleave', event => {
  if (!hoverOpened || event.pointerType !== 'mouse') return;
  closeTimer = setTimeout(() => {
    if (hoverOpened && !menu.contains(document.activeElement)) closeMenu();
  }, 180);
});

trigger.addEventListener('click', event => {
  if (hoverOpened && menu.open && event.detail > 0) {
    event.preventDefault();
    hoverOpened = false;
    clearTimeout(closeTimer);
  }
});

menu.addEventListener('toggle', () => {
  if (!menu.open) hoverOpened = false;
});

menu.addEventListener('focusout', event => {
  if (event.relatedTarget && !menu.contains(event.relatedTarget)) closeMenu();
});

document.addEventListener('pointerdown', event => {
  if (menu.open && !menu.contains(event.target)) closeMenu();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    event.preventDefault();
    closeMenu(menu.contains(document.activeElement));
  }
});
