const header = document.querySelector('[data-site-header]');
const root = document.documentElement;
const desktopNav = header.querySelector('.primary-nav');
const menus = [...desktopNav.querySelectorAll('.service-menu')];
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const desktopLayout = matchMedia('(min-width: 53.001rem)');
const mobileButton = header.querySelector('.mobile-menu-button');
const drawer = header.querySelector('.mobile-drawer');
let openMenu = null;
let pinnedMenu = null;
let closeTimer = 0;
let readingFrame = 0;
let restoringFocus = false;

function updateReadingState() {
  readingFrame = 0;
  const scrollable = root.scrollHeight - root.clientHeight;
  const progress = scrollable > 0 ? Math.max(0, Math.min(1, scrollY / scrollable)) : 0;
  header.style.setProperty('--reading-progress', progress);
  header.classList.toggle('is-scrolled', scrollY > 14);
}

function scheduleReadingState() {
  if (!readingFrame) readingFrame = requestAnimationFrame(updateReadingState);
}

function showMenu(menu) {
  clearTimeout(closeTimer);
  menus.forEach(item => { item.open = item === menu; });
  openMenu = menu;
}

function closeMenu(restoreFocus = false) {
  const trigger = openMenu?.querySelector('summary');
  pinnedMenu = null;
  showMenu(null);
  if (restoreFocus && trigger) {
    restoringFocus = true;
    trigger.focus({ preventScroll: true });
    restoringFocus = false;
  }
}

window.addEventListener('scroll', scheduleReadingState, { passive: true });
window.addEventListener('resize', scheduleReadingState);
window.addEventListener('pageshow', scheduleReadingState);
document.fonts?.ready.then(scheduleReadingState);
updateReadingState();

for (const menu of menus) {
  const trigger = menu.querySelector('summary');
  menu.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse' || !finePointer.matches) return;
    if (pinnedMenu !== menu) pinnedMenu = null;
    showMenu(menu);
  });

  menu.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse' || pinnedMenu === menu) return;
    closeTimer = setTimeout(() => {
      if (openMenu === menu && !menu.contains(document.activeElement)) closeMenu();
    }, 170);
  });

  trigger.addEventListener('focus', () => {
    if (restoringFocus || !desktopLayout.matches) return;
    if (pinnedMenu !== menu) pinnedMenu = null;
    showMenu(menu);
  });

  trigger.addEventListener('click', event => {
    event.preventDefault();
    if (pinnedMenu === menu) closeMenu();
    else {
      pinnedMenu = menu;
      showMenu(menu);
    }
  });
}

desktopNav.addEventListener('focusout', event => {
  if (event.relatedTarget && !desktopNav.contains(event.relatedTarget)) closeMenu();
});

document.addEventListener('pointerdown', event => {
  if (openMenu && !openMenu.contains(event.target)) closeMenu();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && openMenu && !drawer.open) {
    event.preventDefault();
    closeMenu(openMenu.contains(document.activeElement));
  }
});

mobileButton.hidden = false;
mobileButton.addEventListener('click', () => {
  closeMenu();
  drawer.showModal();
  mobileButton.setAttribute('aria-expanded', 'true');
});

drawer.addEventListener('close', () => {
  mobileButton.setAttribute('aria-expanded', 'false');
  if (!desktopLayout.matches) mobileButton.focus({ preventScroll: true });
});

drawer.addEventListener('click', event => {
  if (event.target === drawer || event.target.closest('a[href]')) drawer.close();
});

desktopLayout.addEventListener('change', () => {
  closeMenu();
  if (desktopLayout.matches && drawer.open) drawer.close();
});

function openProjectFromHash() {
  const id = location.hash.slice(1);
  const item = document.getElementById(id);
  if (item?.matches('.topics details')) {
    item.open = true;
    item.scrollIntoView({ block: 'start' });
  }
}

window.addEventListener('hashchange', openProjectFromHash);
openProjectFromHash();
