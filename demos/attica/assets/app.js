(function () {
  "use strict";
  document.querySelectorAll("[data-slideshow]").forEach(function (root) {
    var slides = Array.from(root.querySelectorAll("[data-slide]"));
    if (slides.length < 2) return;
    var index = 0, timer = null, paused = false, hovering = false, focused = false;
    var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var pause = root.querySelector("[data-pause]");
    var counter = root.querySelector("[data-counter]");
    function show(next, manual) {
      index = (next + slides.length) % slides.length;
      slides.forEach(function (slide, i) { slide.hidden = i !== index; });
      counter.textContent = (index + 1) + " / " + slides.length;
      if (manual) root.querySelector("[data-announcement]").textContent = "Photo " + (index + 1) + " of " + slides.length;
    }
    function schedule() {
      window.clearInterval(timer); timer = null;
      pause.textContent = motion.matches ? "Auto-play off" : paused ? "Play slideshow" : "Pause slideshow";
      pause.disabled = motion.matches;
      if (!paused && !motion.matches && !hovering && !focused && !document.hidden) timer = window.setInterval(function () { show(index + 1, false); }, 6500);
    }
    root.querySelector("[data-next]").addEventListener("click", function () { show(index + 1, true); schedule(); });
    root.querySelector("[data-previous]").addEventListener("click", function () { show(index - 1, true); schedule(); });
    pause.addEventListener("click", function () {
      if (motion.matches) { paused = true; show(index + 1, true); } else paused = !paused;
      schedule();
    });
    root.addEventListener("mouseenter", function () { hovering = true; schedule(); });
    root.addEventListener("mouseleave", function () { hovering = false; schedule(); });
    root.addEventListener("focusin", function () { focused = true; schedule(); });
    root.addEventListener("focusout", function (event) { focused = root.contains(event.relatedTarget); schedule(); });
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener("change", schedule);
    schedule();
  });
})();

(function () {
  "use strict";
  var header = document.querySelector("[data-alumni-header]");
  if (!header) return;
  var menu = header.querySelector(".menu"), nav = header.querySelector("#navigation");
  var groups = Array.from(header.querySelectorAll(".nav-group"));
  var hover = window.matchMedia("(hover: hover) and (min-width: 701px)");
  function closeGroups(except) {
    groups.forEach(function (group) {
      if (group === except) return;
      window.clearTimeout(group.hoverTimer);
      group.querySelector(".nav-trigger").setAttribute("aria-expanded", "false");
      group.querySelector(".nav-panel").hidden = true;
    });
  }
  function openGroup(group) {
    closeGroups(group);
    group.querySelector(".nav-trigger").setAttribute("aria-expanded", "true");
    group.querySelector(".nav-panel").hidden = false;
  }
  function closeMenu() {
    closeGroups(); nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false");
  }
  menu.addEventListener("click", function () {
    var open = menu.getAttribute("aria-expanded") !== "true";
    closeGroups(); nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open));
  });
  groups.forEach(function (group) {
    var trigger = group.querySelector(".nav-trigger"), panel = group.querySelector(".nav-panel");
    trigger.addEventListener("click", function () {
      window.clearTimeout(group.hoverTimer);
      if (trigger.getAttribute("aria-expanded") === "true") closeGroups(); else openGroup(group);
    });
    trigger.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown") { event.preventDefault(); openGroup(group); panel.querySelector("a").focus(); }
    });
    group.addEventListener("mouseenter", function () {
      if (hover.matches) group.hoverTimer = window.setTimeout(function () { openGroup(group); }, 140);
    });
    group.addEventListener("mouseleave", function () {
      window.clearTimeout(group.hoverTimer);
      if (hover.matches && !group.contains(document.activeElement)) closeGroups();
    });
    group.addEventListener("focusout", function (event) {
      if (!group.contains(event.relatedTarget)) closeGroups();
    });
    group.addEventListener("keydown", function (event) {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeGroups(); trigger.focus(); }
    });
  });
  nav.querySelectorAll("a").forEach(function (link) { link.addEventListener("click", closeMenu); });
  document.addEventListener("click", function (event) { if (!header.contains(event.target)) closeMenu(); });
  header.addEventListener("keydown", function (event) {
    if (event.key === "Escape") { closeMenu(); menu.focus(); }
  });
  hover.addEventListener("change", closeMenu);
})();

(async function () {
  'use strict';
  var directory = document.querySelector('#alumni-directory');
  if (!directory) return;
  var count = directory.querySelector('[data-directory-count]');
  var empty = directory.querySelector('[data-directory-empty]');
  var grid = directory.querySelector('.alumni-grid');
  var origin = directory.dataset.directoryService;
  count.textContent = 'Loading approved profiles…';
  empty.hidden = true;
  function text(parent, tag, value, className) {
    if (!value) return;
    var element = document.createElement(tag); element.textContent = value;
    if (className) element.className = className;
    parent.append(element); return element;
  }
  try {
    var response = await fetch(origin + '/api/profiles', {credentials:'omit', cache:'no-store'});
    if (!response.ok) throw new Error('Directory unavailable');
    var data = await response.json();
    if (!Array.isArray(data.profiles)) throw new Error('Invalid directory response');
    grid.replaceChildren();
    data.profiles.forEach(function (member) {
      if (!/^[a-f0-9-]{36}$/.test(member.id)) return;
      var profileUrl = origin + '/profiles/' + member.id;
      var card = document.createElement('article'); card.className = 'alumni-card'; card.dataset.alumniCard = '';
      card.dataset.field = member.professional_field; card.dataset.generation = member.generation;
      card.dataset.location = [member.city, member.country].filter(Boolean).join(', ');
      card.dataset.search = [member.display_name, member.generation, member.professional_field, member.field_of_study, card.dataset.location, member.bio, member.networking_interests].filter(Boolean).join(' ').toLocaleLowerCase();
      if (member.photo && /^\/api\/photos\/[a-f0-9-]+(?:\?v=[a-f0-9-]+)?$/.test(member.photo)) {
        var photo = document.createElement('img'); photo.src = origin + member.photo; photo.alt = 'Profile photo of ' + member.display_name;
        photo.className = 'alumni-photo'; photo.width = 300; photo.height = 300; photo.loading = 'lazy'; photo.decoding = 'async';
        var photoLink = document.createElement('a'); photoLink.href = profileUrl; photoLink.setAttribute('aria-label', 'View ' + member.display_name + ' profile'); photoLink.append(photo); card.append(photoLink);
      }
      text(card, 'p', member.generation, 'eyebrow');
      var heading = document.createElement('h3'), nameLink = document.createElement('a'); nameLink.href = profileUrl; nameLink.textContent = member.display_name; heading.append(nameLink); card.append(heading);
      var profession = document.createElement('p'); text(profession, 'strong', member.professional_field); card.append(profession);
      text(card, 'p', member.field_of_study ? 'Field of study: ' + member.field_of_study : '');
      text(card, 'p', card.dataset.location);
      text(card, 'p', member.bio && member.bio.length > 180 ? member.bio.slice(0,180).trimEnd() + '…' : member.bio);
      var viewLink = document.createElement('a'); viewLink.className = 'button profile-view'; viewLink.href = profileUrl; viewLink.textContent = 'View profile'; viewLink.setAttribute('aria-label', 'View profile: ' + member.display_name); card.append(viewLink);
      grid.append(card);
    });
  } catch (error) {
    count.textContent = 'The directory could not be loaded. Please refresh to try again. You can still submit a profile for review.';
    empty.hidden = true; return;
  }
  var cards = Array.from(grid.querySelectorAll('[data-alumni-card]'));
  var search = directory.querySelector('#alumni-search'), field = directory.querySelector('#alumni-field');
  var generation = directory.querySelector('#alumni-generation'), locationFilter = directory.querySelector('#alumni-location');
  function options(select, values) {
    Array.from(new Set(values.filter(Boolean))).sort().forEach(function (value) {
      var option = document.createElement('option'); option.value = value; option.textContent = value; select.append(option);
    });
  }
  options(field, cards.map(function (card) { return card.dataset.field; }));
  options(generation, cards.map(function (card) { return card.dataset.generation; }));
  options(locationFilter, ['Spanish Town'].concat(cards.map(function (card) { return card.dataset.location; })));
  directory.querySelector('[data-directory-filters]').hidden = false;
  function filter() {
    var query = search.value.trim().toLocaleLowerCase(), visible = 0;
    cards.forEach(function (card) {
      var matches = (!query || card.dataset.search.includes(query)) &&
        (!field.value || card.dataset.field === field.value) && (!generation.value || card.dataset.generation === generation.value) &&
        (!locationFilter.value || card.dataset.location.toLocaleLowerCase().includes(locationFilter.value.toLocaleLowerCase()));
      card.hidden = !matches; if (matches) visible++;
    });
    count.textContent = cards.length ? visible + ' of ' + cards.length + ' approved profiles' : 'Profiles will appear after verification and approval.';
    empty.hidden = cards.length > 0;
    directory.querySelector('[data-directory-no-results]').hidden = cards.length === 0 || visible > 0;
  }
  [search, field, generation, locationFilter].forEach(function (control) { control.addEventListener('input', filter); control.addEventListener('change', filter); });
  filter();
})();
