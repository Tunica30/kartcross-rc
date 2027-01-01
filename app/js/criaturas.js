// CRIATURAS: cuerpos articulados, cabeza y nidos. Cada parte del cuerpo se dibuja de una sola vez para todas las criaturas iguales.
Object.assign(MATS, { bicho: () => ({ color: '#ffffff', roughness: .86, normalMap: T('tierra_n', 3), normalScale: v2(.85) }), bichoBr: () => ({ color: '#ffffff', roughness: .32 }) });
const COLOR_B = { arana: '#4a3b33', aranaP: '#756050', aranaM: '#74261a', colmillo: '#140d0b', ojoA: '#1a0202', huevo: '#b9ad95', tela: '#cfcabc', pelaje: '#3a2c26', pelajeC: '#5d463a', membrana: '#4a2622', diente: '#e9dfc4', hueso: '#cdbf9f', cascoV: '#a07a1c', oxido: '#6b4a34', vidrioR: '#7d8a86', chaleco: '#7a3d1c', cueroV: '#4b3222', pantalonV: '#3d4450', maderaV: '#7a5a3a', lobo: '#45413e', loboP: '#5e5954', loboO: '#33302f', loboC: '#a29a8e', narizN: '#0c0b0b', lengua: '#8f3a3c', rocaG: '#56514c', musgo: '#4f6a30', gusano: '#b07f58', placaG: '#6e4c33', dienteG: '#e8d9b4', gargantaG: '#3a0d0c' };
const LUZ_B = { ojoR: [3.4, .35, .12], ojoL: [2.6, 1.7, .25], nucleoG: [.5, 2.2, 1.5] }, BRILLO_B = /^(colmillo|ojoA|diente|narizN|lengua|dienteG|gargantaG|vidrioR)$/;
// huesos: nombre, parte, padre, lugar, espejado
const lados = (f) => [...f(1, 'I'), ...f(-1, 'D')];
const MOLDES = {
  arana: { cap: 16, h: .36, H: [['cue', 'ar_cuerpo', '', 0, 0, 0], ['pan', 'ar_panza', 'cue', 0, .03, -.24], ...lados((s, k) => [0, 1, 2, 3].flatMap(i => [['m' + i + k, 'ar_muslo', 'cue', s * .21, -.03, .19 - .13 * i, s < 0], ['t' + i + k, 'ar_tibia', 'm' + i + k, s * .60, 0, 0, s < 0]]))] },
  murcielago: { cap: 16, h: 0, H: [['cue', 'mu_cuerpo', '', 0, 0, 0], ...lados((s, k) => [['a' + k, 'mu_ala', 'cue', s * .07, .03, .02, s < 0], ['b' + k, 'mu_ala2', 'a' + k, s * .42, 0, .16, s < 0]])] },
  esqueleto: { cap: 14, h: .90, H: [['cad', 'es_cadera', '', 0, 0, 0], ['tor', 'es_torax', 'cad', 0, .06, 0], ['cab', 'es_cabeza', 'tor', 0, .53, -.03], ['man', 'es_mandibula', 'cab', 0, .055, .0], ...lados((s, k) => [['br' + k, 'es_brazo', 'tor', s * .185, .455, -.02, s < 0], ['an' + k, 'es_ante', 'br' + k, 0, -.29, 0, s < 0], ['pi' + k, 'es_muslo', 'cad', s * .088, -.02, 0, s < 0], ['ro' + k, 'es_tibia', 'pi' + k, 0, -.42, 0, s < 0]]), ['pico', 'es_pico', 'anD', -.01, -.31, .0]] },
  lobo: { cap: 12, h: .70, H: [['cue', 'lo_pecho', '', 0, 0, .18], ['cad', 'lo_cadera', 'cue', 0, .0, -.34], ['cab', 'lo_cabeza', 'cue', 0, .15, .34], ['man', 'lo_mand', 'cab', 0, .045, .17], ['col', 'lo_cola', 'cad', 0, .06, -.27], ...lados((s, k) => [['d' + k, 'lo_pd1', 'cue', s * .09, -.05, .15, s < 0], ['e' + k, 'lo_pd2', 'd' + k, 0, -.27, 0, s < 0], ['t' + k, 'lo_pt1', 'cad', s * .085, -.03, -.13, s < 0], ['u' + k, 'lo_pt2', 't' + k, 0, -.25, .05, s < 0]])] },
  golem: { cap: 6, h: 1.05, H: [['tor', 'go_torso', '', 0, 0, 0], ['cab', 'go_cabeza', 'tor', 0, 1.02, .16], ...lados((s, k) => [['br' + k, 'go_brazo', 'tor', s * .66, .92, 0, s < 0], ['an' + k, 'go_ante', 'br' + k, s * .03, -.52, .0, s < 0], ['pi' + k, 'go_pierna', 'tor', s * .25, .02, 0, s < 0], ['ro' + k, 'go_pie', 'pi' + k, 0, -.42, 0, s < 0]])] },
  gusano: { cap: 1, h: 0, H: [['cab', 'gu_cabeza', '', 0, 0, 0], ...[0, 1, 2, 3, 4].map(i => ['p' + i, 'gu_petalo', 'cab', 0, 0, 0]), ...Array.from({ length: 11 }, (_, i) => ['s' + i, 'gu_seg', '', 0, 0, 0])] },
  huevo: { cap: 14, h: 0, H: [['h', 'ar_huevo', '', 0, 0, 0]] }, roca: { cap: 10, h: 0, H: [['r', 'go_piedra', '', 0, 0, 0]] }
};
// cómo es cada una. La vida, el daño y lo que sueltan salen de la guía; acá va cómo se mueve
const ESPECIES = {
  murcielago: { m: 'murcielago', e: 1.5, v: 5.6, r: .35, al: 1.0, prep: .28, rec: 1.0, vuela: 1, alto: 1.5, vista: 15, oye: 16, col: '#8a5238' },
  arana: { m: 'arana', e: 1.05, v: 4.7, r: .6, al: 1.25, prep: .42, rec: .9, vista: 15, oye: 22, salta: 1, col: '#4a5a2a' },
  cria: { de: 'arana', m: 'arana', e: .5, v: 5.2, r: .3, al: .8, prep: .3, rec: .8, vista: 30, oye: 60, vida: 14, dano: 4, sin: 1, col: '#4a5a2a' },
  esqueleto: { m: 'esqueleto', e: 1.02, v: 3.5, r: .4, al: 1.75, prep: .55, rec: 1.0, vista: 17, oye: 30, arma: 1, col: '#d9cba8' },
  lobo: { m: 'lobo', e: 1.12, v: 6.9, r: .5, al: 1.45, prep: .34, rec: .9, vista: 34, oye: 46, salta: 1, huye: .3, col: '#6b2a20' },
  golem: { m: 'golem', e: 1.05, v: 2.3, r: 1.0, al: 2.4, prep: .85, rec: 1.3, vista: 13, oye: 12, duro: 1, tira: 1, col: '#8d867c' },
  reina: { m: 'arana', e: 2.7, v: 4.3, r: 1.5, al: 2.7, prep: .6, rec: .9, vista: 24, oye: 18, duro: 1, jefe: 1, tela: 1, tinte: '#ffd2c6', col: '#4a5a2a' },
  coloso: { m: 'golem', e: 2.0, v: 2.9, r: 1.9, al: 4.4, prep: 1.0, rec: 1.7, vista: 30, oye: 30, duro: 1, tira: 1, jefe: 1, golpe: 1, tinte: '#c9876a', col: '#8a5238' },
  gusano: { m: 'gusano', e: 1.5, v: 8.5, r: 1.6, al: 3.4, prep: 1, rec: 4, vista: 60, oye: 70, duro: 1, jefe: 1, col: '#c9a26c' }
};
for (const k in ESPECIES) { const E = ESPECIES[k], D = RECETAS.criaturas?.find(c => c.id === (E.de || k)) || {}; ESPECIES[k] = { id: k, nombre: D.nombre, vida: D.vida, dano: D.dano, suelta: E.sin ? [] : D.suelta || [], ...E }; }
// dónde viven. En la mina x va desde la entrada; afuera son lugares del mapa
const NIDOS = [
  ['mu1', 'murcielago', 3074, -72, 4, 7], ['mu2', 'murcielago', 2950, -45, 3, 3], ['mu3', 'murcielago', 3006, 6, 4, 7], ['mu4', 'murcielago', 3044, 97, 4, 5],
  ['ar1', 'arana', 2924, -30, 3, 7], ['ar2', 'arana', 3066, -22, 2, 2], ['ar3', 'arana', 3104, 14, 2, 4], ['ar4', 'arana', 2930, 26, 3, 2],
  ['es1', 'esqueleto', 2912, 0, 1, 2], ['es2', 'esqueleto', 3016, 52, 3, 2], ['es3', 'esqueleto', 2916, 84, 3, 8], ['es4', 'esqueleto', 3098, 74, 2, 7], ['es5', 'esqueleto', 2988, 80, 2, 2],
  ['go1', 'golem', 3102, 78, 1, 2], ['go2', 'golem', 2912, 88, 1, 2], ['reina', 'reina', 3000, 122, 1, 0],
  ['lo1', 'lobo', -240, 252, 4, 12, 'noche'], ['lo2', 'lobo', -300, 300, 3, 10, 'noche'], ['coloso', 'coloso', 486, -452, 1, 0], ['go3', 'golem', 500, -440, 1, 2], ['gusano', 'gusano', 610, 465, 1, 0]
].map(([id, t, x, z, n, r, cuando]) => ({ id, t, x, z, n, r, cuando }));
// ---------- dibujo
const Molde = {
  armar(esc) {
    if (this.esc === esc) return; this.esc = esc; this.M = {}; this.luz ||= new THREE.MeshBasicMaterial({ vertexColors: true }); const geos = {};
    const geo = (n, esp) => geos[n + (esp ? '-' : '')] ||= this.geo(n, esp);
    for (const k in MOLDES) { const D = MOLDES[k], ix = {}, J = D.J = D.H.map(([n, p, pa, x, y, z, esp], i) => { ix[n] = i; return { n, p, pa: pa ? ix[pa] : -1, x, y, z, esp: !!esp }; }); D.ix = ix; const usos = {}; for (const j of J) { const q = j.p + (j.esp ? '-' : ''); usos[q] = (usos[q] || 0) + 1; } const L = {}; for (const q in usos) L[q] = geo(q.replace('-', ''), q.endsWith('-')).map(([g, c]) => { const m = new THREE.InstancedMesh(g, c === 'luz' ? this.luz : material(c), D.cap * usos[q]); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(D.cap * usos[q] * 3).fill(1), 3); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = c !== 'luz'; esc.add(m); return m; }); for (const j of J) j.m = L[j.p + (j.esp ? '-' : '')]; this.M[k] = [...new Set(Object.values(L).flat())]; }
  },
  geo(n, esp) {
    const por = {}, c = new THREE.Color(); for (const { geo, m } of R.mod[n]) {
      const cl = LUZ_B[m] ? 'luz' : BRILLO_B.test(m) ? 'bichoBr' : 'bicho', q = por[cl] ||= { p: [], n: [], u: [], c: [], i: [], b: 0 }, P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, X = geo.index.array, s = esp ? -1 : 1; if (LUZ_B[m]) c.setRGB(...LUZ_B[m]); else c.set(COLOR_B[m] || '#f0f');
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), a = cl === 'luz' ? 1 : (C ? .25 + .75 * C.getX(i) : 1) * (.88 + .22 * Math.sin(x * 23 + y * 17) * Math.sin(z * 19 + y * 11)); q.p.push(x * s, y, z); q.n.push(nx * s, ny, nz); const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); q.u.push(...(ax > ay && ax > az ? [z, y] : ay > az ? [x, z] : [x, y])); q.c.push(c.r * a, c.g * a, c.b * a); }
      for (let i = 0; i < X.length; i += 3) s > 0 ? q.i.push(q.b + X[i], q.b + X[i + 1], q.b + X[i + 2]) : q.i.push(q.b + X[i], q.b + X[i + 2], q.b + X[i + 1]); q.b += P.count;
    }
    return Object.entries(por).map(([k, q]) => { const g = new THREE.BufferGeometry(), f = (n, a, z) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, z)); f('position', q.p, 3); f('normal', q.n, 3); f('uv', q.u, 2); f('color', q.c, 3); g.setIndex(q.i); return [g, k]; });
  },
  empezar() { for (const k in this.M) for (const m of this.M[k]) m.count = 0; },
  // b: { R giros por hueso, M matrices }, raiz: matriz del cuerpo
  poner(k, raiz, b, tinte) {
    const D = MOLDES[k], O = this.o ||= { l: new THREE.Matrix4(), e: new THREE.Euler(0, 0, 0, 'YXZ'), q: new THREE.Quaternion(), p: new THREE.Vector3(), u: new THREE.Vector3(1, 1, 1) }; b.M ||= D.J.map(() => new THREE.Matrix4());
    for (let i = 0; i < D.J.length; i++) { const j = D.J[i], W = b.M[i], o = i * 3; if (!b.suelto) { const c = b.P?.[i]; O.e.set(b.R[o], b.R[o + 1], b.R[o + 2]); O.q.setFromEuler(O.e); O.p.set(j.x + (c ? c[0] : 0), j.y + (c ? c[1] : 0), j.z + (c ? c[2] : 0)); O.l.compose(O.p, O.q, O.u); W.multiplyMatrices(j.pa < 0 ? raiz : b.M[j.pa], O.l); } this.meter(j.m, W, tinte); }
  },
  meter(L, W, tinte) { for (const m of L) { if (m.count >= m.instanceMatrix.count) continue; m.setMatrixAt(m.count, W); if (m.material !== this.luz) m.setColorAt(m.count, tinte); else m.setColorAt(m.count, this.bl ||= new THREE.Color(1, 1, 1)); m.count++; } },
  terminar() { for (const k in this.M) for (const m of this.M[k]) { m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } }
};
// ---------- poses: devuelven los giros que quiere cada hueso
const POSES = {
  arana(b, z, t) {
    const v = b.vr, f = b.f, k = clamp(v / 2, 0, 1), p = b.prep, g = b.peg, AZ = [.98, .36, -.30, -.90]; z('cue', -.55 * p + .30 * g + Math.sin(t * 1.9 + b.s) * .02, 0, 0); z('pan', .12 + .25 * p + Math.sin(t * 2.3) * .03 - (b.llama || 0) * .5, 0, 0);
    for (const [s, l] of [[1, 'I'], [-1, 'D']]) for (let i = 0; i < 4; i++) { const fa = f + ((i + (s > 0 ? 0 : 1)) % 2) * Math.PI, sw = Math.sin(fa) * .30 * k, up = Math.max(0, Math.cos(fa)) * .36 * k, al = i < 2 ? p * (i ? .35 : .95) : 0, ro = b.aire ? .25 : 0; z('m' + i + l, 0, s * -(AZ[i] + sw + (i === 0 ? p * .3 : 0)), s * (.74 + up + al - g * (i ? 0 : .5) + ro)); z('t' + i + l, 0, 0, s * (-1.66 - up * .4 + al * .55 + ro * 1.2)); }
  },
  huevo(b, z, t) { z('h', 0, b.s, Math.sin(t * 14) * .10 * (b.late || 0)); }, roca() { },
  murcielago(b, z, t) {
    if (b.est === 'duerme') { z('cue', 0, 0, 0); for (const [s, l] of [[1, 'I'], [-1, 'D']]) { z('a' + l, 0, s * .35, s * -1.35); z('b' + l, 0, s * 2.3, s * -.3); } return; }
    const a = t * (b.peg ? 9 : 15) + b.s, w = Math.sin(a), c = Math.cos(a); z('cue', .15 + b.vr * .05 - b.prep * .5, 0, 0); for (const [s, l] of [[1, 'I'], [-1, 'D']]) { z('a' + l, 0, s * .1, s * (w * .85 + .15)); z('b' + l, 0, s * .15, s * (Math.sin(a - .9) * .75)); }
  },
  esqueleto(b, z, t) {
    const S = Math.sin, v = b.vr, k = clamp(v / 2.5, 0, 1), f = b.f, p = b.prep, g = b.peg, q = b.est === 'duerme' ? 1 : 0; z('cad', .06 * k, S(f) * .12 * k, S(f) * .05 * k); z('tor', .10 + .10 * k - p * .30 + g * .55 + S(t * 1.3 + b.s) * .03, -S(f) * .16 * k - p * .35 + g * .45, 0); z('cab', -.05 + p * .2 + S(t * .9 + b.s) * .06 + q * .55, S(t * .6 + b.s) * .22 * (1 - k), S(t * 1.1 + b.s * 2) * .08); z('man', .10 + .30 * p + .16 * Math.abs(S(t * 9)) * (b.ve ? 1 : .0), 0, 0);
    for (const [s, l] of [[1, 'I'], [-1, 'D']]) { const c = S(f) * s, d = Math.cos(f) * s; z('pi' + l, -.62 * c * k - .05, 0, s * .03); z('ro' + l, Math.max(0, d) * 1.0 * k + .10, 0, 0); } z('brI', .50 * S(f) * k - .25 - p * .6, 0, .16); z('anI', -.45 - .3 * k - p * .5, 0, 0); z('brD', lerp(-.55 - .3 * S(f) * k, -2.55, p) + g * 1.75, 0, -.14); z('anD', lerp(-1.05, -1.0, p) + g * .75, 0, 0); z('pico', lerp(1.35, 1.75, p), 0, 0);
  },
  lobo(b, z, t) {
    const S = Math.sin, C = Math.cos, v = b.vr, k = clamp(v / 2.2, 0, 1), ga = sua(3.5, 5.5, v), f = b.f, p = b.prep, g = b.peg, ace = b.est === 'rodea' || b.est === 'acecha' ? 1 : 0; z('cue', .10 * ga * S(f) + .16 * p - .30 * g + .08 * ace, 0, S(t * 1.3 + b.s) * .01); z('cad', -.22 * ga * S(f + .7) - .18 * p, 0, 0); z('cab', .10 + .24 * ace - .10 * ga * S(f) + .2 * p - .35 * g, b.mira || 0, 0); z('man', .06 + .42 * Math.max(p * .8, g) + (v > 3 ? .16 + .08 * S(t * 11) : 0) + ace * .12, 0, 0); z('col', .2 - .75 * k * (1 - ace) + .1 * S(t * 3), S(t * 4 + b.s) * .22, 0);
    for (const [s, l, o] of [[1, 'I', 0], [-1, 'D', 1]]) { const F = f + lerp(o * Math.PI, o * .55, ga), B = f + lerp((1 - o) * Math.PI, 2.6 + o * .55, ga), A = lerp(.42, .85, ga) * k; z('d' + l, -A * S(F) - .08 - .5 * g + .25 * p, 0, 0); z('e' + l, Math.max(0, C(F)) * lerp(.9, 1.35, ga) * k + .08 - .2 * g, 0, 0); z('t' + l, -A * S(B) - .22 + .2 * g, 0, 0); z('u' + l, Math.max(0, C(B)) * lerp(.7, 1.1, ga) * k + .26, 0, 0); }
  },
  golem(b, z, t) {
    const S = Math.sin, v = b.vr, k = clamp(v / 1.6, 0, 1), f = b.f, p = b.prep, g = b.peg; if (b.est === 'duerme') { z('tor', .55, 0, 0); z('cab', .75, 0, 0); for (const [s, l] of [[1, 'I'], [-1, 'D']]) { z('br' + l, -.75, 0, s * -.12); z('an' + l, -1.1, 0, 0); z('pi' + l, -1.9, 0, s * .2); z('ro' + l, 1.9, 0, 0); } return; }
    const ti = b.lanza ? 1 : 0; z('tor', .10 - p * .35 + g * .62 + S(t * 1.2) * .02, S(f) * .16 * k, S(f) * .07 * k); z('cab', -.05 + .2 * p - .3 * g, S(t * .7) * .2 * (1 - k), 0);
    for (const [s, l] of [[1, 'I'], [-1, 'D']]) { const c = S(f) * s, d = Math.cos(f) * s, u = ti && s > 0 ? 0 : 1; z('pi' + l, -.50 * c * k, 0, s * .05); z('ro' + l, Math.max(0, d) * .75 * k, 0, 0); z('br' + l, .45 * c * k - .15 - p * 2.55 * u + g * 1.55 * u, 0, s * (.16 - p * .2)); z('an' + l, -.45 - .2 * k - p * .35 + g * .25, 0, 0); }
  }
};
// ---------- voces: gruñidos y ruidos hechos en el momento, con la distancia
const Gruta = {
  son(t, x, z, k = 1) {
    const S = Sonido; if (!S.ctx) return; const q = quien(), d = Math.hypot(x - q.x, z - q.z), vol = k * clamp(1 - d / 55, 0, 1) ** 1.6; if (vol < .01) return; const c = S.ctx, T = c.currentTime, lado = clamp(((x - q.x) * Math.cos(camAng) - (z - q.z) * Math.sin(camAng)) / -12, -.8, .8), pa = c.createStereoPanner(), g = c.createGain(); pa.pan.value = lado; g.connect(pa).connect(S.gEf); g.gain.value = vol;
    const osc = (ti, f0, f1, dur, v, fl = 1200, q2 = 1, tr = 0) => { const o = c.createOscillator(), e = c.createGain(), f = c.createBiquadFilter(); o.type = ti; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + dur); f.type = 'lowpass'; f.frequency.value = fl; f.Q.value = q2; e.gain.setValueAtTime(.0001, T); e.gain.linearRampToValueAtTime(v, T + dur * .15); e.gain.exponentialRampToValueAtTime(.0006, T + dur); if (tr) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = tr; lg.gain.value = f0 * .18; l.connect(lg).connect(o.frequency); l.start(T); l.stop(T + dur); } o.connect(f).connect(e).connect(g); o.start(T); o.stop(T + dur + .02); };
    const rui = (fr, q2, dur, v, r = 1, en = 0) => { if (!S.bRu) S.explosion(.021); if (!S.bRu) return; const n = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); n.buffer = S.bRu; n.playbackRate.value = r; b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q2; e.gain.setValueAtTime(v, T + en); e.gain.exponentialRampToValueAtTime(.0008, T + en + dur); n.connect(b).connect(e).connect(g); n.start(T + en, Math.random()); n.stop(T + en + dur + .02); }, a = .9 + Math.random() * .2;
    if (t === 'lobo') { osc('sawtooth', 95 * a, 70 * a, .7, .5, 520, 3, 26); rui(500, 1, .6, .25); } else if (t === 'aullido') { osc('triangle', 330 * a, 620 * a, .7, .25, 1500); setTimeout(() => this.son('aull2', x, z, k), 620); } else if (t === 'aull2') osc('triangle', 620 * a, 380 * a, 1.5, .25, 1400, 1, 5); else if (t === 'arana') { for (let i = 0; i < 7; i++) rui(2600 + Math.random() * 1500, 5, .03, .5, 1.3, i * .045); rui(1900, .8, .5, .16); } else if (t === 'murcielago') osc('sine', 5200 * a, 3800 * a, .13, .16, 9000); else if (t === 'esqueleto') { for (let i = 0; i < 6; i++) rui(1100 + Math.random() * 900, 9, .05, .9, 1, i * (.05 + Math.random() * .03)); } else if (t === 'golem') { rui(150, 1, .7, 1.0, .5); osc('sawtooth', 52 * a, 36, .8, .6, 240, 2, 11); } else if (t === 'reina') { osc('sawtooth', 240 * a, 110, .9, .35, 1500, 5, 33); rui(2300, 1, .9, .4); } else if (t === 'gusano') { osc('sawtooth', 62, 34, 1.6, .9, 320, 3, 9); rui(220, .7, 1.7, .9, .6); } else if (t === 'golpe') { rui(320, .9, .13, 1.1, .8); osc('sine', 130, 60, .14, .8); } else if (t === 'corte') { rui(1500, .8, .12, .5, 1.5); rui(380, 1, .12, .9); } else if (t === 'silbo') rui(1100, .9, .17, .28, 1.2); else if (t === 'arco') { osc('triangle', 210, 120, .22, .5, 1600); rui(1800, 1.2, .09, .3); } else if (t === 'escudo') { rui(900, 3, .12, 1); osc('triangle', 300, 220, .2, .5); } else if (t === 'campana') { for (let i = 0; i < 4; i++) setTimeout(() => this.son('camp2', x, z, k), i * 170); } else if (t === 'camp2') { osc('sine', 1560 * a, 1540, .5, .3, 6000); osc('sine', 2480 * a, 2470, .35, .16, 8000); } else if (t === 'trampa') { rui(2400, 2, .06, 1); osc('square', 420, 300, .10, .3, 2500); }
  }
};
// ---------- camino más corto hasta el jugador por los túneles: una sola cuenta sirve para todas
const Senda = {
  hacer(x, z) {
    const M = Mina, n1 = M.n + 1, D = this.D ||= new Int16Array(n1 * n1), i0 = clamp(Math.round((x - M.ox) / M.c), 1, M.n - 1), j0 = clamp(Math.round((z - M.oz) / M.c), 1, M.n - 1); D.fill(-1); const C = this.C ||= new Int32Array(n1 * n1); let a = 0, b = 0; const s = j0 * n1 + i0; D[s] = 0; C[b++] = s;
    while (a < b) { const o = C[a++], d = D[o] + 1, i = o % n1; if (d > 90) break; for (const k of [1, -1, n1, -n1]) { const p = o + k; if (D[p] >= 0 || i < 2 || i > M.n - 2 || p < n1 || p >= n1 * M.n || M.v[p] < .55) continue; D[p] = d; C[b++] = p; } }
  },
  // hacia dónde seguir, o null si no hay camino
  rumbo(x, z) { const M = Mina, n1 = M.n + 1, D = this.D; if (!D) return null; const i = Math.round((x - M.ox) / M.c), j = Math.round((z - M.oz) / M.c); let m = 1e9, bx = 0, bz = 0; const yo = D[j * n1 + i]; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const d = D[(j + q) * n1 + i + p]; if (d >= 0) { const c = d + Math.hypot(p, q) * .3; if (c < m) { m = c; bx = p; bz = q; } } } if (m > 1e8) return null; const X = M.ox + (i + bx) * M.c - x, Z = M.oz + (j + bz) * M.c - z, l = Math.hypot(X, Z) || 1; return { x: X / l, z: Z / l, d: (yo < 0 ? m : yo) * M.c }; },
  // ¿se ve derecho?
  ve(x, z, X, Z) { if (x < 2000) return true; const d = Math.hypot(X - x, Z - z), n = Math.ceil(d / .8); for (let k = 1; k < n; k++) if (Mina.i(lerp(x, X, k / n), lerp(z, Z, k / n)) < .25) return false; return true; }
};
const Bichos = {
  L: [], R: [], modo: 1, tN: 0,
  get on() { return AV.on && !AV.act && !(Crea.on && hist.sinBichos); },
  nace(t, x, z, nido, extra = {}) {
    const E = ESPECIES[t], D = MOLDES[E.m]; if (this.L.filter(b => b.E.m === E.m && !b.fin && Math.hypot(b.x - x, b.z - z) < 160).length >= D.cap) return null; const b = { E, t, x, z, y: pista.altura(x, z), ang: Math.random() * 6.3, vx: 0, vz: 0, vy: 0, vr: 0, f: Math.random() * 6, s: Math.random() * 6.3, hp: E.vida, est: 'duerme', te: 0, prep: 0, peg: 0, dol: 0, nido, hx: x, hz: z, R: new Float32Array(D.J.length * 3), sabe: null, tinte: new THREE.Color(E.tinte || '#fff'), cT: new THREE.Color(), alto: E.vuela ? 1 : 0, ...extra };
    if (E.vuela) { b.y += Mina.en(x) ? Mina.techo(x, z) - pista.altura(x, z) - .12 : 3; b.alto = b.y; } this.L.push(b); return b;
  },
  vaciar() { this.L = []; this.R = []; this.jefe = null; },
  // ---------- nidos: aparecen cuando el jugador se acerca y se olvidan cuando se aleja
  nidos() {
    const Q = Comp.presas(), H = hist.cri ||= {}, le = (x, z) => Math.min(...Q.map(q => Math.hypot(x - q.x, z - q.z))); for (const n of NIDOS) { const d = le(n.x, n.z), ce = n.x > 2000 ? 70 : 105; if (n.on) { if (d > ce + 30 && !this.L.some(b => b.nido === n && !b.fin && le(b.x, b.z) < 50)) { this.L = this.L.filter(b => b.nido !== n); n.on = false; } continue; }
      if (d > ce || n.cuando === 'noche' && !Dia.noche) continue; const h = H[n.id], J = ESPECIES[n.t].jefe; let m = 0; if (h) { if (hist.seg - h[1] > (J ? 3600 : 1200)) delete H[n.id]; else m = h[0]; } if (m >= n.n) continue; n.on = true; n.sabe = new Set(); for (let i = m; i < n.n; i++) { let x = n.x, z = n.z; for (let k = 0; k < 20; k++) { const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * n.r; x = n.x + Math.cos(a) * r; z = n.z + Math.sin(a) * r; if (n.x < 2000 ? pista.libre(x, z, 1) : Mina.i(x, z) > ESPECIES[n.t].r + .2) break; } this.nace(n.t, x, z, n); }
      if (n.t === 'reina') for (let k = 0; k < 10; k++) { const a = k / 10 * 6.3 + .3, r = 11 + (k % 3) * 1.6, x = n.x + Math.cos(a) * r, z = n.z - 4 + Math.sin(a) * r; if (Mina.i(x, z) > .5) this.L.push(this.huevo(x, z, k, .8 + (k % 3) * .2, n)); } }
  },
  huevo: (x, z, k, e, nido) => ({ E: { m: 'huevo', e, r: .4, vida: 1 }, t: 'huevo', x, z, y: pista.altura(x, z), ang: k, s: k, f: 0, vr: 0, hp: 20, est: 'huevo', prep: 0, peg: 0, dol: 0, nido, R: new Float32Array(3), tinte: new THREE.Color('#fff'), cT: new THREE.Color() }),
  lej: b => { const q = quien(); return Math.hypot(b.x - q.x, b.z - q.z); },
  // un ruido llama a las que lo oyen
  ruido(x, z, r) { if (Comp.tit) return Comp.avisa('gr', x, z, r); for (const b of this.L) { if (b.fin || b.est === 'huevo') continue; const d = Math.hypot(b.x - x, b.z - z); if (d < Math.min(r, b.E.oye * 1.5) * (b.est === 'duerme' ? .75 : 1)) { if (b.est === 'duerme') this.despierta(b); b.ux = x; b.uz = z; b.tu = 9; } } },
  despierta(b) { if (b.est !== 'duerme') return; b.est = 'busca'; b.te = 0; Gruta.son(b.t === 'lobo' && !b.nido?.aul ? 'aullido' : b.E.id === 'cria' ? 'arana' : b.E.id === 'coloso' ? 'golem' : b.E.id, b.x, b.z); if (b.nido) b.nido.aul = 1; for (const o of this.L) if (o.nido === b.nido && o.est === 'duerme' && o !== b && !o.E.jefe) { o.est = 'busca'; o.ux = b.ux; o.uz = b.uz; o.tu = 6; } },
  // ---------- cada cuadro
  paso(dt) {
    if (!mundo || mundo.esc !== this.esc) { this.esc = mundo.esc; this.vaciar(); NIDOS.forEach(n => { n.on = false; }); } if (this.de !== hist.num + CLAVE.hist) { this.de = hist.num + CLAVE.hist; this.vaciar(); NIDOS.forEach(n => { n.on = false; }); } Molde.armar(mundo.esc); Vida.paso(dt);
    if (Comp.tit) Comp.bichos(dt); else this.mueve(dt);
    const q = quien(); this.rocas(dt, q); Trampas.paso(dt); Armas.paso(dt); this.dibujar(dt); this.cartelJefe();
  },
  // lo que hacen solas. Con amigos las mueve la PC que abrió la sala, para todos
  mueve(dt) {
    if (!this.on && !Comp.due) { if (this.L.length) { this.vaciar(); NIDOS.forEach(n => { n.on = false; }); } return; } this.tN -= dt; if (this.tN <= 0) { this.tN = .7; this.nidos(); } if (!this.L.length) return; const Q = Comp.presas();
    for (const q of Q) { if (Mina.en(q.x)) { q.tS = (q.tS || 0) - dt; if (q.tS <= 0) { q.tS = .3; Senda.D = q.D; Senda.hacer(q.x, q.z); q.D = Senda.D; } } q.tR = (q.tR || 0) - dt; if (q.tR <= 0) { q.tR = .5; if (q.ru && q.vivo) this.ruido(q.x, q.z, q.ru); } q.n = 0; }
    for (const b of this.L) { b.pr = Comp.presa(b, Q); if (/^(ataca|prepara|pega)$/.test(b.est)) b.pr.n++; } for (const b of this.L) { Senda.D = b.pr.D; this.uno(b, dt, b.pr); } this.L = this.L.filter(b => !(b.fin > 7));
  },
  uno(b, dt, q) {
    const E = b.E; b.te += dt; b.dol = Math.max(0, b.dol - dt * 4); if (b.fin) { b.fin += dt; return this.cae(b, dt); } if (b.est === 'huevo') { b.late = Math.max(0, (b.late || 0) - dt); if (b.nace && (b.nace -= dt) <= 0) this.abrir(b); return; } if (E.id === 'gusano') return this.gusano(b, dt, q);
    const dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz) || .01, vivo = q.vivo, cerca = d < E.vista * (q.pie && !q.luz ? .85 : 1.25) && vivo && !(b.x < 2000 && enCiudad(q.x, q.z, 4)); b.tv = (b.tv || 0) - dt; if (b.tv <= 0) { b.tv = .15 + Math.random() * .1; b.ve = cerca && Math.abs(q.y - b.y) < 9 && Senda.ve(b.x, b.z, q.x, q.z); if (b.ve && b.est === 'duerme' && d < E.vista * (E.id === 'golem' ? .35 : .6)) { b.ux = q.x; b.uz = q.z; this.despierta(b); } }
    if (b.ve) { b.ux = q.x; b.uz = q.z; b.tu = 7; } b.tu = (b.tu || 0) - dt; b.rec = (b.rec || 0) - dt; b.quieta = Math.max(0, (b.quieta || 0) - dt); let vx = 0, vz = 0, v = 0, mira = null; const rq = q.pie ? .3 : q.hw, al = E.al * (q.pie ? 1 : 1.25) + rq;
    if (b.est === 'duerme') { /* quieta */ } else if (b.est === 'prepara') { mira = [dx, dz]; b.prep = Math.min(1, b.te / E.prep); if (b.te >= E.prep) { b.est = 'pega'; b.te = 0; b.dio = false; if (E.salta && d > E.al * .7 && q.pie) { const k = Math.min(d, 4.5) / d; b.vx = dx * k * 2.6; b.vz = dz * k * 2.6; b.vy = 3.2; b.aire = true; } if (b.lanza) this.tirar(b, q); Gruta.son('silbo', b.x, b.z, .7); } }
    else if (b.est === 'pega') { b.prep = Math.max(0, b.prep - dt * 9); b.peg = Math.min(1, b.te / .12); mira = [dx, dz]; if (!b.dio && !b.lanza && b.te > .10 && d < al + .35) { const fr = Math.cos(envolver(Math.atan2(dx, dz) - b.ang)); if (fr > .35 || E.golpe) { b.dio = true; this.pega(b, E.dano, q); } } if (!b.dio2 && E.golpe && b.te > .12) { b.dio2 = true; sacude = Math.max(sacude, clamp(6 - this.lej(b) * .25, 0, 4)); mundo.estallar(b.x + Math.sin(b.ang) * 3, b.y, b.z + Math.cos(b.ang) * 3, 22, 7); Sonido.explosion?.(.25); if (b.hp < E.vida * .6) this.derrumbe(b, q); } if (b.te > .42) { b.est = 'sigue'; b.te = 0; b.rec = E.rec * (.8 + Math.random() * .5); b.lanza = false; b.dio2 = false; } }
    else {
      b.peg = Math.max(0, b.peg - dt * 4); b.prep = Math.max(0, b.prep - dt * 4); const lej = Math.hypot(b.x - b.hx, b.z - b.hz), correa = E.jefe ? (E.id === 'reina' ? 30 : 60) : b.x > 2000 ? 90 : 120, huye = E.huye && b.hp < E.vida * E.huye && !b.valiente; let meta = null, tu = b.tu > 0 && lej < correa && !(E.jefe && Math.hypot(q.x - b.hx, q.z - b.hz) > correa);
      if (huye && d < 40) { meta = { x: b.x - dx, z: b.z - dz }; v = E.v; b.est = 'huye'; if (b.te > 9) b.valiente = 1; } else if (!tu) { if (lej > 3) { meta = { x: b.hx, z: b.hz }; v = E.v * .5; b.est = 'vuelve'; } else { b.est = b.te > 6 ? 'duerme' : 'vuelve'; if (b.est === 'duerme') b.hp = Math.min(E.vida, b.hp + E.vida * .5); } }
      else if (b.ve) {
        // le deja lugar a las otras: dos atacan y el resto lo rodea esperando el turno
        const turno = b.est === 'ataca' || q.n < (E.jefe ? 9 : q.pie ? 2 : 3); let a = Math.atan2(-dx, -dz), sep = 0; for (const o of this.L) if (o !== b && !o.fin && o.ve && o.est !== 'huevo') { const c = envolver(Math.atan2(o.x - q.x, o.z - q.z) - a), m = 1.25; if (Math.abs(c) < m) sep -= Math.sign(c || b.s - 3) * (m - Math.abs(c)) * .8; } b.lad = lerp(b.lad || 0, clamp(sep, -1.1, 1.1), Math.min(1, dt * 3));
        if (b.rec > 0 || !turno) { const r = al + (turno ? .8 : 2.4); a += b.lad * .8 + Math.sin(b.s + performance.now() * .0004) * .35; meta = { x: q.x + Math.sin(a) * r, z: q.z + Math.cos(a) * r }; v = d > r + 3 ? E.v : E.v * .55; b.est = 'rodea'; mira = [dx, dz]; if (q.n < 2 && b.rec <= 0) { b.est = 'ataca'; q.n++; } }
        else { if (b.est !== 'ataca') { b.est = 'ataca'; q.n++; } if (d > 5) a += b.lad * .7; meta = { x: q.x + Math.sin(a) * al * .7, z: q.z + Math.cos(a) * al * .7 }; v = E.v; if (d < al + (E.salta ? 1.6 : 0)) { b.est = 'prepara'; b.te = 0; } else if (E.tira && d > 6 && d < 22 && (b.tT = (b.tT || 2) - dt) <= 0) { b.tT = 4 + Math.random() * 3; b.est = 'prepara'; b.te = 0; b.lanza = true; } else if (E.tela && d > 5 && d < 20 && (b.tT = (b.tT || 3) - dt) <= 0) { b.tT = 5 + Math.random() * 3; this.tela(b, q); } }
        if (E.id === 'reina') this.reina(b, dt);
      } else if (b.ux !== undefined) { meta = { x: b.ux, z: b.uz }; v = E.v * .8; b.est = 'busca'; if (Math.hypot(b.ux - b.x, b.uz - b.z) < 1.6) { b.ux += (Math.random() - .5) * 9; b.uz += (Math.random() - .5) * 9; } }
      if (b.est !== b.antes) { if (b.est !== 'prepara') b.te = 0; b.antes = b.est; }
      if (meta) { let mx = meta.x - b.x, mz = meta.z - b.z, l = Math.hypot(mx, mz) || 1; if (b.x > 2000 && !b.ve && tu) { const r = Senda.rumbo(b.x, b.z); if (r && r.d < 80) { mx = r.x; mz = r.z; l = 1; } } else if (b.x > 2000 && !Senda.ve(b.x, b.z, meta.x, meta.z)) { const g = Mina.grad(b.x, b.z); mx = mx / l + g[0]; mz = mz / l + g[1]; l = Math.hypot(mx, mz) || 1; } if (b.est === 'rodea' && l < .4) v = 0; vx = mx / l; vz = mz / l; }
    }
    if (b.quieta > 0) v = 0; if (b.pega_) v *= .5; for (const o of this.L) if (o !== b && !o.fin) { const ex = b.x - o.x, ez = b.z - o.z, e = Math.hypot(ex, ez), m = E.r + o.E.r; if (e < m && e > .01) { const k = (m - e) * (o.est === 'huevo' ? 1 : .5); b.x += ex / e * k; b.z += ez / e * k; } }
    if (v) { const te = Trampas.esquiva(b); if (te) { vx += te[0]; vz += te[1]; const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; } }
    if (!b.aire) { const k = Math.min(1, dt * (E.duro ? 4 : 9)); b.vx += (vx * v - b.vx) * k; b.vz += (vz * v - b.vz) * k; } b.x += b.vx * dt; b.z += b.vz * dt; this.paredes(b, q); const h = pista.altura(b.x, b.z), ve = Math.hypot(b.vx, b.vz); b.vr = lerp(b.vr, ve, Math.min(1, dt * 10)); b.f += dt * (E.m === 'arana' ? 5 + ve * 2.6 / E.e : E.m === 'golem' ? 1.2 + ve * 1.6 / E.e : 4 + ve * 1.5) * (ve > .1 ? 1 : 0);
    if (E.vuela) { const t = b.est === 'duerme' ? b.alto : Math.min(h + E.alto + Math.sin(b.s + performance.now() * .003) * .35 - b.prep * .2 + (b.rec > 0 ? .7 : 0), b.x > 2000 ? Mina.techo(b.x, b.z) - .4 : 1e9); b.y += (t - b.y) * Math.min(1, dt * 4); } else if (b.aire) { b.vy -= 17 * dt; b.y += b.vy * dt; if (b.y <= h) { b.y = h; b.aire = false; b.vy = 0; } } else b.y += (h - b.y) * Math.min(1, dt * 16);
    const an = mira && (ve < 1.6 || b.est !== 'rodea' || E.m !== 'lobo') ? Math.atan2(mira[0], mira[1]) : ve > .25 ? Math.atan2(b.vx, b.vz) : b.ang; b.ang += envolver(an - b.ang) * Math.min(1, dt * (E.duro ? 3.2 : 9)); if (E.m === 'lobo') b.mira = b.ve ? clamp(envolver(Math.atan2(dx, dz) - b.ang), -.9, .9) : 0;
    if (E.m === 'golem' && ve > .5) { const c = Math.floor(b.f / Math.PI); if (c !== b.pasoN) { b.pasoN = c; Gruta.son('golpe', b.x, b.z, .5 * E.e); { const l = this.lej(b); if (l < 16) sacude = Math.max(sacude, E.e * (1 - l / 16)); } } } if (b.ve && Math.random() < dt * .16) Gruta.son(E.de || (E.id === 'coloso' ? 'golem' : E.id), b.x, b.z, .8);
  },
  // paredes, troncos, el auto y el jugador
  paredes(b, q) {
    const r = Math.min(b.E.r, 1.5); if (b.x > 2000) { const v = Mina.i(b.x, b.z); if (v < r) { const [gx, gz] = Mina.grad(b.x, b.z); b.x += gx * (r - v); b.z += gz * (r - v); } } else { if (b.E.r < 1.2) for (const f of Pie.fijos(b.x, b.z)) { if (f.roto) continue; const dx = b.x - f.x, dz = b.z - f.z, d = Math.hypot(dx, dz), m = f.r + r; if (d < m && d > .001) { b.x = f.x + dx / d * m; b.z = f.z + dz / d * m; } } const T0 = pista.borde - 3; b.x = clamp(b.x, -T0, T0); b.z = clamp(b.z, -T0, T0); }
    if (Comp.due) Comp.aparta(b); this.contra(b);
  },
  contra(b) {
    if (AV.act && Amigos.on || b.fin && b.tit) return; const r = Math.min(b.E.r, 1.5), m = Golpe.medidas(yo), s = Math.sin(yo.ang), c = Math.cos(yo.ang), dx = b.x - yo.x, dz = b.z - yo.z, l = dx * c - dz * s, a = dx * s + dz * c, ex = m.hw + r - Math.abs(l), ez = m.hl + r - Math.abs(a); if (ex > 0 && ez > 0 && Math.abs(b.y - yo.y) < 2.2 * b.E.e + 1) {
      const v = Math.hypot(yo.vx, yo.vz), ac = (yo.vx * dx + yo.vz * dz) / (Math.hypot(dx, dz) || 1); if (ac > 3.5 && !(b.tAt > performance.now())) { b.tAt = performance.now() + 600; const k = (yo.masa || 1); this.herir(b, ac * ac * .55, yo.x, yo.z, 1.4, 'auto'); Sonido.golpe(ac * .6, false); if (b.E.duro) { yo.vx *= .35; yo.vz *= .35; sacude = 2; } else { yo.vx *= .93; yo.vz *= .93; b.vx = yo.vx * 1.2; b.vz = yo.vz * 1.2; b.vy = 3; b.aire = true; } }
      if (ex < ez) { const k = Math.sign(l || 1) * ex; b.x += c * k; b.z -= s * k; } else { const k = Math.sign(a || 1) * ez; b.x += s * k; b.z += c * k; } }
    if (Pie.on && !b.E.vuela) { const dx = Pie.x - b.x, dz = Pie.z - b.z, d = Math.hypot(dx, dz), m = r + .3; if (d < m && d > .01 && Pie.y < b.y + 2 * b.E.e) { if (b.E.duro) { Pie.x = b.x + dx / d * m; Pie.z = b.z + dz / d * m; } else { b.x = Pie.x - dx / d * m; b.z = Pie.z - dz / d * m; } } }
  },
  pega(b, d, q, alza) { Gruta.son('golpe', b.x, b.z); if (q && !q.yo) return Comp.pega(b, d, q, alza); if (Pie.on) { Vida.recibir(d, b); if (alza) { Pie.vy = 8; Pie.piso = false; } } else { sacude = Math.max(sacude, 1 + d * .05); Sonido.golpe(3 + d * .1, true); if (!Crea.on) { const h = autoSel(); h.dm = clamp((h.dm || 0) + d * .0011, 0, .75); } const dx = yo.x - b.x, dz = yo.z - b.z, l = Math.hypot(dx, dz) || 1, k = d * .06; yo.vx += dx / l * k; yo.vz += dz / l * k; } },
  // k: 'auto', 'trampa', 'bomba' o nada si fue un arma
  herir(b, d, x, z, emp = 1, k) {
    if (b.tit) return Comp.hiere(b, d, x, z, emp, k); if (b.fin) return; (b.gol ||= new Set()).add(Comp.de ?? Amigos.id); if (b.est === 'huevo') { b.hp -= d; b.late = .4; if (b.hp <= 0) { b.fin = .01; mundo.estallar(b.x, b.y + .3, b.z, 10, 3); Gruta.son('corte', b.x, b.z); } return; } const E = b.E; if (E.id === 'gusano' && b.est !== 'fuera') return; b.hp -= d; b.dol = 1; b.tu = 12; b.ux = x; b.uz = z; if (b.est === 'duerme') this.despierta(b); const dx = b.x - x, dz = b.z - z, l = Math.hypot(dx, dz) || 1, e = emp * (E.duro ? .15 : 1) * 3.4; b.vx += dx / l * e; b.vz += dz / l * e;
    this.salpica(b, dx / l, dz / l); if (!E.duro && b.est === 'prepara' && d > E.vida * .45) { b.est = 'sigue'; b.te = 0; b.prep = 0; b.rec = .7; }
    if (b.hp <= 0) this.muere(b);
  },
  salpica(b, nx, nz) {
    const E = b.E, C = (Pie.cols ||= {})[E.col] ||= new THREE.Color(E.col); for (let i = 0; i < 10; i++) mundo.part.terron(b.x - nx * E.r * .6, b.y + .5 * E.e, b.z - nz * E.r * .6, (Math.random() - .5) * 4, 1.5 + Math.random() * 2.5, (Math.random() - .5) * 4, .04 + Math.random() * .07, C, false); if (E.m === 'golem') mundo.part.chispas(b.x - nx * E.r, b.y + 1, b.z - nz * E.r, 8, 0, 0);
  },
  muere(b) {
    b.fin = .01; b.hp = 0; const n = b.nido, H = hist.cri ||= {}; if (n) { const h = H[n.id] ||= [0, 0]; h[0]++; h[1] = Math.round(hist.seg); } for (const o of b.E.jefe ? this.L : []) if (o.est === 'huevo') o.fin = .01; if (!b.gol?.size || b.gol.has(Amigos.id) || b.E.jefe && this.lej(b) < 60) this.botin(b); if (Comp.due) Comp.murio(b); this.desarma(b); guardarHist();
  },
  botin(b) {
    hist.caza = (hist.caza || 0) + 1; for (const s of b.E.suelta) if (Math.random() < s.chance && OBJ[s.id]) this.suelta(b, s.id, OBJ[s.id].uso ? 1 : s.cantidad);
    if (b.E.jefe) { cartel(`Cayó: ${b.E.nombre}`, 4, 'bien'); Sonido.meta(); sacude = 3; if (!hist.jefes) hist.jefes = {}; hist.jefes[b.E.id] = (hist.jefes[b.E.id] || 0) + 1; } guardarHist();
  },
  desarma(b) {
    Gruta.son(b.E.de || (b.E.id === 'coloso' ? 'golem' : b.E.id), b.x, b.z, 1); if (/^(esqueleto|golem|coloso)$/.test(b.E.id)) { b.vel = MOLDES[b.E.m].J.map(() => [(Math.random() - .5) * 3 + b.vx * .3, 1 + Math.random() * 3, (Math.random() - .5) * 3 + b.vz * .3, (Math.random() - .5) * 8, (Math.random() - .5) * 8]); }
  },
  suelta(b, id, n) { const a = Math.random() * 6.3, r = .4 + Math.random() * b.E.r; Pie.soltarEn({ ...Moch.nuevo(id), n }, b.x + Math.cos(a) * r, b.z + Math.sin(a) * r); },
  cae(b, dt) { if (b.vel && b.M) { b.suelto = true; b.M.forEach((m, i) => { const v = b.vel[i], e = m.elements, r = this.mr ||= new THREE.Matrix4(), h = pista.altura(e[12], e[14]) + .09 * b.E.e; const px = e[12], py = e[13], pz = e[14]; if (py > h || v[1] > 0) { v[1] -= 15 * dt; m.setPosition(0, 0, 0); r.makeRotationX(v[3] * dt); m.premultiply(r); r.makeRotationZ(v[4] * dt); m.premultiply(r); m.setPosition(px + v[0] * dt, Math.max(h, py + v[1] * dt), pz + v[2] * dt); } else { v[1] = 0; } if (b.fin > 5) m.elements[13] -= dt * .4; }); return; } const h = pista.altura(b.x, b.z); b.vx *= Math.exp(-3 * dt); b.vz *= Math.exp(-3 * dt); b.x += b.vx * dt; b.z += b.vz * dt; this.paredes(b, quien()); if (b.y > h + .1) { b.vy -= 12 * dt; b.y = Math.max(h + .1, b.y + b.vy * dt); } b.vr = 0; if (b.fin > 5) b.y -= dt * .35; },
  // ---------- jefes
  reina(b, dt) { const k = 1 - b.hp / b.E.vida; b.tc = (b.tc ?? 6) - dt; if (k > .15 && b.tc <= 0) { b.tc = k > .6 ? 9 : 15; const H = this.L.filter(o => o.est === 'huevo' && !o.nace); H.slice(0, k > .6 ? 4 : 2).forEach((h, i) => { h.nace = 1 + i * .4; h.late = 3; }); if (H.length) { if (this.lej(b) < 50) cartel('La reina llama a sus crías', 2, 'aviso'); Gruta.son('reina', b.x, b.z, 1.2); } } },
  abrir(h) { h.fin = 5; mundo.estallar(h.x, h.y + .3, h.z, 12, 3); const c = this.nace('cria', h.x, h.z, null), q = h.pr || quien(); if (c) { c.est = 'busca'; c.ux = q.x; c.uz = q.z; c.tu = 20; } },
  tiro(r) { if (estado === 'carrera' && !(AV.act && Amigos.on)) this.R.push(r); if (Comp.due) Comp.tiro(r); },
  tela(b, q) { const d = Math.hypot(q.x - b.x, q.z - b.z); Gruta.son('silbo', b.x, b.z); this.tiro({ tela: 1, x: b.x + Math.sin(b.ang) * 2, y: b.y + 1.2, z: b.z + Math.cos(b.ang) * 2, vx: (q.x - b.x) / d * 15, vz: (q.z - b.z) / d * 15, vy: (q.y + .9 - b.y - 1.2) / d * 15 + 6 * d / 15 * .5, g: 6, d: 4, e: .5, t: 0 }); },
  tirar(b, q) { const e = b.E.e, x = b.x + Math.sin(b.ang) * 1.2 * e, z = b.z + Math.cos(b.ang) * 1.2 * e, y = b.y + 2.3 * e, dx = q.x + (q.vx || 0) * .5 - x, dz = q.z + (q.vz || 0) * .5 - z, d = Math.hypot(dx, dz), t = d / 15; this.tiro({ x, y, z, vx: dx / t, vz: dz / t, vy: (q.y + .7 - y) / t + 6 * t, g: 12, d: b.E.dano * .7, e: .8 * e, t: 0 }); },
  derrumbe(b, q) { for (let i = 0; i < 5; i++) { const x = q.x + (Math.random() - .5) * 9, z = q.z + (Math.random() - .5) * 9; this.tiro({ x, z, y: pista.altura(x, z) + 9 + i * 2, vx: 0, vy: 0, vz: 0, g: 12, d: 14, e: 1.1, t: 0, cae: 1 }); } },
  rocas(dt, q) { for (const r of this.R) { r.t += dt; r.vy -= r.g * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; if (!r.ya && Math.hypot(r.x - q.x, r.z - q.z) < (Pie.on ? .55 : 1.3) + r.e * .25 && Math.abs(r.y - q.y - .8) < 1.1 + r.e * .2) { r.ya = true; this.pega({ ...r, E: { e: 1 } }, r.d); if (r.tela) { Pie.enred = 2.6; cartel('Te enredó en la tela', 1.5, 'aviso'); r.fin = 1; } } const h = pista.altura(r.x, r.z); if (r.y < h + .15 * r.e || r.x > 2000 && Mina.i(r.x, r.z) < 0) { r.fin = 1; if (!r.tela) { mundo.estallar(r.x, h, r.z, 10, 4); Gruta.son('golpe', r.x, r.z); } } } this.R = this.R.filter(r => !r.fin && r.t < 8); },
  // el gusano: bajo la arena es una estela; sale de golpe donde siente pasos y queda un rato afuera
  gusano(b, dt, q) {
    const E = b.E, d = Math.hypot(q.x - b.x, q.z - b.z), lej = Math.hypot(q.x - b.hx, q.z - b.hz); b.te += 0; if (b.est === 'duerme') { if (lej < 52 && q.vivo) { b.est = 'bajo'; b.te = 0; b.ve = true; Gruta.son('gusano', b.x, b.z, 1.2); this.lej(b) < 70 && cartel('Algo se mueve bajo la arena', 2.6, 'aviso'); } return; }
    if (b.est === 'bajo') { b.ve = true; if (lej > 75 || !q.vivo) { b.est = 'duerme'; b.hp = Math.min(E.vida, b.hp + 400); return; } const mov = q.mov; b.mx = mov || b.mx === undefined ? q.x + (q.vx || 0) * .35 : b.mx; b.mz = mov || b.mz === undefined ? q.z + (q.vz || 0) * .35 : b.mz; const dx = b.mx - b.x, dz = b.mz - b.z, l = Math.hypot(dx, dz) || 1, v = Math.min(l / dt, E.v * (q.pie ? 1 : 1.6)); b.vx = dx / l * v; b.vz = dz / l * v; b.x += b.vx * dt; b.z += b.vz * dt; b.ang = Math.atan2(dx, dz); b.y = pista.altura(b.x, b.z); if (Math.random() < dt * 30) { mundo.estallar(b.x + (Math.random() - .5) * 2, b.y, b.z + (Math.random() - .5) * 2, 4, 2.5); } sacude = Math.max(sacude, clamp(1.4 - this.lej(b) * .05, 0, 1.2)); if (l < 1.5 && b.te > 2.2) { b.est = 'avisa'; b.te = 0; Gruta.son('gusano', b.x, b.z, 1.1); } }
    else if (b.est === 'avisa') { sacude = Math.max(sacude, clamp(1.9 - this.lej(b) * .03, 0, 1.2)); if (Math.random() < dt * 60) mundo.estallar(b.x + (Math.random() - .5) * 4, b.y, b.z + (Math.random() - .5) * 4, 5, 4); if (b.te > .75) { b.est = 'fuera'; b.te = 0; b.ang = Math.random() * 6.3; b.dio = false; mundo.estallar(b.x, b.y, b.z, 40, 9); sacude = Math.max(sacude, clamp(6 - this.lej(b) * .1, 0, 5)); Sonido.explosion?.(.3); Gruta.son('gusano', b.x, b.z, 1.5); } }
    else if (b.est === 'fuera') { if (!b.dio && b.te < .5 && d < 3.1) { b.dio = true; this.pega(b, E.dano, q, 1); } if (b.te > 1.7 && !b.cayo) { b.cayo = true; sacude = Math.max(sacude, clamp(5 - this.lej(b) * .1, 0, 4)); const x = b.x + Math.sin(b.ang) * 10, z = b.z + Math.cos(b.ang) * 10; mundo.estallar(x, pista.altura(x, z), z, 34, 8); Gruta.son('golpe', x, z, 1.6); if (Math.hypot(q.x - x, q.z - z) < 3.2) this.pega(b, E.dano * .8, q); } if (b.te > 7.2) { b.est = 'bajo'; b.te = 0; b.cayo = false; b.mx = undefined; } }
  },
  // dónde pegarle: la cabeza y el cuerpo que está afuera
  puntos(b) { if (b.E.id !== 'gusano') return [[b.x, b.y + (b.E.vuela ? 0 : MOLDES[b.E.m]?.h * b.E.e || .3), b.z, b.E.r]]; return (b.pts || []).map(p => [p[0], p[1], p[2], 1.7]); },
  // ---------- dibujo
  dibujar(dt) {
    Molde.empezar(); const c = this.c ||= { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ'), p: new THREE.Vector3(), s: new THREE.Vector3() }, t = performance.now() / 1000, q = quien();
    for (const b of this.L) {
      if (AV.act && Amigos.on || Math.hypot(b.x - q.x, b.z - q.z) > 130) continue; const E = b.E, D = MOLDES[E.m]; b.cT.copy(b.tinte); if (b.dol > 0) { b.cT.r += b.dol * .9; b.cT.g += b.dol * .12; b.cT.b += b.dol * .08; } if (E.id === 'gusano') { this.dibGusano(b, t); continue; }
      if (!b.suelto) { const ix = D.ix, W = this.W ||= new Float32Array(120); W.fill(0); POSES[E.m]?.(b, (n, x, y, z) => { const o = ix[n] * 3; W[o] = x; W[o + 1] = y; W[o + 2] = z; }, b.fin ? 0 : t); const k = b.R0 ? Math.min(1, dt * (b.peg > 0 ? 26 : 13)) : 1; b.R0 = 1; if (!b.fin || b.fin < .3) for (let i = 0; i < b.R.length; i++) b.R[i] += (W[i] - b.R[i]) * k; }
      const du = b.est === 'duerme', mu = b.fin && !b.vel ? sua(0, .45, b.fin) : 0, al = D.h * E.e * (E.m === 'golem' && du ? .62 : 1) * (1 - .72 * mu) - (E.m === 'arana' ? .05 * b.prep : E.m === 'lobo' ? .10 * b.prep : 0) + (E.m === 'esqueleto' || E.m === 'lobo' ? Math.abs(Math.sin(b.f)) * .03 * clamp(b.vr, 0, 1) : 0); let px = 0, pz = 0; if (!E.vuela && b.x < 2000) { px = Math.atan((pista.altura(b.x + .5, b.z) - pista.altura(b.x - .5, b.z))); pz = Math.atan((pista.altura(b.x, b.z + .5) - pista.altura(b.x, b.z - .5))); } const S = Math.sin(b.ang), C = Math.cos(b.ang), cab = E.m === 'lobo' || E.m === 'arana' ? -(pz * C + px * S) : 0;
      c.e.set(cab + (E.vuela && du ? Math.PI : 0), b.ang, mu * (E.m === 'arana' ? Math.PI : 1.5) * (b.s > 3 ? 1 : -1)); c.q.setFromEuler(c.e); c.p.set(b.x, b.y + al, b.z); c.s.setScalar(E.e * (b.est === 'huevo' ? (b.fin ? .01 : 1 + .05 * Math.sin(t * 2 + b.s)) : 1)); c.m.compose(c.p, c.q, c.s); Molde.poner(E.m, c.m, b, b.cT);
    }
    for (const r of this.R) { c.e.set(r.t * 5, r.t * 3, 0); c.q.setFromEuler(c.e); c.p.set(r.x, r.y, r.z); c.s.setScalar(r.e); c.m.compose(c.p, c.q, c.s); r.R ||= new Float32Array(3); r.cT ||= new THREE.Color(r.tela ? '#ffffff' : '#fff'); Molde.poner(r.tela ? 'huevo' : 'roca', c.m, r, r.cT); } Molde.terminar(); this.vidas();
  },
  dibGusano(b, t) {
    const D = MOLDES.gusano, c = this.c, J = D.J, e = b.E.e; b.pts = []; if (b.est !== 'fuera' && !b.fin) return; b.M ||= J.map(() => new THREE.Matrix4()); const s = Math.sin(b.ang), k = Math.cos(b.ang), te = b.fin ? 3 : b.te, sal = sua(0, .55, te), ba = sua(1.0, 1.75, te), vu = b.fin ? sua(2, 6, b.fin) : sua(5.9, 7.2, te), up = this.vg ||= new THREE.Vector3(), z0 = new THREE.Vector3(0, 0, 1);
    // una curva que primero sube derecho y después se vuelca para adelante
    const pt = l => { const A = 9.5 * sal * (1 - vu), a = clamp(l / 11, 0, 1); const hx = lerp(.12 * l, 9.5 * Math.sin(a * 1.57) * (A / 9.5), ba), hy = lerp(l, 4.6 * Math.sin(Math.min(1, a) * Math.PI * .93) * (A / 9.5) + .5, ba); return [b.x + s * hx, b.y - .6 + hy * 1 - vu * 3, b.z + k * hx + Math.sin(t * 1.6 + l * .5) * .35 * (1 - ba)]; };
    const L = 11 * sal; let ant = null; for (let i = 0; i < 12; i++) { const l = L - i * 1.02 * e * .78; const p = pt(l), p2 = pt(l + .3); if (l < -2) p[1] = b.y - 4; c.p.set(...p); up.set(p2[0] - p[0], p2[1] - p[1], p2[2] - p[2]).normalize(); c.q.setFromUnitVectors(z0, up); c.s.setScalar(e * (i > 8 ? 1 - (i - 8) * .06 : 1)); const j = i === 0 ? 0 : 5 + i, W = b.M[j]; W.compose(c.p, c.q, c.s); Molde.meter(J[j].m, W, b.cT); if (p[1] > b.y - .5) b.pts.push(p); if (!i) { const ab = b.fin ? .2 : .35 + .55 * Math.abs(Math.sin(t * 2.2)) * (1 - ba * .5); for (let n = 0; n < 5; n++) { const a = n / 5 * 6.283, l2 = this.ml ||= new THREE.Matrix4(), r2 = this.mr2 ||= new THREE.Matrix4(); l2.makeTranslation(0, .92, .36); r2.makeRotationX(-ab); l2.multiply(r2); r2.makeRotationZ(a); l2.premultiply(r2); b.M[1 + n].multiplyMatrices(W, l2); Molde.meter(J[1 + n].m, b.M[1 + n], b.cT); } } }
  },
  // barritas de vida de las que están heridas
  vidas() {
    if (!this.bV || this.bV[0].parent !== mundo.esc) { const g = new THREE.PlaneGeometry(1, .09).translate(.5, 0, 0), M = c => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, fog: false }), 24); m.frustumCulled = false; m.count = 0; m.visible = false; m.renderOrder = c === '#15171c' ? 90 : 91; mundo.esc.add(m); return m; }; this.bV = [M('#15171c'), M('#e0322a')]; } const [A, B] = this.bV, O = this.oV ||= new THREE.Object3D(), d = this.dV ||= new THREE.Vector3(); let n = 0; d.set(1, 0, 0).applyQuaternion(cam.quaternion);
    for (const b of this.L) { if (b.fin || b.E.jefe || !(b.hp < b.E.vida) || b.est === 'huevo' || n > 22) continue; const w = .7 + b.E.r * .5, y = b.y + (b.E.vuela ? .6 : b.E.m === 'arana' ? 1.05 * b.E.e : b.E.m === 'lobo' ? 1.5 : 2 * b.E.e * (b.E.m === 'golem' ? 1.3 : 1)); O.quaternion.copy(cam.quaternion); O.position.set(b.x - d.x * w / 2, y, b.z - d.z * w / 2); O.scale.set(w, 1, 1); O.updateMatrix(); A.setMatrixAt(n, O.matrix); O.scale.set(w * clamp(b.hp / b.E.vida, .01, 1), .7, 1); O.updateMatrix(); B.setMatrixAt(n, O.matrix); n++; } for (const m of this.bV) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
  },
  cartelJefe() { const b = this.L.find(b => b.E.jefe && !b.fin && b.est !== 'duerme' && !(AV.act && Amigos.on) && this.lej(b) < 110), e = $('hJefe'), k = b ? b.E.id : ''; if (k !== this.jK) { this.jK = k; e.hidden = !b; if (b) e.innerHTML = `<b>${b.E.nombre}</b><u><i></i></u>`; } if (b) e.querySelector('i').style.width = `${b.hp / b.E.vida * 100}%`; },
  calor() { Molde.armar(mundo.esc); this.esc = mundo.esc; this.vidas(); for (const m of this.bV) { m.count = 1; m.visible = true; } const I = new THREE.Matrix4(), f = yo.modelo.grupo.position; I.setPosition(f.x, f.y, f.z); for (const k in Molde.M) for (const m of Molde.M[k]) { m.setMatrixAt(0, I); m.count = 1; m.visible = true; m.instanceMatrix.needsUpdate = true; } this.caliente = 1; }
};
