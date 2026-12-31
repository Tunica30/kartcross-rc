// ACTUALIZADOR: mira si hay una versión nueva, baja solo los archivos que cambiaron, los verifica y los pone al volver a abrir.
const { app, net } = require('electron'), path = require('path'), fs = require('fs'), crypto = require('crypto');
const SITIO = 'https://raw.githubusercontent.com/Tunica30/kartcross-rc/';
const RES = process.resourcesPath, NUEVA = path.join(RES, 'nueva'), LISTO = path.join(NUEVA, 'listo.json'), VALE = /^(app\/[A-Za-z0-9_\-./]+|volante\.exe)$/;
const sirve = f => VALE.test(f) && !f.split('/').some(p => p === '' || p === '.' || p === '..'), huella = b => crypto.createHash('sha256').update(b).digest('hex');
const mayor = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
async function traer(url, ms = 60000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await net.fetch(url, { signal: c.signal, cache: 'no-store', credentials: 'omit' }); if (!r.ok) throw new Error('http ' + r.status); return Buffer.from(await r.arrayBuffer()); } finally { clearTimeout(t); } }

// Al abrir: si quedó una actualización completa, la copia. Si se corta a la mitad, la próxima vez empieza de nuevo
function aplicar() {
  if (!fs.existsSync(LISTO)) return false;
  try {
    const l = JSON.parse(fs.readFileSync(LISTO, 'utf8')), ult = f => /^app\/(main|actualizar|package)/.test(f) ? 1 : 0; if (!Array.isArray(l) || !l.every(q => sirve(q[0]))) throw new Error('lista');
    if (!l.every(([f, h]) => huella(fs.readFileSync(path.join(NUEVA, f))) === h)) throw new Error('huella');
    for (const [f] of [...l].sort((a, b) => ult(a[0]) - ult(b[0]))) { const d = path.join(RES, f); fs.mkdirSync(path.dirname(d), { recursive: true }); for (let i = 0; ; i++) try { fs.copyFileSync(path.join(NUEVA, f), d + '.tmp'); fs.renameSync(d + '.tmp', d); break; } catch (e) { if (i > 11) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); } }
    fs.rmSync(NUEVA, { recursive: true, force: true }); return true;
  } catch (e) { if (/lista|huella|JSON|ENOENT/.test(e.message)) fs.rmSync(NUEVA, { recursive: true, force: true }); return false; }
}
let man = null, bajando = false;
async function buscar() {
  const m = JSON.parse((await traer(SITIO + 'main/manifest.json?t=' + Date.now(), 12000)).toString('utf8')); man = null;
  if (!/^\d+\.\d+(\.\d+)?$/.test(m.version) || !/^[0-9a-f]{40}$/.test(m.ref) || !mayor(m.version, app.getVersion())) return { hay: false };
  if (m.electron && m.electron !== process.versions.electron) return { hay: true, version: m.version, mano: true, notas: String(m.notas || '').slice(0, 400) };
  man = m; return { hay: true, version: m.version, notas: String(m.notas || '').slice(0, 400) };
}
async function bajar(avisar) {
  if (!man || bajando) return { ok: false, error: 'Buscá la actualización otra vez.' }; bajando = true;
  try {
    const fa = []; for (const [f, [t, h]] of Object.entries(man.archivos)) { if (!sirve(f) || !/^[0-9a-f]{64}$/.test(h)) throw new Error('lista'); const d = path.join(RES, f); let igual = false; try { igual = fs.statSync(d).size === t && huella(await fs.promises.readFile(d)) === h; } catch {} if (!igual) fa.push([f, t, h]); }
    const total = fa.reduce((s, q) => s + q[1], 0) || 1; let va = 0; fs.mkdirSync(NUEVA, { recursive: true }); fs.rmSync(LISTO, { force: true }); const cola = [...fa];
    const obrero = async () => { for (let q; (q = cola.shift());) { const [f, t, h] = q, d = path.join(NUEVA, f); let b = null; try { b = fs.readFileSync(d); if (huella(b) !== h) b = null; } catch {} for (let i = 0; !b; i++) try { b = await traer(SITIO + man.ref + '/' + f.split('/').map(encodeURIComponent).join('/')); if (huella(b) !== h) { b = null; throw new Error('huella'); } } catch (e) { if (i > 3) throw e; await new Promise(r => setTimeout(r, 700 * (i + 1))); } fs.mkdirSync(path.dirname(d), { recursive: true }); await fs.promises.writeFile(d, b); va += t; avisar(va / total, total); } };
    await Promise.all(Array.from({ length: 6 }, obrero)); fs.writeFileSync(LISTO, JSON.stringify(fa.map(([f, , h]) => [f, h]))); return { ok: true, archivos: fa.length, total };
  } catch (e) { return { ok: false, error: /EPERM|EACCES|EROFS/.test(e.message) ? 'Windows no me deja escribir en esta carpeta. Mové la carpeta del juego a Documentos y probá de nuevo.' : /ENOSPC/.test(e.message) ? 'No hay lugar en el disco.' : 'Se cortó la descarga. Probá de nuevo: sigue desde donde quedó.' }; } finally { bajando = false; }
}
module.exports = { aplicar, buscar, bajar };
