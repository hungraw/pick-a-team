const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 60) : ms));
const wall = $('wall'), byName = (n) => TEAMS.find((t) => t.n === n);
const dallas = byName('Dallas Cowboys'), eagles = byName('Philadelphia Eagles');
let mine = dallas, done = false;
// what the wall is doing: choose, picked, busy
let mode = 'busy';

const order = TEAMS.map((t, i) => [(i * 67 + 31) % TEAMS.length, t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
let left = [...order];
for (const [i, t] of order.entries()) {
  const b = document.createElement('button');
  b.ariaLabel = t.n; b.title = t.n;
  b.style.setProperty('--t', `${(i * 47) % 17 - 8}deg`);
  b.innerHTML = `<img src="logos/${t.img}" alt="" draggable="false">`;
  b.onmouseenter = () => mode === 'choose' && ($('p').textContent = t.n);
  b.onclick = (e) => { e.stopPropagation(); if (t === mine && mode === 'picked') unpick(); else if (mode !== 'busy') pick(t); };
  t.el = b;
  wall.append(b);
}
wall.onmouseleave = () => mode === 'choose' && ($('p').textContent = 'You keep it for life.');

let cap = 110;
function fit() {
  const w = wall.clientWidth, h = wall.clientHeight, n = left.length;
  let c = 1, size = 0;
  for (let i = 1; i <= Math.min(n, 30); i++) {
    const s = Math.min(w / i, h / Math.ceil(n / i));
    if (s > size) { c = i; size = s; }
  }
  if (n === 3) { c = 3; size = Math.min(w / 3, h); }
  size = Math.min(size, cap);
  wall.style.setProperty('--c', c);
  wall.style.setProperty('--s', `${size}px`);
  wall.style.setProperty('--w', `${Math.min(w / c, n === 3 ? 250 : size * 1.12)}px`);
}
fit();
addEventListener('resize', fit);

// close the gaps: everyone slides from where they were to a new, roomier place
async function regroup(list, size, ms = 1000) {
  const was = new Map(left.map((t) => [t, t.el.getBoundingClientRect()]));
  left = list; cap = size;
  wall.replaceChildren(...list.map((t) => t.el));
  fit();
  if (calm) return;
  await Promise.all(list.map((t) => {
    const a = was.get(t) || t.el.getBoundingClientRect(), b = t.el.getBoundingClientRect();
    return t.el.animate([
      { transform: `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y + a.height / 2 - b.y - b.height / 2}px) scale(${Math.min(a.width, a.height) / Math.min(b.width, b.height)})` },
      { transform: 'none' },
    ], { duration: ms, easing: 'cubic-bezier(.25,.9,.25,1)' }).finished;
  }));
}

const cv = $('dust'), cx = cv.getContext('2d'), tiny = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
tiny.canvas.width = tiny.canvas.height = 14;
let bits = [], dusting = false;
function crumble(t) {
  t.el.className = 'gone';
  if (calm) return;
  const r = t.el.getBoundingClientRect(), size = Math.min(r.width, r.height), x0 = r.x + (r.width - size) / 2, y0 = r.y + (r.height - size) / 2, cell = size / 14;
  tiny.clearRect(0, 0, 14, 14);
  tiny.drawImage(t.el.firstChild, 0, 0, 14, 14);
  const px = tiny.getImageData(0, 0, 14, 14).data;
  for (let i = 0; i < 196; i++) {
    if (px[i * 4 + 3] < 90 || i % 2) continue;
    const x = i % 14, y = i / 14 | 0;
    bits.push({ x: x0 + x * cell, y: y0 + y * cell, vx: 14 + Math.random() * 46, vy: -8 - Math.random() * 34, s: cell * (.35 + Math.random() * .6), t: -x / 14 * .35, life: .7 + Math.random() * .7, c: `rgb(${px[i * 4]},${px[i * 4 + 1]},${px[i * 4 + 2]})` });
  }
  if (!dusting) { dusting = true; tick = performance.now(); requestAnimationFrame(blow); }
}
let tick = 0;
function blow(now) {
  const dt = Math.min(.04, (now - tick) / 1000); tick = now;
  const d = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== innerWidth * d || cv.height !== innerHeight * d) { cv.width = innerWidth * d; cv.height = innerHeight * d; }
  cx.setTransform(d, 0, 0, d, 0, 0);
  cx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter((b) => (b.t += dt) < b.life);
  for (const b of bits) {
    if (b.t > 0) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx += 40 * dt; }
    cx.globalAlpha = b.t < 0 ? 1 : 1 - b.t / b.life;
    cx.fillStyle = b.c;
    cx.fillRect(b.x, b.y, b.s, b.s);
  }
  cx.globalAlpha = 1;
  if (bits.length) requestAnimationFrame(blow); else dusting = false;
}

function say(h, p, v = '') {
  for (const [id, text] of [['h', h], ['p', p], ['v', v]]) {
    if (text == null || $(id).innerHTML === text) continue;
    $(id).innerHTML = text;
    $(id).classList.remove('say'); void $(id).offsetWidth; $(id).classList.add('say');
  }
}
function add(text) {
  $('v').insertAdjacentHTML('beforeend', `<span class="say">${text}</span>`);
}
function next(label, fn) {
  $('go').hidden = !label;
  $('go').textContent = label || '';
  $('go').onclick = (e) => { e.stopPropagation(); fn(); };
}
const asked = (label) => new Promise((r) => next(label, () => { next(); r(); }));
const times = (n) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const the = (t) => t.lg === 'MLS' ? t.n : `The ${t.n}`;
// the inner voice: one line if you picked Dallas, one if your team is still up, one if it has gone
const voice = (ours, up, out) => mine === dallas ? ours : mine.el.className === 'gone' ? out : up;
const HELLO = 'You are five years old.<br>Pick a <i>team</i>.';

function pick(t) {
  mine = t; mode = 'picked';
  for (const x of TEAMS) x.el.className = x === t ? 'mine' : 'dim';
  const n = t.four.length;
  if (t === dallas) say('You picked the Dallas <i>Cowboys</i>.', 'America’s Team. What could go wrong?', 'It has a star on it. This is the one.');
  else say(n ? `${the(t)} reached the last four <i>${times(n)}</i>.` : `${the(t)} <i>never</i> reached the last four.`,
    `Since ${t.from_ > (t.lg === 'MLS' ? 2003 : 2000) ? `joining in ${t.from_}` : '2000'}. The last four is the round before the final.`,
    n > 5 ? 'So this is what happy feels like.' : n > 2 ? 'Not every year. But you remember each one.' : n ? 'You will tell everyone about it forever.' : 'Sad. But somehow, not the saddest.');
  next('Find the worst pick', losers);
}
function unpick() {
  mode = 'choose';
  for (const x of TEAMS) x.el.className = '';
  say(HELLO, 'You keep it for life.');
  next();
}
$('pick').onclick = () => mode === 'picked' && unpick();

async function remove(list) {
  for (const t of list) {
    if (done) return true;
    crumble(t);
    await wait(30);
  }
  await wait(1200);
  return done;
}

async function losers() {
  mode = 'busy'; wall.className = 'busy';
  next();
  for (const t of TEAMS) t.el.className = '';
  say('Goodbye, every team that lost as much as it <i>won</i>.', '', 'Their fans knew. Nobody ever told them “this is our year”.');
  await wait(1400);
  if (await remove(order.filter((t) => !t.won))) return;
  await asked('Next');
  const good = order.filter((t) => t.won);
  say(`${good.length} winning teams <i>left</i>.`, '', voice('And we are one of them. See? I knew we were good.',
    `${the(mine)} are still here. See? You knew they were good.`, `${the(mine)} are gone. Honestly, you got off easy.`));
  await regroup(good, 110);
  if (done) return;
  next('Keep going', reached);
}

async function reached() {
  next();
  say('Goodbye, every team that reached the last <i>four</i>.', 'Just once since 2000 is enough to leave.', voice('We will go any second now.',
    mine.four.length ? 'Yours goes too. This is the good way to leave.' : 'Yours will go any second now.', 'Yours is gone already. Keep watching.'));
  await wait(1600);
  const go = left.filter((t) => t.four.length).sort((a, b) => b.four.length - a.four.length);
  if (await remove(go.slice(0, -14))) return;
  add(voice('Any second now.', 'Any second now.', 'Look who is still on the wall.'));
  if (await remove(go.slice(-14))) return;
  await asked('Next');
  say('Three teams <i>left</i>.', 'They win more than they lose. They never reached the last four.', voice('Wait. Why are we still here?', 'Wait. Why is yours still here?', 'Yours got out. Look who did not.'));
  await regroup([byName('Nashville SC'), dallas, byName('Charlotte FC')], innerWidth < 760 ? 92 : 170, 1400);
  if (done) return;
  wall.classList.add('three');
  await wait(900);
  if (done) return;
  note(byName('Nashville SC'), 'First season: 2020. Still a baby.', '');
  note(byName('Charlotte FC'), 'First season: 2022. Even younger.', 'b');
  await wait(3600);
  if (done) return;
  add(voice('They just got here. How long have we been waiting?', 'Yours just got here. One has waited since 2000.', 'Two just got here. One has waited since 2000.'));
  next('Oh no', async () => {
    next();
    document.querySelectorAll('.note').forEach((n) => n.remove());
    crumble(byName('Nashville SC')); crumble(byName('Charlotte FC'));
    await wait(1100);
    if (!done) finish();
  });
}
function note(t, text, cls) {
  const d = document.createElement('div');
  d.className = `note ${cls}`;
  d.innerHTML = `<svg viewBox="0 0 52 66"><path pathLength="100" d="M22 2C38 16 12 30 27 60M15 48L27 61L38 46"/></svg><span>${text}</span>`;
  t.el.append(d);
}

function finish() {
  done = true; mode = 'busy';
  document.documentElement.classList.remove('intro');
  $('skip').hidden = true;
  document.querySelectorAll('.note').forEach((n) => n.remove());
  wall.className = 'busy';
  dallas.el.className = '';
  dallas.el.firstChild.src = 'cowboys.webp';
  dallas.el.style.setProperty('--t', '0deg');
  regroup([dallas], Math.min(wall.clientWidth, wall.clientHeight) * .86, 1300);
  say('The worst pick is the Dallas <i>Cowboys</i>.', '26 seasons, more wins than losses, never in the last four. No other team of 154 can say that.', mine === dallas ? 'I was five. I liked the star.' : 'Good thing you did not pick the star.');
  buildLife();
  $('life').hidden = false;
  next('Live it year by year', () => $('life').scrollIntoView());
}
$('skip').onclick = (e) => { e.stopPropagation(); finish(); };
$('again').onclick = () => { scrollTo(0, 0); location.href = './'; };

// each letter blinks on and off at 24 frames a second, in random order, until it stays
function flicker(letters) {
  for (const l of letters) {
    const start = Math.random() * 13 | 0, frames = Array(start).fill(0);
    for (let k = 0, n = 2 + Math.random() * 2; k < n; k++) frames.push(.35 + Math.random() * .65, 0, ...(Math.random() < .5 ? [0] : []));
    frames.push(1);
    l.animate(frames.map((o, i) => ({ opacity: o, offset: i / (frames.length - 1), easing: 'steps(1, end)' })), { duration: frames.length * 42, fill: 'forwards' });
  }
}

async function intro() {
  const h = $('h'), root = document.documentElement;
  let hurry = false;
  $('pick').addEventListener('pointerdown', () => { hurry = true; }, { once: true });
  const pause = (ms) => hurry ? 0 : wait(ms);
  h.innerHTML = `<span class="flick">${[...'You are five years old.'].map((ch) => `<span>${ch}</span>`).join('')}</span><br><span id="typed">&nbsp;</span>`;
  const y = innerHeight / 2 - h.getBoundingClientRect().top - h.offsetHeight / 2;
  h.style.transform = `translateY(${y}px)`;
  await pause(900);
  flicker([...h.firstChild.children]);
  await pause(2300);
  const typed = $('typed');
  typed.className = 'caret'; typed.innerHTML = '&#8203;';
  await pause(500);
  let out = '';
  for (const ch of 'Pick a team.') {
    out += ch;
    typed.innerHTML = out.length > 7 ? `Pick a <i>${out.slice(7, 11)}</i>${out.slice(11)}` : out;
    await pause(95);
  }
  await pause(900);
  typed.className = '';
  h.style.transform = '';
  h.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: calm ? 1 : 1100, easing: 'cubic-bezier(.6,0,.15,1)' });
  root.classList.remove('intro');
  if (!calm) order.forEach((t, i) => t.el.animate([{ opacity: 0, transform: 'scale(1.9) rotate(20deg)' }, { opacity: 1, transform: 'none' }],
    { duration: 380, delay: 650 + (i * 41 % order.length) * 11, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' }));
  await wait(1200);
  if (done) return;
  h.innerHTML = HELLO;
  mode = 'choose';
}

const STORY = {
  2006: ['The dropped snap', 'A short, easy kick to take the lead with 1:19 left. The holder, Tony Romo, drops the ball. Seattle wins by one.'],
  2007: ['13 wins, then the Giants', 'Best team in the conference. The last throw is caught by the wrong team with 16 seconds left.'],
  2014: ['The catch that was not', 'Dez Bryant catches the ball at the one-yard line late on. The officials look again and take it away. Dallas loses by five.'],
  2016: ['13 wins, then the Packers', 'Tied with 12 seconds left. Green Bay throws for 35 yards, then kicks from 51 as time runs out.'],
  2021: ['The clock ran out', '12 wins. Down six, Dallas rushes to stop the clock for one last throw. The clock gets there first.'],
  2022: ['The 49ers again', '12 wins. Tied near halftime and more likely to win, Dallas throws an interception and never leads again.'],
  2023: ['Beaten at home by the last seed', '12 wins, unbeaten at home. Then down 27-0 in the first half to the Packers.'],
};
const last = (s) => s.split(' ').pop();
function chart(s, big) {
  const at = ([x, y]) => `${x} ${100 - y * 100}`, end = s.us > s.th ? 0 : 100;
  const cut = Math.max(1, s.wp.findIndex(([x]) => x >= 3540)), calmPart = s.wp.slice(0, cut), fall = s.wp.slice(cut - 1);
  return `<svg viewBox="0 0 3600 100" preserveAspectRatio="none" role="img" aria-label="Chance of winning during the game"><path class="m" d="M0 50H3600"/><g class="draw"><path class="w" d="M${calmPart.map(at).join('L')}"/><path class="${end ? 'd' : 'w'}" d="M${fall.map(at).join('L')}L3600 ${end}"/></g></svg>`;
}
function buildLife() {
  if (mine !== dallas) $('lifeh').innerHTML = 'Here is the life you just <i>escaped</i>.';
  const other = mine === dallas ? eagles : mine;
  $('vs').textContent = mine === dallas ? 'On the right: every year the hated Eagles reached the last four.'
    : other.four.length ? `On the right: every year your ${other.n} reached the last four.` : '';
  $('years').innerHTML = SEASONS.map((s) => {
    const age = 5 + s.y - 2000, rec = `${s.w}-${s.l}${s.t ? '-' + s.t : ''}`, won = s.us > s.th;
    const score = won ? `${s.us}-${s.th}` : `${s.th}-${s.us}`;
    if (s.y === 2026) return `<li class="end"><b>Age ${age}<small>2026 so far</small></b><p><strong>Thanksgiving, at home, against the Eagles.</strong>Up by 21. A 98.5% chance to win at the best point. Still 94% with 55 seconds left. Then a sack, and a 59-yard kick with seven seconds to go. Eagles 39, Cowboys 38.</p>${chart(s)}<em>Maybe next year.</em></li>`;
    const st = STORY[s.y], po = s.type !== 'REG';
    const txt = st ? `<strong>${st[0]}</strong>${st[1]}` : `<strong>${rec}</strong>${po ? `Out in the playoffs. ${last(s.opp)} win ${score}.` : won ? `Beat the ${last(s.opp)} ${score} on the last day. Already out.` : `Missed the playoffs. Lost to the ${last(s.opp)} ${score}.`}`;
    return `<li class="${st ? 'big' : ''}"><b>Age ${age}<small>${s.y}${st ? `, ${rec}` : ''}</small></b><p>${txt}</p>${chart(s)}${other.four.includes(s.y) ? `<img src="logos/${other.img}" alt="${other.n} reached the last four" title="${other.n}: last four" loading="lazy">` : ''}</li>`;
  }).join('');
  const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('on')), { threshold: .4 });
  document.querySelectorAll('#years svg').forEach((e) => seen.observe(e));
  $('twelve').innerHTML = TWELVE.map((g) => `<div class="row${g.n === dallas.n ? ' us' : ''}"><img src="logos/${byName(g.n).img}" alt=""><span>${g.n}</span><div>${g.y.map(([y, f]) => `<i class="${f ? 'y' : ''}" title="${y}"></i>`).join('')}</div><span>${g.y.filter((x) => x[1]).length} of ${g.y.length}</span></div>`).join('');
}
if (location.hash === '#life') finish(); else document.fonts.load('40px Newsreader').finally(intro);
