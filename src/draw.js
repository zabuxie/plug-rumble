// Original paths. All coordinates below are hundredths of a tile.
const ink = '#151c36',
  paper = '#fff8df',
  gold = '#ffcd2f';
const colors = ['#0784fe', '#ff542e'],
  pale = ['#b0e2fc', '#ffc2a3'],
  shine = ['#71f1ff', '#ffb25e'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const px = (i) => (i % 9) * 100 + 50,
  py = (i) => Math.floor(i / 9) * 100 + 50;
function box(c, x, y, w, h, r, fill, stroke = null, line = 3) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = line;
    c.stroke();
  }
}
function circle(c, x, y, r, fill, stroke = null, line = 3) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = line;
    c.stroke();
  }
}
function line(c, x, y, x2, y2, tone, w) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.strokeStyle = tone;
  c.lineWidth = w;
  c.stroke();
}
function label(c, txt, x, y, sz, tone) {
  c.font = 'italic 1000 ' + sz + 'px Arial,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = tone;
  c.fillText(txt, x, y);
}
function bolt(c, x, y, size, tone) {
  c.save();
  c.translate(x, y);
  c.scale(size / 80, size / 80);
  c.fillStyle = tone;
  c.fill(new Path2D('M0 -38H28L7 -9H22L-23 39L-9 5H-26Z'));
  c.restore();
}
function plug(c, s, x, y, lean, bob) {
  c.save();
  c.translate(x, y + bob);
  c.rotate(lean * 0.12);
  if (s) c.scale(-1, 1);
  circle(c, 0, 8, 39, '#151c3637');
  for (const t of [-1, 1]) {
    box(c, t * 18 - 5, -46, 10, 19, 3, gold, ink, 4);
    box(c, t * 19 - 9, 19, 21, 18, 7, ink);
    box(c, t * 19 - 7, 24, 17, 10, 5, paper, ink, 3);
  }
  box(c, -36, -32, 72, 62, s ? 27 : 15, colors[s], ink, 6);
  line(c, -19, -24, 7, -24, shine[s], 5);
  box(c, -26, -15, 58, 33, 13, ink);
  c.fillStyle = paper;
  c.fill(new Path2D('M-17 -7L4 3Q-12 22 -17 -7ZM26 -8L13 2Q22 16 26 -8Z'));
  circle(c, -32, 15, 9, shine[s], ink, 4);
  circle(c, 34, 7, 10, shine[s], ink, 4);
  c.restore();
}
function lamp(c, x, y, s, lit, double) {
  c.save();
  c.translate(x, y);
  const edge = lit ? colors[s] : ink;
  if (double) {
    for (let j = 0; j < 12; j++) {
      c.rotate(Math.PI / 6);
      line(c, 0, -43, 0, -46, ink, 5);
    }
  }
  circle(c, 0, 3, 38, ink);
  circle(c, 0, 0, 37, s < 0 ? paper : lit ? colors[s] : pale[s], ink, 4);
  circle(c, 0, 0, 27, lit ? gold : '#fff5d9', ink, 3.8);
  if (double) label(c, '2', -1, 2, 40, ink);
  else bolt(c, 0, 0, 43, lit ? ink : s < 0 ? '#7f6a54' : edge);
  if (lit) {
    line(c, -19, -27, -9, -31, '#fff5df', 4);
    circle(c, 28, 19, 4, paper);
  }
  c.restore();
}
function ground(c, m, ms) {
  const b = m.board;
  c.lineCap = c.lineJoin = 'round';
  c.fillStyle = '#decda8';
  c.fillRect(0, 0, 900, 700);
  for (let i = 0; i < 63; i++) {
    const x = px(i),
      y = py(i),
      s = m.paint[i] - 1;
    const rail = i % 9 === 0 || i % 9 === 8;
    const lit = s >= 0 && m.grid[s].live[i];
    const base =
      s < 0 ? (i % 2 ? '#fff6dc' : '#fff1ce') : lit ? pale[s] : s === 0 ? '#d8dee1' : '#f0d7c5';
    box(c, x - 48.5, y - 48.5, 97, 97, 8, base);
    if (!b.cells.includes(i)) {
      box(c, x - 47, y - 47, 94, 94, 11, ink);
      box(c, x - 42, y - 42, 84, 75, 8, '#465272');
      for (let dx = -20; dx <= 20; dx += 20) line(c, x + dx - 7, y + 10, x + dx + 7, y - 16, ink, 8);
      for (const t of [-1, 1]) circle(c, x + t * 32, y + t * 28 - 4, 4, '#b7b6b3');
    } else if (rail) {
      box(c, x - 50, y - 50, 100, 101, 0, s === 0 ? '#0551b1' : '#ce331b');
      line(c, x, y - 50, x, y + 50, ink, 55);
      line(c, x, y - 50, x, y + 50, colors[s], 45);
    } else if (s < 0) circle(c, x, y, 3.5, '#d9c6a1');
  }
  const drift = reduced.matches ? 0 : ms * 0.048;
  for (const pass of [0, 1, 2]) {
    for (const i of b.cells) {
      const s = m.paint[i] - 1;
      if (s < 0) continue;
      const x = px(i),
        y = py(i),
        lit = m.grid[s].live[i] !== 0;
      const rail = i % 9 === 0 || i % 9 === 8;
      const color = lit ? colors[s] : s === 0 ? '#728baf' : '#c38d77';
      const tone = pass === 0 ? ink : pass === 1 ? color : shine[s];
      const w = lit ? [34, 25, 5][pass] : [17, 12, 0][pass];
      if (pass === 2 && !lit) continue;
      if (pass === 2) {
        c.setLineDash([10, 24]);
        c.lineDashOffset = s ? drift : -drift;
      }
      for (const d of [1, 2]) {
        const to = b.exits[i][d];
        if (to < 0 || m.paint[to] !== s + 1 || (rail && d === 2)) continue;
        line(c, x, y, px(to), py(to), tone, w);
      }
      c.setLineDash([]);
      if (!rail && pass < 2) circle(c, x, y, w * 0.64, tone);
      if (rail && pass === 2) {
        box(c, x - 29, y - 28, 58, 56, 13, colors[s], ink, 5);
        bolt(c, x, y, 43, paper);
      }
    }
  }
  for (const i of b.lamps) {
    const s = m.paint[i] - 1;
    lamp(c, px(i), py(i), s, s >= 0 && m.grid[s].live[i] === 1, b.crown === i);
  }
}
// Wires can only change at a synchronized step. Cache the surface between moves
// so that the browser can interpolate both fighters even on an older booth PC.
const surface = document.createElement('canvas');
let cachedPaint, cachedTick;
function field(c, m, ms = 0, stamp = 0, route = null, example = false) {
  if (example) {
    ground(c, m, 0);
    return;
  }
  const b = m.board;
  const { width, height } = c.canvas;
  if (
    cachedPaint !== m.paint ||
    cachedTick !== m.t ||
    surface.width !== width ||
    surface.height !== height
  ) {
    if (surface.width !== width || surface.height !== height) {
      surface.width = width;
      surface.height = height;
    }
    const layer = surface.getContext('2d', { alpha: false });
    layer.setTransform(width / 900, 0, 0, height / 700, 0, 0);
    ground(layer, m, ms);
    cachedPaint = m.paint;
    cachedTick = m.t;
  }
  c.lineCap = c.lineJoin = 'round';
  c.drawImage(surface, 0, 0, 900, 700);
  if (route?.length) {
    for (const i of route) circle(c, px(i), py(i), 7, paper, ink, 3);
    const i = route.at(-1);
    circle(c, px(i), py(i), 28, '#ffffff33', ink, 4);
  }

  const fraction = reduced.matches ? 1 : 1 - (1 - Math.min(1, Math.max(0, stamp / 132))) ** 2;
  for (const s of [0, 1]) {
    const i = m.pos[s],
      last = m.before[s],
      dx = px(i) - px(last),
      dy = py(i) - py(last);
    const cx = px(last) + dx * fraction,
      cy = py(last) + dy * fraction;
    const resting = last === i;
    if (!m.grid[s].live[i]) {
      // Chevron points toward the closest reachable powered wire after a cut.
      const path = paths(m, s)
        .filter((p, end) => p?.length && m.grid[s].live[end])
        .sort((a, b) => a.length - b.length)[0];
      if (path) {
        const to = path[0];
        c.save();
        c.translate(px(i), py(i));
        c.rotate(Math.atan2(py(to) - py(i), px(to) - px(i)));
        for (const [w, color] of [
          [13, ink],
          [7, colors[s]],
        ]) {
          line(c, 43, -12, 56, 0, color, w);
          line(c, 43, 12, 56, 0, color, w);
        }
        c.restore();
      }
    }
    const hop = resting || reduced.matches ? 0 : -Math.sin(fraction * Math.PI) * 8;
    plug(c, s, cx, cy, (dx / 100) * (1 - fraction), hop);
    if (b.lamps.includes(i) && fraction > 0.74) {
      circle(c, px(i) + 32, py(i) - 31, 16, m.grid[s].live[i] ? gold : paper, ink, 3);
      label(c, m.grid[s].live[i] ? String(impact(b, i)) : '×', px(i) + 31, py(i) - 30, 24, ink);
    }
  }
}
function flashes(c, list, now) {
  if (reduced.matches) return;
  for (const e of list) {
    const a = (now - e.at) / 455;
    if (a >= 1 || a < 0) continue;
    c.save();
    c.globalAlpha = Math.min(1, (1 - a) * 1.65);
    const x = px(e.cell),
      y = py(e.cell),
      cut = e.type === 'off',
      bump = e.type === 'bump';
    if (!bump) {
      for (let k = 0; k < 9; k++) {
        const r = 30 + a * 42,
          q = (k * Math.PI * 2) / 9;
        line(
          c,
          x + Math.cos(q) * r,
          y + Math.sin(q) * r,
          x + Math.cos(q) * (r + 8),
          y + Math.sin(q) * (r + 8),
          cut ? ink : gold,
          5,
        );
      }
    }
    if (cut || bump) {
      const y2 = Math.max(21, y - 40 - 18 * a);
      box(c, x - 42, y2 - 18, 84, 36, 8, ink);
      label(c, bump ? 'BUMP' : 'CUT', x, y2 + 1, 24, bump ? paper : gold);
    }
    c.restore();
  }
}
function diagram(canvas) {
  const m = new Match();
  for (const i of [21, 28, 29, 30, 31, 32, 33, 34]) m.paint[i] = i > 31 ? 2 : 1;
  m.grid = [power(m.board, m.paint, 0), power(m.board, m.paint, 1)];
  const c = canvas.getContext('2d');
  c.setTransform(0.7, 0, 0, 0.7, 0, -143);
  field(c, m, 0, 0, null, true);
  plug(c, 0, 350, 250, 0, 0);
  plug(c, 1, 550, 350, 0, 0);
}
