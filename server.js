// 방사선 배틀 서버: 게임 화면을 보내 주고, 같은 방 사람들의 상태를 서로 전달합니다.
// 피해 판정은 방장의 브라우저가 하고, 서버는 전달만 합니다.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000, PUB = path.join(__dirname, 'public');
const MAX_IN_ROOM = 12, MAX_ROOMS = 200, MAX_BYTES = 8192, MAX_PER_SEC = 80;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/manifest+json', '.png': 'image/png' };
// 여기 적힌 파일만 내보냅니다
const FILES = Object.fromEntries(['index.html', 'online.js', 'sw.js', 'manifest.json', 'icon-192.png', 'icon-512.png'].map(f => ['/' + f, path.join(__dirname, f)]));
FILES['/'] = FILES['/index.html'];

const server = http.createServer((req, res) => {
  const f = FILES[req.url.split('?')[0]];
  if (!f) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(f).pipe(res);
});

const rooms = new Map(); // 방 이름 → Map(플레이어 id → { ws, pr })
const wss = new WebSocketServer({ server, maxPayload: MAX_BYTES });
const say = (ws, m) => { if (ws.readyState === 1 && ws.bufferedAmount < 262144) ws.send(m); };

wss.on('connection', ws => {
  let room = null, id = '', count = 0, since = Date.now();
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  const out = () => {
    if (!room) return;
    const r = rooms.get(room);
    if (r && r.get(id)?.ws === ws) {
      r.delete(id);
      const m = JSON.stringify({ t: 'bye', id });
      for (const o of r.values()) say(o.ws, m);
      if (!r.size) rooms.delete(room);
    }
    room = null;
  };
  ws.on('close', out);
  ws.on('message', raw => {
    if (Date.now() - since > 1000) { since = Date.now(); count = 0; }
    if (++count > MAX_PER_SEC) return;
    let d; try { d = JSON.parse(raw); } catch { return; }
    if (!d || typeof d !== 'object') return;
    if (d.t === 'join' && !room) {
      if (typeof d.room !== 'string' || !/^[a-z0-9-]{1,48}$/.test(d.room) || typeof d.key !== 'string' || d.key.length < 16) return ws.close();
      let r = rooms.get(d.room);
      id = crypto.createHash('sha256').update(d.key).digest('hex').slice(0, 16);
      if (!r) { if (rooms.size >= MAX_ROOMS) return say(ws, '{"t":"full"}'); rooms.set(d.room, r = new Map()); }
      const old = r.get(id);
      if (!old && r.size >= MAX_IN_ROOM) return say(ws, '{"t":"full"}');
      room = d.room;
      r.set(id, { ws, pr: old ? old.pr : {} });
      if (old && old.ws !== ws) old.ws.terminate();
      say(ws, JSON.stringify({ t: 'in', id, all: [...r].filter(([k]) => k !== id).map(([k, v]) => [k, v.pr]) }));
    } else if (d.t === 'p' && room && d.pr && typeof d.pr === 'object' && !Array.isArray(d.pr)) {
      const r = rooms.get(room), me = r && r.get(id);
      if (!me || me.ws !== ws) return;
      me.pr = d.pr;
      const m = JSON.stringify({ t: 'p', id, pr: d.pr });
      for (const [k, o] of r) if (k !== id) say(o.ws, m);
    }
  });
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 10000);

server.listen(PORT, () => {
  console.log(`\n방사선 배틀 서버가 켜졌습니다.\n  이 컴퓨터:        http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) for (const n of list) if (n.family === 'IPv4' && !n.internal) console.log(`  같은 와이파이:    http://${n.address}:${PORT}`);
});
