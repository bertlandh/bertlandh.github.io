const zone = "America/New_York";
const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "full" });
const shortMonth = new Intl.DateTimeFormat("en-US", { month: "short" });
const eastern = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" });
const easternOffset = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" });
const timeLabel = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit", timeZoneName: "short" });
const dateKey = (y,m,d) => [String(y).padStart(4,"0"),String(m+1).padStart(2,"0"),String(d).padStart(2,"0")].join("-");
const now = new Date();
const today = Object.fromEntries(eastern.formatToParts(now).map(({type,value}) => [type, Number(value)]));
const {year: currentYear, month: currentMonth, day: currentDay} = today;
const services = publicContent.weeklyServices.map(service => ({...service}));
const weekdays = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const localTime = new Intl.DateTimeFormat("en-US",{timeZone:"UTC",hour:"numeric",minute:"2-digit"});
function displayTime(time) {
  return localTime.format(new Date("2000-01-01T"+time+":00Z"));
}
function displayRange(service) {
  return displayTime(service.start) + (service.end ? "–"+displayTime(service.end) : "");
}
const sunday = services.find(service => service.id === "sunday");
if (sunday) {
  document.querySelectorAll("[data-sunday-time]").forEach(node => node.textContent = displayTime(sunday.start));
  document.querySelectorAll("[data-sunday-range]").forEach(node => node.textContent = displayRange(sunday));
}
const schedule = document.querySelector("#weekly-schedule");
const homeSchedule = document.querySelector("#home-schedule");
function serviceCard(service, compact) {
  const card = document.createElement("article");
  card.className = "service";
  const label = document.createElement("p");
  label.className = "label";
  label.textContent = weekdays[service.day] + " · " + displayRange(service);
  const title = document.createElement("h3");
  title.textContent = service.title;
  const detail = document.createElement("p");
  detail.textContent = service.detail;
  card.append(label,title,detail);
  if (!compact) {
    card.id = service.id;
    const actions = document.createElement("div");
    actions.className = "service-actions";
    if (service.inPerson) {
      const directions = document.createElement("a");
      directions.href = "visit.html#map-title";
      directions.textContent = "Directions";
      actions.append(directions);
    }
    if (service.online) {
      const access = document.createElement("span");
      access.dataset.zoom = "";
      access.textContent = "Contact the church for Zoom access.";
      actions.append(access);
    }
    card.append(actions);
  }
  return card;
}
for (const service of services) {
  if (schedule) {
    service.card = serviceCard(service,false);
    schedule.append(service.card);
  }
  if (homeSchedule && ["sunday","ministries"].includes(service.id)) homeSchedule.append(serviceCard(service,true));
}
const whatsapp = document.querySelector("#whatsapp");
const contactDialog = document.querySelector("#contact-dialog");
if (/^[1-9][0-9]{7,14}$/.test(whatsappNumber)) {
  whatsapp.href = "https://wa.me/" + whatsappNumber;
} else {
  whatsapp.setAttribute("aria-haspopup","dialog");
  whatsapp.addEventListener("click",event => {
    event.preventDefault();
    contactDialog.showModal();
  });
  contactDialog.addEventListener("close",() => whatsapp.focus());
}
function instant(date, time) {
  // The scheduled times fall outside Eastern Time's clock-change hours.
  const midday = new Date(date + "T12:00:00Z");
  const offset = easternOffset.formatToParts(midday).find(({type}) => type === "timeZoneName").value.slice(3);
  return new Date(date + "T" + time + ":00" + offset);
}
function nextOccurrence(service) {
  const date = new Date(currentYear,currentMonth-1,currentDay);
  date.setDate(date.getDate() + (service.day - date.getDay() + 7) % 7);
  if (instant(dateKey(date.getFullYear(),date.getMonth(),date.getDate()),service.start) <= now) date.setDate(date.getDate()+7);
  return dateKey(date.getFullYear(),date.getMonth(),date.getDate());
}
function calendarFile(event, date) {
  const stamp = (value) => value.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
  const escape = (value) => value.replace(/\\/g,"\\\\").replace(/\r?\n/g,"\\n").replace(/[,;]/g,"\\$&");
  const fields = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Brentwood Church//Schedule//EN",
    "BEGIN:VEVENT", "UID:" + event.id + "-" + date + "@brentwood-church", "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(instant(date,event.start)), "SUMMARY:" + escape(event.title),
    "DESCRIPTION:" + escape(event.detail)
  ];
  if (event.end) fields.push("DTEND:" + stamp(instant(date,event.end)));
  fields.push("END:VEVENT","END:VCALENDAR","");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([fields.join("\r\n")],{type:"text/calendar;charset=utf-8"}));
  link.download = event.id + ".ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
function button(label, action) {
  const control = document.createElement("button");
  control.type = "button";
  control.textContent = label;
  control.addEventListener("click",action);
  return control;
}
async function copy(value, control) {
  const status = document.querySelector("#copy-status");
  try {
    await navigator.clipboard.writeText(value);
    status.textContent = value + " copied.";
    const original = control.textContent;
    control.textContent = "Copied";
    control.disabled = true;
    setTimeout(() => { control.textContent = original; control.disabled = false; },1200);
  } catch {
    status.textContent = "Copy unavailable. Select and copy the displayed value.";
    control.textContent = "Copy unavailable";
  }
}
for (const control of document.querySelectorAll("[data-copy]")) {
  control.hidden = false;
  control.addEventListener("click",() => copy(document.getElementById(control.dataset.copy).textContent, control));
}
for (const service of services) {
  service.date = nextOccurrence(service);
  if (!service.card) continue;
  const actions = service.card.querySelector(".service-actions");
  actions.append(button("Add to calendar",() => calendarFile(service,service.date)));
  const online = zoomAccess[service.online];
  if (online?.approved !== true) continue;
  let url;
  try { url = new URL(online.url); } catch { continue; }
  const meetingId = /^\/j\/(\d{9,11})\/?$/.exec(url.pathname)?.[1];
  if (url.protocol !== "https:" || url.username || url.password || !(url.hostname === "zoom.us" || url.hostname.endsWith(".zoom.us")) || !meetingId) continue;
  const join = document.createElement("a");
  join.href = url.href;
  join.textContent = "Join via Zoom";
  const dial = document.createElement("a");
  dial.href = "tel:+19294362866";
  dial.textContent = "Dial (929) 436-2866";
  const id = document.createElement("span");
  id.textContent = "Meeting ID " + meetingId;
  const copyId = button("Copy meeting ID",() => copy(meetingId,copyId));
  actions.querySelector("[data-zoom]")?.replaceWith(join,id,copyId,dial);
}
const nextLabel = document.querySelector("#next-service");
if (nextLabel && services.length) {
const next = services.reduce((a,b) => instant(a.date,a.start) < instant(b.date,b.start) ? a : b);
nextLabel.textContent = "Next scheduled gathering: " + next.title + " · " + fullDate.format(new Date(next.date+"T12:00:00")) + " · " + timeLabel.format(instant(next.date,next.start));
nextLabel.hidden = false;
}

if (document.querySelector("#days")) {
const monthHeading = document.querySelector("#month");
const calendar = document.querySelector("#days");
const scheduleTitle = document.querySelector("#schedule-title");
const list = document.querySelector("#event-list");
let year = currentYear;
let month = currentMonth-1;
let selectedDay = null;

function monthlyEvents() {
  const events = [];
  const lastDay = new Date(year,month+1,0).getDate();
  for (let day=1; day<=lastDay; day++) {
    const date = dateKey(year,month,day);
    const weekday = new Date(year,month,day).getDay();
    events.push(...services.filter((service) => service.day === weekday).map((service) => ({...service,date,day})));
    events.push(...publicContent.events.filter((event) => event.status === "published" && event.date === date).map((event) => ({...event,day})));
  }
  return events.sort((a,b) => a.day-b.day || a.start.localeCompare(b.start));
}
function eventCard(event) {
  const item = document.createElement("article");
  item.className = "event";
  const date = document.createElement("time");
  date.className = "event-date";
  date.dateTime = event.date;
  const number = document.createElement("span");
  number.textContent = event.day;
  date.append(shortMonth.format(new Date(year,month,event.day)),number);
  const description = document.createElement("div");
  const title = document.createElement("h4");
  title.textContent = event.title;
  const time = document.createElement("p");
  time.textContent = timeLabel.format(instant(event.date,event.start));
  const detail = document.createElement("p");
  detail.textContent = event.detail;
  description.append(title,time,detail);
  item.append(date,description);
  return item;
}
function drawSchedule(events) {
  list.parentElement.scrollTop = 0;
  scheduleTitle.textContent = selectedDay ? fullDate.format(new Date(year,month,selectedDay)) : "This month";
  list.replaceChildren(...events.filter(({day}) => !selectedDay || day === selectedDay).map(eventCard));
}
function renderMonth() {
  const first = new Date(year,month,1);
  const lastDay = new Date(year,month+1,0).getDate();
  const events = monthlyEvents();
  const eventDays = new Set(events.map(({day}) => day));
  const offset = first.getDay();
  monthHeading.textContent = monthName.format(first);
  calendar.replaceChildren();
  for (let week=0;week<Math.ceil((offset+lastDay)/7);week++) {
    const row = calendar.insertRow();
    for (let weekday=0;weekday<7;weekday++) {
      const day = week*7+weekday-offset+1;
      const cell = row.insertCell();
      if (day<1 || day>lastDay) continue;
      if (!eventDays.has(day)) { cell.textContent = day; continue; }
      const control = button(String(day),() => {
        calendar.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed","false");
        selectedDay = day;
        control.setAttribute("aria-pressed","true");
        drawSchedule(events);
      });
      control.className = "day";
      control.setAttribute("aria-label","Show events for " + fullDate.format(new Date(year,month,day)));
      control.setAttribute("aria-pressed","false");
      cell.append(control);
    }
  }
  drawSchedule(events);
}
function changeMonth(step) {
  const date = new Date(year,month+step,1);
  year = date.getFullYear();
  month = date.getMonth();
  selectedDay = null;
  renderMonth();
}
document.querySelector("#previous").addEventListener("click",() => changeMonth(-1));
document.querySelector("#next").addEventListener("click",() => changeMonth(1));
document.querySelector("#all-events").addEventListener("click",() => {
  calendar.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed","false");
  selectedDay = null;
  drawSchedule(monthlyEvents());
});
renderMonth();
}
const outreach = publicContent.events.filter(({status,program}) => status === "published" && program)
  .sort((a,b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
for (const [label, events] of [
  ["Upcoming outreach",outreach.filter((event) => instant(event.date,event.end || event.start) >= now)],
  ["Previous outreach",outreach.filter((event) => instant(event.date,event.end || event.start) < now).reverse()]
]) {
  if (!events.length) continue;
  const section = document.createElement("section");
  const heading = document.createElement("h3");
  heading.textContent = label;
  section.append(heading);
  for (const event of events) {
    const row = document.createElement("p");
    row.textContent = event.program + " · " + event.title + " · " +
      fullDate.format(new Date(event.date+"T12:00:00")) + " · " +
      timeLabel.format(instant(event.date,event.start)) + ". " + event.detail;
    section.append(row);
  }
  document.querySelector("#outreach-events")?.append(section);
}

const viewer = document.querySelector("#photo-viewer");
if (viewer) {
const fullPhoto = document.querySelector("#full-photo");
let activeAlbum, activePhoto, opener, touchStart;
const safePhoto = (photo) => photo.alt && [photo.src,photo.thumb].every((path) => /^assets\/gallery\/[\w/-]+\.(?:avif|webp|jpe?g)$/i.test(path));
const albums = publicContent.albums.filter((album) => album.status === "published")
  .map((album) => ({...album,photos:album.photos.filter(safePhoto)}))
  .filter((album) => album.photos.length);
function showPhoto(index) {
  const { photos } = activeAlbum;
  activePhoto = (index+photos.length)%photos.length;
  const photo = photos[activePhoto];
  fullPhoto.src = photo.src;
  fullPhoto.alt = photo.alt;
  document.querySelector("#photo-caption").textContent = photo.caption || "";
  document.querySelector("#photo-count").textContent = (activePhoto+1) + " of " + photos.length;
}
function photoTile(album,photo,index) {
  const tile = button("View photo",() => {
    activeAlbum = album;
    opener = tile;
    document.querySelector("#photo-title").textContent = album.title;
    showPhoto(index);
    viewer.showModal();
  });
  tile.replaceChildren();
  tile.setAttribute("aria-label","View photo: " + photo.alt);
  const image = document.createElement("img");
  image.src = photo.thumb;
  image.alt = photo.alt;
  image.loading = "lazy";
  image.decoding = "async";
  tile.append(image);
  return tile;
}
const albumList = document.querySelector("#gallery-albums");
if (albums.length) albumList.replaceChildren();
for (const album of albums) {
  const section = document.createElement("article");
  const label = document.createElement("h3");
  label.textContent = album.title;
  const description = document.createElement("p");
  description.textContent = album.description || "";
  const gallery = document.createElement("div");
  gallery.className = "gallery-grid";
  album.photos.forEach((photo,index) => gallery.append(photoTile(album,photo,index)));
  section.append(label,description,gallery);
  albumList.append(section);
}
document.querySelector("#photo-prev").addEventListener("click",() => showPhoto(activePhoto-1));
document.querySelector("#photo-next").addEventListener("click",() => showPhoto(activePhoto+1));
viewer.addEventListener("keydown",(event) => {
  if (event.key === "ArrowLeft") showPhoto(activePhoto-1);
  if (event.key === "ArrowRight") showPhoto(activePhoto+1);
});
fullPhoto.addEventListener("pointerdown",(event) => { if (event.pointerType === "touch") touchStart = event.clientX; });
fullPhoto.addEventListener("pointerup",(event) => {
  if (event.pointerType === "touch" && Number.isFinite(touchStart) && Math.abs(event.clientX-touchStart)>45) showPhoto(activePhoto+(event.clientX<touchStart?1:-1));
  touchStart = undefined;
});
fullPhoto.addEventListener("pointercancel",() => { touchStart = undefined; });
viewer.addEventListener("close",() => opener?.focus());
}
if (location.hash === "#beliefs") document.querySelector("#beliefs").open = true;

const featured = document.querySelector("#home-featured");
if (featured) {
  const album = publicContent.albums.find(item => item.status === "published" && item.photos.some(photo =>
    photo.featured && photo.alt && /^assets\/gallery\/[\w/-]+\.(?:avif|webp|jpe?g)$/i.test(photo.thumb)));
  if (album) {
    const photo = album.photos.find(item => item.featured && item.alt && /^assets\/gallery\/[\w/-]+\.(?:avif|webp|jpe?g)$/i.test(item.thumb));
    const link = document.createElement("a");
    link.href = "events.html#gallery";
    link.className = "featured-photo";
    const image = document.createElement("img");
    image.src = photo.thumb;
    image.alt = photo.alt;
    image.loading = "lazy";
    link.append(image);
    featured.append(link);
  }
}
