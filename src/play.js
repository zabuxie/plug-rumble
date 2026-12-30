const $ = (id) => document.getElementById(id);
const isWall = location.hash === '#display';
const canvas = $('arena'),
  ctx = canvas.getContext('2d', { alpha: false });
const modes = ['rookie', 'club', 'pro', 'pair'];
const modeText = (mode) =>
  mode === 'pair' ? 'Two players' : 'CPU · ' + mode[0].toUpperCase() + mode.slice(1);
const intro = 1600,
  gap = 1200,
  length = game.beats * game.step;

let mode = 'rookie',
  level = 0,
  match = null,
  started,
  stopped,
  raf,
  idleTimer;
let screen = 'home',
  playing = false,
  ranked = true,
  used = false;
let held = [[], []],
  pending = [-1, -1],
  destination = -1,
  pointer = null,
  fx = [];
function writeText(id, value) {
  if ($(id).textContent !== String(value)) $(id).textContent = value;
}
function show(id) {
  screen = id;
  for (const key of ['home', 'match', 'result', 'wall']) $(key).hidden = key !== id;
  window.scrollTo(0, 0);
}
function resetInput() {
  held = [[], []];
  pending = [-1, -1];
  destination = -1;
  pointer = null;
  for (const b of document.querySelectorAll('.pressed')) b.classList.remove('pressed');
}
function timeout(seconds, id = '', prefix = '') {
  clearInterval(idleTimer);
  const deadline = performance.now() + seconds * 1000;
  function update() {
    const left = Math.ceil((deadline - performance.now()) / 1000);
    if (left <= 0) home();
    else if (id) writeText(id, prefix + left + 's');
  }
  update();
  idleTimer = setInterval(update, 300);
}
function closeDialog() {
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  clearInterval(idleTimer);
  if (screen === 'result') timeout(20, 'reset', 'Next players in ');
}
function home() {
  playing = false;
  cancelAnimationFrame(raf);
  closeDialog();
  clearInterval(idleTimer);
  resetInput();
  match = null;
  fx = [];
  show('home');
  send(mode, 'idle');
  $(mode === 'pair' ? 'duo' : 'solo').focus({ preventScroll: true });
}
function difficulty(delta) {
  level = (level + 3 + delta) % 3;
  writeText('skill', modes[level]);
  send(modes[level], 'idle');
}
function boardSize() {
  const scale = Math.max(1, Math.min(2, devicePixelRatio || 1));
  canvas.width = Math.max(1, Math.min(1800, Math.round(canvas.clientWidth * scale)));
  canvas.height = Math.max(1, Math.min(1400, Math.round(canvas.clientHeight * scale)));
  ctx.setTransform(canvas.width / 900, 0, 0, canvas.height / 700, 0, 0);
}
function startGame(which) {
  if (playing || isWall) return;
  closeDialog();
  clearInterval(idleTimer);
  resetInput();
  fx = [];
  match = new Match();
  mode = which;
  used = false;
  playing = ranked = true;
  show('match');
  const duo = mode === 'pair';
  $('match').classList.toggle('pair', duo);
  $('rKeys').hidden = !duo;
  $('soloNote').hidden = duo;
  writeText('rName', duo ? 'Red' : 'CPU');
  boardSize();
  started = performance.now();
  previousPaint = -Infinity;
  frame();
}
const now = () => performance.now() - started;
const startOfRound = () => intro + match.round * (length + gap);
function advance(t) {
  if (!playing || match.done) return;
  while (!match.done) {
    const offset = startOfRound();
    if (t < offset + (match.t + 1) * game.step) break;
    let blue = pending[0] !== -1 ? pending[0] : (held[0].at(-1)?.dir ?? -1);
    if (destination >= 0) blue = chase(match, 0, destination);
    const red =
      mode === 'pair'
        ? pending[1] !== -1
          ? pending[1]
          : (held[1].at(-1)?.dir ?? -1)
        : cpu(match, 1, mode);
    match.move(blue, red);
    if (blue >= 0 || (mode === 'pair' && red >= 0)) used = true;
    if (match.pos[0] === destination || match.pos[1] === destination) destination = -1;
    const at = offset + match.t * game.step;
    for (const event of match.events) {
      if (event.type === 'bump' && fx.some((e) => e.type === 'bump' && at - e.at < 580)) continue;
      fx.push({ ...event, at });
    }
    pending = [-1, -1];
    if (match.end && !match.done) {
      const next = match.round + 1;
      match.setup(next);
      pending = [-1, -1];
      destination = -1;
      fx = [];
    }
  }
}
function render(t) {
  const local = t - startOfRound();
  const secs = Math.ceil((length - Math.max(0, local)) / 1000);
  const stamp = local - match.t * game.step;
  writeText('seconds', secs);
  $('seconds').parentElement.classList.toggle('low', secs <= 5);
  $('pulse').style.transform = 'scaleX(' + (local < 0 ? 0 : ((match.t % 5) + 1) / 5) + ')';
  writeText('heat', 'Round ' + (match.round + 1) + ' / 3');
  writeText('map', match.board.title);
  writeText(
    'signal',
    local < 0
      ? match.round === 0
        ? 'Ready?'
        : 'Round ' + (match.round + 1)
      : local < 380
        ? 'Go!'
        : '',
  );
  for (const [s, key] of ['b', 'r'].entries()) {
    writeText(key + 'Score', match.score[s]);
    writeText(key + 'Rate', '+' + match.grid[s].watts + ' /s');
  }
  let hint;
  if (!match.grid[0].live[match.pos[0]] || (mode === 'pair' && !match.grid[1].live[match.pos[1]])) {
    hint = 'Wire cut! Follow the arrow to reconnect.';
  } else if (match.clash && match.t < match.clash.until) {
    hint = 'Blocked? Loop around and cut the wire behind them.';
  } else if (local < 4100 && match.round === 0) {
    hint =
      mode === 'pair'
        ? 'Blue left, Red right. Link lamps to your edge.'
        : 'Link lamps to blue. Steer with keys or tap the board.';
  } else if (local < 8000 && match.round === 0) hint = 'Step on their wire to cut power.';
  else if (match.round > 0 && local < 3200)
    hint = 'New board. Keep your points and find the double lamp.';
  else if (secs <= 5) hint = 'Hold your lamps! Every second counts.';
  else
    hint = [
      'Two routes to a lamp make it harder to cut.',
      'Lamp 2 scores twice each second.',
      'Cut closer to their edge to switch off more lamps.',
    ][Math.floor(t / 5700) % 3];
  writeText('hint', hint);
  const route = destination >= 0 ? paths(match, 0)[destination] : null;
  field(ctx, match, t, stamp, route);
  // Show the queued direction before the next synchronized step.
  for (const s of [0, 1]) {
    const dir = pending[s] !== -1 ? pending[s] : held[s].at(-1)?.dir;
    if (!match.grid[s].live[match.pos[s]] || dir === undefined || (s === 0 && route?.length)) continue;
    const target = match.board.exits[match.pos[s]][dir];
    if (!match.legal(s, target)) continue;
    ctx.save();
    ctx.translate(px(match.pos[s]), py(match.pos[s]));
    ctx.rotate(dir * Math.PI * 0.5);
    for (const [width, tone] of [
      [12, ink],
      [6, paper],
    ]) {
      line(ctx, -10, -50, 0, -61, tone, width);
      line(ctx, 10, -50, 0, -61, tone, width);
    }
    ctx.restore();
  }
  fx = fx.filter((e) => t - e.at < 455);
  flashes(ctx, fx, t);
  if (ranked) send(mode, 'playing', Math.min(60, (2 - match.round) * 20 + secs));
}
let previousPaint = -Infinity;
function frame() {
  if (!playing) return;
  const t = now();
  advance(t);
  if (match.done) {
    finish();
    return;
  }
  if (t - previousPaint > 27 || reduced.matches) { render(t); previousPaint = t; }
  raf = requestAnimationFrame(frame);
}
function finish() {
  playing = false;
  cancelAnimationFrame(raf);
  resetInput();
  ranked = ranked && used;
  const entry = ranked ? record(mode, match) : null;
  const [blue, red] = match.score;
  const name = mode === 'pair' ? 'Red' : 'CPU';
  writeText('verdict', blue === red ? 'Draw!' : blue > red ? 'Blue wins!' : name + ' wins!');
  writeText('totalB', blue);
  writeText('totalR', red);
  $('winner').setAttribute('class', blue >= red ? 'blue' : 'red');
  writeText(
    'resultMode',
    modeText(mode) +
      '  /  ' +
      (entry ? 'Match #' + entry.id + (entry.rank ? ' · #' + entry.rank + ' today' : '') : 'Practice'),
  );
  $('rounds').replaceChildren();
  match.history.forEach((scores, i) => {
    const point = (s) => scores[s] - (match.history[i - 1]?.[s] || 0);
    const div = document.createElement('div'),
      line = document.createElement('strong');
    line.textContent = point(0) + ' – ' + point(1);
    div.append(game.boards[i].title, line);
    $('rounds').append(div);
  });
  writeText('insight', match.cuts[0] + ' cut by Blue   /   ' + match.cuts[1] + ' by ' + name);
  send(mode, ranked ? 'finished' : 'idle');
  show('result');
  $('again').focus({ preventScroll: true });
  timeout(20, 'reset', 'Next players in ');
}
function pause() {
  if (!playing) return;
  stopped = performance.now();
  advance(stopped - started);
  if (match.done) {
    finish();
    return;
  }
  playing = ranked = false;
  cancelAnimationFrame(raf);
  resetInput();
  send(mode, 'idle');
  $('break').showModal();
  timeout(30, 'pauseText', 'Paused matches are unranked. Menu in ');
}
function resume() {
  if (!$('break').open) return;
  closeDialog();
  $('pause').blur();
  started += performance.now() - stopped;
  playing = true;
  frame();
}
function controls(side, dir, key, down) {
  if (!playing || (side === 1 && mode !== 'pair')) return;
  advance(now());
  if (down) {
    if (side === 0) destination = -1;
    held[side].push({ dir, key });
    pending[side] = dir;
  } else held[side] = held[side].filter((e) => e.key !== key);
  const keys = $(side ? 'rKeys' : 'bKeys').children;
  for (let n = 0; n < 4; n++) keys[n].classList.toggle('pressed', held[side].at(-1)?.dir === n);
}
const codes = ['KeyW', 'KeyD', 'KeyS', 'KeyA', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
function controlKey(e, down) {
  if (!playing || e.altKey || e.ctrlKey || e.metaKey) return;
  const i = codes.indexOf(e.code);
  if (i < 0) return;
  e.preventDefault();
  if (e.repeat) return;
  controls(i >= 4 && mode === 'pair' ? 1 : 0, i % 4, e.code, down);
}
document.addEventListener('keydown', (e) => {
  if (isWall || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.repeat && ['Escape', 'Space', 'Enter'].includes(e.code)) {
    e.preventDefault();
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  if (playing) {
    if (e.code === 'Escape') {
      e.preventDefault();
      pause();
      return;
    }
    controlKey(e, true);
  } else if (screen === 'home' && e.target === document.body && ['Enter', 'Space'].includes(e.code)) {
    e.preventDefault();
    startGame(modes[level]);
  }
});
document.addEventListener('keyup', (e) => controlKey(e, false));
for (const s of [0, 1]) {
  for (let dir = 0; dir < 4; dir++) {
    const b = document.createElement('button');
    const word = ['up', 'right', 'down', 'left'][dir];
    b.setAttribute('aria-label', (s ? 'Red ' : 'Blue ') + word);
    b.id = (s ? 'r' : 'b') + word;
    b.innerHTML =
      '<svg aria-hidden="true" style="transform:rotate(' +
      dir * 90 +
      'deg)"><use href="#arrow"/></svg>';
    if (!s) {
      const k = document.createElement('span');
      k.textContent = 'WDSA'[dir];
      b.append(k);
    }
    b.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      controls(s, dir, e.pointerId, true);
    };
    b.onlostpointercapture =
      b.onpointerup =
      b.onpointercancel =
        (e) => controls(s, dir, e.pointerId, false);
    b.onclick = (e) => {
      if (!e.detail) {
        controls(s, dir, 'keyboard', true);
        controls(s, dir, 'keyboard', false);
      }
    };
    $(s ? 'rKeys' : 'bKeys').append(b);
  }
}
function point(e) {
  if (!playing || mode === 'pair') return;
  const r = canvas.getBoundingClientRect();
  const x = Math.floor((9 * (e.clientX - r.left)) / r.width),
    y = Math.floor((7 * (e.clientY - r.top)) / r.height);
  if (x < 0 || y < 0 || x > 8 || y > 6) return;
  advance(now());
  const i = x + 9 * y;
  if (match.board.cells.includes(i) && match.legal(0, i) && i !== match.pos[1]) {
    destination = i;
    pending[0] = -1;
  }
}
canvas.onpointerdown = (e) => {
  if (!playing || mode === 'pair' || e.button !== 0) return;
  e.preventDefault();
  pointer = e.pointerId;
  canvas.setPointerCapture(pointer);
  point(e);
};
canvas.onpointermove = (e) => {
  if (pointer === e.pointerId) point(e);
};
canvas.onpointercancel =
  canvas.onpointerup =
  canvas.onlostpointercapture =
    (e) => {
      if (pointer === e.pointerId) pointer = null;
    };
function scores() {
  tableMode = screen === 'result' ? mode : modes[level];
  showRanks();
  $('ranking').showModal();
  timeout(45);
}
$('scores').onclick = $('showTable').onclick = scores;
$('category').onclick = () => {
  tableMode = modes[(modes.indexOf(tableMode) + 1) % modes.length];
  showRanks();
};
$('display').onclick = () => {
  const link = new URL(location.href);
  link.hash = 'display';
  window.open(link.href, '_blank', 'noopener');
};
$('solo').onclick = $('ready').onclick = () => startGame(modes[level]);
$('duo').onclick = () => startGame('pair');
$('again').onclick = () => startGame(mode);
$('quit').onclick = $('end').onclick = home;
$('pause').onclick = pause;
$('resume').onclick = resume;
$('break').oncancel = (e) => {
  e.preventDefault();
  resume();
};
$('more').onclick = () => difficulty(1);
$('less').onclick = () => difficulty(-1);
$('how').onclick = () => {
  diagram($('sample'));
  $('help').showModal();
  timeout(45);
};
for (const panel of [$('help'), $('ranking')]) {
  panel.querySelector('.exit').onclick = closeDialog;
  panel.oncancel = (e) => {
    e.preventDefault();
    closeDialog();
  };
}
window.addEventListener('blur', resetInput);
document.addEventListener('visibilitychange', () => {
  if (playing && document.hidden) pause();
});
window.addEventListener('resize', () => {
  if (match && screen === 'match') {
    boardSize();
    render((playing ? performance.now() : stopped) - started);
  }
});
function boot() {
  if (isWall) {
    document.title = 'Plug Rumble • Live scores';
    show('wall');
    wallUpdate();
  } else {
    show('home');
    difficulty(0);
  }
}
