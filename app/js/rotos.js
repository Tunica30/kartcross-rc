// ROTOS: lo que se ve cuando chocás un árbol o un poste. El chico se quiebra y cae, el grande tiembla y suelta hojas, el poste queda torcido.
const Rotos = {
  L: [], n: 0,
  limpiar() { this.L = []; this.n = 0; this.toc = null; },
  tocon(f, y) { // lo que queda en pie del tronco
    if (!this.toc || this.toc.parent !== mundo.esc) { const g = new THREE.CylinderGeometry(.8, 1.12, 1, 14, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .49) { const x = p.getX(i), z = p.getZ(i); p.setY(i, .5 + .34 * Math.sin(x * 9 + z * 5) * Math.cos(z * 11) + .18 * x); } g.computeVertexNormals(); this.toc = new THREE.InstancedMesh(g, [material('corteza'), material('madera'), material('corteza')], 64); this.toc.count = 0; this.toc.frustumCulled = false; this.toc.castShadow = this.toc.receiveShadow = true; mundo.esc.add(this.toc); }
    const o = this.o ||= new THREE.Object3D(), r = f.r * .86, h = .75; o.position.set(f.x, y + h / 2 - .12, f.z); o.rotation.set(0, f.x * 7, 0); o.scale.set(r, h, r); o.updateMatrix(); const k = this.n++ % 64; this.toc.setMatrixAt(k, o.matrix); this.toc.count = Math.min(64, this.n); this.toc.instanceMatrix.needsUpdate = true;
  },
  hojas(f, y, n, nx, nz) { const c = this.cH ||= new THREE.Color(), J = k => (Math.random() - .5) * k; for (let i = 0; i < n; i++) { c.setHSL(.24 + Math.random() * .07, .42, .10 + Math.random() * .14); mundo.part.terron(f.x + J(3.4), y + 2 + Math.random() * 3.2, f.z + J(3.4), nx * 2 + J(4), J(3), nz * 2 + J(4), .16 + Math.random() * .3, c, false); } },
  paso(dt) {
    const R = pista.roturas; if (!R) return; while (R.length) {
      const { f, nx, nz, J, vn } = R.shift(), y = pista.altura(f.x, f.z), cerca = clamp(1 - Math.hypot(f.x - yo.x, f.z - yo.z) / 60, 0, 1); let T = f.T; if (!T) { T = f.T = { f, y, a: 0, w: 0, mm: f.ver?.map(v => new THREE.Matrix4().fromArray(v.t.M, v.i * 16)) }; } T.nx = nx; T.nz = nz; T.quieto = 0; if (!this.L.includes(T)) this.L.push(T);
      if (f.arbol) { this.hojas(f, y, Math.min(46, 6 + vn * 2.2), nx, nz); if (f.roto && !T.cae) { T.cae = 1; T.w = Math.min(2.2, .4 + vn * .07); this.tocon(f, y); for (let i = 0; i < 12; i++) mundo.part.terron(f.x, y + .5, f.z, nx * 3 + (Math.random() - .5) * 6, 2 + Math.random() * 4, nz * 3 + (Math.random() - .5) * 6, .25 + Math.random() * .4, this.cM ||= new THREE.Color('#b98a55'), false); if (cerca) Sonido.quiebre?.(cerca); } else T.tiembla = Math.min(.05, J * .0016 / Math.max(.3, f.e)), T.t = 0; }
      else { if (f.roto && !T.cae) { T.cae = 1; T.w = Math.min(3, .8 + vn * .08); } mundo.part.chispas(f.x, y + .6, f.z, Math.min(40, vn * 2.5), nx * vn * .3, nz * vn * .3); if (cerca) Sonido.chapa?.(cerca * Math.min(1, vn / 12)); }
    }
    for (let i = this.L.length - 1; i >= 0; i--) {
      const T = this.L[i], f = T.f, arb = f.arbol; let off = 0;
      if (T.cae) { const tope = 1.5 - Math.atan(((pista.altura(f.x + T.nx * 5, f.z + T.nz * 5) - T.y) / 5)); T.w += (1.1 + 7.5 * Math.sin(T.a)) * dt * (arb ? .8 : 1.1); T.a += T.w * dt; if (T.a >= tope) { T.a = tope; if (T.w > 1.2) { if (arb) this.hojas({ x: f.x + T.nx * 4, z: f.z + T.nz * 4 }, T.y - 1.6, 26, T.nx, T.nz); mundo.estallar(f.x + T.nx * 4, T.y, f.z + T.nz * 4, 8, 3); Sonido.golpe(3.5 * clamp(1 - Math.hypot(f.x - yo.x, f.z - yo.z) / 50, 0, 1), true); } T.w *= -.18; if (Math.abs(T.w) < .12) T.w = 0; T.quieto += dt; } off = suave(.5, 1.45, T.a); }
      else if (arb) { T.t += dt; T.a = T.tiembla * Math.sin(T.t * 15) * Math.exp(-T.t * 2.2); if (T.t > 2.6) { T.a = 0; T.quieto = 9; } }
      else { T.w += ((f.dob - T.a) * 260 - T.w * 13) * dt; T.a += T.w * dt; if (Math.abs(T.w) < .01 && Math.abs(f.dob - T.a) < .002) T.quieto = 9; }
      const piv = T.cae && arb ? .5 : 0, M = this.M ||= new THREE.Matrix4(), Q = this.Q ||= new THREE.Quaternion(), e = this.E ||= new THREE.Vector3(), A = this.A ||= new THREE.Matrix4(); Q.setFromAxisAngle(e.set(T.nz, 0, -T.nx), T.a); M.makeRotationFromQuaternion(Q); A.makeTranslation(-f.x, -T.y - piv, -f.z); M.multiply(A); A.makeTranslation(f.x + T.nx * off * (arb ? .9 : .1), T.y + piv - off * (arb ? .22 : -.12), f.z + T.nz * off * (arb ? .9 : .1)); M.premultiply(A);
      f.ver?.forEach((v, k) => mover(mundo.bosque, v, A.multiplyMatrices(M, T.mm[k]))); if (T.quieto > .7) this.L.splice(i, 1);
    }
  }
};
// mueve una copia que comparte grupo con otras: solo agranda la esfera del grupo si hace falta
const mover = (B, v, m) => { const { t, i, tr } = v; t.M.set(m.elements, i * 16); const q = B.qm ||= new THREE.Vector3(); q.copy(t.c).applyMatrix4(m); t.E[i * 4] = q.x; t.E[i * 4 + 1] = q.y; t.E[i * 4 + 2] = q.z; tr.r = Math.max(tr.r, Math.hypot(q.x - tr.x, q.y - tr.y, q.z - tr.z) + t.E[i * 4 + 3]); };
