// SALA DIRECTA: el juego que invita escucha en un puerto de la PC. Solo existe mientras la sala está abierta.
const os = require('os'), dgram = require('dgram'); let sv = null, ub = null, cod = '', pto = 0; const C = new Map(); let n = 0;
const ips = () => Object.values(os.networkInterfaces()).flat().filter(q => q && q.family === 'IPv4' && !q.internal && !q.address.startsWith('169.254.')).map(q => q.address);
function cerrar() { for (const c of C.values()) c.terminate(); C.clear(); sv?.close(); sv = null; try { ub?.close(); } catch { } ub = null; cod = ''; }
// EN LA MISMA RED: el que entra pregunta por el código a todas las PC de la casa y la que abrió la sala contesta. Así no hace falta internet
const PB = 24681, CLAVE = 'kartcross-rc?', VALE = /^[A-Z0-9]{6}$/;
function codigo(c) {
  cod = VALE.test(c) ? c : ''; if (!cod || !sv || ub) return; const u = ub = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  u.on('error', () => { try { u.close(); } catch { } if (ub === u) ub = null; }); u.on('message', (m, r) => { if (cod && m.length < 40 && m.toString() === CLAVE + cod) u.send('kartcross-rc!' + cod + ':' + pto, r.port, r.address, () => { }); }); u.bind(PB);
}
// a qué direcciones preguntar: la de difusión de cada placa de red
const difusion = () => ['255.255.255.255', ...Object.values(os.networkInterfaces()).flat().filter(q => q && q.family === 'IPv4' && !q.internal).map(q => { const a = q.address.split('.'), m = q.netmask.split('.'); return a.map((v, i) => (v & m[i]) | (~m[i] & 255)).join('.'); }), '127.0.0.1'];
function buscar(c, ms = 1500) {
  if (!VALE.test(c)) return Promise.resolve(null);
  return new Promise(ok => {
    const u = dgram.createSocket('udp4'); let fin = false, T = []; const sale = v => { if (fin) return; fin = true; T.forEach(clearTimeout); try { u.close(); } catch { } ok(v); };
    u.on('error', () => sale(null)); u.on('message', (m, r) => { const q = /^kartcross-rc!([A-Z0-9]{6}):(\d{4,5})$/.exec(m.toString().slice(0, 40)); if (q && q[1] === c) sale(r.address + ':' + q[2]); });
    u.bind(0, () => { u.setBroadcast(true); const pide = () => { if (!fin) for (const d of new Set(difusion())) u.send(CLAVE + c, PB, d, () => { }); }; pide(); T = [setTimeout(pide, 300), setTimeout(pide, 800), setTimeout(() => sale(null), ms)]; });
  });
}
// avisa con (tipo, id, dato): entra, dato, sale
function abrir(puerto, avisar) {
  cerrar(); return new Promise(ok => {
    const WS = require('./ws/websocket-server.js'), s = sv = new WS({ port: puerto, maxPayload: 1 << 20, perMessageDeflate: false }); let listo = false;
    s.on('error', e => { if (!listo) { listo = true; if (sv === s) sv = null; ok({ error: e.code || 'error' }); } }); s.on('listening', () => { listo = true; pto = s.address().port; ok({ ips: ips(), puerto: s.address().port }); });
    s.on('connection', c => { if (C.size >= 12) return c.terminate(); const id = ++n; C.set(id, c); avisar('entra', id); c.on('message', (d, bin) => avisar('dato', id, bin ? new Uint8Array(d) : d.toString('utf8'))); c.on('error', () => {}); c.on('close', () => { if (C.delete(id)) avisar('sale', id); }); });
  });
}
const enviar = (id, d) => { const c = C.get(id); if (!c || c.readyState !== 1) return; if (c.bufferedAmount > 8e6) return c.terminate(); c.send(d); };
module.exports = { codigo, buscar, abrir, cerrar, enviar, echar: id => C.get(id)?.close() };
