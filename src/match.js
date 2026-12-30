// Each move is applied atomically. Both players plan against the same old board.
const game = /*BOARDS*/;
const count = game.width * game.height;
const impact = (board, id) => (id === board.crown ? 2 : 1);
function power(board, paint, side) {
  const live = new Uint8Array(count);
  const queue = board.rails[side].slice();
  for (const cell of queue) live[cell] = 1;
  for (let i = 0; i < queue.length; i++) {
    for (const to of board.exits[queue[i]]) {
      if (to >= 0 && !live[to] && paint[to] === side + 1) {
        live[to] = 1;
        queue.push(to);
      }
    }
  }
  let watts = 0;
  for (const lamp of board.lamps) if (live[lamp]) watts += impact(board, lamp);
  return { live, watts };
}

class Match {
  constructor() {
    this.score = [0, 0];
    this.history = [];
    this.cuts = [0, 0];
    this.done = false;
    this.setup(0);
  }
  setup(index) {
    this.round = index;
    this.board = game.boards[index];
    this.pos = this.board.spawn.slice();
    this.before = this.pos.slice();
    this.paint = new Uint8Array(count);
    for (const s of [0, 1]) for (const i of this.board.rails[s]) this.paint[i] = s + 1;
    this.grid = [power(this.board, this.paint, 0), power(this.board, this.paint, 1)];
    this.events = [];
    this.t = 0;
    this.clash = null;
  }
  get end() {
    return this.t >= game.beats;
  }
  legal(side, cell) {
    return cell >= 0 && !this.board.rails[1 - side].includes(cell);
  }
  move(blue = -1, red = -1) {
    if (this.end || this.done) return;
    this.events = [];
    this.before = this.pos.slice();
    const target = [blue, red].map((dir, s) => {
      const to = this.board.exits[this.pos[s]][dir];
      return this.legal(s, to) ? to : this.pos[s];
    });
    if (target[0] === target[1] || (target[0] === this.pos[1] && target[1] === this.pos[0])) {
      this.events.push({ type: 'bump', cell: target[0] });
      this.clash = { target, until: this.t + 10 };
    } else {
      this.pos = target;
    }
    for (const s of [0, 1]) this.paint[this.pos[s]] = s + 1;
    for (const s of [0, 1]) {
      const old = this.grid[s],
        next = power(this.board, this.paint, s);
      for (const lamp of this.board.lamps) {
        if (old.live[lamp] !== next.live[lamp]) {
          const gained = next.live[lamp] === 1;
          this.events.push({ type: gained ? 'on' : 'off', cell: lamp, side: s });
          if (!gained) this.cuts[1 - s]++;
        }
      }
      this.grid[s] = next;
    }
    this.t++;
    if (this.t % game.pulse === 0) {
      for (const s of [0, 1]) this.score[s] += this.grid[s].watts;
    }
    if (this.end) {
      this.history.push(this.score.slice());
      this.done = this.round === game.boards.length - 1;
    }
  }
}
// Shortest paths through empty and painted squares. A rival is a moving obstacle.
function paths(m, s, avoid = -1) {
  const queue = [m.pos[s]],
    index = new Array(count);
  index[queue[0]] = [];
  for (let k = 0; k < queue.length; k++) {
    const from = queue[k];
    for (let d = 0; d < 4; d++) {
      const to = m.board.exits[from][(d + 2 * s) % 4];
      if (!m.legal(s, to) || to === m.pos[1 - s] || to === avoid || index[to]) continue;
      index[to] = index[from].concat(to);
      queue.push(to);
    }
  }
  return index;
}
function chase(m, s, cell) {
  const path = paths(m, s)[cell];
  return path?.length ? m.board.exits[m.pos[s]].indexOf(path[0]) : -1;
}
function cpu(m, s, difficulty = 'club') {
  const cadence = { rookie: 3, club: 2, pro: 1 }[difficulty] || 1;
  if (m.t % cadence !== 0 || (difficulty === 'pro' && m.t % 5 === 4)) return -1;
  // Re-evaluate a contested square after a short detour. Repeated direct retries
  // would allow a player to pin the opponent at an empty lamp indefinitely.
  const avoid = m.clash && m.t < m.clash.until ? m.clash.target[s] : -1;
  const options = paths(m, s, avoid),
    b = m.board,
    foe = 1 - s;
  let best = -1,
    pick = -1;
  for (const route of options) {
    if (!route?.length) continue;
    const end = route.at(-1);
    const ghost = m.paint.slice();
    for (const x of route) ghost[x] = s + 1;
    const gain = power(b, ghost, s).watts - m.grid[s].watts;
    const loss = m.grid[foe].watts - power(b, ghost, foe).watts;
    // Value restored connections as well as bulbs directly painted.
    const reward = gain + loss * 0.94;
    const attraction = b.lamps.includes(end) && !m.grid[s].live[end] ? 0.14 : 0;
    const value = (reward + attraction) / (route.length + 0.42);
    if (value > best) {
      best = value;
      pick = b.exits[m.pos[s]].indexOf(route[0]);
    }
  }
  return best > 0 ? pick : -1;
}
