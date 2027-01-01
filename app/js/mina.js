// LA MINA: túneles de verdad, abajo del cerro. Viven fuera del borde del mapa y se entra por la boca que está en Las minas.
// La roca es un campo de distancias en una grilla: positivo es aire, negativo es piedra. Picar le suma una esfera de aire, así que se abre paso para cualquier lado.
// El mismo sistema sirve después para las máquinas. Lo excavado se guarda como una lista de golpes.
const Mina = {
  X0: 3000, L: 280, c: 1.25, n: 224, ox: 2860, oz: -140, CH: 28, v: null, dentro: false, boca: { x: -836, z: -725, a: 0 }, ent: { x: 3000, z: -122 },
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
  piso(x, z) { const a = Math.sin(x * .21 + z * .13) * Math.sin(z * .17 - x * .09); return -30 * clamp((z + 116) / 244, 0, 1.03) + a * .22 + .05 * Math.sin(x * 1.3) * Math.sin(z * 1.1); },
  i(x, z) { const u = clamp((x - this.ox) / this.c, 0, this.n - .001), w = clamp((z - this.oz) / this.c, 0, this.n - .001), i = u | 0, j = w | 0, a = u - i, b = w - j, o = j * (this.n + 1) + i, V = this.v; return (V[o] * (1 - a) + V[o + 1] * a) * (1 - b) + (V[o + this.n + 1] * (1 - a) + V[o + this.n + 2] * a) * b; },
  techoV(v) { return 2.7 + 2.3 * suave(0, 2.4, v) + 4.6 * suave(4.6, 12, v); },
  techo(x, z) { return this.piso(x, z) + this.techoV(this.i(x, z)) + .35 * Math.sin(x * .5 + 2) * Math.sin(z * .43); },
  abre(x, z, r, x1 = x, z1 = z) {
    const c = this.c, n1 = this.n + 1, V = this.v, R = r + 3.2, i0 = Math.max(0, Math.floor((Math.min(x, x1) - R - this.ox) / c)), i1 = Math.min(this.n, Math.ceil((Math.max(x, x1) + R - this.ox) / c)), j0 = Math.max(0, Math.floor((Math.min(z, z1) - R - this.oz) / c)), j1 = Math.min(this.n, Math.ceil((Math.max(z, z1) + R - this.oz) / c)), dx = x1 - x, dz = z1 - z, l2 = dx * dx + dz * dz || 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = this.ox + i * c, Z = this.oz + j * c, t = clamp(((X - x) * dx + (Z - z) * dz) / l2, 0, 1), d = r - Math.hypot(X - x - dx * t, Z - z - dz * t), o = j * n1 + i; if (d > V[o]) V[o] = d; }
    return [i0, j0, i1, j1];
  },
  // arma la roca de esta partida: las galerías hechas y lo que picó el jugador
  armar() {
    const n1 = this.n + 1, V = this.v = new Float32Array(n1 * n1).fill(-3.2), X = this.X0; for (const q of this.RUTAS) for (let k = 0; k < q.p.length - 1; k++) { const [a, b] = q.p[k], [c, d] = q.p[k + 1]; this.abre(X + a, b, q.r, X + c, d); } for (const [x, z, r] of this.SALAS) this.abre(X + x, z, r);
    // paredes irregulares y la roca del borde, que no se pica
    for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) { const x = i * this.c, z = j * this.c, o = j * n1 + i; if (V[o] > -3) V[o] += .55 * Math.sin(x * .61 + 1.3 * Math.sin(z * .23)) * Math.sin(z * .53 + x * .11); }
    this.de = hist; const D = hist.mina ||= []; for (let k = 0; k < D.length; k += 3) this.abre(D[k] / 10 + 2860, D[k + 1] / 10 - 140, D[k + 2] / 10); this.sucios = new Set(Array.from({ length: 64 }, (_, k) => k)); this.vet = null; this.plano = null;
  },
  borde(x, z) { return x < 2866 || x > 3134 || z < -133 || z > 134; },
  picar(x, z, r) {
    if (this.borde(x, z)) return false; const [i0, j0, i1, j1] = this.abre(x, z, r), D = hist.mina ||= []; D.push(Math.round((x - 2860) * 10), Math.round((z + 140) * 10), Math.round(r * 10)); if (D.length > 12000) D.splice(0, 3);
    for (let j = Math.floor(Math.max(0, j0 - 1) / this.CH); j <= Math.min(7, Math.floor(j1 / this.CH)); j++) for (let i = Math.floor(Math.max(0, i0 - 1) / this.CH); i <= Math.min(7, Math.floor(i1 / this.CH)); i++) this.sucios.add(j * 8 + i); this.vet = null; this.plano = null; Suelo.clave = ''; return true;
  },
  grad(x, z) { const e = .6, a = this.i(x + e, z) - this.i(x - e, z), b = this.i(x, z + e) - this.i(x, z - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; },
  // ---------- reemplaza al campo cuando algo está acá abajo
  enchufar(P) {
    if (P.conMina) return; P.conMina = true; const w = (k, f) => { const g = P[k].bind(P); P[k] = (x, z) => x > 2000 ? f(x, z) : g(x, z); };
    w('altura', (x, z) => this.piso(x, z)); w('pendiente', () => .12); w('suelo', () => 3); w('humedo', () => 0); w('comarca', () => 'La mina'); w('aPista', () => 30); w('libre', (x, z) => this.i(x, z) > 1.5);
    const z0 = P.zonaEn.bind(P), l0 = P.limites.bind(P); P.zonaEn = (s, a) => a && a.x > 2000 ? null : z0(s, a); P.limites = (a, dt) => a.x > 2000 ? this.limites(a, dt) : l0(a, dt);
  },
  limites(a, dt) {
    const m = Golpe.medidas(a), s = Math.sin(a.ang), c = Math.cos(a.ang); let peor = 0, q = null;
    for (const [l, d] of [[-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [0, -1], [1, -1]]) { const lx = l * m.hw, lz = d * m.hl, rx = lx * c + lz * s, rz = -lx * s + lz * c, v = this.i(a.x + rx, a.z + rz); if (v < peor) { peor = v; q = [rx, rz, l]; } }
    if (q) { const [gx, gz] = this.grad(a.x + q[0], a.z + q[1]); Golpe.contra(a, -gx, -gz, q[0], q[1], .12, 1e9, .4); a.x += gx * -peor; a.z += gz * -peor; a.lat = q[2] || 1; }
    a.agua = 0; a.tSeg = (a.tSeg || 0) + dt; if (a.tSeg > .7 && a.piso && this.i(a.x, a.z) > 1.6) { a.tSeg = 0; (a.seguro ||= []).push({ x: a.x, z: a.z, ang: a.ang }); if (a.seguro.length > 5) a.seguro.shift(); }
  },
  chocarPie(p) { const r = .34, v = this.i(p.x, p.z); if (v < r) { const [gx, gz] = this.grad(p.x, p.z); p.x += gx * (r - v); p.z += gz * (r - v); } const t = this.techo(p.x, p.z) - 1.75; if (p.y > t) { p.y = t; p.vy = Math.min(p.vy, 0); } },
  // ---------- entrar y salir
  paso(dt) {
    const q = quien(); if (this.de !== hist || !this.v) this.armar(); const d = this.en(q.x); if (d !== this.dentro) { this.dentro = d; cam.far = d ? 170 : 900; cam.updateProjectionMatrix(); if (!d) Dia.salto = 1; if (this.G) this.G.visible = d; }
    this.tE = Math.max(0, (this.tE || 0) - dt); if (this.tE || this.pasa || AV.act || yo.tum) return; if (!d) { const b = this.boca; if (Math.abs(q.x - b.x) < 3.6 && q.z < b.z + 1.6 && q.z > b.z - 5) this.cruzar(true); } else if (q.z < -131) this.cruzar(false);
  },
  cruzar(entra) {
    if (Pie.on && Pie.empuja) { /* la carretilla pasa con uno */ } this.pasa = true; const f = $('fundido'); f.className = 'si'; setTimeout(() => { this.poner(entra); f.className = ''; this.pasa = false; }, 380);
  },
  poner(entra) {
    const b = this.boca, e = this.ent, x = entra ? e.x : b.x, z = entra ? e.z : b.z + 7, ang = 0, y = pista.altura(x, z); this.tE = 1.5; if (Cable.f) Cable.soltar();
    if (Pie.on) { if (Pie.empuja && hist.car) Object.assign(hist.car, { x: x + .1, z: z + 1.2, a: ang }); Object.assign(Pie, { x, z, y, vx: 0, vz: 0, vy: 0, ang, yaw: ang, act: null }); Pie.camara(1, true); }
    else { const v = Math.min(8, Math.abs(yo.vel)); Object.assign(yo, { x, z, y, ang, vx: 0, vz: v, vy: 0, w: 0, seguro: [] }); camAng = ang; ponerCam(1, true); hist.pos = { x, z, a: ang }; } AV.ruta = null; AV.tR = 0; Suelo.clave = ''; this.paso(0); if (entra) { cartel('La mina', 1.8); AV.decir('Tito', 'Cuanto más abajo, mejor el mineral. Con el pico en la mano podés abrir la pared para cualquier lado. Llevá un arma: el ruido despierta a los que viven acá.', 'mina'); }
    if (this.G) for (let k = 0; k < 64; k++) this.redibujar();
  },
  // ---------- vetas: están metidas en la roca, y aparecen cuando la pared llega hasta ellas
  vetas() {
    if (this.vet) return this.vet; const L = this.vet = [], p = 4.2; for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const r = Suelo.azar(i + 400, j + 900), x = 2866 + (i + .15 + r() * .7) * p, z = -118 + (j + .15 + r() * .7) * p, h = this.hondo(z), b = r(), g = r() * 6.3, e = r(); if (b > .20 + .16 * h || this.borde(x, z)) continue; const v = this.i(x, z); if (v > .55 || v < -.55) continue;
      const [gx, gz] = this.grad(x, z), K = this.CAPAS.find(q => h < q[0])[1], u = r(); let t = K[Math.floor(u * K.length)]; if (t === 'diamante_b' && e > .35) t = 'min_plata'; const X = x + gx * (.12 - v), Z = z + gz * (.12 - v); L.push({ k: 'm' + i + '_' + j, t, x: X, z: Z, y: this.piso(X, Z) + (e > .6 ? .5 : 0), g, e: .9 + e * .35, v: true, golpes: 0 }); }
    return L;
  },
  cerca(x, z, R) { return this.vetas().filter(q => Math.hypot(q.x - x, q.z - z) < R && Suelo.hay(q)); },
  // pared que hay adelante del que pica
  buscar(p, mete, he) {
    const s = Math.sin(p.ang), c = Math.cos(p.ang); let d = 0; for (d = .3; d < 1.7; d += .1) if (this.i(p.x + s * d, p.z + c * d) < 0) break; if (d >= 1.7) return; const k = p.enMano() && OBJ[p.enMano().i].uso === 'pico' ? p.enMano() : he('pico'), x = p.x + s * d, z = p.z + c * d; if (this.borde(x + s, z + c)) return mete(d + .7, { t: 'Acá la roca es demasiado dura', no: 1 });
    mete(d + .7, k ? { t: 'Picar la pared', x, z, y: p.y + 1, g: 'golpe', id: k.i, dur: .85, rep: 1, fin: () => { const n = OBJ[k.i].nivel; this.picar(x - s * .1, z - c * .1, .75 + .17 * n); p.saltan(x, p.y + 1, z, '#8b8078', 1); Sonido.pico?.(); Bichos.ruido(x, z, 32); mundo.part.chispas(x, p.y + 1, z, 5, -s * 2, -c * 2); if (Math.random() < .7) p.dar('piedra', 1); p.gasta(k); p.ob = null; } } : { t: 'Para abrir la pared necesitás un pico', no: 1 });
  },
  // ---------- dibujo
  dibujo() {
    if (this.esc === mundo.esc && this.G) return; this.esc = mundo.esc; if (!this.v || this.de !== hist) this.armar(); for (let k = 0; k < 64; k++) this.sucios.add(k); const G = this.G = new THREE.Group(); G.visible = this.dentro; mundo.esc.add(G); const rep = t => { t = t.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
    this.mR = new THREE.MeshStandardMaterial({ vertexColors: true, map: this.textura(), normalMap: rep(R.tex.tierra_n), normalScale: new THREE.Vector2(1.6, 1.6), roughness: .95, }); this.mR.name = 'mina'; this.mP = this.mR; this.tro = Array.from({ length: 64 }, () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), this.mR); m.receiveShadow = true; m.castShadow = false; G.add(m); return m; });
    // puntales, faroles y vías a lo largo de las galerías
    const P = [], F = this.faroles = []; this.RUTAS.forEach((q, n) => { let ac = 5, af = 9; for (let k = 0; k < q.p.length - 1; k++) { const [a, b] = q.p[k], [c, d] = q.p[k + 1], l = Math.hypot(c - a, d - b), ang = Math.atan2(c - a, d - b); for (let t = 0; t < l; t += .5) { ac += .5; af += .5; const x = 3000 + a + (c - a) * t / l, z = b + (d - b) * t / l, v = this.i(x, z); if (ac >= 10.5 && v < q.r + .7 && v > q.r - .9) { ac = 0; P.push({ x, z, a: ang, w: q.r }); } if (af >= 21 && !(n && this.hondo(z) > .8)) { af = 0; F.push({ x, z, a: ang }); } } } }); for (const [x, z, r] of this.SALAS) if (r > 9) F.push({ x: 3000 + x, z, a: 0, r });
    const O = new THREE.Object3D(), mad = material('madera'), I = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; G.add(q); return q; }, cj = (a, b, c) => { const g = new THREE.BoxGeometry(a, b, c); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.75), 3)); return g; };
    const po = I(cj(.34, 1, .34), mad, P.length * 2), tr = I(cj(1, .36, .38), mad, P.length); P.forEach((p, i) => { const s = Math.sin(p.a), c = Math.cos(p.a), H = 3.7; for (const k of [0, 1]) { const w = (k ? 1 : -1) * (p.w - .55), x = p.x + c * w, z = p.z - s * w; O.position.set(x, this.piso(x, z) + H / 2 - .2, z); O.rotation.set(0, p.a, 0); O.scale.set(1, H, 1); O.updateMatrix(); po.setMatrixAt(i * 2 + k, O.matrix); } O.position.set(p.x, this.piso(p.x, p.z) + H - .1, p.z); O.scale.set(p.w * 2, 1, 1); O.updateMatrix(); tr.setMatrixAt(i, O.matrix); });
    this.mF = new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb45a', emissiveIntensity: 7 }); const fo = I(new THREE.SphereGeometry(.16, 14, 10), this.mF, F.length), ca = I(cj(.05, 1, .05), mad, F.length); O.rotation.set(0, 0, 0); F.forEach((f, i) => { const t = this.techo(f.x, f.z), y = f.y = Math.min(t - .6, this.piso(f.x, f.z) + 5); O.position.set(f.x, y, f.z); O.scale.setScalar(1); O.updateMatrix(); fo.setMatrixAt(i, O.matrix); O.position.y = (y + t) / 2; O.scale.set(1, t - y, 1); O.updateMatrix(); ca.setMatrixAt(i, O.matrix); });
    this.portal(mad, cj); for (let k = 0; k < 64; k++) this.redibujar();
  },
  textura() { // roca gris con vetas finas, para multiplicar por el color de cada capa
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), I = g.createImageData(512, 512), n = ruido2(91), f = (x, y, e) => { const a = 6.28318 / 512, X = Math.cos(x * a) * e, Y = Math.sin(x * a) * e, Z = Math.cos(y * a) * e, W = Math.sin(y * a) * e; return n(X + Z * 1.7 + 9, Y + W * 1.7 + 4) + .5 * n(X * 2.1 - W * 2 + 3, Y * 2.1 + Z * 2 + 8); };
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const a = f(x, y, 4), b = f(x, y, 13), d = 1 - Math.abs(f(x + 90, y, 7)), v = clamp(188 + 34 * a + 26 * b - 90 * suave(.93, 1, d), 40, 255), o = (y * 512 + x) * 4; I.data[o] = v; I.data[o + 1] = v * .985; I.data[o + 2] = v * .96; I.data[o + 3] = 255; } g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  },
  // la boca, contra la ladera
  portal(mad, cj) {
    const b = this.boca, g = new THREE.Group(), y = pista.altura(b.x, b.z + 3), add = (G, m, x, h, z, r = 0) => { const q = new THREE.Mesh(G, m); q.position.set(x, h, z); q.rotation.z = r; q.castShadow = q.receiveShadow = true; g.add(q); return q; }; g.position.set(b.x, y, b.z); const pie = mad;
    for (const s of [-1, 1]) { add(cj(.6, 6.4, .6), mad, s * 4.3, 2.9, 1.2); add(cj(.6, 6.4, .6), mad, s * 4.3, 2.9, -.5); add(cj(.4, 3.2, .4), mad, s * 3.4, 4.9, 1.2, s * .8); } add(cj(10.4, .7, .8), mad, 0, 6.2, 1.2); add(cj(10.4, .7, .8), mad, 0, 6.2, -.5); for (let k = 0; k < 4; k++) add(cj(9.4, .22, .9), mad, 0, 6.7, 1.4 - k * .95);
    const ne = new THREE.MeshBasicMaterial({ color: '#030303' }); const o = add(new THREE.PlaneGeometry(8.4, 6.2), ne, 0, 3, -.7); o.castShadow = false; const ro = new THREE.MeshStandardMaterial({ color: '#8b8378', roughness: 1, normalMap: this.mR.normalMap }); const r = azar(61); for (let k = 0; k < 30; k++) { const s = k % 2 ? 1 : -1, G = new THREE.IcosahedronGeometry(1.4 + r() * 1.5, 1), P = G.attributes.position, h = {}; for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)], kk = q.map(v => v.toFixed(2)).join(), e = h[kk] ||= .8 + r() * .4; P.setXYZ(i, q[0] * e, q[1] * e, q[2] * e); } G.computeVertexNormals(); const alto = k > 19; add(G, ro, alto ? (r() - .5) * 13 : s * (6 + r() * 3.4), alto ? 7.6 + r() * 1.6 : r() * 6, alto ? -1.6 - r() * 2 : -1.5 - r() * 2.6).rotation.set(r() * 6, r() * 6, r() * 6); }
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 110; const t = cv.getContext('2d'); t.fillStyle = '#5b3b20'; t.fillRect(0, 0, 512, 110); t.strokeStyle = '#2a1a0c'; t.lineWidth = 10; t.strokeRect(5, 5, 502, 100); t.fillStyle = '#ffd21f'; t.font = 'italic 800 78px "Barlow Condensed",sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText('LA MINA', 256, 60); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; add(new THREE.BoxGeometry(5.2, 1.12, .12), new THREE.MeshStandardMaterial({ map: tx, roughness: .8 }), 0, 6.3, 1.72);
    mundo.esc.add(g); this.gB = g; if (!pista.conBoca) { pista.conBoca = true; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const f = { x: b.x + s * (4.9 + k * .4), z: b.z + 1.2 - k * 1.3, r: .8, y: 1e3 }, q = Math.floor(f.x / 16) * 1000 + Math.floor(f.z / 16); (pista.fijos.get(q) || pista.fijos.set(q, []).get(q)).push(f); } }
  },
  // un trozo por vez: piso, techo y paredes donde la distancia cruza el cero
  redibujar() {
    const k = this.sucios?.values().next().value; if (k === undefined || !this.G) return; this.sucios.delete(k); const m = this.tro[k], C = this.CH, a0 = (k % 8) * C, b0 = (k >> 3) * C, n1 = this.n + 1, V = this.v, c = this.c, P = [], N = [], K = [], T = [], I = [];
    const col = (x, y, z, s) => { const h = this.hondo(z), e = .86 + .2 * Math.sin(y * 2.3 + Math.sin(x * .31) * 1.6 + z * .2) * s, r = lerp(.86, .55, h) * e, g = lerp(.70, .52, h) * e, b = lerp(.56, .60, h) * e; K.push(r, g, b); };
    const mapa = [new Map(), new Map()], ver = (i, j, t) => { const q = j * n1 + i, M = mapa[t]; let o = M.get(q); if (o !== undefined) return o; o = P.length / 3; M.set(q, o); const x = this.ox + i * c, z = this.oz + j * c, H = t ? this.techo : this.piso, y = H.call(this, x, z), gx = H.call(this, x + .5, z) - H.call(this, x - .5, z), gz = H.call(this, x, z + .5) - H.call(this, x, z - .5), l = Math.hypot(gx, 1, gz), s = t ? -1 : 1; P.push(x, y, z); N.push(-gx / l * s, s / l, -gz / l * s); T.push((x - 3000) * .22, z * .22); col(x, y, z, t ? 1 : .3); return o; };
    const pared = (x0, z0, x1, z1) => { let ej = 0; { const [a, b] = this.grad((x0 + x1) / 2, (z0 + z1) / 2); if ((z1 - z0) * a - (x1 - x0) * b < 0) ej = -1; if (Math.abs(b) < Math.abs(a)) ej += 4; if (ej === -1 || ej === 3) [x0, z0, x1, z1] = [x1, z1, x0, z0]; } const F = 5, o = P.length / 3; for (const [x, z] of [[x0, z0], [x1, z1]]) { const [gx, gz] = this.grad(x, z), f = this.piso(x, z) - .1, h = this.techo(x, z) + .1; for (let q = 0; q <= F; q++) { const u = q / F, y = lerp(f, h, u), w = q === 0 || q === F ? 0 : .34 * Math.sin(x * 1.1 + y * 1.7) * Math.sin(z * 1.0 - y * 1.1) + .13 * Math.sin(y * 5 + x * 3 + z * 2); P.push(x - gx * w, y, z - gz * w); N.push(gx, .12, gz); T.push((ej > 2 ? z : x - 3000) * .22, y * .22); col(x, y, z, 1); } } for (let q = 0; q < F; q++) I.push(o + q, o + q + 1, o + F + 1 + q, o + q + 1, o + F + 2 + q, o + F + 1 + q); };
    for (let j = b0; j < b0 + C; j++) for (let i = a0; i < a0 + C; i++) {
      const o = j * n1 + i, A = V[o], B = V[o + 1], D = V[o + n1], E = V[o + n1 + 1]; if (Math.max(A, B, D, E) < 0) continue; for (const t of [0, 1]) { const a = ver(i, j, t), b = ver(i + 1, j, t), d = ver(i, j + 1, t), e = ver(i + 1, j + 1, t); t ? I.push(a, b, d, b, e, d) : I.push(a, d, b, b, d, e); }
      const x = this.ox + i * c, z = this.oz + j * c, S = []; if (A > 0 !== B > 0) S.push([x + c * A / (A - B), z]); if (B > 0 !== E > 0) S.push([x + c, z + c * B / (B - E)]); if (D > 0 !== E > 0) S.push([x + c * D / (D - E), z + c]); if (A > 0 !== D > 0) S.push([x, z + c * A / (A - D)]); for (let q = 0; q + 1 < S.length; q += 2) pared(...S[q], ...S[q + 1]);
    }
    m.geometry.dispose(); const g = m.geometry = new THREE.BufferGeometry(); m.visible = P.length > 0; if (!P.length) return; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeBoundingSphere();
  },
  // ---------- luz: la del sol se apaga y las que ya existen pasan a ser faroles. No se agrega ni se saca ninguna
  ambiente(sol, relleno, esc, cielo) {
    cielo.visible = !this.dentro; { const q = !this.dentro && Abuelo.pol && Casa.luz(), P = Abuelo.pol; if (q) { P.position.set(q.x, q.y, q.z); P.distance = 15; P.decay = 1.3; P.intensity = 7 + 9 * (Dia.on ? Dia.nk : 0); P.color.set('#ffd39a'); this.pres = 1; return; } } if (!this.dentro) { const P = Abuelo.pol, nk = Dia.on ? Dia.nk : 0; if (P && Pie.on && nk > .05 && Math.hypot(Pie.x - CASA_AB.cx, Pie.z - CASA_AB.cz) > 26 && !enCiudad(Pie.x, Pie.z, 0)) { P.position.set(Pie.x - Math.sin(Pie.yaw) * .9 + Math.cos(Pie.yaw) * .5, Pie.y + 2.3, Pie.z - Math.cos(Pie.yaw) * .9 - Math.sin(Pie.yaw) * .5); P.distance = 22; P.decay = 1.4; P.intensity = 16 * nk; P.color.set('#ffdcae'); this.pres = 1; return; } if (this.pres) { this.pres = 0; const C = CASA_AB, L = Abuelo.pol; L.position.set(C.cx, pista.altura(C.cx, C.cz) + 2.7, C.cz); L.distance = 13; L.decay = 1.6; L.color.set('#ffce8a'); } return; } for (let k = 0; k < 2 && this.sucios?.size; k++) this.redibujar(); sol.intensity = 0; U.uSolCol.value.setRGB(0, 0, 0); relleno.intensity = .10; relleno.color.set('#8fa0b8'); esc.environmentIntensity = .05; esc.fog.color.setRGB(.012, .010, .009); esc.fog.near = 14; esc.fog.far = 105;
    const L = Abuelo.pol, q = quien(); if (L) { const p = Pie.on ? -.9 : 0, a = Pie.on ? Pie.yaw : q.ang; L.position.set(q.x + Math.sin(a) * p + Math.cos(a) * .5, q.y + 2.3, q.z + Math.cos(a) * p - Math.sin(a) * .5); L.distance = 24; L.decay = 1.5; L.intensity = 15; L.color.set('#ffdcae'); this.pres = 1; }
  },
  faros(torres, mio, rivales, pone, cam, fMio) {
    const q = quien(), O = this.faroles.map(f => ({ f, d: Math.hypot(f.x - q.x - Math.sin(camAng) * 6, f.z - q.z - Math.cos(camAng) * 6) })).sort((a, b) => a.d - b.d); [...torres, ...rivales].forEach((l, i) => { const o = O[i]; if (!o) { l.intensity = 0; return; } const f = o.f; l.position.set(f.x, f.y + .8, f.z); l.target.position.set(f.x + .01, f.y - 8, f.z); l.angle = 1.3; l.distance = f.r ? 40 : 28; l.color.set('#ffc27a'); l.intensity = (f.r ? 260 : 80) * suave(70, 45, o.d); }); mio.intensity = this.en(yo.x) ? fMio * .45 : 0; if (mio.intensity) pone(mio, yo);
  },
  // ---------- mapa
  mapa() { if (this.plano) return this.plano; const n = 560, c = this.plano = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = this.i(this.ox + i / 2, this.oz + j / 2), o = (j * n + i) * 4, h = j / n; const [r, a, b] = v > .4 ? [lerp(196, 120, h), lerp(170, 104, h), lerp(132, 116, h)] : v > -.3 ? [24, 20, 18] : [62, 54, 48]; I.data[o] = r; I.data[o + 1] = a; I.data[o + 2] = b; I.data[o + 3] = 255; } g.putImageData(I, 0, 0); return c; },
  pintarMapa(g) { g.fillStyle = '#3e3630'; g.fillRect(this.ox - 400, -540, 1080, 1080); g.drawImage(this.mapa(), this.ox, this.oz, 280, 280); }
};
