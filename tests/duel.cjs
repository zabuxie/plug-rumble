// Runs after the exact game engine in the built output. Node 18+.
const assert = require('node:assert/strict');
function run(style, bot) {
  const m = new Match(),
    log = [],
    script = [];
  for (let r = 0; r < 3; r++) {
    m.setup(r);
    const goals = style === 'wheel' ? [31, 29, 13, 31, 49, 29] : [m.board.crown, 29];
    let k = 0,
      bumps = 0,
      stuck = 0,
      maxStuck = 0;
    const moves = [];
    while (!m.end) {
      let dir = -1;
      if (style === 'park') dir = m.pos[0] === 31 ? -1 : 1;
      if (style === 'wheel' || style === 'double') {
        dir = chase(m, 0, goals[k % goals.length]);
        if (dir < 0) k++;
      }
      if (style === 'mirror') dir = cpu(m, 0, bot);
      if (style === 'reader') dir = cpu(m, 0, 'pro');
      const red = cpu(m, 1, bot);
      moves.push([dir, red]);
      m.move(dir, red);
      if (m.events.some((e) => e.type === 'bump')) bumps++;
      stuck = m.pos.every((x, i) => x === m.before[i]) ? stuck + 1 : 0;
      maxStuck = Math.max(stuck, maxStuck);
    }
    log.push({ bumps, maxStuck });
    script.push(moves);
  }
  return { style, bot, score: m.score, history: m.history, cuts: m.cuts, log, script };
}
const simulations = ['rookie', 'club', 'pro'].flatMap((bot) =>
  ['park', 'wheel', 'double', 'reader', 'mirror'].map((s) => run(s, bot)),
);
for (const result of simulations) {
  if (result.style === 'mirror') {
    for (const heat of result.log)
      assert.ok(heat.maxStuck < 12, 'Collision lock for ' + heat.maxStuck + ' ticks on ' + result.bot);
  }
}
const probe = new Match();
probe.move(1, 3);
probe.move(1, 3);
assert.deepEqual(
  probe.grid.map((g) => g.watts),
  [1, 1],
);
probe.move(1, 3);
probe.move(1, 3);
assert.deepEqual(probe.pos, [30, 32]);
assert.ok(probe.events.some((e) => e.type === 'bump'));
probe.move(1, 0);
assert.deepEqual(probe.score, [3, 1]);
// One feed is fragile. A second feed via row 2 keeps both lamps alive.
const cable = new Match();
for (const i of [28, 29, 30, 31]) cable.paint[i] = 1;
assert.equal(power(cable.board, cable.paint, 0).watts, 3);
cable.paint[28] = 2;
assert.equal(power(cable.board, cable.paint, 0).watts, 0);
for (const i of [19, 20]) cable.paint[i] = 1;
assert.equal(power(cable.board, cable.paint, 0).watts, 3);
const idle = new Match();
for (let s = 0; s < 3; s++) {
  idle.setup(s);
  for (let i = 0; i < 100; i++) idle.move(3, 1);
  assert.deepEqual(idle.pos, [27, 35]);
}
assert.ok(idle.done);
idle.move(1, 3);
assert.deepEqual(idle.score, [0, 0]);
const wheel = simulations.find((r) => r.style === 'wheel' && r.bot === 'club');
const hub = simulations.find((r) => r.style === 'double' && r.bot === 'club');
assert.ok(wheel.history[1][0] < wheel.history[1][1] && wheel.score[0] > wheel.score[1]);
assert.ok(hub.history[0][0] > wheel.history[0][0] && hub.score[0] < wheel.score[0]);
if (!process.env.PLUG_CONTROLS) for (const result of simulations) delete result.script;
console.log(JSON.stringify(simulations));
