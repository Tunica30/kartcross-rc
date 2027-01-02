// LA MINA: túneles de verdad, abajo del cerro. Viven fuera del borde del mapa y se entra por la boca que está en Las minas.
// La roca es un campo de distancias en una grilla: positivo es aire, negativo es piedra. Picar le suma una esfera de aire, así que se abre paso para cualquier lado.
// Además hay dos alturas por punto: cuánto se cavó el piso (F) y cuánto bajó el techo (T). Con eso se cava para abajo y se sigue un túnel desde el fondo de un pozo.
// Lo excavado se guarda en hist.mina de a tres números: [x, z, golpe], o [1e6 + punto, aire, piso y techo] cuando ya se juntó, [2e6, semilla, 0] y [3e6 + luz, x, z]
const Mina = {
  X0: 3000, L: 280, c: .625, n: 448, ox: 2860, oz: -140, CH: 28, NC: 16, v: null, dentro: false, boca: { x: -836, z: -725, a: 0 }, ent: { x: 3000, z: -122 },
  // galerías: puntos y medio ancho. Todas dejan pasar un camión
  RUTAS: [
    { r: 4.6, p: [[0, -140], [0, -104], [14, -84], [10, -58], [-16, -40], [-20, -14], [6, 6], [26, 30], [16, 56], [-12, 74], [-14, 98], [0, 118]] },
    { r: 3.9, p: [[14, -84], [46, -88], [74, -72], [84, -44], [66, -22], [40, -20], [26, 30]] },
    { r: 3.9, p: [[-16, -40], [-48, -46], [-76, -30], [-88, 0], [-70, 26], [-44, 30], [-20, -14]] },
    { r: 3.7, p: [[-70, 26], [-92, 52], [-84, 84], [-54, 96], [-14, 98]] }, { r: 3.7, p: [[16, 56], [48, 60], [80, 48], [98, 74], [76, 100], [44, 98]] }, { r: 3.5, p: [[84, -44], [108, -20], [104, 14], [80, 48]] },
  ],
  SALAS: [[0, -104, 7], [74, -72, 11], [-76, -30, 12], [6, 6, 11], [-84, 84, 13], [98, 74, 12], [44, 98, 9], [104, 14, 8], [0, 118, 17]],
  // lo que hay según la profundidad: 0 arriba, 1 en el fondo
  CAPAS: [[.25, ['carbon', 'min_hierro', 'min_estano', 'carbon']], [.5, ['min_cobre', 'min_hierro', 'min_plomo', 'azufre', 'carbon']], [.75, ['min_plata', 'bauxita', 'min_hierro', 'min_cobre', 'min_oro']], [2, ['min_oro', 'min_plata', 'min_cromo', 'min_titanio', 'diamante_b']]],
  en(x) { return x > 2000; },
  hondo(z) { return clamp((z + 128) / 250, 0, 1); },
  LUZ: [null, { i: 'antorcha', y: 1.75, k: 80, d: 26, e: 1.55 }, { i: 'farol_mina', y: 2.1, k: 170, d: 38, e: 1.0 }],
  FONDO: 15,
  bil(V, x, z) { const u = clamp((x - this.ox) / this.c, 0, this.n - .001), w = clamp((z - this.oz) / this.c, 0, this.n - .001), i = u | 0, j = w | 0, a = u - i, b = w - j, o = j * (this.n + 1) + i; return (V[o] * (1 - a) + V[o + 1] * a) * (1 - b) + (V[o + this.n + 1] * (1 - a) + V[o + this.n + 2] * a) * b; },
  f(x, z) { return this.F ? this.bil(this.F, x, z) : 0; },
  piso(x, z) { return this.base(x, z) - this.f(x, z); },
  base(x, z) { const a = Math.sin(x * .21 + z * .13) * Math.sin(z * .17 - x * .09); return -30 * clamp((z + 116) / 244, 0, 1.03) + a * .22 + .05 * Math.sin(x * 1.3) * Math.sin(z * 1.1); },
  i(x, z) { return this.bil(this.v, x, z); },
  techoV(v) { return 2.7 + 2.3 * suave(0, 2.4, v) + 4.6 * suave(4.6, 12, v); },
  techo(x, z) { return this.base(x, z) - (this.T ? this.bil(this.T, x, z) : 0) + this.techoV(this.i(x, z)) + .35 * Math.sin(x * .5 + 2) * Math.sin(z * .43); },
  // f: a qué hondura queda lo que se abre. Sin eso, a la altura de siempre
  abre(x, z, r, x1 = x, z1 = z, f = 0) {
    const c = this.c, n1 = this.n + 1, V = this.v, R = r + 3.2, i0 = Math.max(0, Math.floor((Math.min(x, x1) - R - this.ox) / c)), i1 = Math.min(this.n, Math.ceil((Math.max(x, x1) + R - this.ox) / c)), j0 = Math.max(0, Math.floor((Math.min(z, z1) - R - this.oz) / c)), j1 = Math.min(this.n, Math.ceil((Math.max(z, z1) + R - this.oz) / c)), dx = x1 - x, dz = z1 - z, l2 = dx * dx + dz * dz || 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = this.ox + i * c, Z = this.oz + j * c, t = clamp(((X - x) * dx + (Z - z) * dz) / l2, 0, 1), d = r - Math.hypot(X - x - dx * t, Z - z - dz * t), o = j * n1 + i; if (this.F && V[o] < 0 && d > -1.3) this.F[o] = this.T[o] = f; if (d > V[o]) V[o] = d; }
    return [i0, j0, i1, j1];
  },
  // arma la roca de esta partida: las galerías hechas y lo que picó el jugador
  armar() {
    this.F = this.T = null; const n1 = this.n + 1, V = this.v = new Float32Array(n1 * n1).fill(-3.2), X = this.X0; for (const q of this.RUTAS) for (let k = 0; k < q.p.length - 1; k++) { const [a, b] = q.p[k], [c, d] = q.p[k + 1]; this.abre(X + a, b, q.r, X + c, d); } for (const [x, z, r] of this.SALAS) this.abre(X + x, z, r);
    // paredes irregulares y la roca del borde, que no se pica
    for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const x = i * this.c, z = j * this.c, o = j * n1 + i; if (V[o] > -3) V[o] += .55 * Math.sin(x * .61 + 1.3 * Math.sin(z * .23)) * Math.sin(z * .53 + x * .11); }
    this.v0 = V.slice(); this.F = new Float32Array(n1 * n1); this.T = new Float32Array(n1 * n1); this.de = hist; const D = this.datos(); this.luces = []; this.seg = 0;
    for (let k = 0; k < D.length; k += 3) { const [a, b, q] = [D[k], D[k + 1], D[k + 2]]; if (a >= 3e6) { const n = a - 3e6, k = n % 10; if (a < 1e8 && this.LUZ[k]) this.luces.push({ k, x: b / 10 + 2860, z: q / 10 - 140, b: n > 9 ? Math.floor(n / 10) / 10 - 90 : undefined }); } else if (a >= 2e6) this.seg = b; else if (a >= 1e6) { const o = a - 1e6; if (o < V.length) { V[o] = Math.max(V[o], b / 50); this.F[o] = clamp((q % 1000) / 20, 0, this.FONDO + 1); this.T[o] = clamp(Math.floor(q / 1000) / 20, 0, this.FONDO + 1); } } else { this.golpe(a / 10 + 2860, b / 10 - 140, q / 10); } }
    this.sitios(); Blq.armar(); this.vet = null; this.plano = null; if (this.G) this.dibLuces();
  },
  datos() { const D = hist.mina ||= []; for (let k = 0; k < D.length; k += 3) if (D[k] === 2e6) return D; D.unshift(2e6, 1 + Math.floor(Math.random() * 99999), 0); return D; },
  // un golpe: menos de 10 es una explosión de ese radio; de 10 a 29, un picazo en la pared a esa hondura; desde 30, el piso bajado hasta esa hondura
  golpe(x, z, q) {
    if (q < 10) return this.abre(x, z, q, x, z, this.f(x, z)); if (q < 30) return this.abre(x, z, .95, x, z, q - 10);
    const c = this.c, n1 = this.n + 1, F = this.F, t = Math.min(q - 30, this.FONDO), R = 1.1 + t / 3.2, i0 = Math.max(0, Math.floor((x - R - this.ox) / c)), i1 = Math.min(this.n, Math.ceil((x + R - this.ox) / c)), j0 = Math.max(0, Math.floor((z - R - this.oz) / c)), j1 = Math.min(this.n, Math.ceil((z + R - this.oz) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(this.ox + i * c - x, this.oz + j * c - z), h = t - Math.max(0, d - .75) * 3.2, o = j * n1 + i; if (h > F[o] && this.v[o] > -1.3) F[o] = h; } return [i0, j0, i1, j1];
  },
  borde(x, z) { return x < 2866 || x > 3134 || z < -133 || z > 134; },
  grad(x, z) { const e = .6, a = this.i(x + e, z) - this.i(x - e, z), b = this.i(x, z + e) - this.i(x, z - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; },
  // ---------- reemplaza al campo cuando algo está acá abajo
  enchufar(P) {
    if (P.conMina) return; P.conMina = true; const w = (k, f) => { const g = P[k].bind(P); P[k] = (x, z, ...o) => x > 2000 ? f(x, z, ...o) : g(x, z, ...o); };
    w('altura', (x, z) => Blq.altA(x, z)); w('pendiente', () => .12); w('suelo', () => 3); w('humedo', () => 0); w('comarca', () => 'La mina'); w('aPista', () => 30); w('libre', (x, z) => Blq.iA(x, z) > 1.5);
    const z0 = P.zonaEn.bind(P), l0 = P.limites.bind(P); P.zonaEn = (s, a) => a && a.x > 2000 ? a === Pie ? this.liquido(a) : null : z0(s, a); P.limites = (a, dt) => a.x > 2000 ? this.limites(a, dt) : l0(a, dt);
  },
  liquido(p) { const q = Cue.en(p.x, p.y, p.z); return q ? q.la ? { tipo: 'barro', nivel: q.nivel } : { tipo: 'agua', nivel: q.nivel } : null; },
  limites(a, dt) {
    const m = Golpe.medidas(a), s = Math.sin(a.ang), c = Math.cos(a.ang); let peor = 0, q = null;
    for (const [l, d] of [[-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [0, -1], [1, -1]]) { const lx = l * m.hw, lz = d * m.hl, rx = lx * c + lz * s, rz = -lx * s + lz * c, v = Blq.iA(a.x + rx, a.z + rz); if (v < peor) { peor = v; q = [rx, rz, l]; } }
    if (q) { const [gx, gz] = Blq.gradA(a.x + q[0], a.z + q[1]); Golpe.contra(a, -gx, -gz, q[0], q[1], .12, 1e9, .4); a.x += gx * -peor; a.z += gz * -peor; a.lat = q[2] || 1; }
    a.agua = 0; a.tSeg = (a.tSeg || 0) + dt; if (a.tSeg > .7 && a.piso && Blq.iA(a.x, a.z) > 1.6) { a.tSeg = 0; (a.seguro ||= []).push({ x: a.x, z: a.z, ang: a.ang }); if (a.seguro.length > 5) a.seguro.shift(); }
  },
  chocarPie(p) { if (Blq.cerca(p.x, p.z) || Blq.cerca(p.x + .5, p.z) || Math.abs(this.piso(p.x, p.z) - p.y) > 3) return Blq.chocarPie(p); const r = .34, v = this.i(p.x, p.z); if (v < r) { const [gx, gz] = this.grad(p.x, p.z); p.x += gx * (r - v); p.z += gz * (r - v); } const t = this.techo(p.x, p.z) - 1.75; if (p.y > t) { p.y = t; p.vy = Math.min(p.vy, 0); } },
  // ---------- entrar y salir
  paso(dt) {
    const q = quien(); if (this.de !== hist || !this.v) this.armar(); const d = this.en(q.x); if (d !== this.dentro) { this.dentro = d; cam.far = d ? 170 : 900; cam.updateProjectionMatrix(); if (!d) Dia.salto = 1; if (this.G) { this.G.visible = d; if (d) while (Blq.uno() < 26); } if (!d && Blq.ojo) { Blq.ojo = false; if (Pie.g) Pie.g.visible = Pie.on; } Blq.ca = undefined; } if (d) Blq.paso(dt);
    this.tE = Math.max(0, (this.tE || 0) - dt); if (this.tE || this.pasa || AV.act || yo.tum) return; if (!d) { const b = this.boca; if (Math.abs(q.x - b.x) < 3.6 && q.z < b.z + 1.6 && q.z > b.z - 5) this.cruzar(true); } else if (q.z < -131) this.cruzar(false);
  },
  cruzar(entra) {
    if (Pie.on && Pie.empuja) { /* la carretilla pasa con uno */ } this.pasa = true; const f = $('fundido'); f.className = 'si'; setTimeout(() => { this.poner(entra); f.className = ''; this.pasa = false; }, 380);
  },
  poner(entra) {
    const b = this.boca, e = this.ent, x = entra ? e.x : b.x, z = entra ? e.z : b.z + 7, ang = 0, y = pista.altura(x, z); this.tE = 1.5; if (Cable.f) Cable.soltar();
    if (Pie.on) { if (Pie.empuja && hist.car) Object.assign(hist.car, { x: x + .1, z: z + 1.2, a: ang }); Object.assign(Pie, { x, z, y, vx: 0, vz: 0, vy: 0, ang, yaw: ang, act: null }); Pie.camara(1, true); }
    else { const v = Math.min(8, Math.abs(yo.vel)); Object.assign(yo, { x, z, y, ang, vx: 0, vz: v, vy: 0, w: 0, seguro: [] }); camAng = ang; ponerCam(1, true); hist.pos = { x, z, a: ang }; } AV.ruta = null; AV.tR = 0; Suelo.clave = ''; this.paso(0); if (entra) { cartel('La mina', 1.8); AV.decir('Tito', 'Apuntá con el mouse y picá para donde quieras: cada bloque se raja y se rompe. Cuanto más hondo, mejores minerales, pero hace falta mejor pico. Con la roca que sacás podés hacer escalones y puentes. Llevá antorchas.', 'mina2'); }
    if (this.G) while (Blq.uno() < 34);
  },
  // ---------- minerales: en las paredes de siempre hay pocos y comunes. Los demás están enterrados y aparecen cuando se pica hasta ellos
  COL: { carbon: '#2b2b33', min_hierro: '#a4552f', min_cobre: '#2fa585', min_plomo: '#66708c', min_estano: '#a9a08c', azufre: '#e0c838', bauxita: '#b4502c', min_plata: '#d5dfee', min_oro: '#f0b32c', min_cromo: '#8fb3a6', min_titanio: '#8d93b8', diamante_b: '#9fe4ff', esmeralda: '#25c472', rubi: '#e02a4a' },
  sitios() {
    const S = this.sit = [], SY = this.sitY = [], p = 4.2; for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) {
      const r = Suelo.azar(i + 400, j + 900), x = 2866 + (i + .15 + r() * .7) * p, z = -118 + (j + .15 + r() * .7) * p, h = this.hondo(z), b = r(), g = r() * 6.3, e = r(), u = r(); if (this.borde(x, z)) continue; const v = this.bil(this.v0, x, z), id = i + '_' + j;
      if (v < .55 && v > -.55) { if (b < .15) { const e1 = .6, gx0 = this.bil(this.v0, x + e1, z) - this.bil(this.v0, x - e1, z), gz0 = this.bil(this.v0, x, z + e1) - this.bil(this.v0, x, z - e1), l = Math.hypot(gx0, gz0) || 1; S.push({ k: 'm' + id, t: ['carbon', 'min_hierro', 'min_estano', 'min_cobre'][Math.floor(u * 4)], x: x + gx0 / l * (.12 - v), z: z + gz0 / l * (.12 - v), g, e: .9 + e * .35, d: 0, v: true, golpes: 0 }); } continue; }
    }
    // yacimientos grandes: lejos de las galerías y en otro lugar en cada partida
    const r = azar(this.seg * 7 + 13), Y = this.yac = [], lejos = (x, z) => { let m = 99; for (const q of this.RUTAS) for (let k = 0; k < q.p.length - 1; k++) { const [a, b] = q.p[k], [c, d] = q.p[k + 1], dx = c - a, dz = d - b, t = clamp(((x - 3000 - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(x - 3000 - a - dx * t, z - b - dz * t) - q.r); } for (const [a, b, R] of this.SALAS) m = Math.min(m, Math.hypot(x - 3000 - a, z - b) - R); return m; };
    for (const [t, h0, h1, d0, d1] of [['carbon', 0, .3, 0, 0], ['min_hierro', .05, .35, 0, 2], ['min_cobre', .2, .5, 0, 2], ['min_estano', .2, .5, 0, 3], ['min_plomo', .3, .6, 0, 3], ['azufre', .3, .6, 0, 3], ['min_hierro', .4, .8, 1, 4], ['bauxita', .45, .8, 1, 4], ['min_plata', .45, .8, 1, 5], ['min_cromo', .55, 1, 2, 6], ['min_oro', .5, .8, 2, 6], ['min_oro', .75, 1, 3, 7], ['min_titanio', .7, 1, 4, 8], ['diamante_b', .75, 1, 5, 9]])
      for (let k = 0; k < 400; k++) { const x = 2874 + r() * 252, z = -122 + r() * 248, h = this.hondo(z), l = lejos(x, z); if (h < h0 || h > h1 || l < 5.5 || l > 20 || Y.some(y => Math.hypot(y.x - x, y.z - z) < 15)) continue; Y.push({ t, x, z, d: d0 + r() * (d1 - d0), c: new THREE.Color(this.COL[t]) }); break; }
    Y.forEach((y, k) => { const n = y.t === 'diamante_b' ? 7 : /oro|plata|titanio|cromo/.test(y.t) ? 11 : 15; for (let q = 0; q < n; q++) { const a = q * 2.4 + r(), R = .5 + 3.1 * Math.sqrt(q / n); const g = r(), e = r(); SY.push({ k: `_y${this.seg}_${k}_${q}`, u: 1, y0: k, g, e, x: y.x + Math.cos(a) * R, z: y.z + Math.sin(a) * R }); } y.r = 3.4; y.y = this.base(y.x, y.z) - y.d + (y.d ? 0 : 1); });
    // los hondos: abajo de todo están los mejores
    const r2 = azar(this.seg * 13 + 5); for (const [t, h0, h1, R] of [['min_hierro', 14, 26, 3.6], ['min_cobre', 15, 30, 3.6], ['azufre', 16, 30, 3.2], ['min_estano', 15, 30, 3.4], ['min_plata', 32, 46, 3.3], ['bauxita', 32, 50, 3.6], ['min_plata', 38, 52, 3.4], ['min_cromo', 36, 52, 3.2], ['min_oro', 40, 54, 3], ['min_oro', 54, 70, 3.3], ['min_oro', 62, 80, 3.5], ['min_titanio', 55, 70, 3.3], ['min_titanio', 62, 80, 3.5], ['min_cromo', 56, 76, 3.4], ['diamante_b', 58, 72, 2.1], ['diamante_b', 66, 81, 2.4]]) for (let k = 0; k < 300; k++) { const x = 2876 + r2() * 248, z = -118 + r2() * 242, y = -(h0 + r2() * (h1 - h0)); if (Y.some(q => Math.hypot(q.x - x, (q.y - y) * .7, q.z - z) < 20) || this.bil(this.v0, x, z) > -6 && y > this.base(x, z) - 8) continue; Y.push({ t, x, z, y, r: R, c: new THREE.Color(this.COL[t]) }); break; }
  },
  vetas() {
    if (this.vet) return this.vet; const L = this.vet = []; for (const q of this.sit) { if (this.i(q.x, q.z) < -.6) continue; q.y = this.piso(q.x, q.z); const m = Blq.est(q.x, q.y - .3, q.z), n = Blq.est(q.x, q.y + .5, q.z); if (m === 1 || n === 2 || n === 3) continue; L.push(q); } return L;
  },
  hallado(k) { const V = hist.yaV ||= {}, c = this.seg + ':' + k; if (V[c] || !this.dentro) return; const y = this.yac[k], p = quien(); if (Math.hypot(p.x - y.x, p.z - y.z) > 9) return; V[c] = 1; cartel(`¡Yacimiento de ${OBJ[y.t].nombre.replace(/^Mineral de /, '').toLowerCase()}!`, 3.2, 'bien'); AV.decir('Tito', 'Lo encontraste. Te lo marqué en el mapa de la mina.', 'yaci'); },
  cerca(x, z, R) { const y = quien().y; return this.vetas().filter(q => Math.hypot(q.x - x, q.z - z) < R && (R > 9 || Math.abs(q.y - y) < 2.2) && Suelo.hay(q)); },
  // ---------- luces que deja el jugador
  luz(pone, k, x, z, y) {
    if (!this.LUZ[k] || this.borde(x, z)) return false; const D = this.datos(); y = clamp(Number.isFinite(y) ? y : this.piso(x, z), -86, 12); if (pone) { if (this.luces.length >= 220) return false; const n = Math.round((y + 90) * 10); D.push(3e6 + k + n * 10, Math.round((x - 2860) * 10), Math.round((z + 140) * 10)); this.luces.push({ k, x, z, b: n / 10 - 90 }); }
    else { const ce = (l, X, Z, b) => Math.hypot(X - x, Z - z) < .3 && Math.abs((b ?? this.piso(X, Z)) - y) < 1.5, i = this.luces.findIndex(l => l.k === k && ce(l, l.x, l.z, l.b)); if (i < 0) return false; const l = this.luces.splice(i, 1)[0]; for (let q = 0; q < D.length; q += 3) { const n = D[q] - 3e6; if (D[q] >= 3e6 && D[q] < 1e8 && n % 10 === k && ce(l, D[q + 1] / 10 + 2860, D[q + 2] / 10 - 140, n > 9 ? Math.floor(n / 10) / 10 - 90 : undefined)) { D.splice(q, 3); break; } } }
    this.plano = null; this.dibLuces(); return true;
  },
  dibLuces() {
    const G = this.gL; if (!G) return; G.clear(); for (const l of this.luces) { const L = this.LUZ[l.k], y = Blq.suelo(l.x, l.z, l.b ?? this.piso(l.x, l.z)); if (l.k === 6) { l.b ??= y; l.y = y + 1.7; Hondo.modelo(G, l, y); continue; } const o = Obj3D.hacer(L.i, L.e); l.b = y; l.y = y + 2.5; if (!o) continue; o.position.set(l.x, y + (l.k === 1 ? .72 : .42), l.z); o.traverse(q => { q.castShadow = false; }); G.add(o); }
  },
  buscar(p, mete, he) { Blq.buscar(p, mete, he); },
  // ---------- dibujo
  dibujo() {
    if (this.esc === mundo.esc && this.G) return; this.esc = mundo.esc; if (!this.v || this.de !== hist) this.armar(); const G = this.G = new THREE.Group(); G.visible = this.dentro; mundo.esc.add(G); const rep = t => { t = t.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
    this.tR = { value: this.textura() }; this.tN = { value: rep(R.tex.tierra_n) }; this.mR = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }); this.mR.name = 'mina'; this.mP = this.mR; Blq.preparar(G); Blq.armar();
    // puntales, faroles y vías a lo largo de las galerías
    const P = [], F = this.faroles = []; this.RUTAS.forEach((q, n) => { let ac = 5, af = 9; for (let k = 0; k < q.p.length - 1; k++) { const [a, b] = q.p[k], [c, d] = q.p[k + 1], l = Math.hypot(c - a, d - b), ang = Math.atan2(c - a, d - b); for (let t = 0; t < l; t += .5) { ac += .5; af += .5; const x = 3000 + a + (c - a) * t / l, z = b + (d - b) * t / l, v = this.i(x, z); if (ac >= 10.5 && v < q.r + .7 && v > q.r - .9) { ac = 0; P.push({ x, z, a: ang, w: q.r }); } if (af >= 21 && this.hondo(z) < .24) { af = 0; F.push({ x, z, a: ang }); } } } }); for (const [x, z, r] of this.SALAS) if (r > 9 && this.hondo(z) < .24) F.push({ x: 3000 + x, z, a: 0, r });
    const O = new THREE.Object3D(), mad = material('madera'), I = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; G.add(q); return q; }, cj = (a, b, c) => { const g = new THREE.BoxGeometry(a, b, c); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.75), 3)); return g; };
    const po = I(cj(.34, 1, .34), mad, P.length * 2), tr = I(cj(1, .36, .38), mad, P.length); P.forEach((p, i) => { const s = Math.sin(p.a), c = Math.cos(p.a), H = 3.7; for (const k of [0, 1]) { const w = (k ? 1 : -1) * (p.w - .55), x = p.x + c * w, z = p.z - s * w; O.position.set(x, this.piso(x, z) + H / 2 - .2, z); O.rotation.set(0, p.a, 0); O.scale.set(1, H, 1); O.updateMatrix(); po.setMatrixAt(i * 2 + k, O.matrix); } O.position.set(p.x, this.piso(p.x, p.z) + H - .1, p.z); O.scale.set(p.w * 2, 1, 1); O.updateMatrix(); tr.setMatrixAt(i, O.matrix); });
    this.mF = new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb45a', emissiveIntensity: 7 }); const fo = I(new THREE.SphereGeometry(.16, 14, 10), this.mF, F.length), ca = I(cj(.05, 1, .05), mad, F.length); O.rotation.set(0, 0, 0); F.forEach((f, i) => { const t = this.techo(f.x, f.z), y = f.y = Math.min(t - .6, this.piso(f.x, f.z) + 5); O.position.set(f.x, y, f.z); O.scale.setScalar(1); O.updateMatrix(); fo.setMatrixAt(i, O.matrix); O.position.y = (y + t) / 2; O.scale.set(1, t - y, 1); O.updateMatrix(); ca.setMatrixAt(i, O.matrix); });
    this.gL = new THREE.Group(); G.add(this.gL); this.dibLuces(); this.portal(mad, cj); if (this.dentro) while (Blq.uno() < 26); else Blq.uno();
  },
  textura() { // roca gris con vetas finas, para multiplicar por el color de cada capa
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), I = g.createImageData(512, 512), az = azar(91), H = Float32Array.from({ length: 4096 }, () => az() * 2 - 1), v0 = (x, y, e) => { const u = x / 512 * e, w = y / 512 * e, i = Math.floor(u), k = Math.floor(w), a = (u - i) ** 2 * (3 - 2 * (u - i)), b = (w - k) ** 2 * (3 - 2 * (w - k)), h = (p, q) => H[((p % e + e) % e * 73 + (q % e + e) % e * 151 + e * 37) & 4095]; return (h(i, k) * (1 - a) + h(i + 1, k) * a) * (1 - b) + (h(i, k + 1) * (1 - a) + h(i + 1, k + 1) * a) * b; }, f = (x, y, e) => v0(x, y, e) + .5 * v0(x + 40, y + 77, e * 2) + .25 * v0(x + 11, y + 19, e * 4);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const a = f(x, y, 4), b = f(x, y, 24), d = 1 - Math.abs(f(x + 90, y, 7)), v = clamp(176 + 38 * a + 52 * b - 24 * suave(.95, 1, d), 40, 255), o = (y * 512 + x) * 4; I.data[o] = v; I.data[o + 1] = v * .985; I.data[o + 2] = v * .96; I.data[o + 3] = 255; } g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  },
  // la boca, contra la ladera
  portal(mad, cj) {
    const b = this.boca, g = new THREE.Group(), y = pista.altura(b.x, b.z + 3), add = (G, m, x, h, z, r = 0) => { const q = new THREE.Mesh(G, m); q.position.set(x, h, z); q.rotation.z = r; q.castShadow = q.receiveShadow = true; g.add(q); return q; }; g.position.set(b.x, y, b.z); const pie = mad;
    for (const s of [-1, 1]) { add(cj(.6, 6.4, .6), mad, s * 4.3, 2.9, 1.2); add(cj(.6, 6.4, .6), mad, s * 4.3, 2.9, -.5); add(cj(.4, 3.2, .4), mad, s * 3.4, 4.9, 1.2, s * .8); } add(cj(10.4, .7, .8), mad, 0, 6.2, 1.2); add(cj(10.4, .7, .8), mad, 0, 6.2, -.5); for (let k = 0; k < 4; k++) add(cj(9.4, .22, .9), mad, 0, 6.7, 1.4 - k * .95);
    const ne = new THREE.MeshBasicMaterial({ color: '#030303' }); const o = add(new THREE.PlaneGeometry(8.4, 6.2), ne, 0, 3, -.7); o.castShadow = false; const ro = new THREE.MeshStandardMaterial({ color: '#8b8378', roughness: 1, normalMap: this.tN.value }); const r = azar(61); for (let k = 0; k < 30; k++) { const s = k % 2 ? 1 : -1, G = new THREE.IcosahedronGeometry(1.4 + r() * 1.5, 1), P = G.attributes.position, h = {}; for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)], kk = q.map(v => v.toFixed(2)).join(), e = h[kk] ||= .8 + r() * .4; P.setXYZ(i, q[0] * e, q[1] * e, q[2] * e); } G.computeVertexNormals(); const alto = k > 19; add(G, ro, alto ? (r() - .5) * 13 : s * (6 + r() * 3.4), alto ? 7.6 + r() * 1.6 : r() * 6, alto ? -1.6 - r() * 2 : -1.5 - r() * 2.6).rotation.set(r() * 6, r() * 6, r() * 6); }
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 110; const t = cv.getContext('2d'); t.fillStyle = '#5b3b20'; t.fillRect(0, 0, 512, 110); t.strokeStyle = '#2a1a0c'; t.lineWidth = 10; t.strokeRect(5, 5, 502, 100); t.fillStyle = '#ffd21f'; t.font = 'italic 800 78px "Barlow Condensed",sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText('LA MINA', 256, 60); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; add(new THREE.BoxGeometry(5.2, 1.12, .12), new THREE.MeshStandardMaterial({ map: tx, roughness: .8 }), 0, 6.3, 1.72);
    mundo.esc.add(g); this.gB = g; if (!pista.conBoca) { pista.conBoca = true; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const f = { x: b.x + s * (4.9 + k * .4), z: b.z + 1.2 - k * 1.3, r: .8, y: 1e3 }, q = Math.floor(f.x / 16) * 1000 + Math.floor(f.z / 16); (pista.fijos.get(q) || pista.fijos.set(q, []).get(q)).push(f); } }
  },
  // ---------- luz: la del sol se apaga y las que ya existen pasan a ser faroles. No se agrega ni se saca ninguna
  ambiente(sol, relleno, esc, cielo) {
    cielo.visible = !this.dentro; { const q = !this.dentro && Abuelo.pol && Casa.luz(), P = Abuelo.pol; if (q) { P.position.set(q.x, q.y, q.z); P.distance = 15; P.decay = 1.3; P.intensity = 7 + 9 * (Dia.on ? Dia.nk : 0); P.color.set('#ffd39a'); this.pres = 1; return; } } if (!this.dentro) { const P = Abuelo.pol, nk = Dia.on ? Dia.nk : 0; if (P && Pie.on && nk > .05 && Math.hypot(Pie.x - CASA_AB.cx, Pie.z - CASA_AB.cz) > 26 && !enCiudad(Pie.x, Pie.z, 0)) { P.position.set(Pie.x - Math.sin(Pie.yaw) * .9 + Math.cos(Pie.yaw) * .5, Pie.y + 2.3, Pie.z - Math.cos(Pie.yaw) * .9 - Math.sin(Pie.yaw) * .5); P.distance = 22; P.decay = 1.4; P.intensity = 16 * nk; P.color.set('#ffdcae'); this.pres = 1; return; } if (this.pres) { this.pres = 0; const C = CASA_AB, L = Abuelo.pol; L.position.set(C.cx, pista.altura(C.cx, C.cz) + 2.7, C.cz); L.distance = 13; L.decay = 1.6; L.color.set('#ffce8a'); } return; } sol.intensity = 0; U.uSolCol.value.setRGB(0, 0, 0); relleno.intensity = .07; relleno.color.set('#8fa0b8'); esc.environmentIntensity = .035; esc.fog.color.setRGB(.012, .010, .009); esc.fog.near = 14; esc.fog.far = 105;
    const L = Abuelo.pol, q = quien(); if (L) { const p = Pie.on ? -.9 : 0, a = Pie.on ? Pie.yaw : q.ang; L.position.set(q.x + Math.sin(a) * p + Math.cos(a) * .5, q.y + 2.3, q.z + Math.cos(a) * p - Math.sin(a) * .5); const en = Pie.on && Pie.enMano()?.i, lu = en === 'antorcha' || en === 'farol_mina' || Moch.cuenta('linterna') > 0, pre = q.y > -6.5 ? 1 : 0; L.distance = lu ? 24 : lerp(11, 24, pre); L.decay = 1.5; L.intensity = lu ? 15 : lerp(4.5, 15, pre); L.color.set('#ffdcae'); this.pres = 1; }
  },
  faros(torres, mio, rivales, pone, cam, fMio) {
    const q = quien(), O = [...this.faroles, ...this.luces, ...Cue.luces, ...Asc.L.map(e => e.luz).filter(Boolean)].map(f => ({ f, d: Math.hypot(f.x - q.x - Math.sin(camAng) * 6, f.z - q.z - Math.cos(camAng) * 6) + 3.5 * Math.max(0, Math.abs(f.y - 2.5 - q.y) - 2) })).sort((a, b) => a.d - b.d); [...torres, ...rivales].forEach((l, i) => { const o = O[i]; if (!o) { l.intensity = 0; return; } const f = o.f; if (f.lu) return Cue.faro(l, f, o.d); l.position.set(f.x, f.y + .8, f.z); l.target.position.set(f.x + .01, f.y - 8, f.z); l.angle = 1.3; l.distance = f.k ? this.LUZ[f.k].d : f.r ? 40 : 28; l.color.set('#ffc27a'); l.intensity = (f.k ? this.LUZ[f.k].k : f.r ? 260 : 80) * suave(70, 45, o.d); }); mio.intensity = this.en(yo.x) ? fMio * .45 : 0; if (mio.intensity) pone(mio, yo);
  },
  // ---------- mapa
  mapa() { if (this.plano && Math.abs((Blq.yP ?? 0) - quien().y) < 3) return this.plano; const n = 560, c = this.plano = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = this.i(this.ox + i / 2, this.oz + j / 2), o = (j * n + i) * 4, h = j / n; const [r, a, b] = v > .4 ? [lerp(196, 120, h), lerp(170, 104, h), lerp(132, 116, h)] : v > -.3 ? [24, 20, 18] : [62, 54, 48]; I.data[o] = r; I.data[o + 1] = a; I.data[o + 2] = b; I.data[o + 3] = 255; } g.putImageData(I, 0, 0); Blq.plano(g, n); return c; },
  pintarMapa(g) { this.pinta0(g); for (const l of this.luces) { g.fillStyle = '#ffce6a'; g.beginPath(); g.arc(l.x, l.z, 1.5, 0, 7); g.fill(); } const V = hist.yaV || {}; this.yac.forEach((y, k) => { if (!V[this.seg + ':' + k] && !(Crea.on && hist.verYac)) return; g.fillStyle = '#' + y.c.getHexString(); g.strokeStyle = '#fff'; g.lineWidth = .8; g.beginPath(); g.moveTo(y.x, y.z - 4); g.lineTo(y.x + 4, y.z); g.lineTo(y.x, y.z + 4); g.lineTo(y.x - 4, y.z); g.closePath(); g.fill(); g.stroke(); }); },
  pinta0(g) { g.fillStyle = '#3e3630'; g.fillRect(this.ox - 400, -540, 1080, 1080); g.drawImage(this.mapa(), this.ox, this.oz, 280, 280); }
};
