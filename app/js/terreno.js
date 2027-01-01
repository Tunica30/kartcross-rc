// EN TU TERRENO: la pista de prueba, con relieve de verdad y cronómetro, y el elevador que levanta el vehículo.
// La pista es una U: lomadas y pozos de un lado, curva con peralte en el fondo y un salto a la vuelta. Se puede recorrer para los dos lados.
const TP_X = 6.1, TP_Z = 9.4, TP_C = 3.2; // medio ancho, medio largo y dónde está el centro de la curva
const Terreno = {
  L: [], // pistas puestas: { l, m, c, s }
  // alto de la pista en sus propias medidas
  alto(u, v) {
    if (v > TP_C) { const r = Math.hypot(u, v - TP_C); if (r < 1.4 || r > 6) return 0; return 1.05 * clamp((r - 1.5) / 4, 0, 1) ** 1.7 * suave(0, 1.7, v - TP_C) * (1 - suave(5.55, 6, r)); }
    const a = Math.abs(u) - 3.5; if (Math.abs(a) > 2.2) return 0; const m = 1 - suave(1.7, 2.2, Math.abs(a));
    if (u < 0) {
      if (v < -3.1) return v > -7.9 ? m * .26 * (.5 - .5 * Math.cos((v + 7.9) / 1.6 * Math.PI * 2)) : 0;
      let h = .34 * suave(-2.9, -2, v) * (1 - suave(1.9, 2.8, v)); for (const [x, z] of [[.95, -1.35], [-.95, -.3], [.95, .8]]) h -= .3 * Math.exp(-((a - x) ** 2 + (v - z) ** 2) / .3); return m * Math.max(0, h);
    }
    return m * Math.max(0, v > 2.3 || v < -6.4 ? 0 : v > -1 ? (2.3 - v) / 3.3 : v > -2.3 ? 1 : (v + 6.4) / 4.1);
  },
  loc(q, x, z) { const dx = x - q.x, dz = z - q.z; return [dx * q.c - dz * q.s, dx * q.s + dz * q.c]; },
  suma(x, z) { for (const q of this.L) { const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > 126) continue; const h = this.alto(dx * q.c - dz * q.s, dx * q.s + dz * q.c); if (h) return h; } return 0; },
  tapa(l, x, z, r = 0) { return this.L.some(q => { if (q.l !== l) return false; const [u, v] = this.loc(q, x, z); return Math.abs(u) < TP_X + r && Math.abs(v) < TP_Z + r; }); },
  enchufar(P) { if (P.altA) return; const f = P.altA = P.altura; P.altura = (x, z) => this.L.length && x < 2000 ? f(x, z) + this.suma(x, z) : f(x, z); },
  // ---------- dibujo de la pista
  malla() {
    const M = new Masa(), H = this.alto, K = (m, P, col) => { const g = M.de(m), c = Masa.K[col] ||= new THREE.Color(col); for (const i of [0, 2, 1, 0, 3, 2]) { const [u, v] = P[i], e = .06, N = new THREE.Vector3(H(u - e, v) - H(u + e, v), 2 * e, H(u, v - e) - H(u, v + e)).normalize(); g.p.push(u, H(u, v) + .035, v); g.n.push(N.x, N.y, N.z); g.u.push(u * .5, v * .5); const k = .62 + .5 * clamp(H(u, v) * 2, 0, 1) + .08 * Math.sin(u * 9.1 + v * 5.3) * Math.sin(v * 3.7); g.c.push(c.r * k, c.g * k, c.b * k); } };
    const T = '#ffd9a8'; for (let v = -TP_Z; v < TP_C - .01; v += .3) { const w = Math.min(TP_C, v + .3); for (let s = 0; s < 2; s++) for (let i = 0; i < 16; i++) { const u0 = (s ? 1.3 : -5.7) + i * .275, u1 = u0 + .275; if (s && v > -6.6 && v < 2.3) continue; K('tierraM', [[u0, v], [u1, v], [u1, w], [u0, w]], T); } }
    for (let i = 0; i < 40; i++) for (let j = 0; j < 16; j++) { const a0 = i / 40 * Math.PI, a1 = (i + 1) / 40 * Math.PI, r0 = 1.3 + j * .294, r1 = r0 + .294, p = (a, r) => [Math.cos(a) * r, TP_C + Math.sin(a) * r]; K('tierraM', [p(a1, r0), p(a1, r1), p(a0, r1), p(a0, r0)].reverse(), T); }
    // rampa de tablas: cada tabla sigue la pendiente, con costados cerrados
    const ca = (m, P, col) => { const a = new THREE.Vector3(...P[1]).sub(new THREE.Vector3(...P[0])), b = new THREE.Vector3(...P[3]).sub(new THREE.Vector3(...P[0])), n = a.cross(b).normalize(); M.cara(m, P, [n.x, n.y, n.z], [[0, 0], [P[1][0] - P[0][0] || P[1][2] - P[0][2], 0], [P[1][0] - P[0][0] || P[1][2] - P[0][2], .3], [0, .3]], col); }, h = v => Math.max(0, H(3.5, v)) + .05;
    for (let v = -6.55, i = 0; v < 2.35; v += .297, i++) { const w = v + .285; ca('madera', [[1.45, h(w), w], [5.55, h(w), w], [5.55, h(v), v], [1.45, h(v), v]], MAD[i * 3 % 5]); for (const [x, s] of [[1.45, 1], [5.55, -1]]) { const P = [[x, -.1, v], [x, -.1, v + .297], [x, h(w) - .01, v + .297], [x, h(v) - .01, v]]; ca('madera', s > 0 ? P : [P[1], P[0], P[3], P[2]], '#a08a6a'); } }
    // largada: línea a cuadros, dos postes y el cartel
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) for (const s of [0, 1]) M.caja('hormigon', (s ? 1.5 : -5.5) + i * .25, .02, -8.9 + j * .25, (s ? 1.5 : -5.5) + (i + 1) * .25, .05, -8.65 + j * .25, (i + j) % 2 ? '#16181b' : '#f4f4f0');
    for (const s of [-1, 1]) M.caja('pinturaE', s * 5.95 - .07, -.3, -8.95, s * 5.95 + .07, 3.1, -8.81, '#c9302a'); M.caja('pinturaE', -6.02, 3.0, -8.95, 6.02, 3.1, -8.81, '#c9302a');
    const g = M.mallas(), c = document.createElement('canvas'); c.width = 2048; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#15171c'; x.fillRect(0, 0, 2048, 128); for (let i = 0; i < 64; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 && (i < 9 || i > 54)) { x.fillStyle = '#fff'; x.fillRect(i * 32, j * 32, 32, 32); } x.fillStyle = '#ffd21f'; x.font = '800 104px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.fillText('PISTA DE PRUEBA', 1024, 100);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const mc = new THREE.MeshStandardMaterial({ map: t, roughness: .6 }); for (const s of [0, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(11.6, .72), mc); q.position.set(0, 2.62, s ? -8.79 : -8.97); q.rotation.y = s ? 0 : Math.PI; q.castShadow = true; g.add(q); }
    const mo = (n, L, e) => { for (const { geo, m } of R.mod[n] || []) { const q = new THREE.InstancedMesh(geo, material(m), L.length), O = new THREE.Object3D(); L.forEach(([a, b], i) => { O.position.set(a, 0, b); O.rotation.y = a * 7 + b; O.scale.setScalar(e); O.updateMatrix(); q.setMatrixAt(i, O.matrix); }); q.castShadow = q.receiveShadow = true; g.add(q); } };
    mo('g_cubiertas', [[0, 3.3], [0, 1.9], [0, .5]], .8); mo('cono', [[0, -2], [0, -4.2], [0, -6.4], [0, -8.4], [-5.95, -4], [-5.95, 0], [5.95, -4], [5.95, 0]], .38); return g;
  },
  // para el modo creativo: busca un lugar libre del terreno y la pone, o pone un elevador
  poner(l, i) {
    const D = (hist.casas ||= {})[l.id] ||= { p: {}, m: [] }, q = l.a - 1.5; if (!l.seg) Casa.rehacer(l); let b = null; for (const g of i === 'pista' ? [0, 1] : [0]) for (let x = -q; x <= q && !b; x += .5) for (let z = q; z >= -q && !b; z -= .5) { const m = { i, x, z, a: g * Math.PI / 2, n: 0 }; if (i === 'elevador' && [-2.6, 2.6].some(d => D.m.some(o => Math.hypot(o.x - x - d, o.z - z) < 1) || Casa.vedaM(l, D, { ...m, x: x + d }))) continue; if (!Casa.vedaM(l, D, m)) b = m; }
    if (!b) { cartel('No hay lugar libre en este terreno', 2, 'aviso'); return null; } D.m.push(b); Casa.rehacer(l); guardarHist(); return b;
  },
  // ---------- cronómetro de la pista
  crono(dt) {
    const P = this.pr; if (Pie.on || !AV.on || AV.act) { this.pr = null; return; } let q = null, u, v; for (const k of this.L) { const [a, b] = this.loc(k, yo.x, yo.z); if (Math.abs(a) < 7 && Math.abs(b) < 12) { q = k; u = a; v = b; break; } } if (!q) { this.pr = this.vA = null; return; }
    const a = this.vA; this.vA = q === this.qA ? v : null; this.qA = q; if (P) { P.t += dt; P.v = Math.max(P.v, Math.abs(yo.vel)); P.fondo ||= v > TP_C; if (yo.aire > P.a) P.a = yo.aire; if (P.t > 60) return this.pr = null; } if (a === null || a === undefined || Math.abs(u) > 6) return;
    if (a < -8.6 && v >= -8.6) { this.pr = { t: 0, v: 0, a: 0, l: Math.sign(u), fondo: false }; cartel('Prueba en marcha', 1, 'bien'); }
    else if (P && a >= -8.6 && v < -8.6) { this.pr = null; if (!P.fondo || Math.sign(u) === P.l) return; const h = autoSel(), m = h.mPr, n = x => x.toFixed(1).replace('.', ','), me = !m || P.t < m; if (me) { h.mPr = +P.t.toFixed(2); guardarHist(); } cartel(`Prueba: ${n(P.t)} s, hasta ${Math.round(P.v * 2.1)} km/h${P.a > .15 ? `, salto de ${n(P.a)} s` : ''}${me ? m ? '. ¡Mejor marca!' : '' : `. Tu mejor: ${n(m)} s`}`, 4, 'bien'); }
  },
  // ---------- elevador
  E: null, // el que tiene el vehículo arriba: { l, m, h, meta, tope }
  brazos: new Map(),
  elevador(m) {
    const M = new Masa(), g = new THREE.Group(), al = 2.62; for (const s of [-1, 1]) { const x = s * 2.02; M.caja('pinturaE', x - .13, 0, -.17, x + .13, al, .17, '#c9302a'); M.caja('hierro', x - .3, 0, -.4, x + .3, .05, .4, '#9aa0a6'); M.caja('hierro', x - s * .14 - .012, .1, -.05, x - s * .14 + .012, al - .1, .05, '#c9cdd2'); for (let i = 0; i < 6; i++) M.caja('pinturaE', x - .135, .2 + i * .1, -.175, x + .135, .25 + i * .1, .175, i % 2 ? '#15171c' : '#ffd21f'); } M.caja('pinturaE', -2.15, al, -.1, 2.15, al + .12, .1, '#c9302a'); M.caja('hierro', -1.9, 0, -.13, 1.9, .03, .13, '#7d8288'); M.caja('pinturaE', 2.15, 1.05, -.14, 2.27, 1.45, .14, '#22262b'); M.caja('pinturaE', 2.27, 1.28, -.05, 2.3, 1.37, .04, '#2fae4f'); M.caja('pinturaE', 2.27, 1.13, -.05, 2.3, 1.22, .04, '#d8342a'); g.add(M.mallas());
    const B = new Masa(); for (const s of [-1, 1]) { B.caja('hierro', s * 1.95 - .17, .08, -.22, s * 1.95 + .17, .42, .22, '#c8a21e'); for (const z of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, x0 = s * (1.85 - a * 1.25), x1 = s * (1.85 - b * 1.25), z0 = z * (.1 + a * .75); B.caja('pinturaE', Math.min(x0, x1), .1, z0 - .07, Math.max(x0, x1), .17, z0 + .2 * z + .07, '#e0b422'); } for (const z of [-1, 1]) B.caja('hierro', s * .6 - .1, .17, z * .9 - .1, s * .6 + .1, .24, z * .9 + .1, '#15171c'); }
    const b = B.mallas(); g.add(b); this.brazos.set(m, b); b.position.y = this.E?.m === m ? this.E.h : 0; return g;
  },
  poste(l, m, s) { return [l.x + m.x + Math.cos(m.a) * 2.02 * s, l.z + m.z - Math.sin(m.a) * 2.02 * s]; },
  usar(mete, ve, l, m) {
    const e = this.E, x = l.x + m.x, z = l.z + m.z; if (e?.m === m) { const [px, pz] = this.poste(l, m, 1), d = ve(px, pz, .4, 1.3); if (d >= 0) mete(d * .2, { t: 'Bajar el vehículo', x: px, z: pz, f: () => { e.meta = 0; Sonido.luz?.(false); } }); if (e.h < e.tope - .05) return; const q = Math.hypot(Pie.x - x, Pie.z - z); if (q > 2.9) return; const h = autoSel(), c = Math.ceil(costoArreglo(h).total / 2); return mete(.25 + q * .1, c > 0 ? { t: `Arreglar todo en el elevador por ${pesos(c)}, la mitad que en la ciudad`, x, z, g: 'agachar', dur: 2.2, fin: () => this.arreglar(h, c) } : { t: 'Cambiarle piezas desde abajo', f: () => AV.entrar('cochera') }); }
    const p = [-1, 1].map(s => ve(...this.poste(l, m, s), .4, 1.3)).filter(d => d >= 0), c = ve(x, z, 1.2, 1.2), d = Math.min(...p, c >= 0 ? c : 9); if (d > 8) return; const k = Golpe.medidas(yo), r = Math.hypot(yo.x - x, yo.z - z);
    mete(d * .3, e ? { t: 'El vehículo ya está en otro elevador', no: 1 } : r > 9 ? { t: 'Acercá el vehículo al elevador', no: 1 } : k.hw > 1.75 ? { t: 'Este vehículo es muy ancho para el elevador', no: 1 } : { t: 'Subir el vehículo al elevador', f: () => this.subir(l, m) });
  },
  subir(l, m) {
    const x = l.x + m.x, z = l.z + m.z, y = Casa.y(l) + (m.n || 0) * CH, D = Casa.cielo(x, z, y + .3), al = yo.clase.caja[1] + .25, tope = D > 1e8 ? 1.95 : clamp(D - y - al, .35, 1.95), a = Math.abs(envolver(yo.ang - m.a)) < Math.PI / 2 ? m.a : m.a + Math.PI;
    Object.assign(yo, { x, z, ang: a, vx: 0, vz: 0, vy: 0, w: 0, vel: 0 }); this.E = { l, m, h: 0, meta: tope, tope, x, z }; const d = Math.hypot(Pie.x - x, Pie.z - z), k = Golpe.medidas(yo), c = Math.cos(Pie.yaw), s = Math.sin(Pie.yaw); if (d < Math.max(k.hw, k.hl) + .5) { const [px, pz] = this.poste(l, m, 1); Pie.x = px + Math.cos(m.a) * .75; Pie.z = pz - Math.sin(m.a) * .75; } void c; void s; Sonido.luz?.(true);
  },
  arreglar(h, c) { if (!pagar(c)) return cartel(`Te faltan ${pesos(c - hist.plata)}`, 2, 'aviso'); h.rot.forEach((v, i) => { if (v >= .7) Gomas.arreglada(h, i); }); h.rot = [0, 0, 0, 0]; h.dm = 0; h.sin = []; h.ab = []; AV.faltantes(); guardarHist(); Sonido.luz(true); cartel('Vehículo arreglado', 2, 'bien'); },
  soltar() { const e = this.E; if (!e) return; const b = this.brazos.get(e.m); if (b) b.position.y = 0; this.E = null; yo.elev = 0; },
  paso(dt) {
    this.crono(dt); const e = this.E; if (!e) return; if (!Pie.on && !AV.neg || Math.hypot(yo.x - e.x, yo.z - e.z) > 1 || !Casa.de(e.l)?.m.includes(e.m)) return this.soltar();
    yo.vx = yo.vz = 0; yo.x = e.x; yo.z = e.z; const v = e.h; e.h += clamp(e.meta - e.h, -dt * .62, dt * .62); if (e.h !== v && (this.tS = (this.tS || 0) - dt) < 0) { this.tS = .45; Sonido.golpe?.(.25, true); } yo.elev = e.h; const b = this.brazos.get(e.m); if (b) b.position.y = e.h; if (!e.meta && e.h <= .001) this.soltar();
  }
};
{
  MUEBLES.pista = [3.2, 6]; MUEBLES.elevador = [3.4, 1.9]; const C = Casa;
  C.y = function (l) { return l.y ??= (pista.altA || pista.altura)(l.x, l.z); };
  const ar = C.armar; C.armar = function () { if (pista) Terreno.enchufar(pista); return ar.call(this); };
  const mu = C.mueble; C.mueble = function (m) { if (m.i === 'pista' || m.i === 'elevador') { const g = m.i === 'pista' ? Terreno.malla() : Terreno.elevador(m); g.userData.dy = m.i === 'pista' ? -.045 : 0; return g; } return mu.call(this, m); };
  const re = C.rehacer; C.rehacer = function (l) {
    Terreno.L = Terreno.L.filter(q => q.l !== l); const D = this.de(l); for (const m of D?.m || []) if (m.i === 'pista') Terreno.L.push({ l, m, x: l.x + m.x, z: l.z + m.z, c: Math.cos(m.a), s: Math.sin(m.a) }); const r = re.call(this, l);
    // los muebles comunes chocan en el centro: acá chocan los postes
    const saca = f => { const k = Math.floor(f.x / 16) * 1000 + Math.floor(f.z / 16), L = pista.fijos.get(k), i = L ? L.indexOf(f) : -1; if (i >= 0) L.splice(i, 1); l.fij.splice(l.fij.indexOf(f), 1); }, pon = (x, z, r) => { const f = { x, z, r, y: 1e3, casa: 1, mu: 1 }, k = Math.floor(x / 16) * 1000 + Math.floor(z / 16); (pista.fijos.get(k) || pista.fijos.set(k, []).get(k)).push(f); l.fij.push(f); };
    for (const m of D?.m || []) if ((m.i === 'pista' || m.i === 'elevador') && !m.n) { const f = l.fij.find(f => f.mu && Math.hypot(f.x - l.x - m.x, f.z - l.z - m.z) < .01); if (f) saca(f); if (m.i === 'elevador') for (const s of [-1, 1]) pon(...Terreno.poste(l, m, s), .22); else { const c = Math.cos(m.a), s = Math.sin(m.a); for (const [u, v, r] of [[0, 3.3, .5], [0, 1.9, .5], [0, .5, .5], [-5.95, -8.88, .12], [5.95, -8.88, .12]]) pon(l.x + m.x + u * c + v * s, l.z + m.z - u * s + v * c, r); } } return r;
  };
  const ve = C.veda; C.veda = function (l, D, k, v) { const r = ve.call(this, l, D, k, v); if (r || this.par(k)[3]) return r; const [t, i, j] = this.par(k), x = l.x - l.a + (i + (t === 'z' ? 0 : .5)) * CC, z = l.z - l.a + (j + (t === 'x' ? 0 : .5)) * CC; return Terreno.tapa(l, x, z, /^cerco/.test(v[0]) ? -.3 : .6) ? 'Ahí está la pista de prueba' : ''; };
  const vm = C.vedaM; C.vedaM = function (l, D, m) {
    if (m.i !== 'pista') return Terreno.tapa(l, l.x + m.x, l.z + m.z, .5) ? 'Ahí está la pista de prueba' : vm.call(this, l, D, m); if (m.n) return 'La pista va en el suelo';
    const g = Math.round(m.a / (Math.PI / 2)) % 2, X = g ? TP_Z : TP_X, Z = g ? TP_X : TP_Z; if (Math.abs(m.x) > l.a - X || Math.abs(m.z) > l.a - Z) return 'No entra: necesita 12 por 19 metros libres'; const en = (x, z, r) => Math.abs(x - m.x) < X + r && Math.abs(z - m.z) < Z + r;
    for (const k in D.p) { const [t, i, j, n] = this.par(k); if (!n && !/^cerco/.test(D.p[k][0]) && en((i + (t === 'z' ? 0 : .5)) * CC - l.a, (j + (t === 'x' ? 0 : .5)) * CC - l.a, .6)) return 'Hay una construcción en el medio'; } if (D.m.some(o => en(o.x, o.z, .5 + (o.i === 'pista' ? 6 : 0)))) return 'Hay algo en el medio'; return en(yo.x - l.x, yo.z - l.z, 1.2) ? 'Sacá el vehículo de ahí' : '';
  };
  const el = C.elige; C.elige = function () { if (this.nombre() !== 'pista') return el.call(this); const l = this.obra, p = this.punto(), a = (this.rot >> 1) * Math.PI / 2, X = l.a - (this.rot >> 1 & 1 ? TP_Z : TP_X), Z = l.a - (this.rot >> 1 & 1 ? TP_X : TP_Z), aj = (q, m) => m < 0 ? q : clamp(Math.round(q * 4) / 4, -Math.floor(m * 4) / 4, Math.floor(m * 4) / 4), m = { i: 'pista', x: aj(p.x - l.x, X), z: aj(p.z - l.z, Z), a, n: p.n }; return { m, no: this.vedaM(l, this.de(l), m) }; };
  // para sacarla alcanza con apuntar a cualquier parte
  const qu = C.quitar; C.quitar = function () { const l = this.obra, D = this.de(l), p = this.punto(), q = !p.n && Terreno.L.find(q => q.l === l && Terreno.tapa(l, p.x, p.z)); if (!q || Terreno.loc(q, p.x, p.z).some((w, i) => Math.abs(w) > (i ? TP_Z : TP_X))) return qu.call(this); D.m.splice(D.m.indexOf(q.m), 1); this.devolver('pista'); Sonido.quiebre?.(.3); this.listo(l); };
  const cp = C.chocarPie; C.chocarPie = function (P) { const l = this.cerca(P.x, P.z), D = l && this.de(l); if (!D || !D.m.some(m => m.i === 'pista' || m.i === 'elevador')) return cp.call(this, P); const M = D.m; D.m = M.filter(m => m.i !== 'pista' && m.i !== 'elevador'); cp.call(this, P); D.m = M; for (const m of M) if (m.i === 'elevador' && Math.abs(P.y - this.y(l) - (m.n || 0) * CH) < 1) for (const s of [-1, 1]) { const [x, z] = Terreno.poste(l, m, s), ex = P.x - x, ez = P.z - z, d = Math.hypot(ex, ez); if (d < .5 && d > 1e-4) { P.x = x + ex / d * .5; P.z = z + ez / d * .5; } } };
  const pa = C.paso; C.paso = function (dt) { pa.call(this, dt); if (pista?.abierto && AV.on) Terreno.paso(dt); };
  const di = Auto.prototype.dibujar; Auto.prototype.dibujar = function (dt) { const r = di.call(this, dt); if (this.elev > 0) { this.modelo.grupo.position.y += this.elev; this.modelo.grupo.updateMatrixWorld?.(true); } return r; };
}
