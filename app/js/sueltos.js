// SUELTOS: cosas que se pueden llevar por delante (conos, tambores, cajas, cubiertas, tachos y las piezas que se
// caen del auto). La física es de Jolt. Los autos empujan pero no se frenan: el manejo sigue siendo el de siempre.
const FORMAS = { // radio o medidas, alto, masa y agarre, en el tamaño del modelo
  cono: { r: .5, h: 1.8, m: 2, f: .7 }, tambor: { r: 1.75, h: 5.2, m: 14, f: .5 }, cubiertas: { r: 1.9, h: 3, m: 16, f: .9 }, tacho: { r: 1.4, h: 4.4, m: 9, f: .5 }, pelota: { bola: .66, m: 1.2, f: .5, rb: .7 }, g_cubiertas: { r: .6, h: 1.84, m: 7, f: .9 }, bloque1: { c: [.85, .92, 1.4], cx: .17, m: 5, f: .6 }, balde: { r: .9, h: 2.2, m: 2, f: .5 }, cajaR: { c: [.88, .75, .68], m: 6, f: .6 }, valla: { c: [3.5, 2.6, 1.1], m: 10, f: .6 }
};
const Sueltos = {
  J: null, L: [], P: [], cel: new Map(), au: new Map(), listo: false, hondo: 48,
  async cargar() { if (this.J || !window.JOLT) return; try { this.J = await JOLT(); } catch (e) { console.warn('sin Jolt', e.message); } },
  abrir() {
    const J = this.J; if (!J) return false; if (this.f) return true;
    const s = new J.JoltSettings(); s.mMaxBodies = 3000; s.mMaxBodyPairs = 8192; s.mMaxContactConstraints = 4096; s.mMaxWorkerThreads = 0;
    const pr = new J.ObjectLayerPairFilterTable(4); pr.EnableCollision(0, 1); pr.EnableCollision(1, 1); pr.EnableCollision(0, 2); pr.EnableCollision(1, 2); pr.EnableCollision(1, 3); // 0 fijo, 1 suelto, 2 pieza recién caída, 3 auto
    const b0 = new J.BroadPhaseLayer(0), b1 = new J.BroadPhaseLayer(1), bp = new J.BroadPhaseLayerInterfaceTable(4, 2); bp.MapObjectToBroadPhaseLayer(0, b0); for (const k of [1, 2, 3]) bp.MapObjectToBroadPhaseLayer(k, b1);
    s.mObjectLayerPairFilter = pr; s.mBroadPhaseLayerInterface = bp; s.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bp, 2, pr, 4); this.f = new J.JoltInterface(s); J.destroy(s); this.B = this.f.GetPhysicsSystem().GetBodyInterface();
    this.v = new J.RVec3(0, 0, 0); this.w = new J.Vec3(0, 0, 0); this.q = new J.Quat(0, 0, 0, 1); this.w.Set(0, -26, 0); this.f.GetPhysicsSystem().SetGravity(this.w); return true;
  },
  // vacía todo al cambiar de pista
  limpiar() { if (this.f) { for (const o of this.L) this.sacar(o); for (const o of this.P) this.sacar(o); for (const l of this.cel.values()) for (const b of l) this.quita(b); for (const a of this.au.values()) this.quita(a.b); if (this.piso) this.quita(this.piso.b); } this.L = []; this.P = []; this.cel.clear(); this.au.clear(); this.piso = null; },
  quita(b) { this.B.RemoveBody(b); this.B.DestroyBody(b); }, sacar(o) { if (o.b) { this.quita(o.b); o.b = null; } },
  cuerpo(forma, x, y, z, q, tipo, capa, o = {}) {
    const J = this.J; this.v.Set(x, y, z); this.q.Set(q.x, q.y, q.z, q.w); const c = new J.BodyCreationSettings(forma, this.v, this.q, tipo, capa); c.mFriction = o.f ?? .7; c.mRestitution = o.rb ?? .18; if (o.m) { c.mOverrideMassProperties = J.EOverrideMassProperties_CalculateInertia; c.mMassPropertiesOverride.mMass = o.m; c.mLinearDamping = .12; c.mAngularDamping = o.bola ? .5 : .25; }
    const b = this.B.CreateBody(c), id = new J.BodyID(b.GetID().GetIndexAndSequenceNumber()); this.B.AddBody(id, o.m && !o.duerme ? J.EActivation_Activate : J.EActivation_DontActivate); J.destroy(c); return id;
  },
  corrida(s, x, y, z) { const J = this.J; this.w.Set(x, y, z); this.q.Set(0, 0, 0, 1); const c = new J.RotatedTranslatedShapeSettings(this.w, this.q, s), r = c.Create().Get(); r.AddRef(); J.destroy(c); return r; },
  forma(n, e) { const k = n + e.toFixed(2), M = this.fo ||= new Map(); let s = M.get(k); if (s) return s; const J = this.J, F = FORMAS[n]; if (F.bola) s = this.corrida(new J.SphereShapeSettings(F.bola * e), 0, F.bola * e, 0); else if (F.c) { this.w.Set(F.c[0] * e, F.c[1] * e, F.c[2] * e); s = this.corrida(new J.BoxShapeSettings(this.w, .04), (F.cx || 0) * e, F.c[1] * e, 0); } else s = this.corrida(new J.CylinderShapeSettings(F.h * e / 2, F.r * e, .04), 0, F.h * e / 2, 0); s.AddRef(); M.set(k, s); return s; },
  // suma un objeto que dibuja el bosque: t es su tipo e i su número de copia
  sumar(n, t, i, tr, p) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx || 0, p.r || 0, p.rz || 0)); this.L.push({ n, t, i, tr, e: p.e || 1, x: p.x, y: p.y, z: p.z, q, b: null, v: 0, bum: n === 'tambor' && p.tin < 1 / 3 ? 1 : 0 }); },
  suelo(foco) {
    const P = this.piso; if (P && Math.hypot(foco.x - P.x, foco.z - P.z) < 14) return; const J = this.J, N = 96, cx = Math.round(foco.x), cz = Math.round(foco.z), s = new J.HeightFieldShapeSettings(); this.w.Set(-N / 2, 0, -N / 2); s.mOffset = this.w; this.w.Set(1, 1, 1); s.mScale = this.w; s.mSampleCount = N; s.mBlockSize = 4; s.mHeightSamples.resize(N * N);
    const F = new Float32Array(J.HEAPF32.buffer, J.getPointer(s.mHeightSamples.data()), N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) F[j * N + i] = pista.altura(cx - N / 2 + i, cz - N / 2 + j);
    const r = s.Create(); if (!r.IsValid()) { console.warn('piso', r.GetError().c_str()); J.destroy(s); return; } const b = this.cuerpo(r.Get(), cx, 0, cz, { x: 0, y: 0, z: 0, w: 1 }, J.EMotionType_Static, 0, { f: .9 }); J.destroy(s); if (P) this.quita(P.b); this.piso = { b, x: cx, z: cz };
  },
  // paredes, árboles y piedras de alrededor
  fijos(foco) {
    if (!pista.fijos) return; const J = this.J, ci = Math.floor(foco.x / 16), cj = Math.floor(foco.z / 16); if (this.ci === ci && this.cj === cj && this.cel.size) return; this.ci = ci; this.cj = cj; const va = new Set();
    for (let i = ci - 3; i <= ci + 3; i++) for (let j = cj - 3; j <= cj + 3; j++) { const k = i * 1000 + j; va.add(k); if (this.cel.has(k)) continue; const l = []; for (const f of pista.fijos.get(k) || []) { if (f.roto) continue; const y = pista.altura(f.x, f.z), al = Math.max(.4, Math.min(12, f.y - y + .4)); l.push(this.cuerpo(new J.CylinderShape(al / 2, f.r, .03), f.x, y - .4 + al / 2, f.z, { x: 0, y: 0, z: 0, w: 1 }, J.EMotionType_Static, 0, { f: .5 })); } this.cel.set(k, l); }
    for (const [k, l] of this.cel) if (!va.has(k)) { for (const b of l) this.quita(b); this.cel.delete(k); }
  },
  auto(clave, x, y, z, q, m, dt, ve) {
    const J = this.J; let a = this.au.get(clave); if (!a) { this.w.Set(m[0], m[1] / 2, m[2]); const s = this.corrida(new J.BoxShapeSettings(this.w, .05), 0, m[1] / 2 + .16, 0); this.au.set(clave, a = { b: this.cuerpo(s, x, y, z, q, J.EMotionType_Kinematic, 3, { f: .3 }), x, y, z }); }
    a.ve = ve; this.v.Set(x, y, z); this.q.Set(q.x, q.y, q.z, q.w); if (Math.hypot(x - a.x, y - a.y, z - a.z) > 6) this.B.SetPositionAndRotation(a.b, this.v, this.q, J.EActivation_DontActivate); else this.B.MoveKinematic(a.b, this.v, this.q, dt); a.x = x; a.y = y; a.z = z;
  },
  // pieza que se soltó de un auto: devuelve false si no hay física y la mueve el método viejo
  pieza(s) {
    if (!this.abrir()) return false; const J = this.J, g = s.g, p = g.position.clone(), q = g.quaternion.clone(); g.position.set(0, 0, 0); g.quaternion.identity(); g.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(g), c = bx.getCenter(new THREE.Vector3()), t = bx.getSize(new THREE.Vector3()).multiplyScalar(.5); g.position.copy(p); g.quaternion.copy(q); if (!isFinite(t.x)) return false;
    this.w.Set(Math.max(.08, t.x), Math.max(.06, t.y), Math.max(.08, t.z)); const o = { g, s, b: this.cuerpo(this.corrida(new J.BoxShapeSettings(this.w, .02), c.x, c.y, c.z), p.x, p.y, p.z, q, J.EMotionType_Dynamic, 2, { m: 2, f: .6, rb: .25 }), t: 0 };
    this.w.Set(s.vx, s.vy, s.vz); this.B.SetLinearVelocity(o.b, this.w); this.w.Set(s.gx * .6, (Math.random() - .5) * 6, s.gz * .6); this.B.SetAngularVelocity(o.b, this.w); this.P.push(o); return true;
  },
  olvidar() { for (const o of this.P) this.sacar(o); this.P = []; },
  // tambor rojo: explota, empuja lo que tiene cerca y prende a los otros rojos. A los autos no los mueve
  explota(o, bosque) {
    const B = this.B; o.bum = 0; this.bums++; this.bx = o.x; this.bz = o.z; Efectos.explotar(o.x, o.y + .8, o.z, 1); mundo.estallar(o.x, o.y, o.z, 12, 6); mundo.part.chispas(o.x, o.y + .6, o.z, 30, 0, 0); this.sacar(o); bosque?.mover(o.t, o.i, o.tr, this.M.makeScale(0, 0, 0)); o.x = o.z = 1e5;
    for (const q of [...this.L, ...this.P]) { if (!q.b) continue; const g = q.g?.position || q, dx = g.x - this.bx, dz = g.z - this.bz, d = Math.hypot(dx, dz); if (d > 8) continue; const f = (1 - d / 8) * 13; this.w.Set(dx / (d + .3) * f, 5 + f * .7, dz / (d + .3) * f); B.ActivateBody(q.b); B.AddLinearVelocity(q.b, this.w); this.w.Set((Math.random() - .5) * 12, 0, (Math.random() - .5) * 12); B.SetAngularVelocity(q.b, this.w); if (q.bum && !q.mecha && d < 5) q.mecha = .15 + Math.random() * .3; }
  },
  paso(dt, foco, autos, calle, bosque) {
    if (dt <= 0 || !this.L.length && !this.P.length || !this.abrir()) return; const J = this.J, B = this.B; this.suelo(foco); if (!this.piso) return; this.fijos(foco);
    for (const o of this.L) { const d = Math.max(Math.abs(o.x - this.piso.x), Math.abs(o.z - this.piso.z)); if (!o.b && d < 40) o.b = this.cuerpo(this.forma(o.n, o.e), o.x, o.y, o.z, o.q, J.EMotionType_Dynamic, 1, { ...FORMAS[o.n], m: FORMAS[o.n].m * o.e, duerme: !o.movido }); else if (o.b && d > 45) this.sacar(o); }
    const va = new Set(); for (const a of autos) { const g = a.modelo.grupo; if (!g.visible || Math.max(Math.abs(g.position.x - this.piso.x), Math.abs(g.position.z - this.piso.z)) > 44) continue; va.add(a); const c = a.clase.caja, sb = a.modelo.piezas.some(p => p.fuera && LADO[p.nombre] === 'arriba') ? .5 : .8; if (this.au.get(a) && this.au.get(a).sb !== sb) { this.quita(this.au.get(a).b); this.au.delete(a); for (const o of this.P) if (o.b) B.ActivateBody(o.b); } this.auto(a, g.position.x, g.position.y, g.position.z, g.quaternion, [c[0], c[1] * sb, c[2]], dt, Math.abs(a.vel)); this.au.get(a).sb = sb; }
    const Q = this.Q ||= new THREE.Quaternion(), Y = this.Y ||= new THREE.Vector3(0, 1, 0); for (const a of calle || []) { if (Math.max(Math.abs(a.x - this.piso.x), Math.abs(a.z - this.piso.z)) > 44) continue; va.add(a); this.auto(a, a.x, a.y, a.z, Q.setFromAxisAngle(Y, a.a), [a.T.x + .1, 1.5, a.T.L + .9], dt, Math.abs(a.v)); }
    for (const [k, a] of this.au) if (!va.has(k)) { this.quita(a.b); this.au.delete(k); }
    this.f.Step(Math.min(dt, .034), dt > .02 ? 2 : 1);
    const M = this.M ||= new THREE.Matrix4(), E = this.E ||= new THREE.Vector3(), Pp = this.Pp ||= new THREE.Vector3(); this.golpe = 0;
    this.bums = 0; for (const o of this.L) if (o.mecha > 0 && (o.mecha -= dt) <= 0) this.explota(o, bosque);
    for (const o of this.L) { if (!o.b || !B.IsActive(o.b)) { o.v = 0; continue; } const p = B.GetPosition(o.b); o.x = p.GetX(); o.y = p.GetY(); o.z = p.GetZ(); const q = B.GetRotation(o.b); o.q.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW()); o.movido = true; const l = B.GetLinearVelocity(o.b), v = Math.hypot(l.GetX(), l.GetY(), l.GetZ()); if (v - o.v > 3 && Math.hypot(o.x - foco.x, o.z - foco.z) < 9) this.golpe = Math.max(this.golpe, (v - o.v) * Math.min(1, FORMAS[o.n].m * o.e / 6)); if (o.bum && !o.mecha && Math.abs(v - o.v) > 6) o.mecha = .12; o.v = v; if (o.y < pista.altura(o.x, o.z) - 4) { o.y = pista.altura(o.x, o.z) + 1; this.sacar(o); } bosque?.mover(o.t, o.i, o.tr, M.compose(Pp.set(o.x, o.y, o.z), o.q, E.setScalar(o.e))); }
    for (const o of this.P) { if (!o.b) continue; o.t += dt; if (o.t > .5 && !o.ya) { o.ya = 1; B.SetObjectLayer(o.b, 1); } if (!B.IsActive(o.b)) continue; const p = B.GetPosition(o.b), q = B.GetRotation(o.b); o.g.position.set(p.GetX(), p.GetY(), p.GetZ()); o.g.quaternion.set(q.GetX(), q.GetY(), q.GetZ(), q.GetW()); if (Math.max(Math.abs(o.g.position.x - this.piso.x), Math.abs(o.g.position.z - this.piso.z)) > 45) this.sacar(o); }
  }
};
// Dónde se ponen: obras en las rutas, pilas para voltear y cosas sueltas en la ciudad
function sembrarSueltos(pista, rnd) {
  const S = [], pon = (n, x, z, o = {}) => { S.push({ n, x, z, y: pista.altura(x, z) + (o.dy || 0), r: rnd() * 6.3, e: 1, ...o }); }, libre = (x, z, r) => { const ci = Math.floor(x / 16), cj = Math.floor(z / 16); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const f of pista.fijos.get(i * 1000 + j) || []) if (Math.hypot(f.x - x, f.z - z) < f.r + r) return false; return !pista.zonas.some(z2 => z2.local?.(x, z)) && pista.pendiente(x, z) < .22; };
  const L = pista.caminos.filter(c => !c.an).flatMap(c => c.P.filter((_, i) => i % 9 === 4).map((p, i, l) => ({ ...p, n: l[i + 1] || l[i - 1] })));
  let pilas = 0; for (let k = 0; k < 900 && pilas < 34; k++) {
    const p = L[rnd() * L.length | 0]; if (!p?.n) continue; const a = Math.atan2(p.n.x - p.x, p.n.z - p.z), s = rnd() < .5 ? 1 : -1, d = 6.2 + rnd() * 3, x = p.x + Math.cos(a) * d * s, z = p.z - Math.sin(a) * d * s; if (!libre(x, z, 3) || enCiudad(x, z, 8) || S.some(q => Math.hypot(q.x - x, q.z - z) < 26)) continue; const que = pilas++ % 4, X = (u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v];
    if (que === 0) for (let f = 0; f < 3; f++) for (let i = 0; i < 3 - f; i++) pon('tambor', ...X(0, (i - (2 - f) / 2) * 1.25), { e: .33, dy: f * 1.74, tin: rnd() });
    else if (que === 1) for (let f = 0; f < 3; f++) for (let i = 0; i < 4 - f; i++) pon('bloque1', ...X(0, (i - (3 - f) / 2) * 1.55), { e: .8, dy: f * 1.49, r: a + Math.PI / 2 });
    else if (que === 2) for (let i = 0; i < 6; i++) pon('g_cubiertas', ...X((i % 2) * 1.35, (i >> 1) * 1.35 - 1.3), { e: 1 });
    else for (let i = 0; i < 7; i++) pon('cono', ...X(-d * s * .22, i * 1.9 - 5.7), { e: .55 });
  }
  for (let k = 0, n = 0; k < 400 && n < 26; k++) { const v = rnd() < .5, C = CIUDAD, s = rnd() < .5 ? 1 : -1, x = v ? C.X[rnd() * 6 | 0] + s * 6.9 : C.x + (rnd() - .5) * 250, z = v ? C.z + (rnd() - .5) * 140 : C.Z[rnd() * 4 | 0] + s * 6.9; if (calleEn(x, z) < 6.3 || !libre(x, z, 1.4)) continue; pon(['tacho', 'cono', 'cono', 'bloque1', 'balde'][n++ % 5], x, z, { e: [.42, .5, .5, .55, .5][(n - 1) % 5] }); }
  for (const p of Object.values(pista.ciudad?.puntos || {})) if (p.tz) for (const l of [-1, 1]) pon('tacho', p.x + l * 19, p.tz, { e: .55 });
  for (const [x, z] of [[-34, -452], [-24, -444], [-46, -446]]) if (libre(x, z, .8)) pon('pelota', x, z, { e: 1 });
  return S;
}
