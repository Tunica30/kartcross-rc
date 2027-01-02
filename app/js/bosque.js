// BOSQUE: todo lo que se repite en el mundo abierto (árboles, piedras, casas). Junta miles de copias en pocas
// llamadas de dibujo y manda a la placa solo las que se ven, o las que hacen sombra donde hace falta.
// De lejos usa formas con menos triángulos: se cambian recién cuando ocupan tan poco que no se nota.
const geoLejos = (geo, modo) => { const L = geo.lejos ||= {}; return L[modo] === undefined ? L[modo] = hacerLejos(geo, modo) : L[modo]; };
function hacerLejos(geo, modo) {
  const at = geo.attributes, n = at.position.count, ix = geo.index ? geo.index.array : Uint32Array.from({ length: n }, (_, i) => i), P = at.position; geo.computeBoundingSphere();
  if (modo === 'hojas' || modo === 'hojas3') { // la mitad de las hojas, un poco más grandes: la copa queda igual de tupida
    const N = modo === 'hojas3' ? op.liv ? 5 : 3 : 2, es = N > 3 ? 2.1 : N === 3 ? 1.68 : 1.4, pa = Int32Array.from({ length: n }, (_, i) => i), raiz = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }; for (let i = 0; i < ix.length; i += 3) { const a = raiz(ix[i]); pa[raiz(ix[i + 1])] = a; pa[raiz(ix[i + 2])] = a; }
    const m = new Map(); for (let i = 0; i < ix.length; i += 3) { const a = raiz(ix[i]); let q = m.get(a); if (!q) m.set(a, q = { t: [], v: new Set() }); q.t.push(ix[i], ix[i + 1], ix[i + 2]); for (let k = 0; k < 3; k++) q.v.add(ix[i + k]); }
    if (m.size < 60) return null; const g = geo.clone(), p = g.attributes.position, id = []; let c = 0;
    for (const { t, v } of m.values()) { if (c++ % N) continue; let x = 0, y = 0, z = 0; for (const i of v) { x += P.getX(i); y += P.getY(i); z += P.getZ(i); } x /= v.size; y /= v.size; z /= v.size; for (const i of v) p.setXYZ(i, x + (P.getX(i) - x) * es, y + (P.getY(i) - y) * es, z + (P.getZ(i) - z) * es); for (const i of t) id.push(i); }
    g.setIndex(id); g.boundingSphere = geo.boundingSphere; return g;
  }
  // piedras: se funden los puntos que caen en la misma celda
  const R0 = geo.boundingSphere.radius, e = R0 / ((op.liv ? { tronco: 18, chapa: 14 } : { tronco: 34, chapa: 20 })[modo] || 7), cl = new Map(), rep = new Int32Array(n), sum = []; for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) / e) + ',' + Math.round(P.getY(i) / e) + ',' + Math.round(P.getZ(i) / e); let q = cl.get(k); if (q === undefined) { cl.set(k, q = sum.length); sum.push({ n: 0, i, x: 0, y: 0, z: 0, a: 0, b: 0, c: 0 }); } const s = sum[q]; s.n++; s.x += P.getX(i); s.y += P.getY(i); s.z += P.getZ(i); s.a += at.normal.getX(i); s.b += at.normal.getY(i); s.c += at.normal.getZ(i); rep[i] = q; }
  const g = new THREE.BufferGeometry(), id = [], vi = new Set(); for (let i = 0; i < ix.length; i += 3) { const a = rep[ix[i]], b = rep[ix[i + 1]], c = rep[ix[i + 2]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (vi.has(k)) continue; vi.add(k); id.push(a, b, c); }
  for (const k in at) { const t = at[k], z = t.itemSize, f = new Float32Array(sum.length * z); sum.forEach((s, j) => { for (let q = 0; q < z; q++) f[j * z + q] = t.getComponent(s.i, q); if (k === 'position') f.set([s.x / s.n, s.y / s.n, s.z / s.n], j * z); if (k === 'normal') { const l = Math.hypot(s.a, s.b, s.c) || 1; f.set([s.a / l, s.b / l, s.c / l], j * z); } }); g.setAttribute(k, new THREE.BufferAttribute(f, z)); }
  g.setIndex(id); g.boundingSphere = geo.boundingSphere; return g;
}
class Bosque {
  constructor(esc, sol, sol2, S) { Object.assign(this, { esc, sol, sol2, S, T: {}, L: [], foco: new THREE.Vector3(), f: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere(), lx: new THREE.Vector3(), ly: new THREE.Vector3() }); }
  // suma un grupo de copias. tope: distancia (al centro cx, cz) desde la que no se dibuja
  sumar(nombre, lista, { mat = material, tinte = null, lejos = null, tope = 1e9, cx = 0, cz = 0, clave = '', max = 1e9 } = {}) {
    const k = nombre + clave, t = this.T[k] ||= { G: R.mod[nombre].map(({ geo, m }) => ({ geo, m, mat: mat(m), col: [], lej: typeof lejos === 'string' ? geoLejos(geo, lejos) : lejos?.g ? geoLejos(geo, lejos.g) : null })), H: lejos?.n ? R.mod[lejos.n].map(({ geo, m }) => ({ geo, m, mat: mat(m), col: [] })) : null, k: lejos?.k || 34, max2: max * max, M: [], E: [], tr: [], n: 0, tinte: !!tinte }, O = this.O ||= new THREE.Object3D(), c = this.c ||= new THREE.Color(), q = this.q ||= new THREE.Vector3(), ini = t.n;
    if (t.r === undefined) { const b = new THREE.Box3(); for (const g of t.G) { g.geo.computeBoundingBox(); b.union(g.geo.boundingBox); } t.c = b.getCenter(new THREE.Vector3()); t.r = b.getSize(new THREE.Vector3()).length() / 2; }
    for (const g of t.H ? [...t.G, ...t.H] : t.G) lista.forEach((p, i) => { if (tinte) { c.set(tinte(g.m, i, p) || '#fff'); g.col.push(c.r, c.g, c.b); } });
    const bx = new THREE.Box3(); let rm = 0; for (const p of lista) { O.position.set(p.x, p.y, p.z); O.rotation.set(p.rx || 0, p.r || 0, p.rz || 0); O.scale.setScalar(p.e || 1); if (p.es) O.scale.set(...p.es); O.updateMatrix(); for (const v of O.matrix.elements) t.M.push(v); q.copy(t.c).applyMatrix4(O.matrix); const r = t.r * Math.max(O.scale.x, O.scale.y, O.scale.z) + .6; t.E.push(q.x, q.y, q.z, r); bx.expandByPoint(q); rm = Math.max(rm, r); t.n++; }
    const ce = bx.getCenter(new THREE.Vector3()); t.tr.push({ a: ini, b: t.n, x: ce.x, y: ce.y, z: ce.z, r: bx.getSize(q).length() / 2 + rm, tope, cx, cz, d: 0 }); return { t, i: ini, tr: t.tr[t.tr.length - 1] };
  }
  listo() {
    for (const k in this.T) {
      const t = this.T[k]; t.M = Float32Array.from(t.M); t.E = Float32Array.from(t.E); const hay = t.H || t.G.some(g => g.lej), at = z => { const a = new THREE.InstancedBufferAttribute(new Float32Array(t.n * z), z); a.setUsage(THREE.DynamicDrawUsage); return a; };
      const juego = (que, geo, G = t.G) => { const s = { G, m: at(16), c: t.tinte && que < 2 ? G.map(() => at(3)) : null, n: 0, L: [] }; G.forEach((g, i) => { const im = new THREE.InstancedMesh(geo(g), g.mat, 0); im.instanceMatrix = s.m; if (s.c) im.instanceColor = s.c[i]; im.frustumCulled = false; im.matrixAutoUpdate = false; im.receiveShadow = que < 2; im.castShadow = que === 2; if (que === 2) { im.onBeforeRender = () => { im.count = 0; }; im.onBeforeShadow = (r, o, c, sc) => { im.count = sc === this.sol2.shadow.camera ? s.n : s.cerca; }; } this.esc.add(im); s.L.push(im); }); return s; };
      for (const g of t.H ? [...t.G, ...t.H] : t.G) g.col = Float32Array.from(g.col); t.V = juego(0, g => g.geo); t.F = hay ? juego(1, g => g.lej || g.geo, t.H || t.G) : null; t.S = juego(2, g => g.geo); this.L.push(t);
    }
    this.esc.onBeforeRender = (r, e, cam) => this.preparar(cam, r.shadowMap.autoUpdate);
  }
  // cambia de lugar una copia (la mueve la física)
  mover(t, i, tr, m) { t.M.set(m.elements, i * 16); const q = this.qm ||= new THREE.Vector3(); q.copy(t.c).applyMatrix4(m); t.E[i * 4] = tr.x = tr.cx = q.x; t.E[i * 4 + 1] = tr.y = q.y; t.E[i * 4 + 2] = tr.z = tr.cz = q.z; }
  mete(t, s, i) { const M = t.M, A = s.m.array, o = s.n * 16, e = i * 16; for (let k = 0; k < 16; k++) A[o + k] = M[e + k]; if (s.c) for (let j = 0; j < s.c.length; j++) { const C = s.G[j].col, B = s.c[j].array, u = s.n * 3, v = i * 3; B[u] = C[v]; B[u + 1] = C[v + 1]; B[u + 2] = C[v + 2]; } s.n++; }
  sube(s) { if (s.n) for (const a of s.c ? [s.m, ...s.c] : [s.m]) { a.clearUpdateRanges(); a.addUpdateRange(0, s.n * a.itemSize); a.needsUpdate = true; } for (const im of s.L) { im.count = s.n; im.visible = s.n > 0; } }
  preparar(cam, sombra) {
    if (this.calor) { // precalentado: una copia de cada cosa, para que la placa ya tenga todo listo antes de salir
      for (const t of this.L) for (const s of [t.V, t.F, t.S]) if (s) { s.n = 0; this.mete(t, s, 0); s.cerca = 1; this.sube(s); } return;
    }
    const X = cam.position.x, Y = cam.position.y, Z = cam.position.z, p = this.f.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes, S = this.S, todo = this.sol2.shadow.needsUpdate, F = this.foco;
    // cuánto agranda la cámara: a bordo, con el lente cerrado, el detalle se conserva más lejos
    const Z5 = cam.projectionMatrix.elements[5] / 1.5, afuera = (x, y, z, r) => { for (let k = 0; k < 6; k++) { const n = p[k].normal; if (n.x * x + n.y * y + n.z * z + p[k].constant < -r) return true; } return false; };
    const lx = this.lx.set(0, 1, 0).cross(S).normalize(), ly = this.ly.copy(S).cross(lx), caja = l => [l.target.position.dot(lx), l.target.position.dot(ly), l.shadow.camera.right], [ax, ay, ak] = caja(this.sol), [bx, by, bk] = caja(this.sol2), en = (x, y, z, r, cx, cy, k) => Math.abs(x * lx.x + y * lx.y + z * lx.z - cx) < k + r && Math.abs(x * ly.x + y * ly.y + z * ly.z - cy) < k + r, RF = 46; // alcance de los faros y las luces de la calle
    for (const t of this.L) {
      const K = t.k * (op.liv ? .6 : 1) * Z5, E = t.E, V = t.V, L = t.F, s = t.S; V.n = 0; if (L) L.n = 0; const ver = this.ver ||= []; ver.length = 0;
      // para los reflejos alcanza con lo grande y en su versión liviana
      if (this.reflejo) { const D = L || V; for (const q of t.tr) { if (afuera(q.x, q.y, q.z, q.r)) continue; for (let i = q.a, e = i * 4; i < q.b; i++, e += 4) { const x = E[e], y = E[e + 1], z = E[e + 2], r = E[e + 3], d2 = (x - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2; if (d2 < 9e4 && r * r > d2 * .0022 && !afuera(x, y, z, r)) this.mete(t, D, i); } } this.sube(V); if (L) this.sube(L); if (!sombra) { for (const im of s.L) im.visible = false; continue; } }
      for (const q of t.tr) { if (this.reflejo) break; if (Math.hypot(q.cx - X, q.cz - Z) >= q.tope || afuera(q.x, q.y, q.z, q.r)) continue; q.d = Math.hypot(q.x - X, q.y - Y, q.z - Z); ver.push(q); } ver.sort((a, b) => a.d - b.d);
      for (const q of ver) for (let i = q.a, e = i * 4; i < q.b; i++, e += 4) { const x = E[e], y = E[e + 1], z = E[e + 2], r = E[e + 3]; const d2 = (x - X) ** 2 + (y - Y) ** 2 + (z - Z) ** 2; if (d2 > t.max2 * Z5 * Z5 || afuera(x, y, z, r)) continue; if (L && d2 > (K * r) ** 2) this.mete(t, L, i); else this.mete(t, V, i); }
      this.sube(V); if (L) this.sube(L); if (!sombra) { for (const im of s.L) im.visible = false; continue; }
      s.n = 0; const cer = q => en(q.x, q.y, q.z, q.r, ax, ay, ak) || Math.hypot(q.x - F.x, q.z - F.z) < RF + q.r, c1 = e => { const x = E[e], y = E[e + 1], z = E[e + 2], r = E[e + 3]; return en(x, y, z, r, ax, ay, ak) || Math.hypot(x - F.x, z - F.z) < RF + r; };
      for (const q of t.tr) if (cer(q)) for (let i = q.a; i < q.b; i++) if (c1(i * 4)) this.mete(t, s, i); s.cerca = s.n;
      if (todo && t.max2 > 1e9) for (const q of t.tr) if (en(q.x, q.y, q.z, q.r, bx, by, bk)) for (let i = q.a; i < q.b; i++) { const e = i * 4; if (!c1(e) && en(E[e], E[e + 1], E[e + 2], E[e + 3], bx, by, bk)) this.mete(t, s, i); }
      this.sube(s);
    }
  }
}
