// 게임과 서버를 잇는 통신 부분. 연결이 잠깐 끊기면 같은 자리로 다시 들어갑니다.
{
const join = name => new Promise((ok, no) => {
  const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  let ws, id = '', pr = {}, others = new Map(), subs = new Set(), dirty = false, dead = false, first = true, snap = [];
  const refresh = () => { snap = [{ peer: id, isMe: true, sameTab: true, kind: 'viewer', presence: pr }, ...[...others].map(([k, v]) => ({ peer: k, isMe: false, sameTab: false, kind: 'viewer', presence: v }))]; };
  const fire = () => { refresh(); for (const f of subs) f({ peers: snap }); };
  const send = () => { if (dirty && ws.readyState === 1 && id && ws.bufferedAmount < 65536) { dirty = false; ws.send(JSON.stringify({ t: 'p', pr })); } };
  const timer = setInterval(send, 200); // 못 보낸 것이 있으면 다시 시도
  const end = e => { if (dead) return; dead = true; clearInterval(timer); clearTimeout(limit); ws.close(); if (first) no(e); };
  const limit = setTimeout(() => { if (first) end(Error('off')); }, 10000);
  const room = {
    name, peers: () => snap, connected: () => ws.readyState === 1,
    onPeers(f) { subs.add(f); queueMicrotask(() => subs.has(f) && f({ peers: snap })); return () => subs.delete(f); },
    async presence(patch) { pr = { ...pr }; for (const k in patch) { if (patch[k] === null) delete pr[k]; else pr[k] = patch[k]; } dirty = true; refresh(); send(); },
    async leave() { end(); }
  };
  const open = () => {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', room: name, key }));
    ws.onmessage = e => {
      const d = JSON.parse(e.data);
      if (d.t === 'in') { id = d.id; others = new Map(d.all); dirty = !first; fire(); send(); if (first) { first = false; clearTimeout(limit); ok(room); } }
      else if (d.t === 'p') { others.set(d.id, d.pr); fire(); }
      else if (d.t === 'bye') { others.delete(d.id); fire(); }
      else if (d.t === 'full') end(Error('full'));
    };
    ws.onclose = () => { if (dead) return; if (!first) { others = new Map(); fire(); } setTimeout(() => { if (!dead) open(); }, 700); };
  };
  open();
});
window.claude = { use: async n => n === 'room' ? { join } : null };
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
// 크롬, 엣지, 안드로이드: 로비에 설치 버튼 표시
addEventListener('beforeinstallprompt', e => { e.preventDefault(); const b = document.getElementById('inst'); if (!b) return; b.hidden = false; b.onclick = () => { e.prompt(); b.hidden = true; }; });
}
