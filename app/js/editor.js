// EDITOR DE PISTAS: se mueve el trazado en un plano, se ponen saltos, barro y agua, y se corre como cualquier otra pista.
const TIPOS_E = { // largo en unidades de pista
  mesa: { n: 'Mesa', l: 25, c: '#c77d2e', alto: 2 }, doble: { n: 'Salto doble', l: 27, c: '#d9541e', alto: 1.8 }, rampa: { n: 'Rampa', l: 10, c: '#e8a13a', alto: 1.7 }, lomadas: { n: 'Lomadas', l: 28, c: '#b79a62', alto: .45 },
  barro: { n: 'Barro', l: 18, c: '#6b4423' }, agua: { n: 'Agua', l: 15, c: '#3f8fb5' }, pozos: { n: 'Pozos', l: 22, c: '#6f6a60' }
};
const MARGEN_E = 13, misPistas = Guardado.leer('mispistas', { l: [] }).l;
const curvaE = pts => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal'); c.arcLengthDivisions = 1200; const N = Math.round(c.getLength()); return c.getSpacedPoints(N).slice(0, N).map(v => ({ x: v.x, z: v.z })); };
const cercaE = (P, x, z) => { let m = 0, d = 1e9; P.forEach((p, i) => { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; m = i; } }); return { i: m, d: Math.sqrt(d) }; };
// Dice qué tramos no sirven y por qué. Los objetos se corren solos si quedan sobre la largada o encimados
function revisarE(m) {
  const P = curvaE(m.puntos), N = P.length, mal = new Uint8Array(N), en = i => P[((i % N) + N) % N], av = new Set();
  P.forEach((p, i) => { if (Math.abs(p.x) > 86.5 || Math.abs(p.z) > 57) { mal[i] = 1; av.add('La pista se sale del terreno.'); } const a = en(i - 3), b = en(i + 3), g = Math.abs(envolver(Math.atan2(b.x - p.x, b.z - p.z) - Math.atan2(p.x - a.x, p.z - a.z))); if (g > .95) { mal[i] = 1; av.add('Hay una curva demasiado cerrada.'); } });
  for (let i = 0; i < N; i++) for (let j = i + 24; j < N; j++) { if (N - j + i < 24) break; if ((P[i].x - P[j].x) ** 2 + (P[i].z - P[j].z) ** 2 < MARGEN_E ** 2) { mal[i] = mal[j] = 1; av.add('Dos tramos están muy juntos o se cruzan.'); } }
  if (N < 260) av.add('Es muy corta: estirala un poco.'); if (N > 1150) av.add('Es muy larga: achicala un poco.');
  const usado = [[-30, 24]], puestos = [], choca = (a, l) => usado.some(([x, y]) => [-N, 0, N].some(k => a + k < y && a + l + k > x));
  m.elem.forEach((e, k) => { const T = TIPOS_E[e.tipo], q = cercaE(P, e.x, e.z), s0 = Math.round(q.i - T.l / 2); let s = null; for (let d = 0; d < 60 && s === null; d += 2) for (const g of [d, -d]) if (!choca(s0 + g, T.l + 3)) { s = ((s0 + g) % N + N) % N; break; } if (s !== null && s + T.l > N - 2) s = null; if (s === null) av.add(`No entra: ${T.n.toLowerCase()}. Movelo a un tramo libre.`); else { usado.push([s, s + T.l + 3]); puestos.push({ k, tipo: e.tipo, s, l: T.l }); } });
  return { P, N, mal, avisos: [...av], puestos, ok: !av.size };
}
function defDe(m) {
  const base = PISTAS.find(p => p.id === m.lugar) || PISTAS[0], r = revisarE(m), N = r.N, de = f => r.puestos.filter(f);
  return { ...base, id: `m${m.n}r${m.rev || 0}`, mia: m.n, lugar: base.lugar || 'patio', nombre: m.nombre, corto: m.nombre, detalle: `Hecha por vos en ${base.nombre.toLowerCase()}`, puntos: m.puntos.map(p => [...p]), atajo: null, puente: null, subeBaja: null,
    saltos: de(e => TIPOS_E[e.tipo].alto).map(e => ({ s: e.s / N, tipo: e.tipo, alto: TIPOS_E[e.tipo].alto })), zonas: de(e => e.tipo === 'barro' || e.tipo === 'agua').sort((a, b) => a.s - b.s).map(e => ({ s: e.s / N, largo: e.l, tipo: e.tipo, hondo: e.tipo === 'agua' ? .4 : .35 })), pozos: de(e => e.tipo === 'pozos').map(e => [e.s / N, (e.s + e.l) / N, 6]) };
}
function cargarMias() { for (let i = PISTAS.length - 1; i >= 0; i--) if (PISTAS[i].mia) PISTAS.splice(i, 1); misPistas.forEach(m => { try { if (revisarE(m).ok) PISTAS.push(defDe(m)); } catch { } }); }
cargarMias();
const OVALO = [[-52, 36], [0, 44], [52, 36], [70, 4], [52, -32], [0, -42], [-52, -32], [-70, 4]];
const plantillaE = id => { const p = PISTAS.find(q => q.id === id); if (!p) return { puntos: OVALO.map(q => [...q]), elem: [] }; const P = curvaE(p.puntos), N = P.length, en = s => P[Math.min(N - 1, Math.round(s))], pon = (tipo, s) => { const q = en(s); return { tipo, x: q.x, z: q.z }; }; return { puntos: p.puntos.map(q => [...q]), elem: [...p.saltos.map(s => pon(s.tipo, s.s * N + TIPOS_E[s.tipo].l / 2)), ...p.zonas.map(z => pon(z.tipo, z.s * N + z.largo / 2)), ...p.pozos.map(z => pon('pozos', (z[0] + z[1]) / 2 * N))] }; };
const Editor = {
  m: null, r: null, sel: null, pone: null, tira: null, atras: [],
  abrir(m) { this.m = JSON.parse(JSON.stringify(m || { n: Math.max(0, ...misPistas.map(q => q.n)) + 1, nombre: `Mi pista ${misPistas.length + 1}`, lugar: 'patio', ...plantillaE(null) })); this.nueva = !m; this.sel = null; this.pone = null; this.atras = []; $('edNombre').value = this.m.nombre; this.pintarLados(); this.cambio(); },
  guardarPaso() { this.atras.push(JSON.stringify(this.m)); if (this.atras.length > 60) this.atras.shift(); },
  deshacer() { const q = this.atras.pop(); if (q) { this.m = JSON.parse(q); this.sel = null; this.pintarLados(); this.cambio(); } },
  cambio() { this.r = revisarE(this.m); $('edAviso').textContent = this.r.ok ? `Lista para correr: ${Math.round(this.r.N / 6)} metros a escala.` : this.r.avisos.join(' '); $('edAviso').className = this.r.ok ? 'bien' : 'mal'; $('edCorrer').disabled = !this.r.ok; $('edBorrarP').disabled = !this.sel || this.sel.t === 'p' && this.m.puntos.length <= 5; $('edDeshacer').disabled = !this.atras.length; this.dibujar(); },
  pintarLados() { $('edLugar').innerHTML = PISTAS.filter(p => !p.abierto && !p.cancha && !p.mia).map(p => `<button type="button" data-v="${p.id}" aria-pressed="${p.id === this.m.lugar}">${p.corto}</button>`).join(''); $('edElem').innerHTML = Object.entries(TIPOS_E).map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${k === this.pone}"><i style="background:${t.c}"></i>${t.n}</button>`).join(''); $('edEliminar').hidden = this.nueva; },
  escala() { const c = $('edPlano'), r = c.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(r.width * k)) { c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); } return Math.min(c.width / 204, c.height / 144); },
  aMundo(e) { const c = $('edPlano'), r = c.getBoundingClientRect(), k = c.width / r.width, s = this.escala(); return [((e.clientX - r.left) * k - c.width / 2) / s, ((e.clientY - r.top) * k - c.height / 2) / s]; },
  dibujar() {
    const c = $('edPlano'), s = this.escala(), g = c.getContext('2d'), { P, mal, puestos, N } = this.r, L = PISTAS.find(p => p.id === this.m.lugar) || PISTAS[0]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(s, 0, 0, s, c.width / 2, c.height / 2); g.lineJoin = g.lineCap = 'round';
    g.fillStyle = L.pasto[0]; g.fillRect(-100, -70, 200, 140); g.strokeStyle = '#ffffff22'; g.lineWidth = .15; for (let x = -100; x <= 100; x += 10) { g.beginPath(); g.moveTo(x, -70); g.lineTo(x, 70); g.stroke(); } for (let z = -70; z <= 70; z += 10) { g.beginPath(); g.moveTo(-100, z); g.lineTo(100, z); g.stroke(); }
    for (const [w, col] of [[12, '#1c1d20'], [10.5, L.tierra]]) { g.beginPath(); P.forEach(p => g.lineTo(p.x, p.z)); g.closePath(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
    g.lineCap = 'butt'; for (const e of puestos) { g.beginPath(); for (let i = 0; i <= e.l; i++) { const p = P[(e.s + i) % N]; g.lineTo(p.x, p.z); } g.lineWidth = 10; g.strokeStyle = TIPOS_E[e.tipo].c; g.stroke(); }
    g.lineWidth = 11; g.strokeStyle = '#ff2b1fb0'; for (let i = 0; i < N; i++) if (mal[i]) { const a = P[i], b = P[(i + 1) % N]; g.beginPath(); g.moveTo(a.x, a.z); g.lineTo(b.x, b.z); g.stroke(); }
    { const a = P[0], b = P[1], an = Math.atan2(b.z - a.z, b.x - a.x); g.save(); g.translate(a.x, a.z); g.rotate(an); for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#15171c'; g.fillRect(i * 1.3 - 1.3, j * 1.3 - 5.2, 1.3, 1.3); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(4, -2.4); g.lineTo(9, 0); g.lineTo(4, 2.4); g.fill(); g.restore(); }
    this.m.puntos.forEach((p, i) => { const q = this.sel?.t === 'p' && this.sel.i === i; g.beginPath(); g.arc(p[0], p[1], q ? 2.6 : 1.9, 0, 7); g.fillStyle = q ? '#ffd21f' : '#fff'; g.fill(); g.lineWidth = .7; g.strokeStyle = '#15171c'; g.stroke(); });
    g.font = '700 4px Barlow,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 1; g.strokeStyle = '#15171cd0'; g.fillStyle = '#fff'; for (const e of puestos) { const q = P[Math.round(e.s + e.l / 2) % N], z = q.z + (q.z > 60 ? -8.5 : 8.5); g.strokeText(TIPOS_E[e.tipo].n, q.x, z); g.fillText(TIPOS_E[e.tipo].n, q.x, z); }
    this.m.elem.forEach((e, i) => { const u = puestos.find(q => q.k === i), p = u ? P[Math.round(u.s + u.l / 2) % N] : e, q = this.sel?.t === 'e' && this.sel.i === i; if (!u || q) { g.beginPath(); g.arc(p.x, p.z, 6.4, 0, 7); g.lineWidth = .9; g.strokeStyle = q ? '#ffd21f' : '#ff2b1f'; g.stroke(); } });
  },
  bajar(e) {
    const [x, z] = this.aMundo(e), { P, N, puestos } = this.r, m = this.m;
    if (this.pone) { const q = cercaE(P, x, z); if (q.d < 12 && m.elem.length < 14) { this.guardarPaso(); m.elem.push({ tipo: this.pone, x: P[q.i].x, z: P[q.i].z }); this.sel = { t: 'e', i: m.elem.length - 1 }; } this.pone = null; this.pintarLados(); return this.cambio(); }
    let i = m.puntos.findIndex(p => Math.hypot(p[0] - x, p[1] - z) < 3.4); if (i >= 0) { this.sel = { t: 'p', i }; this.guardarPaso(); this.tira = { x, z }; return this.cambio(); }
    const u = puestos.find(q => { const p = P[Math.round(q.s + q.l / 2) % N]; return Math.hypot(p.x - x, p.z - z) < 6; }); i = u ? u.k : m.elem.findIndex(q => Math.hypot(q.x - x, q.z - z) < 6); if (i >= 0) { this.sel = { t: 'e', i }; this.guardarPaso(); this.tira = { x, z }; return this.cambio(); }
    const q = cercaE(P, x, z); if (q.d < 5.5 && m.puntos.length < 40) { // sobre la pista: agrega un punto y ya queda agarrado
      const ks = m.puntos.map(p => cercaE(P, p[0], p[1]).i); let k = ks.findIndex((a, j) => { const b = ks[(j + 1) % ks.length], h = b > a ? b : b + N, v = q.i >= a ? q.i : q.i + N; return v > a && v < h; }); if (k < 0) k = m.puntos.length - 1; this.guardarPaso(); m.puntos.splice(k + 1, 0, [P[q.i].x, P[q.i].z]); this.sel = { t: 'p', i: k + 1 }; this.tira = { x, z }; return this.cambio(); }
    this.sel = null; this.cambio();
  },
  mover(e) { if (!this.tira || !this.sel) return; const [x, z] = this.aMundo(e), X = clamp(x, -88, 88), Z = clamp(z, -58, 58), s = this.sel; if (s.t === 'p') this.m.puntos[s.i] = [X, Z]; else { const q = cercaE(this.r.P, X, Z), p = this.r.P[q.i]; Object.assign(this.m.elem[s.i], { x: p.x, z: p.z }); } this.cambio(); },
  soltar() { if (this.tira && this.sel?.t === 'p') this.m.puntos = this.m.puntos.map(p => p.map(v => Math.round(v * 10) / 10)); this.tira = null; },
  borrarSel() { const s = this.sel; if (!s || s.t === 'p' && this.m.puntos.length <= 5) return; this.guardarPaso(); (s.t === 'p' ? this.m.puntos : this.m.elem).splice(s.i, 1); this.sel = null; this.cambio(); },
  invertir() { this.guardarPaso(); const p = this.m.puntos; this.m.puntos = [p[0], ...p.slice(1).reverse()]; this.sel = null; this.cambio(); },
  largada() { if (this.sel?.t !== 'p') return; this.guardarPaso(); const p = this.m.puntos, i = this.sel.i; this.m.puntos = [...p.slice(i), ...p.slice(0, i)]; this.sel = { t: 'p', i: 0 }; this.cambio(); },
  guardar() { const m = this.m; m.nombre = ($('edNombre').value.trim() || 'Mi pista').slice(0, 18); m.rev = (m.rev || 0) + 1; const i = misPistas.findIndex(q => q.n === m.n); if (i < 0) misPistas.push(m); else misPistas[i] = m; Guardado.escribir('mispistas', { l: misPistas }); cargarMias(); this.nueva = false; return PISTAS.findIndex(p => p.mia === m.n); },
  eliminar() { const i = misPistas.findIndex(q => q.n === this.m.n); if (i >= 0) misPistas.splice(i, 1); Guardado.escribir('mispistas', { l: misPistas }); cargarMias(); }
};
