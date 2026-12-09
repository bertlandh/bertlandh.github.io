const scene = document.querySelector('.quarry-scene');
const canvas = scene.querySelector('canvas');
const control = scene.querySelector('button');
const paint = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const duration = 3400;
let frame = 0;
let start = 0;
let elapsed = 0;
let introduced = false;

function shape(points, fill, stroke) {
  paint.beginPath();
  points.forEach(([x, y], index) => index ? paint.lineTo(x, y) : paint.moveTo(x, y));
  paint.closePath();
  paint.fillStyle = fill;
  paint.fill();
  if (stroke) {
    paint.strokeStyle = stroke;
    paint.lineWidth = 2;
    paint.stroke();
  }
}

function block(x, y, w, h, fill) {
  paint.fillStyle = fill;
  paint.fillRect(x, y, w, h);
}

function line(points, width, color) {
  paint.beginPath();
  points.forEach(([x, y], index) => index ? paint.lineTo(x, y) : paint.moveTo(x, y));
  paint.lineWidth = width;
  paint.lineCap = 'round';
  paint.lineJoin = 'round';
  paint.strokeStyle = color;
  paint.stroke();
}

function ground() {
  paint.clearRect(0, 0, 720, 490);
  line([[42,405],[323,405],[395,395],[469,395],[508,372],[533,375],[566,350],[595,357],[636,343],[683,343]], 2, '#dbe9ffb8');
  line([[42,430],[303,430],[399,418],[531,422],[651,385],[683,385]], 1.5, '#b0cdff73');
  line([[42,448],[320,448],[408,439],[530,443],[667,408]], 1.5, '#b0cdff4d');
  for (let x = 42; x <= 682; x += 40) {
    line([[x,461],[x,467]], 1, '#dbe9ff8c');
  }
  for (const [x,y] of [[42,367],[683,323],[395,188]]) {
    line([[x-7,y],[x+7,y]], 1, '#dbe9ff9e');
    line([[x,y-7],[x,y+7]], 1, '#dbe9ff9e');
  }
}

function excavator(load, lift) {
  const pivot = [243, 325];
  const elbow = [342 + lift * 17 - load * 23, 218 + load * 63 - lift * 21];
  const wrist = [493 + lift * 49 - load * 12, 333 + load * 43 - lift * 62];
  const arm = [pivot, elbow, wrist];
  shape([[115,382],[126,372],[294,372],[305,382],[305,395],[294,405],[126,405],[115,395]], '#183a64', '#e0ecff');
  for (let x = 130; x < 294; x += 19) block(x, 381, 8, 14, '#8eabd5');
  block(177, 356, 83, 16, '#8eabd5');
  shape([[137,357],[136,315],[190,315],[205,278],[247,278],[275,312],[274,356]], '#9ab8eb', '#e0ecff');
  shape([[204,315],[217,287],[244,287],[260,313],[257,331],[204,331]], '#173662', '#e0ecff');
  line([[235,288],[235,330]], 3, '#e0ecff');
  block(145, 328, 45, 6, '#173662');

  line(arm, 25, '#e0ecff');
  line(arm, 18, '#658bc6');
  line([[260,319],[elbow[0] - 7,elbow[1] + 20],[wrist[0] - 12,wrist[1] + 5]], 3, '#e0ecff');
  for (const [x,y] of arm) {
    paint.beginPath();
    paint.arc(x, y, 6, 0, Math.PI * 2);
    paint.fillStyle = '#173662';
    paint.fill();
  }
  paint.save();
  paint.translate(...wrist);
  paint.rotate(load * .55 + lift * .85);
  shape([[-8,-5],[29,-5],[44,17],[36,36],[12,36],[3,24]], '#85a5db', '#e0ecff');
  line([[12,36],[42,37],[49,32]], 3, '#e0ecff');
  paint.restore();
}

function debris(progress) {
  if (progress < .46 || progress > .83) return;
  const time = (progress - .46) / .37;
  for (let i = 0; i < 27; i++) {
    const x = 507 + time * (15 + (i * 37) % 158);
    const y = 369 - Math.sin(time * Math.PI) * (22 + (i * 43) % 112) - i % 8;
    const size = 2 + i % 5;
    paint.globalAlpha = (1 - time) * .88;
    shape([[x,y],[x+size,y-3],[x+size+2,y+size],[x-2,y+4]], i % 2 ? '#ffd0ae' : '#eea58b');
  }
  paint.globalAlpha = 1;
}

function draw(progress) {
  ground();
  const load = Math.sin(Math.PI * Math.min(1, progress / .64)) ** 2;
  const lift = Math.sin(Math.PI * Math.max(0, (progress - .36) / .64)) ** 2;
  excavator(load, lift);
  debris(progress);
}

function setPlaying(playing) {
  control.dataset.playing = String(playing);
  control.setAttribute('aria-label', playing ? 'Pause quarry animation' : 'Play quarry animation');
}

function pause() {
  cancelAnimationFrame(frame);
  frame = 0;
  start = 0;
  setPlaying(false);
}

function tick(now) {
  const delta = start ? now - start : 0;
  start = now;
  elapsed = Math.min(duration, elapsed + delta);
  draw(elapsed / duration);
  if (elapsed < duration) frame = requestAnimationFrame(tick);
  else pause();
}

function play() {
  if (frame || reduced.matches || document.hidden) return;
  if (elapsed >= duration) elapsed = 0;
  setPlaying(true);
  frame = requestAnimationFrame(tick);
}

if (paint) {
  canvas.hidden = false;
  control.hidden = false;
  draw(0);
  control.addEventListener('click', () => {
    introduced = true;
    if (frame) pause();
    else play();
  });
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    pause();
    introduced = true;
    elapsed = 0;
    draw(0);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) pause();
    else if (!introduced) {
      introduced = true;
      play();
    }
  }, { threshold: .15 });
  observer.observe(scene);
}
