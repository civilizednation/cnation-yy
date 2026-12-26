// `wave` is each song's loudness, measured from the mp3 in 120 steps. It draws the sea and pulses the sun,
// so the page never routes audio through Web Audio (which stops lock-screen playback on iPhone).
const TRACKS = [
  { zh: "余茵的晴空", en: "Yu Yin's Clear Sky", dur: 185.232, fx: "petal", wave: [31,33,40,44,61,52,52,59,57,54,54,52,57,57,54,60,55,58,53,51,61,54,55,54,59,53,63,58,62,64,63,64,59,65,68,67,54,56,55,55,56,67,56,65,61,65,73,56,58,55,62,57,66,60,61,62,56,70,57,65,64,75,68,76,70,70,77,78,74,70,72,74,87,37,58,62,60,61,76,66,61,69,58,74,67,60,77,57,68,63,50,53,73,79,81,80,80,75,82,75,86,51,77,81,82,76,84,76,82,84,87,33,51,52,71,95,91,93,99,44] },
  { zh: "踩着浪花跑", en: "Running on the Waves", dur: 191.232, fx: "bubble", wave: [32,48,38,53,42,51,49,51,51,55,57,53,57,54,50,56,56,58,52,52,55,56,51,51,47,49,57,47,62,60,62,61,67,64,65,66,66,69,65,66,69,69,69,49,52,57,65,64,59,65,57,69,60,55,61,64,74,48,64,54,55,78,69,71,67,72,68,69,75,76,77,73,78,47,45,57,65,65,58,68,66,71,63,73,73,35,66,78,76,74,81,81,83,86,82,83,88,81,89,83,88,67,75,83,86,90,87,92,87,94,61,47,69,97,93,99,90,85,83,65] },
  { zh: "晚风里的告白", en: "Confession in the Evening Breeze", dur: 180, fx: "firefly", wave: [24,29,30,39,61,64,63,60,68,62,36,64,63,62,63,53,59,59,59,62,54,60,60,59,59,59,67,68,68,64,70,67,67,71,72,73,71,70,61,69,58,72,65,67,67,33,49,44,50,76,63,58,71,62,69,70,54,67,68,60,72,63,57,56,65,79,71,72,79,77,78,76,80,78,76,77,78,76,47,55,57,49,63,63,53,64,63,70,74,81,87,82,84,85,87,81,83,87,79,80,84,91,99,96,87,59,34,45,30,27,59,88,90,93,94,87,62,44,31,24] },
  { zh: "潮退后的约定", en: "A Promise After the Tide", dur: 266.424, fx: "star", wave: [18,22,23,27,32,38,44,46,26,15,20,23,36,38,27,45,32,30,34,38,39,32,26,31,49,45,31,33,46,35,60,59,45,57,57,49,59,55,56,48,31,39,13,20,22,31,47,40,58,61,57,55,67,55,55,62,51,54,61,57,62,47,37,26,61,69,64,61,68,64,62,66,68,69,65,72,64,63,74,71,66,71,81,82,82,84,80,79,84,35,30,37,22,35,29,26,39,38,81,80,90,99,99,25,32,20,18,28,31,43,23,47,30,26,33,24,18,30,47,24] },
];

const $ = id => document.getElementById(id);
const body = document.body, audio = $('audio');
const MODES = [
  { id: 'all', zh: '循环', en: 'Loop' },
  { id: 'one', zh: '单曲', en: 'Repeat 1' },
  { id: 'mix', zh: '随机', en: 'Shuffle' },
];
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('yy.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('yy.' + k, JSON.stringify(v)); } catch {} },
};
const fmt = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let cur = store.get('track', 0);
if (!TRACKS[cur]) cur = 0;
let likes = store.get('likes', []);
let mode = Math.max(0, MODES.findIndex(m => m.id === store.get('mode', 'all')));
let started = false, dragging = false, reading = false;

/* ---------- build ---------- */
$('stage').insertAdjacentHTML('afterbegin', [0, 1, 2, 3, 4].map(n => `<img src="assets/img/${n}.webp" alt="" draggable="false">`).join(''));
$('tracks').innerHTML = TRACKS.map((t, i) => `<li><button data-i="${i}"><img src="assets/img/${i + 1}-512.jpg" alt=""><div><b>${t.zh}</b><span lang="en">${t.en}</span></div><time>${fmt(t.dur)}</time></button></li>`).join('');
$('strip').innerHTML = TRACKS.map((t, i) => `<button data-i="${i}" aria-label="${t.zh} ${t.en}"><img src="assets/img/${i + 1}-512.jpg" alt=""></button>`).join('');

function seaPath(wave) {
  const pts = wave.map((v, i) => [6 + 88 * i / (wave.length - 1), 113 - v * .25]);
  pts.unshift([0, 113]); pts.push([100, 113]);
  let d = `M0 120L0 113`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], [nx, ny] = pts[i + 1];
    d += `Q${x.toFixed(2)} ${y.toFixed(1)} ${((x + nx) / 2).toFixed(2)} ${((y + ny) / 2).toFixed(1)}`;
  }
  return d + 'L100 113L100 120Z';
}

/* ---------- views ---------- */
const inPlayer = () => body.dataset.view === 'player';
function render() {
  const view = location.hash === '#player' ? 'player' : 'album';
  const scene = view === 'player' ? cur + 1 : 0, t = TRACKS[cur];
  body.dataset.view = view;
  body.dataset.scene = scene;
  $('album').hidden = view !== 'album';
  $('player').hidden = view !== 'player';
  document.querySelectorAll('.stage > img').forEach((im, n) => im.classList.toggle('on', n === scene));
  $('backdrop').style.backgroundImage = `url(assets/img/${scene}-512.jpg)`;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(body).getPropertyValue('--bg');
  $('title').textContent = t.zh;
  $('sub').textContent = t.en;
  const d = seaPath(t.wave);
  $('sea').setAttribute('d', d); $('seaOn').setAttribute('d', d);
  document.querySelectorAll('[data-i]').forEach(b => {
    if (+b.dataset.i === cur && (started || b.parentElement.id === 'strip')) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
  });
  $('openZh').textContent = started ? '正在播放' : '播放全部';
  $('openEn').textContent = started ? 'Now playing' : 'Play all';
  $('like').setAttribute('aria-pressed', likes.includes(cur));
  $('modeLabel').textContent = `${MODES[mode].zh} ${MODES[mode].en}`;
  $('mode').setAttribute('aria-label', `${MODES[mode].zh} ${MODES[mode].en}`);
  $('modeIcon').setAttribute('href', '#i-' + MODES[mode].id);
  setKind(scene ? t.fx : 'petal');
  $('back').hidden = view !== 'player';
  buildLyrics();
  progress();
}
const show = v => { if (v === 'player') { if (!inPlayer()) location.hash = 'player'; } else location.hash = ''; };
addEventListener('hashchange', render);

/* ---------- lyrics ---------- */
let shown = -1, line = -2, touched = 0;
function buildLyrics() {
  $('lyrics').hidden = !(reading && inPlayer());
  $('stage').classList.toggle('reading', reading && inPlayer());
  $('live').classList.toggle('off', reading);
  $('words').setAttribute('aria-pressed', reading);
  if (shown !== cur) {
    shown = cur;
    $('lyrics').innerHTML = LYRICS[cur].map((l, i) => l ? `<button data-l="${i}">${l[2]}</button>` : '<i></i>').join('');
    $('lyrics').scrollTop = 0;
  }
  line = -2; touched = 0;
  syncLyrics();
}
function syncLyrics() {
  const t = audio.currentTime, ls = LYRICS[cur];
  let n = -1;
  for (let i = 0; i < ls.length; i++) if (ls[i] && ls[i][0] - .25 <= t) n = i;
  // Between verses the single line under the cover rests; the full sheet keeps its place.
  const live = n >= 0 && t < ls[n][1] + 2.5 ? ls[n][2] : '♪';
  if ($('live').textContent !== live) $('live').textContent = live;
  if (n === line) return;
  const first = line === -2;
  line = n;
  const box = $('lyrics');
  box.querySelector('[aria-current]')?.removeAttribute('aria-current');
  const el = box.querySelector(`[data-l="${n}"]`);
  el?.setAttribute('aria-current', 'true');
  if (!box.hidden && Date.now() - touched > 3000)
    box.scrollTo({ top: el ? el.offsetTop - box.clientHeight * .42 + el.offsetHeight / 2 : 0, behavior: first || calm.matches ? 'auto' : 'smooth' });
}
const read = on => { reading = on; buildLyrics(); };

/* ---------- playback ---------- */
const src = i => `assets/audio/0${i + 1}.mp3`;
function load(i) {
  cur = i;
  audio.src = src(i);
  store.set('track', i);
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({
    title: TRACKS[i].zh, artist: '余茵 Yu Yin', album: '余茵 Vol.1',
    artwork: [{ src: new URL(`assets/img/${i + 1}-512.jpg`, document.baseURI).href, sizes: '512x512', type: 'image/jpeg' }],
  });
  render();
}
function play() {
  started = true;
  audio.play().catch(e => { if (e.name !== 'AbortError' && !audio.error) syncPlay(); });
}
function go(i) { load(i); play(); render(); }
function step(d) {
  let n = (cur + d + TRACKS.length) % TRACKS.length;
  if (MODES[mode].id === 'mix') do n = Math.floor(Math.random() * TRACKS.length); while (n === cur);
  go(n);
}
const prev = () => { if (audio.currentTime > 4) audio.currentTime = 0; else step(-1); };
const toggle = () => audio.paused ? (audio.error ? go(cur) : play()) : audio.pause();
const length = () => isFinite(audio.duration) && audio.duration ? audio.duration : TRACKS[cur].dur;

function syncPlay() {
  const on = !audio.paused;
  $('playIcon').setAttribute('href', on ? '#i-pause' : '#i-play');
  $('play').setAttribute('aria-label', on ? '暂停 Pause' : '播放 Play');
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = on ? 'playing' : 'paused';
  if (!on) $('play').classList.remove('wait');
}
function paint(p) {
  const x = 6 + 88 * p;
  // Clip each layer's own box: iOS does not repaint when a clipPath shared between two SVGs changes.
  document.querySelectorAll('.done').forEach(s => { s.style.webkitClipPath = s.style.clipPath = `inset(0 ${(100 - x).toFixed(2)}% 0 0)`; });
  const h = $('seek').parentElement.clientHeight / 120;
  $('sun').style.left = x + '%';
  $('sun').style.top = (84 - 66 * (1 - (2 * p - 1) ** 2)) * h + 'px';
  $('cur').textContent = fmt(p * length());
  $('dur').textContent = fmt(length());
  $('seek').setAttribute('aria-valuetext', `${fmt(p * length())} / ${fmt(length())}`);
}
function progress() {
  if (dragging) return;
  const p = Math.min(1, audio.currentTime / length());
  $('seek').value = p * 1000;
  paint(p);
  syncLyrics();
}
$('seek').addEventListener('input', e => { dragging = true; paint(e.target.value / 1000); });
$('seek').addEventListener('change', e => { audio.currentTime = e.target.value / 1000 * length(); dragging = false; progress(); });

audio.addEventListener('play', syncPlay);
audio.addEventListener('pause', syncPlay);
audio.addEventListener('timeupdate', progress);
audio.addEventListener('seeked', progress);
audio.addEventListener('loadedmetadata', progress);
audio.addEventListener('waiting', () => $('play').classList.add('wait'));
audio.addEventListener('playing', () => $('play').classList.remove('wait'));
audio.addEventListener('ended', () => MODES[mode].id === 'one' ? (audio.currentTime = 0, play()) : step(1));
audio.addEventListener('error', () => { syncPlay(); toast('加载失败，请再试一次 Tap play to retry'); });

let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3200);
}

$('play').onclick = toggle;
$('next').onclick = () => step(1);
$('prev').onclick = prev;
$('back').onclick = () => show('album');
$('open').onclick = () => { if (!started) go(0); show('player'); };
$('tracks').onclick = e => {
  const b = e.target.closest('[data-i]');
  if (!b) return;
  if (!started || +b.dataset.i !== cur) go(+b.dataset.i);
  show('player');
};
$('strip').onclick = e => { const b = e.target.closest('[data-i]'); if (b && +b.dataset.i !== cur) go(+b.dataset.i); };
$('words').onclick = () => read(!reading);
$('live').onclick = () => read(true);
$('lyrics').onclick = e => {
  const b = e.target.closest('[data-l]');
  if (!b) return;
  touched = 0;
  audio.currentTime = Math.max(0, LYRICS[cur][b.dataset.l][0] - .2);
  play();
};
for (const ev of ['wheel', 'touchmove']) $('lyrics').addEventListener(ev, () => touched = Date.now(), { passive: true });
$('mode').onclick = () => { mode = (mode + 1) % MODES.length; store.set('mode', MODES[mode].id); render(); };
$('like').onclick = e => {
  const on = !likes.includes(cur);
  likes = on ? [...likes, cur] : likes.filter(i => i !== cur);
  store.set('likes', likes);
  $('like').setAttribute('aria-pressed', on);
  $('like').classList.toggle('pop', on);
  if (on) { const r = e.currentTarget.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); }
};
$('like').addEventListener('animationend', () => $('like').classList.remove('pop'));

let sx = null;
$('stage').addEventListener('pointerdown', e => { if (reading || !inPlayer() || e.target.closest('button')) return; sx = e.clientX; $('stage').setPointerCapture(e.pointerId); });
$('stage').addEventListener('pointerup', e => {
  if (sx === null) return;
  const dx = e.clientX - sx;
  sx = null;
  if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
  else if (Math.abs(dx) < 8) read(true);
});
$('stage').addEventListener('pointercancel', () => sx = null);

addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || !inPlayer()) return;
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); toggle(); }
  if (e.target.id === 'seek') return;
  if (e.key === 'ArrowRight') step(1);
  if (e.key === 'ArrowLeft') prev();
});
if ('mediaSession' in navigator) for (const [k, f] of Object.entries({
  play, pause: () => audio.pause(), nexttrack: () => step(1), previoustrack: prev,
  seekto: d => audio.currentTime = d.seekTime,
})) try { navigator.mediaSession.setActionHandler(k, f); } catch {}

/* ---------- petals, bubbles, fireflies, stars ---------- */
const cv = $('fx'), cx = cv.getContext('2d');
let W, H, bits = [], hearts = [], kind = '', last = 0, raf = 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const LOOK = {
  petal: { n: 16, r: [5, 9], vx: [8, 24], vy: [16, 34] },
  bubble: { n: 22, r: [2, 8], vx: [-6, 6], vy: [-34, -12] },
  firefly: { n: 20, r: [2, 4], vx: [-8, 8], vy: [-9, 3] },
  star: { n: 26, r: [2, 5], vx: [0, 0], vy: [0, 0] },
};
function size() {
  const d = Math.min(2, devicePixelRatio || 1);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * d; cv.height = H * d;
  cx.setTransform(d, 0, 0, d, 0, 0);
  progress();
}
function setKind(k) {
  if (k === kind) return;
  kind = k;
  const l = LOOK[k];
  bits = Array.from({ length: l.n }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(...l.r), vx: rnd(...l.vx), vy: rnd(...l.vy), a: rnd(0, 6.3), s: rnd(.4, 1.4) }));
}
function burst(x, y) {
  if (calm.matches) return;
  const c = getComputedStyle(body).getPropertyValue('--hot');
  for (let i = 0; i < 16; i++) hearts.push({ x, y, vx: rnd(-150, 40), vy: rnd(-260, -90), r: rnd(5, 11), t: 1, c });
}
function heart(x, y, r) {
  cx.beginPath(); cx.moveTo(x, y + r);
  cx.bezierCurveTo(x - r * 1.9, y - r * .2, x - r * .8, y - r * 1.5, x, y - r * .45);
  cx.bezierCurveTo(x + r * .8, y - r * 1.5, x + r * 1.9, y - r * .2, x, y + r);
  cx.fill();
}
const energy = () => audio.paused ? 0 : TRACKS[cur].wave[Math.min(119, Math.floor(audio.currentTime / length() * 120))] / 99;
let glow = 0;
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (inPlayer() && !audio.paused) syncLyrics();
  const e = energy(), sp = .5 + e * 1.3;
  glow += (e - glow) * .05;
  if (inPlayer()) $('sun').style.setProperty('--glow', (.7 + glow * .5 + (audio.paused ? 0 : Math.sin(now / 420) * .07)).toFixed(3));
  cx.clearRect(0, 0, W, H);
  // Keep the text area clear: particles fade out below the cover on phones.
  const floor = W >= 820 ? H * 1.3 : $('stage').clientHeight;
  for (const b of bits) {
    b.a += dt * b.s;
    b.x += (b.vx + Math.sin(b.a) * 12 * (b.vy ? 1 : 0)) * dt * sp; b.y += b.vy * dt * sp;
    if (b.y > H + 12) { b.y = -12; b.x = rnd(-40, W); }
    if (b.y < -12) { b.y = Math.min(H, floor) + 10; b.x = rnd(0, W); }
    if (b.x > W + 12) b.x = -12; if (b.x < -12) b.x = W + 12;
    const fade = Math.max(0, Math.min(1, (floor - b.y) / 60));
    if (!fade) continue;
    const tw = .5 + .5 * Math.sin(b.a * 2);
    if (kind === 'petal') {
      cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.scale(1, .45 + .4 * tw);
      cx.globalAlpha = .9 * fade; cx.fillStyle = '#ffd0e0';
      cx.beginPath(); cx.moveTo(-b.r, 0); cx.quadraticCurveTo(0, -b.r * 1.1, b.r, 0); cx.quadraticCurveTo(0, b.r * 1.1, -b.r, 0); cx.fill();
      cx.restore();
    } else if (kind === 'bubble') {
      cx.globalAlpha = .75 * fade; cx.strokeStyle = '#fff'; cx.lineWidth = 1.3;
      cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 6.3); cx.stroke();
      cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(b.x - b.r * .35, b.y - b.r * .35, b.r * .22, 0, 6.3); cx.fill();
    } else if (kind === 'firefly') {
      cx.fillStyle = '#ffd98a';
      cx.globalAlpha = .2 * tw * fade; cx.beginPath(); cx.arc(b.x, b.y, b.r * 3, 0, 6.3); cx.fill();
      cx.globalAlpha = (.3 + .7 * tw) * fade; cx.beginPath(); cx.arc(b.x, b.y, b.r * .8, 0, 6.3); cx.fill();
    } else {
      const r = b.r * (.4 + tw);
      cx.globalAlpha = tw * fade; cx.fillStyle = '#fff3e6';
      cx.beginPath(); cx.moveTo(b.x, b.y - r); cx.quadraticCurveTo(b.x, b.y, b.x + r, b.y); cx.quadraticCurveTo(b.x, b.y, b.x, b.y + r); cx.quadraticCurveTo(b.x, b.y, b.x - r, b.y); cx.quadraticCurveTo(b.x, b.y, b.x, b.y - r); cx.fill();
    }
  }
  hearts = hearts.filter(h => (h.t -= dt * .8) > 0);
  for (const h of hearts) {
    h.vy += 260 * dt; h.x += h.vx * dt; h.y += h.vy * dt;
    cx.globalAlpha = h.t; cx.fillStyle = h.c; heart(h.x, h.y, h.r);
  }
  cx.globalAlpha = 1;
}
function motion() {
  cancelAnimationFrame(raf);
  cx.clearRect(0, 0, cv.width, cv.height);
  if (!calm.matches) raf = requestAnimationFrame(t => { last = t; frame(t); });
}
calm.addEventListener('change', motion);
addEventListener('resize', size);
size();
load(cur);
syncPlay();
motion();
