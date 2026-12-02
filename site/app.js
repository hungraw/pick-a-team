const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 60) : ms));
const wall = $('wall'), byName = (n) => TEAMS.find((t) => t.n === n);
const dallas = byName('Dallas Cowboys'), eagles = byName('Philadelphia Eagles');
let mine = dallas, done = false;

const order = TEAMS.map((t, i) => [(i * 67 + 31) % TEAMS.length, t]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
for (const [i, t] of order.entries()) {
  const b = document.createElement('button');
  b.ariaLabel = t.n; b.title = t.n;
  b.style.setProperty('--t', `${(i * 47) % 17 - 8}deg`);
  b.innerHTML = `<img src="logos/${t.img}" alt="" draggable="false">`;
  b.onmouseenter = () => { if (!wall.className) say(null, t.n); };
  b.onclick = () => pick(t);
  t.el = b;
  wall.append(b);
}
wall.onmouseleave = () => { if (!wall.className) say(null, 'You keep it for life.'); };

function fit() {
  const { width: w, height: h } = wall.getBoundingClientRect();
  let best = [1, 0];
  for (let c = 6; c < 30; c++) {
    const size = Math.min(w / c, h / Math.ceil(TEAMS.length / c));
    if (size > best[1]) best = [c, size];
  }
  wall.style.setProperty('--c', best[0]);
  wall.style.setProperty('--r', Math.ceil(TEAMS.length / best[0]));
}
fit();
addEventListener('resize', fit);

function say(h, p) { if (h) $('h').innerHTML = h; $('p').textContent = p; }
function next(label, fn) {
  $('go').hidden = !label;
  $('go').textContent = label || '';
  $('go').onclick = fn;
}
const times = (n) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;

function pick(t) {
  mine = t;
  wall.className = 'busy';
  for (const x of TEAMS) x.el.className = x === t ? 'mine' : 'dim';
  const years = t.four.length;
  if (t === dallas) say('You picked the Dallas <i>Cowboys</i>. Oh no.', 'Let us show you what you just did.');
  else say(years ? `The ${t.n} reached the last four <i>${times(years)}</i>.` : `The ${t.n} <i>never</i> reached the last four.`,
    years ? 'Since 2000. The last four is the round before the final.' : `In ${t.n_s} season${t.n_s > 1 ? 's' : ''} since 2000. But you can pick worse.`);
  next('Find the worst pick', losers);
}

async function peel(list) {
  for (const [i, t] of list.entries()) {
    const fall = t.el.firstChild.animate([
      { transform: `rotate(var(--t))`, offset: 0 },
      { transform: `translate(8px,-14px) rotate(calc(var(--t) + 14deg)) scale(1.12)`, offset: .25 },
      { transform: `translate(${(i * 37) % 90 - 45}px,70vh) rotate(${(i * 53) % 120 - 60}deg)`, opacity: 0, offset: 1 },
    ], { duration: calm ? 1 : 1100, easing: 'cubic-bezier(.4,0,.7,.4)', fill: 'forwards' });
    fall.onfinish = () => { t.el.style.visibility = 'hidden'; };
    t.out = true;
    await wait(34);
    if (done) return new Promise(() => {});
  }
  await wait(1100);
  if (done) return new Promise(() => {});
}
const still = () => TEAMS.filter((t) => !t.out);

async function losers() {
  next();
  for (const t of TEAMS) t.el.className = '';
  say('Take away every team that lost as much as it <i>won</i>.', 'Bad teams hurt, but at least you expect it.');
  await wait(1100);
  await peel(order.filter((t) => !t.won));
  say(null, `${still().length} winning teams left.`);
  next('Take away teams that reached the last four', reached);
}

async function reached() {
  next();
  say('Take away every team that reached the last <i>four</i>.', 'Just once since 2000 is enough.');
  await wait(1100);
  await peel(still().filter((t) => t.four.length).sort((a, b) => b.four.length - a.four.length));
  say('Three teams <i>left</i>.', 'All three win more than they lose. None has reached the last four since 2000.');
  next('Take away the new kids', newcomers);
}

async function newcomers() {
  next();
  say('Nashville started in 2020 and Charlotte in <i>2022</i>.', 'They only just got here.');
  await wait(2200);
  if (done) return;
  await peel(still().filter((t) => t !== dallas));
  finish();
}

function finish() {
  done = true;
  $('skip').hidden = true;
  wall.className = 'busy';
  for (const t of TEAMS) if (t !== dallas) t.el.style.visibility = 'hidden';
  const w = wall.getBoundingClientRect(), b = dallas.el.getBoundingClientRect();
  const size = Math.min(b.width, b.height), scale = Math.min(w.width, w.height) * .78 / size;
  dallas.el.style.setProperty('--fly', `translate(${w.x + w.width / 2 - b.x - b.width / 2}px,${w.y + w.height / 2 - b.y - b.height / 2}px) scale(${scale})`);
  dallas.el.className = 'star';
  const im = dallas.el.firstChild;
  im.src = 'cowboys.webp';
  say('The worst pick is the Dallas <i>Cowboys</i>.', '26 seasons. More wins than losses. Never once in the last four. No other team of 154 can say that.');
  buildLife();
  $('life').hidden = false;
  next('Live it year by year', () => $('life').scrollIntoView());
}
$('skip').onclick = finish;
$('again').onclick = () => { location.href = './'; };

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
  const other = mine === dallas ? eagles : mine;
  $('vs').textContent = mine === dallas ? 'On the right: every year the hated Eagles reached the last four.'
    : other.four.length ? `On the right: every year your ${other.n} reached the last four.` : '';
  $('years').innerHTML = SEASONS.map((s) => {
    const age = 5 + s.y - 2000, rec = `${s.w}-${s.l}${s.t ? '-' + s.t : ''}`, won = s.us > s.th;
    const score = won ? `${s.us}-${s.th}` : `${s.th}-${s.us}`;
    if (s.y === 2026) return `<li class="end"><b>Age ${age}<small>2026 so far</small></b><p><strong>Thanksgiving, at home, against the Eagles.</strong>Up by 21. A 98.5% chance to win at the best point. Still 94% with 55 seconds left. Then a sack, and a 59-yard kick with seven seconds to go. Eagles 39, Cowboys 38.</p>${chart(s)}</li>`;
    const st = STORY[s.y], po = s.type !== 'REG';
    const txt = st ? `<strong>${st[0]}</strong>${st[1]}` : `<strong>${rec}</strong>${po ? `Out in the playoffs. ${last(s.opp)} win ${score}.` : won ? `Beat the ${last(s.opp)} ${score} on the last day. Already out.` : `Missed the playoffs. Lost to the ${last(s.opp)} ${score}.`}`;
    return `<li class="${st ? 'big' : ''}"><b>Age ${age}<small>${s.y}${st ? `, ${rec}` : ''}</small></b><p>${txt}</p>${chart(s)}${other.four.includes(s.y) ? `<img src="logos/${other.img}" alt="${other.n} reached the last four" title="${other.n}: last four" loading="lazy">` : ''}</li>`;
  }).join('');
  const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('on')), { threshold: .4 });
  document.querySelectorAll('#years svg').forEach((e) => seen.observe(e));
  $('twelve').innerHTML = TWELVE.map((g) => `<div class="row${g.n === dallas.n ? ' us' : ''}"><img src="logos/${byName(g.n).img}" alt=""><span>${g.n}</span><div>${g.y.map(([y, f]) => `<i class="${f ? 'y' : ''}" title="${y}"></i>`).join('')}</div><span>${g.y.filter((x) => x[1]).length} of ${g.y.length}</span></div>`).join('');
}
if (location.hash === '#life') finish();
