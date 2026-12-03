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
      `Since ${t.from_ > (t.lg === 'MLS' ? 2003 : 2000) ? `joining in ${t.from_}` : '2000'}. The last four is the round before the final.`,
      say(t));
  beats(ls, 260);
  next('Pick', losers);
}
function unpick() {
  mode = 'choose';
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
      voice('Why are we still on the wall?', 'Look who is still on the wall.', 'Look who is still on the wall.')]);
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
  await wait(1000);
  for (const t of left.filter((t) => !t.gone)) {
    if (done) return;
    t.el.insertAdjacentHTML('beforeend', SCRIBBLE);
    await wait(750);
  }
  await wait(900);
  if (done) return;
  await asked('Next');
  document.querySelectorAll('.scribble').forEach((x) => x.remove());
  three();
}
const SCRIBBLE = '<svg class="scribble" viewBox="0 0 100 100"><path pathLength="100" d="M78 14C49 -9 4 8 3 45C2 84 33 103 64 95C97 86 108 47 86 21C63 -3 20 4 9 38C-2 74 25 102 60 99C95 95 104 60 94 34C83 8 41 -4 17 17C-1 35 1 68 16 83"/></svg>';

async function three() {
  const n = byName('Nashville SC'), c = byName('Charlotte FC');
  const ls = await scene('Three teams <i>left</i>.', ['They <u>win</u> more than they <u>lose</u>.', 'They never reached the last four.'],
    voice('They just got here. How long have we been waiting?', 'Yours just got here. <b>One</b> has waited since 2000.', '<b>Two</b> just got here. <b>One</b> has waited since 2000.'));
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
    volume(0, 1.5);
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

async function finish() {
  done = true; mode = 'busy';
  volume(1, 4);
  document.documentElement.classList.remove('intro');
  $('skip').hidden = true;
  next();
  document.querySelectorAll('.note,.scribble').forEach((x) => x.remove());
  wall.className = 'busy';
  dallas.el.className = '';
  dallas.el.firstChild.src = 'cowboys.webp';
  dallas.el.style.setProperty('--t', '0deg');
  const ls = await scene('The worst pick is the Dallas <i>Cowboys</i>.', ['26 seasons.', 'More wins than losses.', 'Never in the last four.', '<u>No other team of 154</u> can say that.'],
    mine === dallas ? 'I was five. I liked the star.' : 'Good thing you did not pick the star.');
  regroup([dallas], Math.min(wall.clientWidth, wall.clientHeight) * .86, 1800);
  await wait(1500);
  buildLife();
  for (const [l, ms] of [[ls[0], 2200], [ls[1], 1300], [ls[2], 1500], [ls[3], 1700], [ls[4], 2200], [ls[5], 1800]]) { show(l); await wait(ms); }
  next('Live it year by year', () => { $('life').hidden = false; $('life').scrollIntoView(); });
}
$('skip').onclick = (e) => { e.stopPropagation(); finish(); };
$('again').onclick = () => { scrollTo(0, 0); location.href = './'; };

async function intro() {
  const h = $('h'), root = document.documentElement;
  let hurry = false;
  $('pick').addEventListener('pointerdown', () => { hurry = true; }, { once: true });
  const pause = (ms) => hurry ? 0 : wait(ms);
  h.innerHTML = `<span class="film">You are five years old.</span><br><span id="typed">&nbsp;</span>`;
  const y = innerHeight / 2 - h.getBoundingClientRect().top - h.offsetHeight / 2;
  h.style.transform = `translateY(${y}px)`;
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
  if (!calm) order.forEach((t, i) => t.el.animate([{ opacity: 0, transform: 'scale(1.9) rotate(20deg)' }, { opacity: 1, transform: 'none' }],
    { duration: 380, delay: 500 + (i * 41 % order.length) * 6, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' }));
  await wait(1200);
  if (done) return;
  write(HELLO, 'You keep it for life.').forEach((l) => { l.style.transition = 'none'; show(l); });
  mode = 'choose';
}

// magnetic scroll: stop between two screens and it finishes the move; inside a long one it rolls freely
let was = 0, way = 1, rest, held = false;
function magnet() {
  if ($('life').hidden || held) return;
  const y = scrollY, H = innerHeight;
  for (const e of document.querySelectorAll('#life section, .end')) {
    const top = e.getBoundingClientRect().top + y;
    if (y > top - H + 4 && y < top - 4) return scrollTo({ top: way > 0 ? top : top - H, behavior: calm ? 'auto' : 'smooth' });
  }
}
addEventListener('scroll', () => {
  if (Math.abs(scrollY - was) > 1) way = scrollY > was ? 1 : -1;
  was = scrollY;
  clearTimeout(rest);
  rest = setTimeout(magnet, 110);
}, { passive: true });
addEventListener('touchstart', () => { held = true; }, { passive: true });
addEventListener('touchend', () => { held = false; clearTimeout(rest); rest = setTimeout(magnet, 110); }, { passive: true });

// music starts on the first click, as browsers only allow sound after one
const song = new Audio('dreaming.mp3');
song.loop = true;
let audio, gain, muted = false, level = .7;
function volume(v, secs) {
  level = v;
  if (!gain) return;
  const t = audio.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(v, t + secs);
}
addEventListener('click', () => {
  if (audio) return;
  audio = new AudioContext();
  gain = audio.createGain();
  gain.gain.value = 0;
  audio.createMediaElementSource(song).connect(gain).connect(audio.destination);
  if (!muted) song.play().catch(() => {});
  volume(level, 3);
}, true);
$('sound').onclick = (e) => {
  e.stopPropagation();
  muted = !muted;
  $('sound').textContent = muted ? 'Music on' : 'Music off';
  if (muted) song.pause(); else song.play().catch(() => {});
};
document.addEventListener('visibilitychange', () => { if (document.hidden) song.pause(); else if (audio && !muted) song.play().catch(() => {}); });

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
