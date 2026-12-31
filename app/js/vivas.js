// PISTAS VIVAS: atajos, puentes y el sube y baja. Se arman junto con la pista.
const MED_A = 3.6, LIM_A = 2.85, PUENTE = 14, TABLA = 6; // medio ancho del atajo, hasta dónde llega el auto, largo del puente, medio largo del sube y baja
function crearAtajo(pista, [i0, j0]) {
  const a = pista.en(i0), b = pista.en(j0), D = Math.hypot(b.x - a.x, b.z - a.z), q = D * .5, P1 = [a.x + a.tx * q, a.z + a.tz * q], P2 = [b.x - b.tx * q, b.z - b.tz * q], cr = [];
  for (let k = 0; k <= 400; k++) { const t = k / 400, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, E = t * t * t; cr.push({ x: A * a.x + B * P1[0] + C * P2[0] + E * b.x, z: A * a.z + B * P1[1] + C * P2[1] + E * b.z }); }
  let l = 0; cr.forEach((p, k) => { if (k) l += Math.hypot(p.x - cr[k - 1].x, p.z - cr[k - 1].z); p.l = l; });
  const n = Math.round(l), P = []; for (let k = 0, c = 0; k <= n; k++) { const L = k / n * l; while (c < 399 && cr[c + 1].l < L) c++; const f = clamp((L - cr[c].l) / Math.max(1e-6, cr[c + 1].l - cr[c].l), 0, 1); P.push({ x: lerp(cr[c].x, cr[c + 1].x, f), z: lerp(cr[c].z, cr[c + 1].z, f) }); }
  P.forEach((p, k) => { const e = P[Math.max(0, k - 1)], f = P[Math.min(n, k + 1)], h = Math.hypot(f.x - e.x, f.z - e.z) || 1; p.tx = (f.x - e.x) / h; p.tz = (f.z - e.z) / h; p.ang = Math.atan2(p.tx, p.tz); });
  let km = 0; for (let k = 3; k < n - 3; k++) km = Math.max(km, Math.abs(envolver(P[k + 3].ang - P[k - 3].ang)) / 6);
  const at = { i: i0, j: j0, n, P, largo: l, v: Math.min(23, Math.sqrt(27 / Math.max(km, .02)) * .9), razon: (j0 - i0) / n,
    cerca(x, z) { let k = 0, m = 1e9; for (let i = 0; i <= n; i++) { const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < m) { m = d; k = i; } } const p = P[k], dx = x - p.x, dz = z - p.z; return { k: clamp(k + dx * p.tx + dz * p.tz, 0, n), lat: dx * p.tz - dz * p.tx, p, d: Math.sqrt(m) }; },
    punto(k, lat = 0) { const i = clamp(Math.floor(k), 0, n - 1), f = clamp(k - i, 0, 1), a = P[i], b = P[i + 1]; return { x: lerp(a.x, b.x, f) + a.tz * lat, z: lerp(a.z, b.z, f) - a.tx * lat, ang: a.ang }; },
    // lomo en el medio del atajo
    alto(k) { const u = (k - n * .46) / 9; return Math.abs(u) < 1 ? .85 * (.5 + .5 * Math.cos(u * Math.PI)) : 0; } };
  return at;
}
// Dónde está el auto: sobre la pista o adentro del atajo. Afuera de los dos hay pared
function situar(pista, a) {
  const A = pista.atajo, N = pista.N;
  if (!A || !a.enA) {
    const M = pista.ubicar(a.x, a.z, a.idx); if (!A) return M; const m = ((M.i % N) + N) % N;
    if (m >= A.i - 1 && m <= A.i + 40 && Math.abs(M.lat) > LIM - .05) { const q = A.cerca(a.x, a.z); if (q.k > 1 && q.k < A.n * .5 && Math.abs(q.lat) < LIM_A) { a.enA = true; return enAtajo(A, q, M.i - m); } }
    return M;
  }
  const q = A.cerca(a.x, a.z), base = Math.floor(a.idx / N) * N, fin = q.k > A.n * .5, [x0, x1] = fin ? [A.j - 34, A.j + 12] : [A.i - 10, A.i + 40]; let mi = x0, md = 1e9;
  for (let i = x0; i <= x1; i++) { const p = pista.en(i), d = (p.x - a.x) ** 2 + (p.z - a.z) ** 2; if (d < md) { md = d; mi = i; } }
  if (Math.sqrt(md) < LIM - (fin ? 0 : .3)) { a.enA = false; return pista.ubicar(a.x, a.z, base + mi); }
  return enAtajo(A, q, base);
}
const enAtajo = (A, q, base) => { const s = base + A.i + q.k * A.razon; return { i: Math.round(s), s, lat: q.lat, p: q.p, lim: LIM_A, k: q.k }; };

// Sube y baja: una tabla que gira en el medio. Baja del lado del peso
class SubeBaja {
  constructor(pista, i) { const p = pista.en(i + TABLA); Object.assign(this, { i, x: p.x, z: p.z, tx: p.tx, tz: p.tz, ang: p.ang, alto: .72, vistos: new Set(), par: 0, t: 0, v: 0 }); this.tope = this.alto / TABLA; this.t = this.tope; }
  reiniciar() { this.t = this.tope; this.v = 0; this.par = 0; this.vistos.clear(); }
  lon(x, z) { return (x - this.x) * this.tx + (z - this.z) * this.tz; }
  altura(x, z) { const l = this.lon(x, z); if (l < -TABLA - .1 || l > TABLA + .1) return -9; const t = (x - this.x) * this.tz - (z - this.z) * this.tx; if (Math.abs(t) > ANCHO / 2 + .3) return -9; return Math.min(this.alto + this.t * l + .07, (l + TABLA + .15) * .8); }
  // cada auto avisa en cada paso; cuando uno se repite, ya pasaron todos y la tabla se mueve
  paso(a, dt) {
    if (this.vistos.has(a)) { const e = this.par || .35; this.v += (e * 26 - this.v * 5) * dt * this.tope; this.t += this.v * dt; if (Math.abs(this.t) > this.tope) { this.t = Math.sign(this.t) * this.tope; if (Math.abs(this.v) > .12 && this.par) this.golpe = Math.abs(this.v); this.v = 0; } this.vistos.clear(); this.par = 0; }
    this.vistos.add(a); const l = this.lon(a.x, a.z); if (Math.abs(l) > TABLA + 6 || l > TABLA || Math.abs((a.x - this.x) * this.tz - (a.z - this.z) * this.tx) > 7) return;
    if (a.piso) this.par -= clamp(l / TABLA, -1, 1) * a.clase.masa * (l < -TABLA ? 1.5 : 1) * 1.6;
  }
}

// ---------- Dibujo de todo lo anterior y del público
function dibujarVivas(pista, { esc, d, cal, rnd, lug, oc = [] }) {
  const { atajo, puente, subeBaja } = pista, tabla = (w, h, l, n, poner) => { const ge = new THREE.BoxGeometry(w, h, l), u = ge.attributes.uv; ge.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ge.attributes.position.count * 3).fill(1), 3)); const la = [w, h, l], mx = Math.max(w, h, l); for (let i = 0; i < u.count; i++) { const ej = w === mx ? u.getX(i) : u.getY(i), ot = w === mx ? u.getY(i) : u.getX(i); u.setXY(i, ot * 1.5, ej * mx * 3); } void la; const im = new THREE.InstancedMesh(ge, material('madera'), n), O = new THREE.Object3D(), c = new THREE.Color(); O.rotation.order = 'YXZ'; for (let i = 0; i < n; i++) { O.rotation.set(0, 0, 0); O.scale.setScalar(1); poner(O, i); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, c.setScalar(.72 + rnd() * .42)); } im.castShadow = im.receiveShadow = true; return im; };
  const rot = (texto, w, h, fondo = '#f7c815') => { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = fondo; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = g.fillStyle = '#15171c'; g.lineWidth = 26; g.strokeRect(26, 26, c.width - 52, c.height - 52); g.font = `italic 800 ${c.height * .62}px "Barlow Condensed", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, c.width / 2, c.height * .54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 12; return mojable(new THREE.MeshStandardMaterial({ map: t, roughness: .55 }), .4); };
  // ---- atajo: borde de caño liso y cartel en la entrada
  if (atajo) {
    const mB = mojable(new THREE.MeshStandardMaterial({ color: '#e0701c', roughness: .55, normalMap: T('goma_n', 30, 2), normalScale: v2(.35) }), .8), libre = (x, z) => { for (let i = atajo.i - 14; i <= atajo.j + 14; i++) { const p = pista.en(i); if ((p.x - x) ** 2 + (p.z - z) ** 2 < (ANCHO / 2 + .55) ** 2) return false; } return true; };
    for (const s of [1, -1]) { let tr = []; const cerrar = () => { if (tr.length > 3) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tr), tr.length * 3, .36, 12, false), mB); m.castShadow = m.receiveShadow = true; esc.add(m); } tr = []; }; for (let k = 0; k <= atajo.n; k++) { const q = atajo.punto(k, s * (MED_A + .4)); if (libre(q.x, q.z)) tr.push(new THREE.Vector3(q.x, pista.altura(q.x, q.z) + .22, q.z)); else cerrar(); } cerrar(); }
    let mejor = null; for (let k = 2; k < atajo.n * .5 && !mejor; k++) for (const s of [1, -1]) { const q = atajo.punto(k, s * (MED_A + 1.5)), dm = pista.ubicar(q.x, q.z, atajo.i + Math.round(k)); if (!mejor && Math.abs(dm.lat) > ANCHO / 2 + 1.5 && libre(q.x, q.z)) { const m = atajo.punto(k, -s * 2); if (Math.hypot(dm.p.x - m.x, dm.p.z - m.z) > Math.hypot(dm.p.x - q.x, dm.p.z - q.z)) mejor = { ...q, s }; } }
    if (mejor) { const g = new THREE.Group(), y = pista.altura(mejor.x, mejor.z); for (const x of [-1.7, 1.7]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 3.6, 10), new THREE.MeshStandardMaterial({ color: '#c3c7ce', metalness: 1, roughness: .32 })); p.position.set(x, 1.6, .08); p.castShadow = true; g.add(p); }
      const c = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, .1), [...Array(6)].map((_, i) => i === 5 ? rot(mejor.s > 0 ? 'ATAJO »' : '« ATAJO', 4.2, 1.5) : mB)); c.position.y = 2.7; c.castShadow = true; g.add(c); g.position.set(mejor.x, y, mejor.z); g.rotation.y = mejor.ang; esc.add(g); }
  }
  // ---- puente: tablas, vigas, baranda y el arroyo que pasa por abajo
  if (puente) {
    const at = u => pista.punto(puente.i + u, 0), H = (u, l = 0) => { const p = pista.punto(puente.i + u, l); return pista.altura(p.x, p.z); }, inc = u => -Math.atan2(H(u + .3) - H(u - .3), .6 * pista.ds), n = Math.round(PUENTE / .5);
    esc.add(tabla(ANCHO + 1.5, .12, .44, n, (O, i) => { const u = (i + .5) * PUENTE / n, p = at(u); O.position.set(p.x, H(u) + .0, p.z); O.rotation.set(inc(u), p.ang + (rnd() - .5) * .012, 0); }));
    const m = 14; for (const [an, alto, off, y] of [[.34, .5, 0, -.36], [.16, .22, 1, 1.35]]) esc.add(tabla(an, alto, PUENTE / m + .12, m * 2, (O, i) => { const s = i % 2 ? 1 : -1, u = ((i >> 1) + .5) * PUENTE / m, p = pista.punto(puente.i + u, s * (ANCHO / 2 + .6 * off - (off ? 0 : .5))); O.position.set(p.x, H(u) + y, p.z); O.rotation.set(inc(u), p.ang, 0); }));
    esc.add(tabla(.2, 1.9, .2, 16, (O, i) => { const s = i % 2 ? 1 : -1, u = (i >> 1) * PUENTE / 7, p = pista.punto(puente.i + u, s * (ANCHO / 2 + .6)); O.position.set(p.x, H(u) + .5, p.z); O.rotation.y = p.ang; }));
    esc.add(tabla(.45, 3, .45, 8, (O, i) => { const p = pista.punto(puente.i + (i & 1 ? 9.4 : 4.6), [-4.2, -1.4, 1.4, 4.2][i >> 1]); O.position.set(p.x, H(i & 1 ? 9.4 : 4.6) - 1.7, p.z); }));
    const q = puente.medio, ag = new THREE.Mesh(new THREE.PlaneGeometry(27, 10.5).rotateX(-Math.PI / 2), parche(new THREE.MeshStandardMaterial({ color: new THREE.Color(d.agua).multiplyScalar(.8), roughness: .06 }), { clave: 'arroyo', u: { tAg: { value: R.tex.agua_n }, uT: U.uT }, vp: 'varying vec3 vW;', v: 'vW=(modelMatrix*vec4(position,1.)).xyz;', fp: '#define REFLEJO\nvarying vec3 vW;uniform sampler2D tAg;uniform float uT;float reflejo=1.;', normal: '{vec2 e=(texture2D(tAg,vW.xz*.12+uT*.05).xy+texture2D(tAg,vW.zx*.31-uT*.03).xy-1.)*.3;normal=normalize((viewMatrix*vec4(normalize(vec3(e.x,1.,e.y)),0.)).xyz);}' }));
    ag.position.set(q.x, -.95, q.z); ag.rotation.y = q.ang; ag.receiveShadow = true; esc.add(ag);
  }
  // ---- sube y baja
  let eje = null; if (subeBaja) {
    const S = subeBaja, g = new THREE.Group(); eje = new THREE.Group(); g.position.set(S.x, 0, S.z); g.rotation.y = S.ang; eje.position.y = S.alto; const n = 24;
    eje.add(tabla(ANCHO + .4, .11, .46, n, (O, i) => O.position.set(0, .015, (i + .5) / n * 2 * TABLA - TABLA)), tabla(.3, .3, TABLA * 2 - .3, 4, (O, i) => O.position.set(-4.2 + i * 2.8, -.18, 0)));
    const ma = material('naranja'), blanco = new THREE.MeshStandardMaterial({ color: '#f0c419', roughness: .5 }); for (const z of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(ANCHO + .4, .03, .34), blanco); f.position.set(0, .09, z * (TABLA - .2)); f.receiveShadow = true; eje.add(f); } void ma;
    const cil = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, ANCHO + 1.6, 24).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b9bec6', metalness: 1, roughness: .3 })); cil.position.y = S.alto - .36; cil.castShadow = true; g.add(cil);
    for (const s of [1, -1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.42, 1.1, S.alto + .5, 4).rotateY(Math.PI / 4), mojable(new THREE.MeshStandardMaterial({ color: '#c4342b', roughness: .5 }), .5)); b.position.set(s * (ANCHO / 2 + .9), S.alto * .5 - .2, 0); b.castShadow = true; g.add(b); }
    g.add(eje); esc.add(g);
  }
  // ---- público: grupitos alrededor de la pista, que saltan más cuando pasan autos
  const uFi = { value: 0 }, uA = { value: Array.from({ length: 6 }, () => new THREE.Vector2(999, 999)) }, gente = [[], []];
  if (R.mod.publicoA) { const cupo = lug === 'casa' ? 9 : [18, 30, 46, 60][cal]; for (let i = 0; i < cupo * 90 && gente[0].length + gente[1].length < cupo; i++) { const l = rnd() < .62, lado = rnd() < .5 ? 1 : -1; const cx = l ? (rnd() - .5) * 178 : lado * (90 + rnd() * 4), cz = l ? -(60 + rnd() * 5) : (rnd() - .55) * 104, m = 1 + (rnd() * 4 | 0); for (let k = 0; k < m; k++) { const x = cx + (l ? k * 3.4 : 0) + rnd() * .6, z = cz + (l ? 0 : k * 3.4) + rnd() * .8; if (Math.abs(x) > 96 || Math.abs(z) > 66.5 || pista.aPista(x, z) < ANCHO / 2 + 3 || (lug === 'playa' && z < -49) || oc.some(p => Math.hypot(p.x - x, p.z - z) < p.rad + 1.2) || [...gente[0], ...gente[1]].some(p => Math.hypot(p.x - x, p.z - z) < 3)) continue; let j = 0, md = 1e9; pista.P.forEach((p, q) => { const D = (p.x - x) ** 2 + (p.z - z) ** 2; if (D < md) { md = D; j = q; } }); const p = pista.P[j], nino = rnd() < .25; gente[rnd() < .5 ? 0 : 1].push({ x, z, y: pista.altura(x, z) - .05, r: Math.atan2(p.x - x, p.z - z) + (rnd() - .5) * .5, e: nino ? .62 + rnd() * .1 : .92 + rnd() * .14, i: rnd() * 999 | 0 }); } }
    const ropa = ['#b8256b', '#3a93c9', '#d8a514', '#4c8c3a', '#c74a22', '#e8e4da', '#2c3440', '#7c4fb0', '#74b9e8', '#f1f1ee'], gor = ['#1f2126', '#e8e6df', '#b2222a', '#23407c', '#3f7d4a'], pie = ['#fff', '#b9927c', '#f3d5c0', '#8c6a58', '#f0d8c8'], jn = ['#fff', '#c9b48e', '#6c7078', '#a9c0e8'], hechosP = {};
    const mG = n => hechosP[n] ||= (m => { m.name = n + 'P'; return parche(m, { clave: 'publico', u: { uT: U.uT, uA }, vp: 'uniform float uT;uniform vec2 uA[6];', v: '{vec3 o=instanceMatrix[3].xyz;float c=0.;for(int i=0;i<6;i++)c=max(c,1.-smoothstep(6.,26.,distance(o.xz,uA[i])));float f=fract(sin(dot(floor(o.xz),vec2(12.9,78.2)))*437.5),s=abs(sin(uT*(5.2+f*2.4)+f*40.));transformed.y+=s*c*1.5+.04*sin(uT*2.+f*30.)*step(8.,transformed.y);transformed.x+=sin(uT*(1.2+f)+f*20.)*.012*transformed.y*(1.+c);}' }); })(new (material(n).constructor)().copy(material(n)));
    gente.forEach((l, k) => { if (l.length) esc.add(instanciar(k ? 'publicoB' : 'publicoA', l, { mat: mG, tinte: (m, i, p) => m === 'tela' ? ropa[p.i % 10] : m === 'gorra' ? gor[p.i % 5] : m === 'piel' ? pie[p.i % 5] : m === 'jean' ? jn[p.i % 4] : '#fff' })); }); }
  return { gente: gente[0].length + gente[1].length, paso(autos) { if (eje) eje.rotation.x = -subeBaja.t * 1; autos.forEach((a, i) => { if (i < 6) uA.value[i].set(a.x, a.z); }); }, uFi };
}
