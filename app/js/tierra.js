// TIERRA QUE CAMBIA: arena, barro y nieve se hunden donde pasa una rueda, se corren a los costados y quedan así.
// Es una capa fina de alturas (un punto cada 25 cm de juego) encima del relieve, guardada por baldosas que se crean recién cuando algo las toca.
// La usan la física, el dibujo y, más adelante, las palas y las máquinas.
const Tierra = {
  c: .25, T: 64, L: 16, O: 1632, M: 204, n: 0, q: [], on: false, act: new Map(), pint: new Map(), suc: new Set(), base: null, p: null, t: 0,
  // hondo: cuánto baja una pasada; rep: pendiente que aguanta sin desmoronarse; suelta: cuánto cava una rueda que patina
  MAT: [null, { hondo: .15, rep: .66, suelta: 1, tope: .5 }, { hondo: .19, rep: 1.0, suelta: .8, tope: .5 }, { hondo: .12, rep: .95, suelta: .5, tope: .35 }],
  usar(pista, base) { this.p = pista; this.base = base; this.on = true; this.vaciar(); },
  vaciar() { this.q = new Array(this.M * this.M); this.n = 0; this.act.clear(); this.pint.clear(); this.suc.clear(); this.todo = true; },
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
    const ti = i >> 6, tj = j >> 6; if (ti < 0 || tj < 0 || ti >= this.M || tj >= this.M) return 0; const k = tj * this.M + ti; let t = this.q[k]; if (!t) { t = this.q[k] = new Float32Array(4096); this.n++; } const o = (j & 63) << 6 | i & 63, a = t[o], b = Math.max(min, Math.min(max, a + v)); t[o] = b; this.suc.add(k); return b - a;
  },
  marca(i0, j0, i1, j1) { // zona para volver a dibujar y para que se desmorone
    for (let j = j0 >> 3; j <= j1 >> 3; j++) for (let i = i0 >> 3; i <= i1 >> 3; i++) { const k = j * 2048 + i; this.act.set(k, 14); this.pint.set(k, 1); }
  },
  // pozo redondo con borde levantado, para las explosiones. Solo en suelo blando
  pozo(x, z, r, h) { if (!this.on || !this.tipo(x, z)) return; const c = this.c, i0 = Math.floor((x + this.O - r * 1.5) / c), i1 = Math.ceil((x + this.O + r * 1.5) / c), j0 = Math.floor((z + this.O - r * 1.5) / c), j1 = Math.ceil((z + this.O + r * 1.5) / c); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(i * c - this.O - x, j * c - this.O - z) / r; if (d < 1.5) this.suma(i, j, d < 1 ? -h * (1 - d * d) : h * .5 * Math.sin((d - 1) * 6.28) * (1.5 - d) * 2); } this.marca(i0, j0, i1, j1); },
  // una rueda: rumbo (ux, uz), medio ancho, avance desde la última vez, cuánto patinó, y peso relativo (1 = kart, 3 = camión)
  rueda(x, z, ux, uz, an, avance, patin, peso, mat) {
    const m = this.MAT[mat]; if (!m) return; const R = an + .6, c = .25, O = this.O, i0 = Math.floor((x - R + O) * 4), i1 = Math.ceil((x + R + O) * 4), j0 = Math.floor((z - R + O) * 4), j1 = Math.ceil((z + R + O) * 4), P = m.hondo * Math.pow(peso, .62), PM = Math.min(1.1, P * 2), av = Math.min(1, avance / .3), cav = Math.min(.05, Math.abs(patin) * .012 * m.suelta), sg = Math.sign(patin) || 1; let sac = 0, tir = 0, wb = 0, wa = 0; const B = this.B ||= new Float32Array(1024), A = this.A ||= new Float32Array(1024); let n = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++, n++) {
      const dx = i * c - O - x, dz = j * c - O - z, u = dx * ux + dz * uz, l = Math.abs(dx * uz - dz * ux); B[n] = A[n] = 0;
      const w = (1 - suave(an - .06, an + .12, l)) * (1 - suave(.16, .36, Math.abs(u)));
      if (w > .01) { const d = this.lee(i, j); let q = 0; if (d > -P) q = (d + P) * av * w * .8; else if (d > -PM) q = .010 * av * w * (1 + d / PM) * peso; if (cav && d > -m.tope * Math.min(2, Math.sqrt(peso))) { const e = cav * w; tir -= this.suma(i, j, -e); } if (q > 1e-5) sac -= this.suma(i, j, -q); }
      const b = suave(an + .02, an + .2, l) * (1 - suave(an + .3, an + .56, l)) * (1 - suave(.2, .45, Math.abs(u))); if (b > .02) { B[n] = b; wb += b; }
      const a = (1 - suave(an, an + .3, l)) * suave(.3, .5, -u * sg) * (1 - suave(.65, .85, -u * sg)); if (cav && a > .02) { A[n] = a; wa += a; }
    }
    if (sac + tir < 1e-5) return; n = 0; const kb = wb ? (sac * .72 + tir * .3) / wb : 0, ka = wa ? tir * .6 / wa : 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++, n++) { const v = B[n] * kb + A[n] * ka; if (v > 1e-5) this.suma(i, j, v, -2, Math.max(.16 * Math.sqrt(peso), this.lee(i, j))); }
    this.marca(i0, j0, i1, j1);
  },
  // el paragolpes contra una pared de arena: se la lleva por delante. Devuelve el volumen movido
  empuja(x, z, ux, uz, an, tope) {
    const c = .25, O = this.O, R = an + .5, i0 = Math.floor((x - R + O) * 4), i1 = Math.ceil((x + R + O) * 4), j0 = Math.floor((z - R + O) * 4), j1 = Math.ceil((z + R + O) * 4); let V = 0, W = 0;
    for (const f of [0, 1]) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const X = i * c - O, Z = j * c - O, dx = X - x, dz = Z - z, u = dx * ux + dz * uz, l = Math.abs(dx * uz - dz * ux);
      if (!f) { if (l > an || u < -.4 || u > .35) continue; const s = this.base(X, Z) + this.lee(i, j) - tope; if (s > 0) V -= this.suma(i, j, -Math.min(s, .3) * .55); } else { const w = (1 - suave(an, an + .5, l)) * suave(.3, .5, u); if (w > .02) W += w; }
    }
    if (V > 1e-4 && W) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = i * c - O, Z = j * c - O, dx = X - x, dz = Z - z, u = dx * ux + dz * uz, l = Math.abs(dx * uz - dz * ux), w = (1 - suave(an, an + .5, l)) * suave(.3, .5, u); if (w > .02) this.suma(i, j, V * .8 * w / W); }
    if (V > 1e-4) this.marca(i0 - 2, j0 - 2, i1 + 2, j1 + 2); return V;
  },
  // lo que quedó más parado de lo que aguanta se desmorona, de a poco
  paso(dt) {
    if (!this.on) return; this.t += dt; if (this.t < 1 / 30) return; this.t = 0; if (!this.act.size) return; const c = .25, O = this.O; let tope = 160;
    for (const [k, v] of this.act) {
      if (!tope--) break; const bi = k & 2047, bj = k >> 11, i0 = bi << 3, j0 = bj << 3, m = this.MAT[this.tipo((i0 + 4) * c - O, (j0 + 4) * c - O) || 1]; let mov = 0, b = this.bs ||= new Float32Array(81);
      for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) b[j * 9 + i] = this.base((i0 + i) * c - O, (j0 + j) * c - O);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) for (const h of [0, 1]) { const o = j * 9 + i, o2 = h ? o + 9 : o + 1, i2 = i0 + i + (h ? 0 : 1), j2 = j0 + j + h, db = b[o] - b[o2], g = db + this.lee(i0 + i, j0 + j) - this.lee(i2, j2), e = Math.abs(g) - Math.max(m.rep * c, Math.abs(db) + .015); if (e > .004) { const q = Math.min(.05, e * .22) * Math.sign(g); this.suma(i0 + i, j0 + j, -q); this.suma(i2, j2, q); mov = Math.max(mov, e); } }
      if (mov > .012) { this.act.set(k, 14); for (const q of [k, k + 1, k - 1, k + 2048, k - 2048]) { this.pint.set(q, 1); if (!this.act.has(q)) this.act.set(q, 6); } } else if (v <= 1) this.act.delete(k); else this.act.set(k, v - 1); if (mov) this.pint.set(k, 1);
    }
  },
  // ---------- se guarda aparte de la partida, baldosa por baldosa
  nom() { return Crea.on ? 'kc-tierra2-c' : 'kc-tierra2'; }, // la 2 es la del mapa grande; la primera vez se pasan las huellas de la vieja
  db(n = this.nom()) { return (this._db ||= {})[n] ||= new Promise((ok, mal) => { const r = indexedDB.open(n, 1); r.onupgradeneeded = () => r.result.createObjectStore('t'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); },
  async guardar() { if (!this.suc.size || !this.fija) return; const L = [...this.suc]; this.suc.clear(); try { const S = (await this.db()).transaction('t', 'readwrite').objectStore('t'); for (const k of L) { const t = this.q[k]; if (!t) continue; const b = new Int16Array(4096); for (let i = 0; i < 4096; i++) b[i] = Math.round(t[i] * 1024); S.put(b, k); } if (this.pasa) { Guardado.escribir('tierra2' + this.pasa, { ok: 1 }); this.pasa = ''; } } catch { this.fija = false; } },
  async cargar() { this.fija = false; const q0 = this.q; try { const lee = async n => { const S = (await this.db(n)).transaction('t').objectStore('t'); return Promise.all([S.getAllKeys(), S.getAll()].map(r => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = mal; }))); }, nom = this.nom(); let [K, V] = await lee(nom), vieja = false; if (!K.length && !Guardado.leer('tierra2' + nom, {}).ok) { [K, V] = await lee(nom.replace('tierra2', 'tierra')); vieja = true; } if (q0 !== this.q) return; this.pasa = vieja && K.length ? nom : ''; K.forEach((k, i) => { if (vieja) k = (Math.floor(k / 136) + 34) * 204 + k % 136 + 34; if (this.q[k]) return; if (vieja) this.suc.add(k); const t = this.q[k] = new Float32Array(4096); for (let j = 0; j < 4096; j++) t[j] = V[i][j] / 1024; this.n++; }); this.todo = true; this.fija = true; } catch { } },
  async borrarTodo() { this.vaciar(); Guardado.escribir('tierra2' + this.nom(), { ok: 1 }); try { (await this.db()).transaction('t', 'readwrite').objectStore('t').clear(); } catch { } }
};
