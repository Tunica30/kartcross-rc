// TIERRA QUE CAMBIA: arena, barro y nieve se hunden donde pasa una rueda, se corren a los costados y quedan así.
// Es una capa fina de alturas (un punto cada 25 cm de juego) encima del relieve, guardada por baldosas que se crean recién cuando algo las toca.
// La usan la física, el dibujo y, más adelante, las palas y las máquinas.
const Tierra = {
  c: .25, T: 64, L: 16, O: 1632, M: 204, n: 0, q: [], on: false, act: new Map(), pint: new Map(), suc: new Set(), base: null, p: null, t: 0,
  // hondo: cuánto baja una pasada; rep: pendiente que aguanta sin desmoronarse; suelta: cuánto cava una rueda que patina
  MAT: [null, { hondo: .15, rep: .66, suelta: 1, tope: .5 }, { hondo: .19, rep: 1.0, suelta: .8, tope: .5 }, { hondo: .12, rep: .95, suelta: .5, tope: .35 }, { rep: .92, corte: 2.6 }], // el 4 es la tierra firme que removieron las máquinas: suelta aguanta menos, y un corte en el cerro queda casi parado (corte)
  ABAJO: -20, ARRIBA: 20, // hasta dónde se puede cavar o rellenar
  usar(pista, base) { this.p = pista; this.base = base; this.on = true; this.vaciar(); },
  vaciar() { this.q = new Array(this.M * this.M); this.n = 0; this.act.clear(); this.pint.clear(); this.suc.clear(); this.mat.clear(); this.sucM = false; this.todo = true; },
  // material blando en un punto: 0 firme, 1 arena, 2 barro, 3 nieve
  tipo(x, z) { const p = this.p; if (!p) return 0; const s = p.suelo(x, z); if (s === 2) return 1; if (s === 5) return 3; if (s === 4 || s === 3) return 0; return p.humedo(x, z) > .55 ? 2 : 0; },
  lee(i, j) { const t = this.q[(j >> 6) * this.M + (i >> 6)]; return t ? t[(j & 63) << 6 | i & 63] : 0; },
  en(x, z) {
    if (!this.n) return 0; const u = (x + this.O) * 4, v = (z + this.O) * 4, i = Math.floor(u), j = Math.floor(v), a = i & 63, b = j & 63, k = (j >> 6) * this.M + (i >> 6), f = u - i, g = v - j;
    if (a < 63 && b < 63) { const t = this.q[k]; if (!t) return 0; const o = b << 6 | a; return (t[o] * (1 - f) + t[o + 1] * f) * (1 - g) + (t[o + 64] * (1 - f) + t[o + 65] * f) * g; }
    return (this.lee(i, j) * (1 - f) + this.lee(i + 1, j) * f) * (1 - g) + (this.lee(i, j + 1) * (1 - f) + this.lee(i + 1, j + 1) * f) * g;
  },
  tocada(x, z) { if (!this.n) return false; const i = Math.floor((x + this.O) / 16), j = Math.floor((z + this.O) / 16); return !!this.q[j * this.M + i]; },
  suma(i, j, v, min = -2, max = 2) { // devuelve lo que cambió de verdad
    const ti = i >> 6, tj = j >> 6; if (ti < 0 || tj < 0 || ti >= this.M || tj >= this.M) return 0; const k = tj * this.M + ti; let t = this.q[k]; if (!t) { t = this.q[k] = new Float32Array(4096); this.n++; } const o = (j & 63) << 6 | i & 63, a = t[o], b = v < 0 ? Math.max(Math.min(a, min), a + v) : Math.min(Math.max(a, max), a + v); t[o] = b; this.suc.add(k); return b - a;
  },
  marca(i0, j0, i1, j1) { // zona para volver a dibujar y para que se desmorone
    for (let j = j0 >> 3; j <= j1 >> 3; j++) for (let i = i0 >> 3; i <= i1 >> 3; i++) { const k = j * 2048 + i; this.act.set(k, 14); this.pint.set(k, 1); }
  },
  // pozo redondo con borde levantado, para las explosiones. Solo en suelo blando
  pozo(x, z, r, h) { if (!this.on || !this.tipo(x, z)) return; const c = this.c, i0 = Math.floor((x + this.O - r * 1.5) / c), i1 = Math.ceil((x + this.O + r * 1.5) / c), j0 = Math.floor((z + this.O - r * 1.5) / c), j1 = Math.ceil((z + this.O + r * 1.5) / c); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i * c - this.O - x, j * c - this.O - z) / r; if (d < 1.5) this.suma(i, j, d < 1 ? -h * (1 - d * d) : h * .5 * Math.sin((d - 1) * 6.28) * (1.5 - d) * 2); } this.marca(i0, j0, i1, j1); },
  // una rueda: rumbo (ux, uz), medio ancho, avance desde la última vez, cuánto patinó, y peso relativo (1 = kart, 3 = camión)
  rueda(x, z, ux, uz, an, avance, patin, peso, mat) {
    const m = this.MAT[mat]; if (!m) return; const R = an + .6, c = .25, O = this.O, i0 = Math.floor((x - R + O) * 4), i1 = Math.ceil((x + R + O) * 4), j0 = Math.floor((z - R + O) * 4), j1 = Math.ceil((z + R + O) * 4), P = m.hondo * Math.pow(peso, .62), PM = Math.min(1.1, P * 2), av = Math.min(1, avance / .3), cav = Math.min(.05, Math.abs(patin) * .012 * m.suelta), sg = Math.sign(patin) || 1; let sac = 0, tir = 0, wb = 0, wa = 0; let ref = (this.lee(i0, j0) + this.lee(i1, j0) + this.lee(i0, j1) + this.lee(i1, j1)) / 4; if (Math.abs(ref) < .7) ref = 0; const B = this.B ||= new Float32Array(1024), A = this.A ||= new Float32Array(1024); let n = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++, n++) {
      const dx = i * c - O - x, dz = j * c - O - z, u = dx * ux + dz * uz, l = Math.abs(dx * uz - dz * ux); B[n] = A[n] = 0;
      const w = (1 - suave(an - .06, an + .12, l)) * (1 - suave(.16, .36, Math.abs(u)));
      if (w > .01) { const d = this.lee(i, j) - ref; let q = 0; if (d > -P) q = (d + P) * av * w * .8; else if (d > -PM) q = .010 * av * w * (1 + d / PM) * peso; if (cav && d > -m.tope * Math.min(2, Math.sqrt(peso))) { const e = cav * w; tir -= this.suma(i, j, -e); } if (q > 1e-5) sac -= this.suma(i, j, -q); }
      const b = suave(an + .02, an + .2, l) * (1 - suave(an + .3, an + .56, l)) * (1 - suave(.2, .45, Math.abs(u))); if (b > .02) { B[n] = b; wb += b; }
      const a = (1 - suave(an, an + .3, l)) * suave(.3, .5, -u * sg) * (1 - suave(.65, .85, -u * sg)); if (cav && a > .02) { A[n] = a; wa += a; }
    }
    if (sac + tir < 1e-5) return; n = 0; const kb = wb ? (sac * .72 + tir * .3) / wb : 0, ka = wa ? tir * .6 / wa : 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++, n++) { const v = B[n] * kb + A[n] * ka; if (v > 1e-5) this.suma(i, j, v, -2, ref + .16 * Math.sqrt(peso)); }
    this.marca(i0, j0, i1, j1);
  },
  // el paragolpes contra una pared de arena: se la lleva por delante. Devuelve el volumen movido
  empuja(x, z, ux, uz, an, tope) {
    const c = .25, O = this.O, R = an + .5, i0 = Math.floor((x - R + O) * 4), i1 = Math.ceil((x + R + O) * 4), j0 = Math.floor((z - R + O) * 4), j1 = Math.ceil((z + R + O) * 4); let V = 0, W = 0;
    for (const f of [0, 1]) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const X = i * c - O, Z = j * c - O, dx = X - x, dz = Z - z, u = dx * ux + dz * uz, l = Math.abs(dx * uz - dz * ux);
      if (!f) { if (l > an || u < -.4 || u > .35) continue; const s = this.base(X, Z) + this.lee(i, j) - tope; if (s > 0) V -= this.suma(i, j, -Math.min(s, .3) * .55, this.ABAJO); } else { const w = (1 - suave(an, an + .5, l)) * suave(.3, .5, u); if (w > .02) W += w; }
    }
    if (V > 1e-4 && W) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = i * c - O, Z = j * c - O, dx = X - x, dz = Z - z, u = dx * ux + dz * uz, l = Math.abs(dx * uz - dz * ux), w = (1 - suave(an, an + .5, l)) * suave(.3, .5, u); if (w > .02) this.suma(i, j, V * .8 * w / W, -2, this.ARRIBA); }
    if (V > 1e-4) this.marca(i0 - 2, j0 - 2, i1 + 2, j1 + 2); return V;
  },
  // ---------- máquinas
  piedra(x, z) { const b = this.base; return Math.hypot(b(x + .7, z) - b(x - .7, z), b(x, z + .7) - b(x, z - .7)) / 1.4 > .8; },
  // qué material hay en un punto y cómo se porta: peso (kilos por volumen, 1 = tierra), blando (qué tan rápido entra el balde) y rep (pendiente que aguanta suelto)
  CLASE: { tierra: { n: 'Tierra', peso: 1, blando: 1, rep: .92 }, arena: { n: 'Arena', peso: 1.05, blando: 1.9, rep: .62 }, barro: { n: 'Barro', peso: 1.25, blando: 1.6, rep: .42 }, nieve: { n: 'Nieve', peso: .35, blando: 2.4, rep: .8 }, piedra: { n: 'Piedra', peso: 1.5, blando: .32, rep: 1.15 } },
  mat: new Map(), // por bloque de 2 x 2: material volcado y cuánto se apisonó (0 a 1)
  clase(x, z) { const b = this.mat.get(this.bloque(x, z)); if (b && this.en(x, z) > .15) return b[0]; const t = this.tipo(x, z); return t ? ['', 'arena', 'barro', 'nieve'][t] : this.piedra(x, z) ? 'piedra' : 'tierra'; },
  bloque(x, z) { return Math.floor((z + this.O) / 2) * 2048 + Math.floor((x + this.O) / 2); },
  // una rueda pesada pasa por tierra suelta: la baja un poco y la deja firme
  apisona(x, z, an, d, peso) { const k = this.bloque(x, z), b = this.mat.get(k); if (!b || b[1] >= 1 || b[0] === 'piedra') return; b[1] = Math.min(1, b[1] + d * peso * .035); this.sucM = true; const i0 = Math.round((x - an + this.O) * 4), i1 = Math.round((x + an + this.O) * 4), j0 = Math.round((z - an + this.O) * 4), j1 = Math.round((z + an + this.O) * 4); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = this.lee(i, j); if (h > .1) this.suma(i, j, -Math.min(.03, h * .012 * d * peso), this.ABAJO); } this.marca(i0, j0, i1, j1); },
  // por qué no se puede tocar el suelo acá; vacío si se puede
  veda(x, z) { const p = this.p; if (!this.on || Math.abs(x) > p.borde - 14 || Math.abs(z) > p.borde - 14) return 'Acá no se puede excavar'; if (enCiudad(x, z, 6) || enPueblo(x, z, 6)) return 'Dentro de la ciudad no se puede excavar'; if (enPistaAvion(x, z) || Asfalto.en(x, z) || p.enRuta(x, z)) return 'Es un camino: no se puede romper'; if (Math.hypot(x - CASA_AB.x, z - CASA_AB.z) < 34) return 'El terreno del abuelo no se toca'; if (Math.hypot(x - DRAGON.x, z - DRAGON.z) < DRAGON.r + 20) return 'Acá la roca no se deja romper'; if (Math.hypot(x - Mina.boca.x, z - Mina.boca.z) < 26) return 'Tan cerca de la mina se puede derrumbar'; return ''; },
  // saca tierra en un círculo, sin bajar de la altura `piso`. Devuelve el volumen
  cava(x, z, r, prof, tope, piso = -1e9) {
    const c = .25, O = this.O, i0 = Math.floor((x - r + O) * 4), i1 = Math.ceil((x + r + O) * 4), j0 = Math.floor((z - r + O) * 4), j1 = Math.ceil((z + r + O) * 4); let S = 0; const q = [];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = i * c - O, Z = j * c - O, d = Math.hypot(X - x, Z - z) / r; if (d >= 1) continue; const h = Math.min(prof * (1 - d * d * d), this.base(X, Z) + this.lee(i, j) - (piso.call ? piso(X, Z) : piso)); if (h > 0) { q.push(i, j, h); S += h; } }
    if (S < 1e-4) return 0; const k = Math.min(1, tope / (S * c * c)); let V = 0; for (let n = 0; n < q.length; n += 3) V -= this.suma(q[n], q[n + 1], -q[n + 2] * k, this.ABAJO); this.marca(i0 - 2, j0 - 2, i1 + 2, j1 + 2); return V * c * c;
  },
  // suelta tierra en un círculo. Devuelve lo que entró
  vuelca(x, z, r, vol, cl = 'tierra') {
    const c = .25, O = this.O, i0 = Math.floor((x - r + O) * 4), i1 = Math.ceil((x + r + O) * 4), j0 = Math.floor((z - r + O) * 4), j1 = Math.ceil((z + r + O) * 4); let S = 0, V = 0; const w = (i, j) => Math.max(0, 1 - Math.hypot(i * c - O - x, j * c - O - z) / r);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) S += w(i, j); if (!S) return 0; for (let a = -r * .8; a <= r * .8; a += 1) for (let b = -r * .8; b <= r * .8; b += 1) { const q = this.bloque(x + a, z + b), m = this.mat.get(q); if (!m) this.mat.set(q, [cl, 0]); else { m[0] = cl; m[1] = Math.max(0, m[1] - .1); } } this.sucM = true; const k = vol / (S * c * c); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = w(i, j) * k; if (h > 0) V += this.suma(i, j, h, -2, this.ARRIBA); } this.marca(i0 - 2, j0 - 2, i1 + 2, j1 + 2); return V * c * c;
  },
  // la cuchilla de la pala: corta todo lo que pasa de un plano (y + pendiente) en una franja, lo carga, y lo que no entra lo empuja adelante
  // pe: pendiente del corte. Devuelve [lo que entró al balde, lo que empujó, lo que quedó sin cortar en el filo]
  cuchilla(x, z, ux, uz, an, y0, tope, dt, llena = 0, pe = 0) {
    const kT = 1 - Math.exp(-dt * 9 * this.CLASE[this.clase(x, z)].blando), kP = 1 - Math.exp(-dt * 3), c = .25, O = this.O, R = an + 2.2;
    const i0 = Math.floor((x - R + O) * 4), i1 = Math.ceil((x + R + O) * 4), j0 = Math.floor((z - R + O) * 4), j1 = Math.ceil((z + R + O) * 4), C = [], A = [], R0 = []; // C: lo que corta; A: adelante, donde empuja; R0: pocitos de atrás, que se rellenan con lo que lleva
    let V = 0, rs = 0, re = 0, mon = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const X = i * c - O, Z = j * c - O, dx = X - x, dz = Z - z, u = dx * ux + dz * uz, l = Math.abs(dx * uz - dz * ux); if (l > an || u < -2.1 || u > .9) continue;
      const s = this.base(X, Z) + this.lee(i, j) - y0 - pe * Math.min(u, .3);
      if (u >= .3) { A.push(i, j); mon += s; continue; }
      if (s > (u <= -.5 ? .04 : .01)) { const k = u > -.5 && this.piedra(X, Z) ? kP : kT, q = Math.min(s, 1.2) * k; C.push(i, j, q); V += q; if (u < -.1 && u > -.6) rs = Math.max(rs, s - q); }
      else if (u <= -.5 && u > -1.3 && s < -.03 && s > -.7) { const q = -s * (1 - Math.exp(-dt * 7)); R0.push(i, j, q); re += q; }
    }
    V *= c * c; re *= c * c; const W = A.length / 2, emp = W && mon / W < .9 ? 9 * dt : 0, f = V > 0 ? Math.min(1, (tope + emp) / V) : 0; // con el balde lleno solo empuja un poco: no arma torres
    for (let n = 0; n < C.length; n += 3) this.suma(C[n], C[n + 1], -C[n + 2] * f, this.ABAJO);
    V *= f; if (re > 1e-5) { const q = Math.min(1, (llena + V) / re); for (let n = 0; n < R0.length; n += 3) this.suma(R0[n], R0[n + 1], R0[n + 2] * q, -2, this.ARRIBA); re *= q; }
    const e = Math.min(V - re, tope), m = Math.max(0, V - re - e); if (m > 1e-5) for (let n = 0; n < A.length; n += 2) this.suma(A[n], A[n + 1], m / (W * c * c), -2, this.ARRIBA);
    if (V > 1e-5 || re > 1e-5) this.marca(i0, j0, i1, j1); return [e, m, rs];
  },
  // lo que quedó más parado de lo que aguanta se desmorona, de a poco
  paso(dt) {
    if (!this.on) return; this.t += dt; if (this.t < 1 / 30) return; this.t = 0; if (!this.act.size) return; const c = .25, O = this.O; let tope = 160;
    for (const [k, v] of this.act) {
      if (!tope--) break; const bi = k & 2047, bj = k >> 11, i0 = bi << 3, j0 = bj << 3, m = this.MAT[this.tipo((i0 + 4) * c - O, (j0 + 4) * c - O) || 4]; const sl = this.mat.get(k), rS = sl && this.lee(i0 + 4, j0 + 4) > .1 ? this.CLASE[sl[0]].rep * (1 + .35 * sl[1]) : m.rep; let mov = 0, b = this.bs ||= new Float32Array(81);
      for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) b[j * 9 + i] = this.base((i0 + i) * c - O, (j0 + j) * c - O);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) for (let h = 0; h < 4; h++) { const i1 = i0 + i + (h === 3 ? 1 : 0), j1 = j0 + j, i2 = i0 + i + (h === 0 || h === 2 ? 1 : 0), j2 = j0 + j + (h ? 1 : 0), o = (j1 - j0) * 9 + i1 - i0, o2 = (j2 - j0) * 9 + i2 - i0, db = b[o] - b[o2], l1 = this.lee(i1, j1), l2 = this.lee(i2, j2), g = db + l1 - l2, e = Math.abs(g) - Math.max((m.corte && Math.min(l1, l2) < -.1 && Math.max(l1, l2) < .1 ? m.corte : rS) * c * (h > 1 ? 1.414 : 1), Math.abs(db) + .015); if (e > .004) { const q = Math.min(.14, e * .22) * Math.sign(g); this.suma(i1, j1, -q, -20, 20); this.suma(i2, j2, q, -20, 20); mov = Math.max(mov, e); } }
      if (mov > .012) { this.act.set(k, 14); for (const q of [k, k + 1, k - 1, k + 2048, k - 2048]) { this.pint.set(q, 1); if (!this.act.has(q)) this.act.set(q, 6); } } else if (v <= 1) this.act.delete(k); else this.act.set(k, v - 1); if (mov) this.pint.set(k, 1);
    }
  },
  // ---------- se guarda aparte de la partida, baldosa por baldosa
  nom() { return Crea.on ? 'kc-tierra2-c' : 'kc-tierra2'; }, // la 2 es la del mapa grande; la primera vez se pasan las huellas de la vieja
  db(n = this.nom()) { return (this._db ||= {})[n] ||= new Promise((ok, mal) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); },
  async guardar() { if (!this.suc.size && !this.sucM || !this.fija) return; const L = [...this.suc]; this.suc.clear(); try { const S = (await this.db()).transaction('t', 'readwrite').objectStore('t'); if (this.sucM) { this.sucM = false; S.put([...this.mat], 'm'); } for (const k of L) { const t = this.q[k]; if (!t) continue; const b = new Int16Array(4096); for (let i = 0; i < 4096; i++) b[i] = Math.round(t[i] * 1024); S.put(b, k); } if (this.pasa) { Guardado.escribir('tierra2' + this.pasa, { ok: 1 }); this.pasa = ''; } } catch { this.fija = false; } },
  async cargar() { this.fija = false; const q0 = this.q; try { const lee = async n => { const S = (await this.db(n)).transaction('t').objectStore('t'); return Promise.all([S.getAllKeys(), S.getAll()].map(r => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = mal; }))); }, nom = this.nom(); let [K, V] = await lee(nom), vieja = false; if (!K.length && !Guardado.leer('tierra2' + nom, {}).ok) { [K, V] = await lee(nom.replace('tierra2', 'tierra')); vieja = true; } if (q0 !== this.q) return; this.pasa = vieja && K.length ? nom : ''; K.forEach((k, i) => { if (k === 'm') { this.mat = new Map(V[i]); return; } if (vieja) k = (Math.floor(k / 136) + 34) * 204 + k % 136 + 34; if (this.q[k]) return; if (vieja) this.suc.add(k); const t = this.q[k] = new Float32Array(4096); for (let j = 0; j < 4096; j++) t[j] = V[i][j] / 1024; this.n++; }); this.todo = true; this.fija = true; } catch { } },
  async borrarTodo() { this.vaciar(); Guardado.escribir('tierra2' + this.nom(), { ok: 1 }); try { (await this.db()).transaction('t', 'readwrite').objectStore('t').clear(); } catch { } }
};
