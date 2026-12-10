// Set the real number in international format (digits only) before launch.
const whatsappNumber = "";
const whatsapp = document.querySelector("#whatsapp");
const contact = document.querySelector("#contact-dialog");
if (/^[1-9][0-9]{7,14}$/.test(whatsappNumber)) {
  const message = encodeURIComponent("Hello! I'd like to learn more about visiting your church.");
  whatsapp.href = `https://wa.me/${whatsappNumber}?text=${message}`;
} else {
  whatsapp.setAttribute("aria-haspopup", "dialog");
  whatsapp.addEventListener("click", (event) => {
    event.preventDefault();
    contact.showModal();
  });
  contact.addEventListener("close", () => whatsapp.focus());
}

const play = document.querySelector("#play-welcome");
const videoDialog = document.querySelector("#video-dialog");
const player = document.querySelector("#player");
const videoId = new URL(play.href).searchParams.get("v");
const heroVideo = document.querySelector("#hero-video");
const toggleHero = document.querySelector("#toggle-hero-video");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let heroPlayer;
let heroReady = false;
let heroWantsPlayback = !motionPreference.matches;

function syncHeroPlayback() {
  if (!heroReady) return;
  const shouldPlay = heroWantsPlayback && !videoDialog.open && !motionPreference.matches;
  toggleHero.textContent = shouldPlay ? "Pause video" : "Resume video";
  if (shouldPlay) {
    heroPlayer.mute();
    heroPlayer.playVideo();
  } else {
    heroPlayer.pauseVideo();
  }
}

toggleHero.addEventListener("click", () => {
  heroWantsPlayback = !heroWantsPlayback;
  syncHeroPlayback();
});
motionPreference.addEventListener("change", () => {
  if (heroReady) toggleHero.hidden = motionPreference.matches;
  if (motionPreference.matches) heroVideo.classList.remove("is-visible");
  syncHeroPlayback();
});

if (!motionPreference.matches) {
  window.onYouTubeIframeAPIReady = () => {
    const frame = document.createElement("iframe");
    frame.title = "Muted church welcome video";
    frame.tabIndex = -1;
    frame.allow = "autoplay; encrypted-media";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    const params = new URLSearchParams({
      enablejsapi: "1", playsinline: "1", controls: "0", disablekb: "1",
      loop: "1", playlist: videoId, rel: "0", origin: window.location.origin
    });
    frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;
    heroVideo.append(frame);
    heroPlayer = new window.YT.Player(frame, {
      events: {
        onReady() {
          heroReady = true;
          toggleHero.hidden = motionPreference.matches;
          syncHeroPlayback();
        },
        onStateChange({ data }) {
          if (data === window.YT.PlayerState.PLAYING && !motionPreference.matches) {
            heroVideo.classList.add("is-visible");
          }
        },
        onAutoplayBlocked() {
          heroWantsPlayback = false;
          toggleHero.textContent = "Start video";
        },
        onError() {
          heroVideo.classList.remove("is-visible");
          toggleHero.hidden = true;
        }
      }
    });
  };
  const youtubeApi = document.createElement("script");
  youtubeApi.src = "https://www.youtube.com/iframe_api";
  youtubeApi.async = true;
  document.head.append(youtubeApi);
}

play.setAttribute("aria-haspopup", "dialog");
play.addEventListener("click", (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  videoDialog.showModal();
  syncHeroPlayback();
  const frame = document.createElement("iframe");
  frame.title = "Welcome to Mosaic Church — YouTube video";
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  frame.allowFullscreen = true;
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`;
  player.append(frame);
});
videoDialog.addEventListener("close", () => {
  player.replaceChildren();
  syncHeroPlayback();
  play.focus();
});

const monthName = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" });
const shortMonth = new Intl.DateTimeFormat("en", { month: "short" });
const fullDate = new Intl.DateTimeFormat("en", { dateStyle: "full" });
const monthHeading = document.querySelector("#month");
const calendar = document.querySelector("#days");
const scheduleTitle = document.querySelector("#schedule-title");
const list = document.querySelector("#event-list");
const today = new Date();
let year = today.getFullYear();
let month = today.getMonth();
let selectedDay = null;

function monthlyEvents(year, month) {
  const lastDay = new Date(year, month + 1, 0).getDate();
  const events = [];
  for (let day = 1; day <= lastDay; day++) {
    const weekday = new Date(year, month, day).getDay();
    if (weekday === 0) events.push({ day, time: "10:00 a.m.", title: "Sunday Worship", detail: "Worship and a message for the whole church." });
    if (weekday === 3) events.push({ day, time: "6:30 p.m.", title: "Midweek Bible Study", detail: "Read, discuss, and pray together." });
    if (weekday === 6 && day >= 8 && day <= 14) events.push({ day, time: "9:00 a.m.", title: "Community Serve Day", detail: "A morning to lend a hand in the neighbourhood." });
  }
  return events;
}

function eventCard(event, eventYear, eventMonth) {
    const item = document.createElement("article");
    item.className = "event";
    const date = document.createElement("time");
    date.className = "event-date";
    date.dateTime = [eventYear, eventMonth + 1, event.day].map((part) => String(part).padStart(2, "0")).join("-");
    const number = document.createElement("span");
    number.textContent = event.day;
    date.append(shortMonth.format(new Date(eventYear, eventMonth, event.day)), number);
    const description = document.createElement("div");
    const title = document.createElement("h4");
    title.textContent = event.title;
    const time = document.createElement("p");
    time.textContent = event.time;
    const detail = document.createElement("p");
    detail.textContent = event.detail;
    description.append(title, time, detail);
    item.append(date, description);
    return item;
}

function drawSchedule(events) {
  scheduleTitle.textContent = selectedDay ? fullDate.format(new Date(year, month, selectedDay)) : "This month";
  list.replaceChildren(...events
    .filter(({ day }) => !selectedDay || day === selectedDay)
    .map((event) => eventCard(event, year, month)));
}

function showUpcoming() {
  const nextMonth = new Date(year, month + 1, 1);
  const upcoming = monthlyEvents(year, month)
    .filter(({ day }) => day >= today.getDate())
    .map((event) => eventCard(event, year, month));
  if (upcoming.length < 3) {
    const nextYear = nextMonth.getFullYear();
    const nextIndex = nextMonth.getMonth();
    upcoming.push(...monthlyEvents(nextYear, nextIndex)
      .slice(0, 3 - upcoming.length)
      .map((event) => eventCard(event, nextYear, nextIndex)));
  }
  document.querySelector("#featured").replaceChildren(...upcoming.slice(0, 3));
}

function renderMonth() {
  const first = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0).getDate();
  const events = monthlyEvents(year, month);
  const eventDays = new Set(events.map(({ day }) => day));
  const offset = first.getDay();
  monthHeading.textContent = monthName.format(first);
  calendar.replaceChildren();
  for (let week = 0; week < Math.ceil((offset + lastDay) / 7); week++) {
    const row = calendar.insertRow();
    for (let weekday = 0; weekday < 7; weekday++) {
      const day = week * 7 + weekday - offset + 1;
      const cell = row.insertCell();
      if (day < 1 || day > lastDay) continue;
      if (!eventDays.has(day)) {
        cell.textContent = day;
        continue;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day";
      button.textContent = day;
      button.setAttribute("aria-label", "Show events for " + fullDate.format(new Date(year, month, day)));
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        calendar.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
        selectedDay = day;
        button.setAttribute("aria-pressed", "true");
        drawSchedule(events);
      });
      cell.append(button);
    }
  }
  drawSchedule(events);
}

function changeMonth(step) {
  const nextMonth = new Date(year, month + step, 1);
  year = nextMonth.getFullYear();
  month = nextMonth.getMonth();
  selectedDay = null;
  renderMonth();
}

document.querySelector("#previous").addEventListener("click", () => changeMonth(-1));
document.querySelector("#next").addEventListener("click", () => changeMonth(1));
document.querySelector("#all-events").addEventListener("click", () => {
  calendar.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
  selectedDay = null;
  drawSchedule(monthlyEvents(year, month));
});
renderMonth();
showUpcoming();
