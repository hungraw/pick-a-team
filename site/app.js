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
  const slack = Math.max(0, h - Math.ceil(n / c) * size) / 2;
  document.querySelector('header').style.transform = `translateY(${Math.min(slack / 2, 70)}px)`;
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
    bits.push({ x: x0 + x * cell, y: y0 + y * cell, vx: 14 + Math.random() * 46, vy: -8 - Math.random() * 34, s: cell * (.35 + Math.random() * .6), t: -x / 14 * .35, life: .5 + Math.random() * .5, c: `rgb(${px[i * 4]},${px[i * 4 + 1]},${px[i * 4 + 2]})` });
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

// Words: a scene is written hidden, then each line is shown on its own beat.
let sceneNo = 0;
const lines = (x) => [x].flat().filter(Boolean).map((t) => `<span class="line">${t}</span>`).join(' ');
function write(h, p, v) {
  sceneNo++;
  $('h').innerHTML = `<span class="line">${h}</span>`;
  $('p').innerHTML = lines(p);
  $('v').innerHTML = lines(v);
  return [...document.querySelectorAll('header .line')];
}
async function scene(h, p, v) {
  const was = done;
  document.querySelectorAll('header .line').forEach((l) => l.classList.remove('on'));
  await wait(320);
  // skipped while waiting: this scene is over
  if (done !== was) return new Promise(() => {});
  return write(h, p, v);
}
const show = (l) => l && l.classList.add('on');
// show lines one after another; false if another scene took over
async function beats(ls, gap) {
  const n = sceneNo;
  for (const l of ls) {
    show(l);
    await wait(gap);
    if (n !== sceneNo) return false;
  }
  return true;
}
function next(label, fn) {
  $('go').hidden = !label;
  $('go').textContent = label || '';
  $('go').onclick = (e) => { e.stopPropagation(); fn(); };
}
const asked = (label) => new Promise((r) => next(label, () => { next(); r(); }));
const any = (list) => list[Math.random() * list.length | 0];
const times = (n) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
const the = (t) => t.lg === 'MLS' ? t.n : `The ${t.n}`;
// the inner voice: one line if you picked Dallas, one if your team is still up, one if it has gone
const voice = (ours, up, out) => mine === dallas ? ours : mine.gone ? out : up;
const HELLO = 'You are five years old.<br>Pick a <i>team</i>.';

const SAID = {
  lots: ['So this is what happy feels like.', 'You have no idea how lucky you are.', 'You will think every fan lives like this.', 'You got spoiled, and you know it.'],
  some: ['Not every year. But you remember each one.', 'You can still name the year, the game, the sofa you sat on.', 'Enough to keep you. That is all it takes.', 'It hurt sometimes. It was worth it.'],
  few: ['You will tell everyone about it forever.', 'One good run can last a whole life.', 'You still have the T-shirt.', 'You were there. Nobody can take that.'],
  none: ['Sad. But somehow, not the saddest.', 'It hurts. Believe it or not, it can hurt more.', 'You have it bad. Someone has it worse.', 'A long wait. Not the longest.'],
  star: ['It has a star on it. This is the one.', 'Everyone on TV says this is the best team.', 'They won three titles in the nineties. More are coming.', 'Grandma likes them too.', 'They are on TV every Thanksgiving. They must be good.', 'Your dad looked at you for a long time. Then he said “okay”.', 'Dez will catch it. You will see.', 'Your cousin picked the Eagles. Poor kid.', 'The owner says this is the year. He seems sure.'],
  losers: ['Their fans knew. Nobody ever told them “this is our year”.', 'Bad teams are honest. They never promise you anything.', 'Nobody gets their hopes up here. There is peace in that.', 'You cannot fall far when you never climbed.'],
  gone: ['Honestly, you got off easy.', 'No more hope. No more heartbreak.', 'You can have your weekends back.', 'They never broke your heart. They just bored it.', 'You expected nothing, and they delivered.', 'You learned early. That is a gift.', 'At least it was quick.', 'You will be fine. Someone here will not.', 'They lied to you less than most.', 'Nobody ever teased you about them at dinner.', 'Losing is easier when you see it coming.', 'You can stop checking the score now.', 'Walk away. Do not look back.', 'It was never going to be this year. You knew.'],
  up: ['See? You knew they were good.', 'Good pick. So far.', 'You can breathe. For now.', 'Being good feels safe, does it not?', 'You always believed in them.', 'Told you. You have an eye for this.'],
  usUp: ['And we are one of them. See? I knew we were good.', 'And look. There we are. Told you.', 'We win more than we lose. This is our year.'],
  usWait: ['We will go any second now.', 'Here it comes. Our turn.', 'Watch. We are next.'],
  soon: ['Yours goes too. This is the good way to leave.', 'Say goodbye to yours. They made it.', 'Yours will go. Smile, you got there.'],
  late: ['Yours is gone already. Keep watching.', 'You are out of this. Someone is not.'],
};

// lines for a picked team: its own first, then ones made from its record, then general ones
const decks = new Map();
function say(t) {
  let d = decks.get(t);
  if (!d?.length) {
    const n = t.four.length, f = t.four[0], l = t.four[n - 1], age = (y) => 5 + y - 2000;
    let gap = 0, at;
    t.four.forEach((y, i) => { if (i && y - t.four[i - 1] > gap) { gap = y - t.four[i - 1]; at = y; } });
    const facts = [];
    if (t === dallas) facts.push(...SAID.star);
    else if (!n) facts.push(...SAID.none);
    else {
      if (n === 1) facts.push(`It happened in ${f}. You were ${age(f)}. You can still see it.`);
      else {
        if (age(f) > 5 && age(f) < 14) facts.push(`You were ${age(f)} the first time. You stayed up past bedtime.`);
        facts.push(`The last time was ${l}. You were ${age(l)}.`);
      }
      if (age(f) > 14) facts.push(`You waited until you were ${age(f)}. You were not a kid any more.`);
      if (gap > 8) facts.push(`You had to wait ${gap} years, until ${at}. You never switched teams.`);
      if (2026 - l > 12) facts.push(`Nothing since ${l}. You tell the story to anyone who sits down.`);
      if (t.four.some((y) => t.four.includes(y + 1) && t.four.includes(y + 2))) facts.push('Three years in a row, at least once. You thought it was easy.');
      facts.push(...(n > 5 ? SAID.lots : n > 2 ? SAID.some : SAID.few));
    }
    d = facts.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    if (OWN[t.n]) d.unshift(OWN[t.n]);
    decks.set(t, d);
  }
  return d.shift();
}

function pick(t) {
  mine = t; mode = 'picked';
  for (const x of TEAMS) x.el.className = x === t ? 'mine' : 'dim';
  const n = t.four.length;
  const ls = t === dallas ? write('You picked the Dallas <i>Cowboys</i>.', 'America’s Team. What could go wrong?', say(t))
    : write(n ? `${the(t)} reached the last four <i>${times(n)}</i>.` : `${the(t)} <i>never</i> reached the last four.`,
      '',
      say(t));
  $('hint').textContent = t === dallas ? '' : `Since ${t.from_ > (t.lg === 'MLS' ? 2003 : 2000) ? `joining in ${t.from_}` : '2000'}. The last four is the round before the final.`;
  beats(ls, 260);
  next('Pick', losers);
}
function unpick() {
  mode = 'choose';
  $('hint').textContent = '';
  for (const x of TEAMS) x.el.className = '';
  write(HELLO, 'You keep it for life.').forEach(show);
  next();
}
$('pick').onclick = () => mode === 'picked' && unpick();

// pace(i, n): how long to wait before the next one goes
async function remove(list, pace) {
  for (const [i, t] of list.entries()) {
    if (done) return true;
    t.gone = true;
    crumble(t);
    await wait(pace(i, list.length));
  }
  return done;
}

async function losers() {
  mode = 'busy'; wall.className = 'busy';
  $('hint').textContent = '';
  next();
  for (const t of TEAMS) t.el.className = '';
  const [h, v] = await scene('Goodbye, every team that lost as much as it <i>won</i>.', '', any(SAID.losers));
  show(h);
  await wait(1200);
  if (done) return;
  v.classList.add('slow'); show(v);
  if (await remove(order.filter((t) => !t.won), (i) => Math.max(20, 130 - i * 11))) return;
  await wait(1800);
  if (done) return;
  await asked('Next');
  const good = order.filter((t) => t.won);
  const ls = await scene(`${good.length} winning teams <i>left</i>.`, '', voice(any(SAID.usUp), `${the(mine)} are still here. ${any(SAID.up)}`, `${the(mine)} are gone. ${any(SAID.gone)}`));
  if (done) return;
  show(ls[0]);
  await regroup(good, 110, 1100);
  await wait(500);
  if (done) return;
  show(ls[1]);
  await wait(1700);
  if (!done) next('Keep going', reached);
}

async function reached() {
  next();
  const [h, v, w] = await scene('Goodbye, every team that reached the last <i>four</i>.', '',
    [voice(any(SAID.usWait), mine.four.length ? any(SAID.soon) : any(SAID.usWait).replace(/We |we /g, 'Yours ').replace('Our turn', 'Your turn').replace('Yours are', 'Yours is'), any(SAID.late)),
      voice('What? <span class="late">Why are we still on the wall?</span>', 'Look who is still on the wall.', 'Look who is still on the wall.')]);
  for (const [l, ms] of [[h, 900], [v, 600]]) {
    if (done) return;
    show(l);
    await wait(ms);
  }
  const go = left.filter((t) => t.four.length).sort((a, b) => b.four.length - a.four.length);
  if (await remove(go, (i, n) => n - i < 9 ? 100 + (9 - n + i) * 55 : Math.max(26, 120 - i * 10))) return;
  await wait(2000);
  if (done) return;
  show(w);
  await wait(1300);
  if (done) return;
  w.querySelector('.late')?.classList.add('on');
  await wait(900);
  if (done) return;
  await asked('Next');
  three();
}
async function three() {
  const n = byName('Nashville SC'), c = byName('Charlotte FC');
  const ls = await scene('Three teams <i>left</i>.', ['They <u>win</u> more than they <u>lose</u>.', 'Yet they never reached the last four.'],
    voice('They just got here. Then how long have we been waiting?', 'Yours just got here. <b>One</b> has waited since 2000.', '<b>Two</b> just got here. <b>One</b> has waited since 2000.'));
  if (done) return;
  regroup([n, dallas, c], innerWidth < 760 ? 92 : 170, 1300);
  await wait(900);
  for (const [l, ms] of [[ls[0], 1500], [ls[1], 1700], [ls[2], 1900]]) {
    if (done) return;
    show(l);
    await wait(ms);
  }
  if (done) return;
  note(n, 'First season: 2020.<br>Still a baby.');
  await wait(1900);
  if (done) return;
  note(c, 'First season: 2022.<br>Even younger.');
  await wait(2300);
  if (done) return;
  show(ls[3]);
  await wait(2200);
  if (done) return;
  next('Oh no', async () => {
    next();
    cue('', 0, 1.5);
    document.querySelectorAll('.note').forEach((x) => x.classList.add('off'));
    document.querySelectorAll('header .line').forEach((l) => l.classList.remove('on'));
    await wait(900);
    crumble(n);
    await wait(1100);
    crumble(c);
    await wait(2200);
    if (!done) finish();
  });
}
function note(t, text) {
  const d = document.createElement('div');
  d.className = 'note';
  d.innerHTML = text;
  t.el.append(d);
}

let rush = false;
async function finish() {
  done = true; mode = 'busy';
  cue('dreaming', .8, 4);
  document.documentElement.classList.remove('intro');
  $('hint').textContent = '';
  next();
  document.querySelectorAll('.note').forEach((x) => x.remove());
  wall.className = 'busy';
  dallas.el.className = '';
  dallas.el.firstChild.src = 'cowboys.webp';
  dallas.el.style.setProperty('--t', '0deg');
  const ls = await scene('The worst pick is the Dallas <i>Cowboys</i>.', ['26 seasons.', 'More wins than losses.', 'Never in the last four.', 'No other team of 154 can say that.'],
    mine === dallas ? 'I was five. I liked the star.' : 'Good thing you did not pick the star.');
  regroup([dallas], Math.min(wall.clientWidth, wall.clientHeight) * .86, 1800);
  await wait(1500);
  buildLife();
  for (const [l, ms] of [[ls[0], 2200], [ls[1], 1300], [ls[2], 1500], [ls[3], 1700], [ls[4], 2200], [ls[5], 1800]]) { show(l); if (!rush) await wait(ms); }
  starButton();
}
const RING = '<svg class="ring" viewBox="0 0 400 400"><defs><path id="round" d="M200 200m-180 0a180 180 0 1 1 360 0a180 180 0 1 1 -360 0"/></defs><text><textPath href="#round" textLength="1115">Live it year by year <tspan class="dot">★</tspan> Live it year by year <tspan class="dot">★</tspan> Live it year by year <tspan class="dot">★</tspan> </textPath></text></svg>';
function starButton() {
  const b = dallas.el;
  b.className = 'press';
  b.ariaLabel = 'Live it year by year';
  b.insertAdjacentHTML('beforeend', RING);
  b.onclick = (e) => { e.stopPropagation(); dive(); };
}
// the star swallows the screen, then drops into the first page as the star that rides the line
async function dive() {
  const b = dallas.el, box = b.firstChild.getBoundingClientRect();
  b.className = 'press off';
  const fly = new Image();
  fly.src = 'cowboys.webp'; fly.className = 'fly';
  const d = Math.min(box.width, box.height);
  fly.style.cssText = `width:${d}px;height:${d}px`;
  document.body.append(fly);
  b.firstChild.style.visibility = 'hidden';
  const at = (x, y, k, rot) => ({ transform: `translate(${x - d / 2}px,${y - d / 2}px) scale(${k}) rotate(${rot}deg)` });
  const x0 = box.x + box.width / 2, y0 = box.y + box.height / 2, X = innerWidth / 2, Y = innerHeight / 2;
  const full = Math.hypot(innerWidth, innerHeight) / d * 4.2;
  const move = (frames, duration, easing) => fly.animate(frames, { duration: calm ? 1 : duration, easing, fill: 'forwards' }).finished;
  await move([at(x0, y0, 1, 0), at(x0, y0 + 14, .82, -14)], 320, 'cubic-bezier(.3,0,.3,1)');
  await move([at(x0, y0 + 14, .82, -14), at(X, Y, full, 160)], 950, 'cubic-bezier(.7,0,.8,.6)');
  $('life').hidden = false;
  next();
  reelsMove();
  const el = $('one'), star = el.querySelector('.star');
  scrollTo({ top: el.offsetTop, behavior: 'instant' });
  reelsMove();
  star.style.opacity = 0;
  const to = star.getBoundingClientRect(), x1 = to.x + to.width / 2, y1 = to.y + to.height / 2, k = star.offsetWidth / d;
  // let the new page draw while the star still hides it
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))));
  // one unbroken path: shrink, fall, two small bounces
  const FALL = 1500, B1 = 380, B2 = 230, all = FALL + B1 + B2, frames = [];
  const hop = (u, h) => 4 * h * u * (1 - u);
  for (let n = 0; n <= 130; n++) {
    const ms = all * n / 130, u = Math.min(1, ms / FALL), w = 1 - (1 - u) ** 2.4;
    const up = ms <= FALL ? 0 : ms <= FALL + B1 ? hop((ms - FALL) / B1, 46) : hop((ms - FALL - B1) / B2, 14);
    frames.push(at(X + (x1 - X) * (u * u * (3 - 2 * u)), Y + (y1 - Y) * u ** 2.6 - Y * .25 * Math.sin(Math.PI * u) - up,
      full * (k / full) ** w, 160 + 560 * (1 - (1 - ms / all) ** 2)));
  }
  await move(frames, all, 'linear');
  star.style.opacity = '';
  fly.remove();
  b.firstChild.style.visibility = '';
  b.className = 'press';
}
// skip: to the worst pick, then into the film, then one act at a time
$('skip').onclick = (e) => {
  e.stopPropagation();
  if (!done) return finish();
  if ($('life').hidden) { if (dallas.el.className === 'press') dive(); else rush = true; return; }
  const to = [...document.querySelectorAll('#life > section')].find((x) => x.offsetTop > scrollY + 4);
  if (to) glide(to.offsetTop);
};
$('again').onclick = () => { scrollTo(0, 0); location.href = './'; };

async function intro() {
  const h = $('h'), root = document.documentElement;
  let hurry = false;
  // browsers stay silent until the first click, so the film waits for one
  const centre = () => { const y = innerHeight / 2 - h.getBoundingClientRect().top - h.offsetHeight / 2; h.style.transform = `translateY(${y}px)`; return y; };
  h.innerHTML = '<span class="begin">Click to begin</span>';
  centre();
  await new Promise((ok) => { for (const k of ['click', 'keydown']) addEventListener(k, ok, { once: true }); });
  startAudio();
  h.style.transform = ''; h.innerHTML = '';
  await wait(500);
  $('pick').addEventListener('pointerdown', () => { hurry = true; }, { once: true });
  const pause = (ms) => hurry ? 0 : wait(ms);
  h.innerHTML = `<span class="film">You are five years old.</span><br><span id="typed">&nbsp;</span>`;
  const y = centre();
  await pause(900);
  h.firstChild.classList.add('on');
  await pause(950);
  const typed = $('typed');
  typed.className = 'caret'; typed.innerHTML = '&#8203;';
  await pause(250);
  let out = '';
  for (const ch of 'Pick a team.') {
    out += ch;
    typed.innerHTML = out.length > 7 ? `Pick a <i>${out.slice(7, 11)}</i>${out.slice(11)}` : out;
    await pause(45);
  }
  await pause(650);
  typed.className = '';
  h.style.transform = '';
  h.animate([{ transform: `translateY(${y}px)` }, { transform: 'none' }], { duration: calm ? 1 : 1100, easing: 'cubic-bezier(.6,0,.15,1)' });
  root.classList.remove('intro');
  if (!done) cue('dreaming', .7, 2);
  if (!calm) order.forEach((t, i) => t.el.animate([{ opacity: 0, transform: 'scale(1.9) rotate(20deg)' }, { opacity: 1, transform: 'none' }],
    { duration: 380, delay: 500 + (i * 41 % order.length) * 6, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' }));
  await wait(1200);
  if (done) return;
  write(HELLO, 'You keep it for life.').forEach((l) => { l.style.transition = 'none'; show(l); });
  mode = 'choose';
}

// magnetic scroll: one swipe glides to the next stop; the game and the melting words roll freely.
// Touch screens get the same stops from CSS.
let gliding = 0;
function stops() {
  const H = innerHeight, out = [0];
  for (const e of document.querySelectorAll('#life > section')) {
    const r = reels.find((x) => x.el === e), top = e.offsetTop, end = top + e.offsetHeight - H;
    if (r?.n) for (let i = 0; i < r.n; i++) out.push(Math.round(top + (end - top) * i / (r.n - 1)));
    else out.push(top, ...(end > top + 8 ? [end] : []));
  }
  return out;
}
function roll(y) {
  return [...document.querySelectorAll('#life > section')].find((e) => !reels.find((x) => x.el === e)?.n && e.offsetHeight > innerHeight + 8 && y >= e.offsetTop - 1 && y <= e.offsetTop + e.offsetHeight - innerHeight + 1);
}
function glide(to) {
  const from = scrollY, t0 = performance.now(), me = ++gliding, ms = calm ? 1 : Math.abs(to - from) > innerHeight * .8 ? 950 : 420;
  return new Promise((ok) => {
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / ms));
      scrollTo({ top: from + (to - from) * (k < .5 ? 8 * k ** 4 : 1 - (2 - 2 * k) ** 4 / 2), behavior: 'instant' });
      if (k < 1) requestAnimationFrame(step); else { if (me === gliding) gliding = 0; ok(); }
    };
    requestAnimationFrame(step);
  });
}
function go(dir) {
  const y = scrollY, list = stops();
  const to = dir > 0 ? list.find((s) => s > y + 4) : list.findLast((s) => s < y - 4);
  if (to !== undefined) glide(to);
}
// One swipe, one step. A swipe ends when the wheel goes quiet; its fading tail never counts as another.
let lastWheel = 0, pushed = 0, used = false, moved = 0, recent = [];
addEventListener('wheel', (e) => {
  if ($('life').hidden || e.ctrlKey) return;
  const now = performance.now(), d = e.deltaY * (e.deltaMode ? 40 : 1), dir = Math.sign(d), size = Math.abs(d);
  const usual = recent.reduce((a, b) => a + b, 0) / (recent.length || 1);
  const again = used && now - moved > 800 && size > 40 && size > usual * 2.5 && dir === Math.sign(pushed);
  if (now - lastWheel > 180 || again) { pushed = 0; used = false; recent = []; }
  if (size >= 4) { lastWheel = now; recent = [...recent.slice(-5), size]; }
  if (gliding) return e.preventDefault();
  const zone = roll(scrollY);
  if (zone) {
    const top = zone.offsetTop, end = top + zone.offsetHeight - innerHeight, atEnd = dir > 0 ? scrollY >= end - 2 : scrollY <= top + 2;
    if (!atEnd) {
      if (scrollY + d > end || scrollY + d < top) { e.preventDefault(); scrollTo({ top: dir > 0 ? end : top, behavior: 'instant' }); used = true; moved = now; }
      return;
    }
  }
  e.preventDefault();
  if (used) return;
  pushed += d;
  if (Math.abs(pushed) < 24) return;
  used = true; moved = now;
  go(Math.sign(pushed));
}, { passive: false });
addEventListener('keydown', (e) => {
  const dir = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[e.key];
  if (!dir || $('life').hidden || e.target.closest?.('button,a,summary') && e.key === ' ') return;
  if (roll(scrollY) && e.key.startsWith('Arrow')) return;
  e.preventDefault();
  if (!gliding) go(dir);
});
let idle;
function guide() {
  $('down').classList.remove('on');
  clearTimeout(idle);
  if (!$('life').hidden && scrollY < document.documentElement.scrollHeight - innerHeight * 1.5) idle = setTimeout(() => $('down').classList.add('on'), scrollY <= $('one').offsetTop + 4 ? 1200 : 3000);
}
addEventListener('scroll', () => { reelsMove(); guide(); }, { passive: true });

// music: one cue per act, crossfaded
const CUES = {};
let audio, master, muted = false, cueNow = '', cueLoud = 0;
function makeCue(name) {
  const el = new Audio(`music/${name}.mp3`);
  el.loop = true;
  el.preservesPitch = el.webkitPreservesPitch = false;
  const gain = audio.createGain();
  gain.gain.value = 0;
  audio.createMediaElementSource(el).connect(gain).connect(master);
  CUES[name] = { el, gain };
}
function fade(c, v, secs) {
  const t = audio.currentTime;
  c.gain.gain.cancelScheduledValues(t);
  c.gain.gain.setValueAtTime(c.gain.gain.value, t);
  c.gain.gain.linearRampToValueAtTime(v, t + secs);
}
// cue('') is silence; rate bends speed and pitch together, like a slowing record
function cue(name, loud = .7, secs = 2, rate = 1) {
  if (CUES[name]) CUES[name].el.playbackRate = rate;
  if (name === cueNow && Math.abs(loud - cueLoud) < .03) return;
  const same = name === cueNow;
  cueNow = name; cueLoud = loud;
  if (!audio) return;
  for (const [n, c] of Object.entries(CUES)) if (n !== name && !c.el.paused) {
    fade(c, 0, secs);
    setTimeout(() => cueNow !== n && c.el.pause(), secs * 1000 + 100);
  }
  const c = CUES[name];
  if (!c) return;
  if (!same) c.el.currentTime = 0;
  if (!muted) c.el.play().catch(() => {});
  fade(c, loud, same ? .8 : secs);
}
const replay = () => !muted && CUES[cueNow]?.el.play().catch(() => {});
function startAudio() {
  if (audio) return;
  audio = new AudioContext();
  audio.resume();
  master = audio.createGain();
  master.connect(audio.destination);
  ['dreaming', 'foreign', 'serious', 'hope', 'glory', 'poet'].forEach(makeCue);
  // phones only let a player start later if it was touched during a click
  for (const c of Object.values(CUES)) { c.el.play().catch(() => {}); c.el.pause(); }
  if (CUES[cueNow]) { replay(); fade(CUES[cueNow], cueLoud, 2); }
}
addEventListener('click', startAudio, true);
$('sound').onclick = (e) => {
  e.stopPropagation();
  muted = !muted;
  $('sound').textContent = muted ? 'Music on' : 'Music off';
  if (muted) Object.values(CUES).forEach((c) => c.el.pause()); else replay();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) Object.values(CUES).forEach((c) => c.el.pause()); else replay(); });

// which cue plays where in the film
function director() {
  const at = [...document.querySelectorAll('#life > section')].findLast((x) => x.offsetTop <= scrollY + innerHeight * .5);
  if (!at) return;
  const id = at.id || at.className, r = reels.find((x) => x.el === at);
  if (id === 'one') {
    const i = r.i, low = PART_ONE.findIndex((b) => b[0] === 'low'), hope = PART_ONE[i][0] === 'hope';
    if (i < 1) cue('dreaming', .5);
    else if (i < low) cue('foreign', hope ? .8 : .6, 2);
    // the valley: quieter and slower every year, with a little breath before each big game
    else { const deep = (i - low) / (PART_ONE.length - low); cue('serious', hope ? .75 : .65 - .25 * deep, 2.5, 1 - .14 * deep); }
  } else if (id === 'proof') cue('serious', .3, 2, .86);
  else if (id === 'two') PART_TWO[r.i][0] === 'dawn' ? cue('hope', .5, 4) : cue('', 0, 2.5);
  else if (id === 'game') {
    const { t, v } = r;
    if (t >= 3600) cue('', 0, .12);
    else if (t < 1480) cue('hope', .6 + .3 * t / 1480, 2);
    else cue('glory', .95, 1.5, t < 2640 ? 1 : t < 3545 ? .75 + .25 * v : .35 + .6 * v);
  } else if (id === 'melt') { const k = Math.max(0, (scrollY - at.offsetTop) / at.offsetHeight); cue('poet', .7 - .35 * k, 4, 1 - .15 * k); }
  else if (id === 'ask') cue('', 0, 3);
  else cue('dreaming', .6, 5);
}

const bySeason = (y) => SEASONS.find((x) => x.y === y);
const reels = [];
// a pinned screen with the star riding one line
function stage(el) {
  el.innerHTML = `<div class="stage"><span class="said"></span><div class="words"></div><div class="ride"><svg viewBox="0 0 3600 100" preserveAspectRatio="none"><path class="m" d="M0 50H3600"/><path class="l"/></svg><img class="star" src="cowboys.webp" alt=""></div></div>`;
  const q = (c) => el.querySelector(c);
  return {
    box: q('.stage'), words: q('.words'), said: q('.said'), star: q('.star'),
    draw(wp, t) {
      const pts = [];
      let v = wp[0][1];
      for (const [i, [x, y]] of wp.entries()) {
        if (x <= t) { pts.push([x, y]); v = y; continue; }
        const [a, b] = wp[i - 1] || [0, y];
        v = b + (y - b) * (t - a) / (x - a || 1);
        pts.push([t, v]);
        break;
      }
      q('.l').setAttribute('d', 'M' + pts.map(([x, y]) => `${x} ${100 - y * 100}`).join('L'));
      q('.star').style.cssText = `left:${t / 36}%;top:${100 - v * 100}%;--r:${t / 5}deg`;
      return v;
    },
    say(label, big, small) {
      q('.words').innerHTML = `${label ? `<b>${label}</b>` : ''}<h2>${big}</h2>${small ? `<p>${twoLines(small)}</p>` : ''}`;
    },
  };
}
// break between sentences, at the point nearest the middle
function twoLines(t) {
  const at = [...t.matchAll(/[.?!”] (?=[A-Z“<])/g)].map((m) => m.index + 1).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0];
  return at ? `${t.slice(0, at)}<br>${t.slice(at + 1)}` : t;
}
const curve = (s) => [...s.wp.filter(([x]) => x < 3600), [3600, s.us > s.th ? 1 : 0]];
function reel(id, beats) {
  const el = $(id), st = stage(el), other = mine === dallas ? eagles : mine;
  el.style.setProperty('--n', beats.length);
  beats.forEach((_, i) => el.insertAdjacentHTML('beforeend', `<div class="snap" style="top:${i * 60}svh"></div>`));
  let at = -1, run = 0;
  reels.push({ el, n: beats.length, i: 0, update(p) {
    const i = Math.max(0, Math.min(beats.length - 1, Math.round(p * (beats.length - 1))));
    if (i === at) return;
    at = this.i = i;
    const [mood, y, label, big, small] = beats[i], me = ++run, s = y && bySeason(y);
    st.box.className = `stage ${mood}`;
    st.say(label, big, small);
    if (s && other.four.includes(y)) st.words.insertAdjacentHTML('beforeend', `<small><img src="logos/${other.img}" alt="">Meanwhile, the ${other.n.split(' ').pop()} reached the last four.</small>`);
    const years = new Set(beats.slice(0, i + 1).filter((b) => b[2]).map((b) => b[2])).size;
    st.said.textContent = years ? `“This is our year” count: ${years}` : '';
    // before a game the star waits at the start of the line
    st.box.classList.toggle('rides', el.id === 'one');
    if (!s) st.draw([[0, .5], [3600, .5]], 0);
    if (s) {
      const wp = curve(s), t0 = performance.now();
      const step = (now) => {
        if (me !== run) return;
        const k = calm ? 1 : Math.min(1, (now - t0) / 1700);
        st.draw(wp, 3600 * k);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    const c = st.words.querySelector('.clock.run');
    if (c) { let n = 14; const go = setInterval(() => { c.textContent = --n; if (!n || me !== run) clearInterval(go); }, calm ? 1 : 130); }
  } });
}
function game() {
  const el = $('game'), st = stage(el), wp = curve(bySeason(2026));
  // scroll to game time: slow climb, a rest at the top, then the last 55 seconds stretched out
  const MAP = [[0, 0], [.42, 2490], [.5, 2640], [.68, 3500], [.72, 3545], [.8, 3557], [.87, 3590], [.92, 3599], [.94, 3600], [1, 3600]];
  let at = -1;
  reels.push({ el, free: true, t: 0, v: .5, update(p) {
    const k = Math.max(1, MAP.findIndex(([x]) => x >= p)), [a, b] = MAP[k - 1], [c, d] = MAP[k];
    const t = b + (d - b) * Math.min(1, Math.max(0, (p - a) / (c - a))), v = st.draw(wp, t);
    this.t = t; this.v = v;
    const i = GAME.findLastIndex((x) => t >= x[0]);
    st.box.style.setProperty('--hope', v);
    const live = st.words.querySelector('b');
    if (live && at >= 0 && t < 3600 && !GAME[at][1].includes('OUR')) live.textContent = `${Math.round(v * 100)}% to win`;
    if (i === at) return;
    at = i;
    const over = t >= 3600, best = GAME[i][1].includes('OUR');
    st.box.className = `stage rides ${over ? 'black over' : t >= 3545 ? 'fear' : best ? 'peak' : 'gold'}`;
    st.say(over ? 'Final' : `${best ? '98.5' : Math.round(v * 100)}% to win`, GAME[i][1], GAME[i][2]);
  } });
}
function melt() {
  const full = 'Maybe next year.', out = Array(9).fill(full);
  for (let n = full.length - 1; n >= 5; n--) if (full[n - 1] !== ' ') out.push(...Array(n > 12 ? 4 : 3).fill(full.slice(0, n)));
  $('melt').innerHTML = out.map((x) => `<div>${x}</div>`).join('');
}
function reelsMove() {
  if ($('life').hidden) return;
  for (const r of reels) {
    const b = r.el.getBoundingClientRect();
    if (b.top < innerHeight && b.bottom > 0) r.update(Math.min(1, Math.max(0, -b.top / (b.height - innerHeight))));
  }
  director();
}
function buildLife() {
  if (mine !== dallas) PART_ONE[0][3] = 'Here is the life you just <i>escaped</i>.';
  reel('one', PART_ONE);
  reel('two', PART_TWO);
  game();
  melt();
  $('twelve').innerHTML = TWELVE.map((g) => `<div class="row${g.n === dallas.n ? ' us' : ''}"><img src="logos/${byName(g.n).img}" alt=""><span>${g.n}</span><div>${g.y.map(([y, f]) => `<i class="${f ? 'y' : ''}" title="${y}"></i>`).join('')}</div><span>${g.y.filter((x) => x[1]).length} of ${g.y.length}</span></div>`).join('');
}
if (location.hash === '#life') finish(); else document.fonts.load('40px Newsreader').finally(intro);
