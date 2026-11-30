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

(function () {
  'use strict';
  var directory = document.querySelector('#alumni-directory');
  if (directory) {
    var cards = Array.from(directory.querySelectorAll('[data-alumni-card]'));
    var search = directory.querySelector('#alumni-search');
    var field = directory.querySelector('#alumni-field');
    var generation = directory.querySelector('#alumni-generation');
    var locationFilter = directory.querySelector('#alumni-location');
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
      var query = search.value.trim().toLocaleLowerCase();
      var visible = 0;
      cards.forEach(function (card) {
        var matches = (!query || card.textContent.toLocaleLowerCase().includes(query)) &&
          (!field.value || card.dataset.field === field.value) &&
          (!generation.value || card.dataset.generation === generation.value) &&
          (!locationFilter.value || card.dataset.location.toLocaleLowerCase().includes(locationFilter.value.toLocaleLowerCase()));
        card.hidden = !matches; if (matches) visible++;
      });
      directory.querySelector('[data-directory-count]').textContent = cards.length ? visible + ' of ' + cards.length + ' approved profiles' : 'Profiles will appear after verification and approval.';
      directory.querySelector('[data-directory-empty]').hidden = cards.length > 0;
      directory.querySelector('[data-directory-no-results]').hidden = cards.length === 0 || visible > 0;
    }
    [search, field, generation, locationFilter].forEach(function (control) { control.addEventListener('input', filter); control.addEventListener('change', filter); });
    filter();
  }
  var form = document.querySelector('#alumni-profile-form');
  if (!form) return;
  var result = document.querySelector('#profile-draft');
  var error = document.querySelector('#profile-error');
  var draftText = '', photo = null;
  function value(name) { return form.elements.namedItem(name).value.trim(); }
  form.addEventListener('input', function () { result.hidden = true; error.textContent = ''; draftText = ''; photo = null; });
  form.addEventListener('submit', function (event) {
    event.preventDefault(); result.hidden = true; error.textContent = '';
    if (!form.reportValidity()) return;
    if (['display_name','generation','professional_field','country'].some(function (name) { return !value(name); })) {
      error.textContent = 'Please enter a name, generation, professional field and country using more than spaces.'; return;
    }
    var selected = form.elements.namedItem('photo').files[0];
    if (selected && (!['image/jpeg','image/png','image/webp'].includes(selected.type) || selected.size > 5 * 1024 * 1024)) {
      error.textContent = 'Choose a JPEG, PNG or WebP photo no larger than 5 MB.'; return;
    }
    if (selected && !form.elements.namedItem('photo_consent').checked) {
      error.textContent = 'Please confirm photo permission, or remove the photo.'; return;
    }
    photo = selected || null;
    draftText = [
      'ATTICA PROFILE - FOR PRIVATE REVIEW, NOT AUTOMATIC PUBLICATION',
      '', 'PUBLIC PROFILE PROPOSED BY THE MEMBER',
      'Display name: ' + value('display_name'),
      'Generation / years: ' + value('generation'),
      'Professional field: ' + value('professional_field'),
      'Field of study: ' + (value('field_of_study') || 'Not supplied'),
      'City / general area: ' + (value('city') || 'Not supplied'),
      'Country: ' + value('country'),
      'Introduction: ' + (value('bio') || 'Not supplied'),
      'Networking interests: ' + (value('networking_interests') || 'Not supplied'),
      '', 'PERMISSIONS',
      'Member agreed to public directory publication after review: Yes',
      'Photo publication permission: ' + (photo ? 'Yes, selected photo: ' + photo.name : 'No photo included'),
      '', 'PRIVATE - DO NOT PUBLISH',
      'Reply email: ' + (value('reply_email') || 'Not supplied'),
      'Verification note: ' + (value('verification_note') || 'Not supplied'),
      '', 'Reviewer: verify the connection and details, confirm consent, and publish only approved public fields. Please keep private notes and contact details out of the public directory.'
    ].join('\n');
    document.querySelector('#profile-preview').textContent = draftText;
    var email = form.dataset.reviewEmail || '';
    var number = form.dataset.reviewWhatsapp || '';
    document.querySelector('#profile-email').href = 'mailto:' + email + '?subject=' + encodeURIComponent('Attica alumni profile for review - ' + value('display_name')) + '&body=' + encodeURIComponent(draftText);
    document.querySelector('#profile-whatsapp').href = 'https://wa.me/' + number + '?text=' + encodeURIComponent(draftText);
    document.querySelector('#profile-attachment-note').textContent = photo ? 'Photo selected: ' + photo.name + '. Attach it yourself in email or WhatsApp. The phone share option can include it where supported.' : 'No photo selected. You can still share this profile draft for review.';
    var share = document.querySelector('#profile-share');
    share.hidden = !(navigator.share && navigator.canShare && photo && navigator.canShare({files:[photo]}));
    document.querySelector('#profile-share-status').textContent = '';
    result.hidden = false; document.querySelector('#draft-heading').focus();
  });
  document.querySelector('#profile-download').addEventListener('click', function () {
    if (!draftText) return;
    var url = URL.createObjectURL(new Blob([draftText], {type:'text/plain;charset=utf-8'}));
    var link = document.createElement('a'); link.href = url; link.download = 'attica-profile-review.txt'; link.click();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });
  document.querySelector('#profile-share').addEventListener('click', async function () {
    if (!draftText || !photo || !navigator.share) return;
    var textFile = new File([draftText], 'attica-profile-review.txt', {type:'text/plain'});
    var files = [textFile, photo];
    if (!navigator.canShare({files:files})) { document.querySelector('#profile-share-status').textContent = 'Use the email or WhatsApp draft and attach the photo manually on this device.'; return; }
    try {
      await navigator.share({title:'Attica profile for review',text:'Please review my Attica profile draft and photo.',files:files});
      document.querySelector('#profile-share-status').textContent = 'Check the app you chose to confirm whether your draft was sent. It has not been published to this website.';
    } catch (failure) {
      document.querySelector('#profile-share-status').textContent = failure.name === 'AbortError' ? 'Sharing cancelled. Nothing has been published.' : 'Sharing is unavailable here. Use the email or WhatsApp draft instead.';
    }
  });
})();
