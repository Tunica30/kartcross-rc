// GENTE: caminan por las veredas de la ciudad, se paran a charlar y saltan a un costado si un auto se les viene encima.
const ROPA_G = ['#b8256b', '#3a93c9', '#d8a514', '#4c8c3a', '#c74a22', '#e8e4da', '#2c3440', '#7c4fb0', '#74b9e8', '#f1f1ee', '#8a5a3a', '#1f5f56'], JEAN_G = ['#ffffff', '#c9b48e', '#6c7078', '#a9c0e8', '#4a4440'], PIEL_G = ['#ffffff', '#b9927c', '#f3d5c0', '#8c6a58', '#f0d8c8'], PELO_G = ['#ffffff', '#5a4630', '#d9b56a', '#1c1a1a', '#9a4a24', '#b9b6b0'], GORRA_G = ['#1f2126', '#e8e6df', '#b2222a', '#23407c', '#3f7d4a'];
class Gente {
  constructor(pista, esc, cal) {
    Object.assign(this, { pista, L: [], max: (op.liv ? 70 : [60, 90, 130, 160][cal]), tope: 0, t: 0, O: new THREE.Object3D(), M: [] }); this.G = new THREE.Group(); esc.add(this.G); const N = Math.max(this.max, 150), c = new THREE.Color(); this.tope = N;
    // el paso: piernas y brazos van y vienen según la fase de cada uno (x) y cuánto se mueve (y)
    const mat = n => parche((q => { q.name = n + 'G'; return q; })(new (material(n).constructor)().copy(material(n))), { clave: 'gente', vp: 'attribute vec2 aPaso;', v: `{float s=sign(position.x),f=sin(aPaso.x)*s,y=position.y,k=clamp((5.-y)/4.6,0.,1.),b=smoothstep(.98,1.2,abs(position.x))*step(4.3,y)*clamp((9.-y)/4.2,0.,1.);transformed.z+=(f*k*1.9-f*b*1.7)*aPaso.y;transformed.y+=(max(0.,cos(aPaso.x)*s)*k*.75+abs(cos(aPaso.x))*.18*step(2.,y))*aPaso.y;}` });
    for (const k of 'ABCD') { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); a.setUsage(THREE.DynamicDrawUsage); const F = { a, n: 0, L: R.mod['gente' + k].map(({ geo, m }) => { const g = geo.clone(); g.setAttribute('aPaso', a); const q = new THREE.InstancedMesh(g, mat(m), N); q.que = m; q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.count = 0; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.setColorAt(0, c); this.G.add(q); return q; }) }; this.M.push(F); }
    this.B = []; MANZANAS.forEach((f, j) => f.forEach((t, i) => { const e = t === 'edif'; this.B.push({ x: (CIUDAD.X[i] + CIUDAD.X[i + 1]) / 2, z: (CIUDAD.Z[j] + CIUDAD.Z[j + 1]) / 2, a: e ? 22.15 : 20.1, b: e ? 19.15 : 18.1, k: /casas|galpon/.test(t) ? .5 : /torre|edif|super|mercado|plaza/.test(t) ? 1.6 : 1 }); }));
  }
  // un punto de la vuelta a la manzana, con su dirección
  punto(B, s) { const A = 2 * B.a, C = 2 * B.b, T = 2 * (A + C); s = ((s % T) + T) % T; if (s < A) return [B.x - B.a + s, B.z + B.b, 1, 0]; s -= A; if (s < C) return [B.x + B.a, B.z + B.b - s, 0, -1]; s -= C; if (s < A) return [B.x + B.a - s, B.z - B.b, -1, 0]; s -= A; return [B.x - B.a, B.z - B.b + s, 0, 1]; }
  // entre amigos la gente sale de una cuenta fija: la misma semilla y el mismo reloj dan los mismos peatones en todas las PC
  comunes(yo, dt) {
    const T = trafico?.t || 0, F = this.F ||= this.B.map((B, j) => { const r = azar(7001 + j * 97), l = []; while (l.length < 9 * B.k) { const v = r(), qu = v < .24, s = r() * 400, n = qu && v < .17 ? 2 : 1, dir = r() < .5 ? 1 : -1; for (let k = 0; k < n; k++) l.push({ B, s0: s + k * 1.05, s: null, dir, v: qu ? 0 : 1.1 + r() * .8, fr: qu ? (n > 1 ? (k ? -1 : 1) * Math.PI / 2 : r() * 6) : 0, m: r() * 4 | 0, e: r() < .14 ? .1 + r() * .02 : .138 + r() * .018, f: r() * 6, g: 0, ox: 0, oz: 0, vx: 0, vz: 0, y: 0, vy: 0, susto: 0, i: r() * 9999 | 0, lad: (r() - .5) * .4, a: null }); } return l; });
    const L = [], no = Dia.on && Dia.nk > .8 ? .45 : 1; this.B.map((b, j) => [Math.hypot(b.x - yo.x, b.z - yo.z), j]).filter(q => q[0] < 98).sort((a, b) => a[0] - b[0]).forEach(([, j]) => { for (const q of F[j].slice(0, Math.ceil(F[j].length * no))) if (L.length < this.tope) L.push(q); });
    for (const q of L) { const s = q.s0 + q.v * q.dir * T, d = s - q.s; if (q.s === null || Math.abs(d) > 12) { q.s = s; q.ox = q.oz = q.susto = 0; q.a = null; } else if (!(q.susto > 0)) q.s += clamp(d, -1.2 * dt, 1.2 * dt); } this.L = L;
  }
  nacer(yo, inicio) {
    if (Amigos.on) return false;
    let tot = 0; const l = this.B.filter(b => { const d = Math.hypot(b.x - yo.x, b.z - yo.z); return d < 78 && (inicio || d > 40); }); for (const b of l) tot += b.k; if (!l.length) return false; let r = Math.random() * tot, B = l[0]; for (const b of l) if ((r -= b.k) <= 0) { B = b; break; }
    const v = Math.random(), quieto = v < .24, s = Math.random() * 400, n = quieto && v < .17 ? 2 : 1, dir = Math.random() < .5 ? 1 : -1; for (let k = 0; k < n; k++) this.L.push({ B, s: s + k * 1.05, dir, v: quieto ? 0 : 1.1 + Math.random() * .8, fr: quieto ? (n > 1 ? (k ? -1 : 1) * Math.PI / 2 : Math.random() * 6) : 0, m: Math.random() * 4 | 0, e: Math.random() < .14 ? .1 + Math.random() * .02 : .138 + Math.random() * .018, f: Math.random() * 6, g: 0, ox: 0, oz: 0, vx: 0, vz: 0, y: 0, vy: 0, susto: 0, i: Math.random() * 9999 | 0, lad: (Math.random() - .5) * .4, a: null }); return true;
  }
  paso(dt, yo, autos, act) {
    const cerca = act && Math.abs(yo.x - CIUDAD.x) < CIUDAD.a + 70 && Math.abs(yo.z - CIUDAD.z) < CIUDAD.b + 70; if (!cerca) { if (this.L.length) { this.L = []; this.dibujar(); } return; }
    if (Amigos.on) this.comunes(yo, dt); else if (this.L[0]?.s0 !== undefined) this.L = []; const ini = !this.L.length, quiero = Math.round(this.max * (Dia.on && Dia.nk > .8 ? .45 : 1)); this.L = this.L.filter(q => Math.hypot(q.B.x - yo.x, q.B.z - yo.z) < 98); for (let k = 0; k < (ini ? quiero : 1) && this.L.length < quiero; k++) if (!this.nacer(yo, ini)) break;
    for (const q of this.L) {
      if (!(q.susto > 0)) q.s += q.v * q.dir * dt; const [x, z, dx, dz] = this.punto(q.B, q.s); let X = x + dz * -q.lad + q.ox, Z = z + dx * q.lad + q.oz;
      for (const a of autos) { // ¿viene un auto? se corre para el costado que le queda más cerca
        const ex = X - a.x, ez = Z - a.z, d = Math.hypot(ex, ez); if (d > 11) continue; const v = Math.hypot(a.vx, a.vz), ux = v > .5 ? a.vx / v : 0, uz = v > .5 ? a.vz / v : 0, ad = ex * ux + ez * uz, la = ex * uz - ez * ux, s = la < 0 ? -1 : 1;
        if (v > 3 && ad > -.5 && ad < v * .75 && Math.abs(la) < 1.7 && !(q.susto > .5)) { q.susto = 1.5; q.vx = uz * s * (4 + v * .16); q.vz = -ux * s * (4 + v * .16); q.vy = 2.6 + Math.min(2.4, v * .08); }
        if (d < 1.15) { const m = (1.15 - d) / Math.max(.05, d); q.ox += ex * m; q.oz += ez * m; if (!(q.susto > 0) && v > .5) { q.susto = .8; q.vx = ex / d * 2; q.vz = ez / d * 2; q.vy = 1.5; } }
      }
      if (q.susto > 0) { q.susto -= dt; q.ox += q.vx * dt; q.oz += q.vz * dt; q.vy -= 13 * dt; q.y = Math.max(0, q.y + q.vy * dt); if (!q.y) { const k = Math.exp(-dt * 5); q.vx *= k; q.vz *= k; } } else { q.y = 0; const d = Math.hypot(q.ox, q.oz), m = Math.min(d, 1.5 * dt); if (d > .01) { q.ox -= q.ox / d * m; q.oz -= q.oz / d * m; } }
      X = x - dz * q.lad + q.ox; Z = z + dx * q.lad + q.oz; const an = q.susto > 0 ? Math.atan2(q.vx || .01, q.vz) : q.v ? Math.atan2(dx * q.dir, dz * q.dir) : Math.atan2(dx, dz) + q.fr; q.a = q.a === null ? an : q.a + clamp(envolver(an - q.a), -7 * dt, 7 * dt); const an2 = q.susto > 0 ? 1 : q.v ? .62 : 0; q.g += (an2 - q.g) * Math.min(1, dt * 8); q.f += dt * (q.susto > 0 ? 17 : q.v * 4.6); q.X = X; q.Z = Z;
    }
    this.dibujar();
  }
  dibujar() {
    for (const m of this.M) m.n = 0; const O = this.O, c = this.c ||= new THREE.Color(); for (const q of this.L) { const m = this.M[q.m], i = m.n++; O.position.set(q.X, this.pista.altura(q.X, q.Z) + q.y, q.Z); O.rotation.set(q.susto > .8 ? .35 : 0, q.a, 0); O.scale.setScalar(q.e); O.updateMatrix(); m.a.setXY(i, q.f, q.g); for (const g of m.L) { g.setMatrixAt(i, O.matrix); const l = { tela: ROPA_G, jean: q.m === 3 ? PIEL_G : JEAN_G, piel: PIEL_G, pelo: PELO_G, gorra: GORRA_G }[g.que]; g.setColorAt(i, c.set(g.que === 'jean' && q.m === 3 ? ROPA_G[q.i % 11] : l ? l[(g.que === 'piel' ? q.i : q.i >> 3) % l.length] : '#fff')); } }
    for (const m of this.M) { m.a.needsUpdate = true; for (const g of m.L) { g.count = m.n; g.visible = m.n > 0; g.instanceMatrix.needsUpdate = true; g.instanceColor.needsUpdate = true; } }
  }
}
