// RALLY, BARRO EXTREMO Y REMOLQUE: etapas contra el reloj con la hoja de ruta en carteles, sin voz, y la soga para sacar a un encajado.
const et = (id, n, r, h, clima, k) => ({ id, n, r, h, clima, k }); // k: cuánto tarda el mejor rival contra el reloj de referencia, si no alcanza el del rally
const RALLIES = [
  { id: 'y1', t: 'rally', n: 'Rally de los Lagos', x: -470, z: 352, f: 20, quien: 'Rulo', dice: 'Tres etapas contra el reloj. Arriba tenés la hoja de ruta: seis es una curva rápida, uno es cerradísima.', k: 1.34, $: 1500, g: 34, et: [
    et('l1', 'El monte chico', [[-650, 486], [-520, 340], ...ESPECIAL.chico], 10, 0), et('l2', 'El vivero', [[-116, -232], [-190, -272], ...ESPECIAL.vivero, [128, -268]], 17.8, 1), et('l3', 'Pinar de noche', [[-300, -584], [-350, -600], ...ESPECIAL.pinos, [-450, -240], [-370, -206]], 22, 0)] },
  { id: 'y2', t: 'rally', n: 'Rally de la Cordillera', x: 178, z: -540, f: 170, quien: 'Mecha', dice: 'Paredones, lluvia y una trepada en espiral hasta la nieve. Guardá el auto para la última.', k: 1.2, $: 3000, g: 44, et: [
    et('s1', 'Laguna verde y la cantera', [[160, -530], ...ESPECIAL.laguna, [430, -556], [592, -520], [622, -440]], 8.2, 0), et('s2', 'Cañadón bajo la lluvia', [[-520, 340], [-610, 196], [-548, 40], [-622, -110], [-540, -238], [-370, -206], [-292, -170]], 14, 2), et('s3', 'Subida al nevado', [[652, -30], [628, 10], [607, 53], [466, 170], [324, 34], [466, -70], [560, 34], [466, 100], [420, 34], [474, 24]], 18.6, 0, 1.5)] },
  { id: 'y3', t: 'rally', n: 'Barro extremo', x: 346, z: 700, f: 230, quien: 'Pancho', dice: 'Pozos donde se hunde medio auto y lomas que se trepan con envión. Cubiertas de barro y ruedas desinfladas, o no salís.', k: 1.16, $: 3800, g: 50, et: [
    et('b1', 'La huella', [[330, 629], ...HUELLA], 9.5, 1, 1.28), et('b2', 'Médanos con tormenta', [[252, 284], [392, 356], [470, 500], [570, 500], [604, 410], [600, 250], [652, -30]], 16, 2), et('b3', 'La huella de noche', [...[...HUELLA].reverse(), [330, 629]], 21.5, 2, 1.3)] }
];
// remolques: hay uno encajado en el barro, se engancha con la soga y se lo lleva hasta el camino
const REMOLQUES = [
  { id: 'm1', t: 'remolque', n: 'Empantanado en el pantano', x: -250, z: 58, f: 0, quien: 'Tito', quienes: 'Rulo', dice: 'Hay uno clavado en el barro. Poné tu cola adelante de su trompa, frená, y la soga se engancha sola.', q: [-222, 74], ang: -2, c: 'kart', cal: 0, a: [-288, -34], s: 110, $: 300, g: 16 },
  { id: 'm2', t: 'remolque', n: 'La camioneta de Elsa', x: -106, z: 742, f: 70, quien: 'Elsa', quienes: 'Tati', dice: 'Se me quedó en la huella y tengo que repartir. Llevámela hasta la calle del aeropuerto.', q: [-135, 744], ang: -1.25, c: 'chata', cal: 0, a: [-238, 850], s: 130, $: 800, g: 24 },
  { id: 'm3', t: 'remolque', n: 'El camión hundido', x: 162, z: 738, f: 190, quien: 'Pancho', quienes: 'Pancho', dice: 'Es un camión y está hasta el eje. Vas a necesitar motor y buenas gomas.', q: [130, 742], ang: 1.0, c: 'camion', cal: 1, a: [350, 747], s: 150, $: 1900, g: 36 }
];
ACTIVIDADES.push(...RALLIES, ...REMOLQUES); Object.assign(ICONO, { rally: '#e0561b', remolque: '#13a08a' }); Object.assign(TIPO, { rally: 'Rally de tres etapas', remolque: 'Remolque' });
const suerte = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1000) / 1000; };

// Tiempo de referencia: lo que pide cada curva, más lo que se pierde en el barro. Devuelve los segundos acumulados metro a metro
function relojDe(V) {
  const T = new Float32Array(V.N); let t = 0, v = 0; for (let i = 0; i < V.N; i++) {
    const p = V.P[i], z = V.zonaEn(0, p), q = V.P[Math.min(V.N - 1, i + 5)], cu = Math.max(0, (q.h - p.h) / 5); let m = Math.min(27, V.V[i]); if (z?.tipo === 'barro' && z.r) { const d = 1 - Math.hypot(p.x - z.x, p.z - z.z) / z.r; m = Math.min(m, lerp(20, z.hondo > .45 ? 9 : 13, clamp(d * 2, 0, 1))); } m *= 1 - Math.min(.45, cu * .9);
    v = Math.min(m, Math.sqrt(v * v + 2 * 9 * V.ds)); t += V.ds / Math.max(2.5, v); T[i] = t;
  } return T;
}
// tiempos de los cinco rivales en una etapa. Siempre los mismos para la misma etapa y nivel, así se pueden perseguir
function tiemposRival(id, T, k) { const t = T[T.length - 1] * k; return PILOTOS.map((n, i) => { const orden = Math.floor(suerte(id + n) * 97) / 97; return { n, t: t * (1 + .11 * orden + .012 * i) }; }).sort((a, b) => a.t - b.t).map((q, i, L) => ({ n: q.n, t: i ? q.t : Math.min(q.t, t * 1.02) })); }

// ---------- La hoja de ruta: mira el camino y escribe lo que hay que cantar
function hojaDeRuta(V) {
  const N = V.N, k = new Float32Array(N), R = []; for (let i = 0; i < N; i++) { let s = 0, n = 0; for (let j = Math.max(0, i - 5); j <= Math.min(N - 1, i + 5); j++) { s += V.P[j].ks; n++; } k[i] = s / n; }
  for (let i = 3; i < N - 6;) {
    if (Math.abs(k[i]) < .0082) { i++; continue; } const sg = Math.sign(k[i]), a = i; let ang = 0, mx = 0, im = i, flojo = 0; while (i < N - 4 && flojo < 7) { if (k[i] * sg < .0066) flojo++; else flojo = 0; ang += k[i] * V.ds; if (Math.abs(k[i]) > mx) { mx = Math.abs(k[i]); im = i; } if (k[i] * sg < -.0066 || i - a > 120) break; i++; }
    const b = i - flojo, an = Math.abs(ang), r = 1 / mx; if (an < .22) continue; const gr = r < 11 ? 1 : r < 17 ? 2 : r < 26 ? 3 : r < 40 ? 4 : r < 62 ? 5 : 6, hq = an > 2.5 && r < 17, q = (im - a) / Math.max(1, b - a), med = (l, h) => { let s = 0, n = 0; for (let j = a + Math.round((b - a) * l); j < a + (b - a) * h; j++) { s += Math.abs(k[j]); n++; } return n ? s / n : 0; }, p0 = med(0, .4), p1 = med(.6, 1);
    R.push({ s: a, e: b, lado: sg > 0 ? 'i' : 'd', g: hq ? 'h' : gr, r, mod: hq || b - a < 24 ? '' : p1 > p0 * 1.45 && q > .5 ? 'cierra' : p0 > p1 * 1.45 && q < .5 ? 'abre' : an > 1.5 ? 'larga' : '' });
  }
  // lo que no es curva: barro, agua, lomas y trepadas
  let z0 = null; for (let i = 0; i < N; i++) { const p = V.P[i], z = V.zonaEn(0, p), d = z ? z.tipo === 'agua' ? z.nivel - V.altura(p.x, p.z) : 1 : 0, w = z && d > .05 && (z.tipo === 'agua' || Math.hypot(p.x - z.x, p.z - z.z) < z.r * .9) ? z : null; if (w && w !== z0) R.push({ s: i, e: i + (w.tipo === 'agua' ? 12 : w.r * 2), que: w.tipo === 'agua' ? 'agua' : w.hondo > .45 ? 'hondo' : 'barro' }); z0 = w || (z ? z0 : null); }
  const h = i => V.P[clamp(i, 0, N - 1)].h; let u = -99; for (let i = 10; i < N - 14; i++) { const antes = (h(i) - h(i - 8)) / 8, dps = (h(i + 8) - h(i)) / 8; if (antes - dps > .30 && i - u > 45 && antes > .06) { let m = i; for (let j = i; j < i + 10; j++) if (h(j) > h(m)) m = j; R.push({ s: m, e: m + 6, que: 'loma' }); u = m; } }
  u = -99; for (let i = 0; i < N - 24; i++) if ((h(i + 22) - h(i)) / 22 > .24 && i - u > 90) { R.push({ s: i, e: i + 22, que: 'sube' }); u = i; }
  R.sort((a, b) => a.s - b.s); const L = []; for (const n of R) { const a = L[L.length - 1]; if (a && n.que && a.que === n.que && n.s - a.s < 14) continue; L.push(n); } L.push({ s: N - 5, e: N, que: 'meta' });
  L.forEach((n, i) => { n.dist = i ? Math.max(0, n.s - L[i - 1].e) : n.s; n.pega = i > 0 && n.dist < 20; }); return L;
}
const DIST_V = [10, 20, 30, 40, 50, 70, 100, 150], distV = u => { const m = u / 6; return m < 7 ? 0 : DIST_V.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); };
const QUE_TXT = { barro: 'Barro', hondo: 'Barro hondo', agua: 'Agua', loma: 'Loma', sube: 'Trepada', meta: 'Meta' };
const txtNota = n => n.que ? QUE_TXT[n.que] : n.g === 'h' ? 'Horquilla' : `${n.lado === 'd' ? 'Derecha' : 'Izquierda'} ${n.g}`;
const COL_NOTA = n => n.que ? { barro: '#a8703a', hondo: '#a8703a', agua: '#2f8fd0', loma: '#ffd21f', sube: '#ffd21f', meta: '#ffffff' }[n.que] : ['', '#ff3b2b', '#ff3b2b', '#ff8a1f', '#ffc21f', '#8fd63a', '#4fce62'][n.g === 'h' ? 1 : n.g];
// el dibujo de cada nota: una flecha que dobla tanto como la curva
function flechaNota(n) {
  const c = COL_NOTA(n), P = d => `<svg viewBox="-50 -50 100 100"><path d="${d}" fill="none" stroke="#000a" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  if (n.que) return P({ barro: 'M-34 12q9-16 17 0t17 0t17 0t17 0M-26-14q9-16 17 0t17 0t17 0', hondo: 'M-34 20q9-16 17 0t17 0t17 0t17 0M0-36V-2M-14-16L0-2L14-16', agua: 'M-34 0q9-16 17 0t17 0t17 0t17 0M-34 24q9-16 17 0t17 0t17 0t17 0', loma: 'M-38 22Q0-50 38 22', sube: 'M-36 30L30-28M4-30H32V-2', meta: 'M-24 38V-34H30L18-16L30 2H-24' }[n.que]);
  const f = n.lado === 'd' ? 1 : -1, g = n.g; if (g === 'h') return P(`M${-20 * f} 38V-12A20 20 0 0 ${f > 0 ? 1 : 0} ${20 * f} -12V22M${6 * f} 8L${20 * f} 24L${34 * f} 8`);
  const a = [0, 115, 92, 70, 50, 32, 18][g] * Math.PI / 180, x = Math.sin(a) * 42 * f, y = 4 - Math.cos(a) * 42, p = (w, l) => `${(x + Math.sin(a * f + w) * l).toFixed(1)} ${(y - Math.cos(a * f + w) * l).toFixed(1)}`; return P(`M0 40V10Q0 4 ${x.toFixed(1)} ${y.toFixed(1)}M${p(2.45, 24)}L${x.toFixed(1)} ${y.toFixed(1)}L${p(-2.45, 24)}`);
}

// la hoja de ruta en pantalla: la nota que viene, grande, y la que sigue al lado
const Copi = {
  L: null, i: 0,
  empezar(V) { this.L = hojaDeRuta(V); this.i = 0; this.ult = -1; $('copi').hidden = false; this.pintar(0); }, quitar() { this.L = null; $('copi').hidden = true; },
  paso(s) { const L = this.L; if (!L) return; const a = this.i; while (this.i < L.length - 1 && s > L[this.i].e - 2) this.i++; const n = L[this.i]; if (n !== this.av && n.s - s < 26 && (n.g === 'h' || n.g <= 2 || n.que === 'hondo')) { this.av = n; Sonido.luz(false); } this.pintar(s); }, // un toque corto de aviso solo en lo bravo
  pintar(s) {
    const L = this.L, a = L[this.i], b = L[this.i + 1], e = $('copi'); if (!a) return; if (this.ult !== this.i || this.deL !== L) { this.ult = this.i; this.deL = L; const f = (n, c) => n ? `<div class="${c}" style="--c:${COL_NOTA(n)}">${flechaNota(n)}<span><b>${txtNota(n)}</b><small>${n.mod ? { cierra: 'se cierra', abre: 'se abre', larga: 'larga' }[n.mod] : ''}</small></span><em></em></div>` : ''; e.innerHTML = f(a, 'ya') + f(b, 'sig'); }
    const d = Math.max(0, a.s - s) / 6, m = e.querySelectorAll('em'); const t = d < 1.5 ? 'ahora' : `${Math.round(d / 2) * 2} m`; if (m[0] && m[0].textContent !== t) m[0].textContent = t; if (m[1] && b) { const u = `${Math.round(Math.max(0, b.s - s) / 60) * 10} m`; if (m[1].textContent !== u) m[1].textContent = u; }
  }
};
function carteleria(V, L) {
  const G = new THREE.Group(), c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d3202b'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#fff'; x.lineWidth = 24; x.lineJoin = 'miter'; for (const u of [38, 118, 198]) { x.beginPath(); x.moveTo(u - 14, 14); x.lineTo(u + 28, 64); x.lineTo(u - 14, 114); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const O = new THREE.Object3D(), P = { d: [], i: [] }; for (const n of L) if (n.lado && (n.g === 'h' || n.g <= 3)) for (const f of n.g === 'h' ? [.25, .5, .75] : [.35, .65]) { const s = n.s + (n.e - n.s) * f, lat = n.lado === 'i' ? -6.6 : 6.6, p = V.punto(s, lat); if (V.aPista(p.x, p.z) < 5) continue; P[n.lado].push({ ...p, y: V.altura(p.x, p.z) }); }
  const pl = new THREE.BoxGeometry(2.3, 1.15, .08).translate(0, 1.15, 0), pos = new THREE.BoxGeometry(.1, .8, .1).translate(0, .3, -.06), mp = new THREE.MeshStandardMaterial({ color: '#d8d8d8', roughness: .6 }), osc = new THREE.MeshStandardMaterial({ color: '#23252b' });
  for (const l of ['d', 'i']) { if (!P[l].length) continue; const g = pl.clone(); if (l === 'i') { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } const m = new THREE.MeshStandardMaterial({ map: t, roughness: .45, emissive: '#fff', emissiveMap: t, emissiveIntensity: .12 }), a = new THREE.InstancedMesh(g, [osc, osc, osc, osc, m, osc], P[l].length), b = new THREE.InstancedMesh(pos, mp, P[l].length); P[l].forEach((p, i) => { O.position.set(p.x, p.y, p.z); O.rotation.set(0, p.ang + Math.PI + (l === 'd' ? -.35 : .35), 0); O.updateMatrix(); a.setMatrixAt(i, O.matrix); b.setMatrixAt(i, O.matrix); }); a.castShadow = b.castShadow = true; a.frustumCulled = b.frustumCulled = false; G.add(a, b); }
  for (const [s, txt, col] of [[7, 'LARGADA', '#1c7a3a'], [V.N - 5, 'META', '#d3202b']]) {
    const g = new THREE.Group(), p = V.punto(s, 0), cv = document.createElement('canvas'); cv.width = 512; cv.height = 72; const q = cv.getContext('2d'); q.fillStyle = col; q.fillRect(0, 0, 512, 72); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (const b of [0, 440]) { q.fillStyle = (i + j) % 2 ? '#fff' : '#15171c'; q.fillRect(b + i * 24, j * 24, 24, 24); } q.fillStyle = '#fff'; q.font = 'italic 800 60px "Barlow Condensed",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 256, 39); const tt = new THREE.CanvasTexture(cv); tt.colorSpace = THREE.SRGBColorSpace;
    const tubo = new THREE.MeshStandardMaterial({ color: col, roughness: .38 }), cartel_ = new THREE.MeshStandardMaterial({ map: tt, emissiveMap: tt, emissive: '#fff', emissiveIntensity: .35, roughness: .5 }), curva = new THREE.CatmullRomCurve3([[-6.2, -.4], [-6.2, 3.6], [-5.2, 5.6], [0, 6.3], [5.2, 5.6], [6.2, 3.6], [6.2, -.4]].map(([a, b]) => new THREE.Vector3(a, b, 0))), ar = new THREE.Mesh(new THREE.TubeGeometry(curva, 60, .62, 18), tubo), ca = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.2, 1.5), [tubo, tubo, tubo, tubo, cartel_, cartel_]); ca.position.y = 6; ar.castShadow = ca.castShadow = true; g.add(ar, ca); g.position.set(p.x, V.altura(p.x, p.z), p.z); g.rotation.y = p.ang; G.add(g);
  }
  return G;
}
const Soga = {
  m: null, poner(c, tensa) {
    if (!c) { if (this.m) this.m.visible = false; return; } if (!this.m || this.m.parent !== mundo.esc) { this.m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.045, .045, 1, 8).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f2a51f', roughness: .7 }), 14); this.m.frustumCulled = false; this.m.castShadow = true; mundo.esc.add(this.m); this.O = new THREE.Object3D(); }
    const [ax, ay, az, bx, by, bz, L] = c, l = Math.hypot(ax - bx, az - bz), cae = Math.min(.6, Math.sqrt(Math.max(0, L * L - l * l)) * .28), O = this.O, pt = u => { const x = lerp(ax, bx, u), z = lerp(az, bz, u); return new THREE.Vector3(x, Math.max(pista.altura(x, z) + .06, lerp(ay, by, u) - cae * 4 * u * (1 - u)), z); }; this.m.visible = true; this.m.material.color.set(tensa > .8 ? '#ff4a2b' : '#f2a51f');
    for (let i = 0; i < 14; i++) { const p = pt(i / 14), q = pt((i + 1) / 14); O.position.copy(p).add(q).multiplyScalar(.5); O.lookAt(q); O.scale.set(1, 1, p.distanceTo(q) * 1.03); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix); } this.m.instanceMatrix.needsUpdate = true;
  }
};


// ---------- El rally: tres etapas seguidas, con clasificación general. Se guarda la hora y el clima del mundo y al final vuelven
const RL = {
  c: null, mia: () => !(Amigos.on && Amigos.L.size), // con amigos conectados la hora y el clima son de todos: no se tocan
  etapa() { const c = this.c; return { ...c.d, et: c.d.et[c.e], ne: c.e, r: c.d.et[c.e].r, base: c.d, id: c.d.id }; },
  nueva(d) { this.c = { d, e: 0, t: Object.fromEntries(['Vos', ...PILOTOS].map(n => [n, 0])), h: Dia.h, n: Dia.n, cl: mundo.clima, px: proxClima }; },
  prepara() { const e = this.c.d.et[this.c.e]; if (this.mia()) { Dia.h = e.h; Dia.salto = 1; Dia.hora(); mundo.fijar(TIEMPOS[e.clima][1], true); proxClima = 1e9; this.c.toco = 1; } },
  vuelve() { const c = this.c; if (c?.toco && this.mia()) { Dia.h = c.h; Dia.n = c.n; Dia.salto = 1; Dia.hora(); mundo.fijar(c.cl, true); proxClima = c.px; } this.c = null; },
  arriba(V) { this.baja(); Copi.empezar(V); this.g = carteleria(V, Copi.L); mundo.esc.add(this.g); },
  baja() { Copi.quitar(); if (this.g) { this.g.removeFromParent(); this.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose(); } } }); this.g = null; } },
  general() { return Object.entries(this.c.t).map(([n, t]) => ({ n, t })).sort((a, b) => a.t - b.t); },
  // arreglar el auto entre etapas no cuesta plata: suma segundos
  multa() { const h = autoSel(); return Math.min(25, Math.round(h.rot.reduce((s, v) => s + v * 5, 0) + h.dm * 8 + (h.sin?.length || 0) * 2 + (h.ab?.length ? 2 : 0))); },
  termino() {
    const A = AV.act, c = this.c; Sonido.meta(); yo.fin = 0; yo.corre = false; AV.quieto = true; Copi.quitar(); c.t.Vos += A.t; for (const o of A.otros) c.t[o.n] += o.t;
    const et = A.d.et, M = hist.ral ||= {}, rec = !(M[et.id] < A.t); if (rec) M[et.id] = A.t; const G = this.general(), p = G.findIndex(q => q.n === 'Vos') + 1, ult = c.e === 2; let r = null; if (ult) { A.puesto = p; A.gano = p === 1; r = A.premio(); if (A.gano) Est.suma('ganadas'); } c.fin = ult; c.mu = ult ? 0 : this.multa(); guardarHist(); cartel(`${A.pe}.º tiempo de la etapa`, 2, A.pe <= 3 ? 'bien' : '');
    setTimeout(() => {
      if (AV.act !== A) return; $('rTit').textContent = ult ? p === 1 ? '¡Ganaste el rally!' : `Terminaste ${p}.º` : `Etapa ${c.e + 1} de 3: ${A.pe}.º tiempo`;
      $('rTxt').innerHTML = `<b>${et.n}</b>: ${tiempo(A.t)}${rec ? ', tu mejor marca' : `. Tu mejor marca es ${tiempo(M[et.id])}`}<table id="rGen"><tr><th></th><th></th><th>Etapa</th><th>General</th></tr>${G.map((q, i) => { const e = q.n === 'Vos' ? A.t : A.otros.find(o => o.n === q.n).t; return `<tr class="${q.n === 'Vos' ? 'yo' : ''}"><td>${i + 1}</td><td>${q.n}</td><td>${tiempo(e)}</td><td>${i ? '+' + (q.t - G[0].t).toFixed(1).replace('.', ',') : tiempo(q.t)}</td></tr>`; }).join('')}</table>${r ? `${r.plata ? `Cobrás ${pesos(r.plata)}. ` : ''}${r.fama ? `Sumás ${r.fama} de fama.` : ''}${p > 3 ? 'Terminá entre los tres primeros para sumar fama.' : ''}` : c.mu ? `El auto quedó golpeado. Arreglarlo te suma ${c.mu} segundos.` : `Sigue: ${c.d.et[c.e + 1].n}.`}`;
      $('rSeguir').textContent = ult ? 'Seguir' : `Largar la etapa ${c.e + 2}`; $('rOtra').hidden = !ult && !c.mu; $('rOtra').textContent = ult ? 'Correrlo de nuevo' : `Arreglar y largar (+${c.mu} s)`; $('hRes').hidden = false; document.body.classList.remove('corriendo'); AV.tRes = performance.now() + 700; AV.cap = r?.cap; $('rSeguir').focus();
    }, 1700);
  },
  cierra(otra) {
    const c = this.c; $('rSeguir').textContent = 'Seguir'; $('rOtra').textContent = 'Otra vez'; $('rOtra').hidden = false; this.baja(); if (c.fin || c.deja) { const d = c.d; AV.act.d.t = 'x'; this.vuelve(); AV.cerrarRes(false); if (otra && !c.deja) AV.iniciar(d); return; }
    if (otra) { c.t.Vos += c.mu; const h = autoSel(), e = h.e; Object.assign(h, { rot: [0, 0, 0, 0], rev: null, dm: 0, sin: [], ab: [] }); h.e = Math.max(e, .7); AV.faltantes(); AV.cambiarYo(); } $('hRes').hidden = true; document.body.classList.add('corriendo'); document.activeElement?.blur(); AV.act = null; AV.quieto = false; c.e++; AV.iniciar(c.d);
  }
};
{ const i0 = AV.iniciar; AV.iniciar = function (d) {
    if (d.t !== 'rally') return i0.call(this, d); if (!RL.c) { if (autoSel().e < .06) return i0.call(this, d); RL.nueva(d); } if (Cable.f) Cable.soltar(); Auxilio.quitar(); RL.prepara(); i0.call(this, RL.etapa()); if (!this.act) return RL.vuelve(); RL.arriba(this.act.V); this.cola = []; this.tMsj = 0; if (!RL.c.e) this.decir(d.quien, d.dice); cartel(`Etapa ${RL.c.e + 1} de 3: ${d.et[RL.c.e].n}`, 2.4);
  };
  const t0 = AV.termino; AV.termino = function () { return this.act.d.t === 'rally' ? RL.termino() : t0.call(this); };
  const c0 = AV.cerrarRes; AV.cerrarRes = function (otra) { Soga.poner(null); return this.act?.d.t === 'rally' ? RL.cierra(otra) : c0.call(this, otra); };
  const a0 = AV.abandonar; AV.abandonar = function () { if (RL.c) RL.c.deja = 1; return a0.call(this); };
  const g0 = AV.guiar; AV.guiar = function (dt) { g0.call(this, dt); const A = this.act; if (A?.d.t === 'rally') this.faro.visible = false; if (A?.d.t === 'remolque') { if (A.soga) this.faro.visible = true; else this.faro.visible = false; Soga.poner(A.soga && !A.fin ? A.cabos : null, A.tensa); } };
  const p0 = AV.paso; AV.paso = function (dt, m) { p0.call(this, dt, m); const A = this.act; if (A?.d.t === 'rally' && !A.fin) Copi.paso(A.largada > 0 ? 0 : yo.s || 0); Tiro.paso(dt); };
  const s0 = AV.sub; AV.sub = function (dt) { Tiro.sub(dt); return s0.call(this, dt); };
  const q0 = AV.quitar; AV.quitar = function () { RL.baja(); RL.c = null; return q0.call(this); };
}
// ---------- Remolcar a un amigo: la soga va de tu cola a la punta más cercana de su auto. Cada PC mueve su propio auto con la misma cuenta
const cabo = (a, e) => { const l = a.clase.caja[2] * .75 * e; return [a.x + Math.sin(a.ang) * l, a.y + .45, a.z + Math.cos(a.ang) * l]; }, LSOGA = 6.4;
// fuerza de la soga sobre el auto a. p: su punta, q: la otra, e: 1 trompa y -1 cola
function tironea(a, b, p, q, e, k, dt, L = LSOGA) {
  const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || .01, ux = dx / l, uz = dz / l, est = l - L; if (est <= 0) return 0; const vr = (b.vx - a.vx) * ux + (b.vz - a.vz) * uz, f = clamp(est * 95 + vr * 7, 0, 62), h = f / a.clase.masa * dt * k; a.vx += ux * h; a.vz += uz * h;
  const g = envolver(Math.atan2(ux, uz) - a.ang - (e < 0 ? Math.PI : 0)); a.w += clamp(g, -1, 1) * f * (k < 1 ? .012 : .09) * dt; return f / 62;
}
const Tiro = {
  c: null, op: null, tensa: 0,
  puede() { return AV.on && Amigos.on && !AV.act && !Pie.on && !AV.quieto && !Mina.dentro && estado === 'carrera'; },
  // el amigo que está detrás, cerca y frenado
  busca() { let r = null, d = LSOGA * .95; if (Math.hypot(yo.vx, yo.vz) > 2) return r; const p = cabo(yo, -1); for (const o of Amigos.L.values()) { const c = o.a; if (!c?.modelo.grupo.visible || o.pie && !c.conP || Math.hypot(c.vx, c.vz) > 2) continue; for (const e of [1, -1]) { const q = cabo(c, e), l = Math.hypot(q[0] - p[0], q[2] - p[2], q[1] - p[1]); if (l < d) { d = l; r = { o, e, yo: -1 }; } } } return r; },
  ata(c) { this.c = c; this.tensa = 0; Sonido.golpe(1.2, true); },
  suelta(t, avisa = true) { if (!this.c) return; if (avisa) Amigos.manda(['jS', this.c.id, 0, 0]); this.c = null; Soga.poner(null); if (t) cartel(t, 2, 'aviso'); },
  tecla() { if (!this.puede()) return; if (this.c) return this.suelta('Soltaste la soga'); const b = this.busca(); if (!b) return; const id = [...Amigos.L].find(([, o]) => o === b.o)[0]; Amigos.manda(['jS', id, 1, b.e]); this.ata({ id, e: b.e, yo: -1 }); cartel(`Enganchaste a ${b.o.nom}. Salí despacio`, 2.2, 'bien'); },
  recibe(id, m) { if (m[1] !== Amigos.id) return; const o = Amigos.L.get(id); if (!o?.a) return; if (!m[2]) { if (this.c?.id === id) { this.suelta('', false); cartel(`${o.nom} soltó la soga`, 2); } return; } if (!this.puede() || this.c || Math.hypot(o.a.x - yo.x, o.a.z - yo.z) > 14) return Amigos.manda(['jS', id, 0, 0]); this.ata({ id, e: -1, yo: m[3] === -1 ? -1 : 1, lleva: 1 }); cartel(`${o.nom} te enganchó con la soga`, 2.4, 'bien'); },
  sub(dt) { const c = this.c; if (!c) return; const o = Amigos.L.get(c.id)?.a; if (!o || yo.tum) return; const p = cabo(yo, c.yo), q = cabo(o, c.e); q[0] += o.vx * .13; q[2] += o.vz * .13; /* el amigo se ve con un toque de demora: se calcula dónde está ahora */ this.tensa = tironea(yo, o, p, q, c.yo, c.lleva ? 1 : .62, dt, c.lleva ? LSOGA - .5 : LSOGA); },
  paso() {
    const h = $('hSoga'), pu = this.puede(), c = this.c; if (c) { const o = Amigos.L.get(c.id)?.a; if (!pu || !o) this.suelta('Se soltó la soga'); else { const p = cabo(yo, c.yo), q = cabo(o, c.e), l = Math.hypot(p[0] - q[0], p[2] - q[2]); if (l > 16) this.suelta('Se cortó la soga: demasiado tirón'); else Soga.poner([...p, ...q, LSOGA], this.tensa); } }
    const b = pu && !this.c ? this.busca() : null, t = this.c ? '<kbd>G</kbd> Soltar la soga' : b ? `<kbd>G</kbd> Enganchar a ${b.o.nom}` : ''; if (t !== this.t) { this.t = t; h.innerHTML = t; h.hidden = !t; }
  }
};
{ const r0 = Amigos.recibe; Amigos.recibe = function (id, m) { return m[0] === 'jS' ? Tiro.recibe(id, m) : r0.call(this, id, m); };
  const k0 = Mando.pulsada; Mando.pulsada = c => { k0?.(c); if (c === 'KeyG') Tiro.tecla(); };
  const p0 = Crea.panel; Crea.panel = function () { p0.call(this); if (!this.on) return; const b = (k, t) => `<button type="button" class="suave" data-k="${k}" ${AV.act ? 'disabled' : ''}>${t}</button>`; $('crea').insertAdjacentHTML('beforeend', `<h2>Rally y remolques</h2><div class="op">${RALLIES.map(r => b('act:' + r.id, r.n)).join('')}${REMOLQUES.map(r => b('act:' + r.id, r.n)).join('')}${b('huella', 'Ir a la huella de barro')}</div>`); };
  const t0 = Crea.tocar; Crea.tocar = function (k) { const [q, a] = k.split(':'); if (q === 'act') { const d = ACTIVIDADES.find(z => z.id === a); if (!d || AV.act) return; if (Pie.on) Pie.subir(); this.ir(d.x, d.z); pausar(false); return AV.iniciar(d); } if (q === 'huella') { this.ir(300, 752); yo.ang = -Math.PI / 2; return pausar(false); } return t0.call(this, k); };
}
