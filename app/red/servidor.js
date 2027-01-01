// SALA DIRECTA: el juego que invita escucha en un puerto de la PC. Solo existe mientras la sala está abierta.
const os = require('os'); let sv = null; const C = new Map(); let n = 0;
const ips = () => Object.values(os.networkInterfaces()).flat().filter(q => q && q.family === 'IPv4' && !q.internal && !q.address.startsWith('169.254.')).map(q => q.address);
function cerrar() { for (const c of C.values()) c.terminate(); C.clear(); sv?.close(); sv = null; }
// avisa con (tipo, id, dato): entra, dato, sale
function abrir(puerto, avisar) {
  cerrar(); return new Promise(ok => {
    const WS = require('./ws/websocket-server.js'), s = sv = new WS({ port: puerto, maxPayload: 1 << 20, perMessageDeflate: false }); let listo = false;
    s.on('error', e => { if (!listo) { listo = true; if (sv === s) sv = null; ok({ error: e.code || 'error' }); } }); s.on('listening', () => { listo = true; ok({ ips: ips(), puerto: s.address().port }); });
    s.on('connection', c => { if (C.size >= 12) return c.terminate(); const id = ++n; C.set(id, c); avisar('entra', id); c.on('message', (d, bin) => avisar('dato', id, bin ? new Uint8Array(d) : d.toString('utf8'))); c.on('error', () => {}); c.on('close', () => { if (C.delete(id)) avisar('sale', id); }); });
  });
}
const enviar = (id, d) => { const c = C.get(id); if (!c || c.readyState !== 1) return; if (c.bufferedAmount > 8e6) return c.terminate(); c.send(d); };
module.exports = { abrir, cerrar, enviar, echar: id => C.get(id)?.close() };
