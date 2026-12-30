// One local station, any number of read-only displays in the same browser profile.
const prefix = 'plugrumble.1.',
  feed = prefix + 'live';
const stamp = () => new Date().toDateString();
const empty = () => ({ day: stamp(), matches: 0, rows: [] });
const books = Object.fromEntries(modes.map((k) => [k, empty()]));
let durable = true,
  tableMode = 'club',
  lastPayload = '',
  lastDay = stamp();
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (e) {
    if (!(e instanceof SyntaxError)) durable = false;
    return null;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    durable = false;
  }
}
function valid(n) {
  return Number.isInteger(n) && n >= 0 && n <= 360;
}
function boardOf(mode) {
  const copy = durable ? read(prefix + mode) : books[mode];
  if (
    !copy ||
    copy.day !== stamp() ||
    !Number.isSafeInteger(copy.matches) ||
    copy.matches < 0 ||
    !Array.isArray(copy.rows)
  )
    return empty();
  const rows = copy.rows.filter(
    (r) =>
      r &&
      Number.isSafeInteger(r.id) &&
      r.id > 0 &&
      r.id <= copy.matches &&
      valid(r.blue) &&
      valid(r.red) &&
      r.blue + r.red <= 360 &&
      valid(r.pts) &&
      r.pts === (mode === 'pair' ? Math.max(r.blue, r.red) : r.blue),
  );
  return { ...copy, rows: rows.slice(0, 8) };
}
function record(mode, match) {
  const b = boardOf(mode),
    [blue, red] = match.score;
  const row = { blue, red, id: ++b.matches, pts: mode === 'pair' ? Math.max(blue, red) : blue };
  if (row.pts > 0) b.rows.push(row);
  b.rows.sort((a, z) => z.pts - a.pts || a.id - z.id);
  b.rows = b.rows.slice(0, 8);
  books[mode] = b;
  if (durable) write(prefix + mode, b);
  return { rank: b.rows.indexOf(row) + 1, id: row.id };
}
function table(mode) {
  const b = boardOf(mode);
  if (!b.rows.length) return '<p>No scores yet. Play the first match.</p>';
  return (
    '<table><thead><tr><th>Rank</th><th>Match</th><th>' +
    (mode === 'pair' ? 'Winner' : 'Result') +
    '</th><th>Points</th></tr></thead><tbody>' +
    b.rows
      .map(
        (r, i) =>
          '<tr><td>' +
          (i + 1) +
          '</td><td>#' +
          String(r.id).padStart(3, '0') +
          '</td><td>' +
          (r.blue === r.red
            ? 'Tie'
            : mode === 'pair'
              ? r.blue > r.red
                ? 'Blue'
                : 'Red'
              : r.blue > r.red
                ? 'Win'
                : 'Loss') +
          '</td><td>' +
          r.pts +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table>'
  );
}
function showRanks() {
  writeText('category', modeText(tableMode) + '   ›');
  $('rankList').innerHTML = table(tableMode);
  writeText(
    'storeNote',
    !durable
      ? 'Storage off. Scores last until you close this tab.'
      : location.protocol === 'file:'
        ? 'For two displays, use the included booth server.'
        : 'Top eight today on this device. Resets at midnight.',
  );
}
function send(mode, status, seconds = 0) {
  if (!durable) return;
  const pair = match?.score || [0, 0];
  const data = { mode, status, seconds, blue: pair[0], red: pair[1] };
  const json = JSON.stringify(data);
  if (lastPayload === json) return;
  lastPayload = json;
  write(feed, { ...data, time: Date.now() });
}
function wallUpdate() {
  const live = read(feed),
    mode = modes.includes(live?.mode) ? live.mode : 'club';
  const current =
    live &&
    valid(live.blue) &&
    valid(live.red) &&
    valid(live.seconds) &&
    Number.isFinite(live.time) &&
    Date.now() - live.time < 3800;
  const state = current && ['playing', 'finished'].includes(live.status);
  writeText(
    'live',
    state
      ? (live.status === 'playing' ? live.seconds + 's left' : 'Full time') +
          '   /   ' +
          live.blue +
          ' – ' +
          live.red
      : 'Next match up',
  );
  writeText('wallMode', modeText(mode) + '   /   Today’s best');
  const html = table(mode);
  if ($('wallRank').innerHTML !== html) $('wallRank').innerHTML = html;
}
window.addEventListener('storage', () => {
  if (isWall) wallUpdate();
  else if ($('ranking').open) showRanks();
});
setInterval(() => {
  if (isWall) wallUpdate();
  if (stamp() !== lastDay) {
    lastDay = stamp();
    if ($('ranking').open) showRanks();
  }
}, 1000);
