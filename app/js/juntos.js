// JUNTOS: lo que se hace entre amigos además de las carreras en auto. Carreras de aviones, ir de acompañante y robar poderes del dragón.
// Un corredor que no manejo yo: un amigo en su avión, o un rival que mueve otra PC. No avanza aros solo: eso lo avisa el que lo maneja.
class Otro {
  constructor(o) { Object.assign(this, { i_: 0, fin: 0, S: [], ...o }); }
  get mio() { return !!this.ave && Junto.lider() === Amigos.id; }
  get de() { return this.ave || Amigos.L.get(this.am)?.av; }
  get x() { const d = this.de; return d?.x ?? 9e4; } get y() { return this.de?.y ?? 0; } get z() { return this.de?.z ?? 9e4; } get ang() { return this.de?.ang || 0; }
  get v() { return this.mio ? this.ave.v : 0; }
  get i() { return this.i_; } set i(n) { if (this.mio) this.i_ = n; }
  hacia(...a) { if (this.mio) return this.ave.hacia(...a); if (!this.ave || !this.S.length) return; const S = this.S, t = performance.now() - 200; while (S.length > 2 && S[1].T <= t) S.shift(); const p = S[0], q = S[1] || p, D = q.T - p.T, k = D > 0 ? clamp((t - p.T) / D, 0, 1.6) : 1, A = this.ave; for (const n of ['x', 'y', 'z', 'cab', 'bal']) A[n] = lerp(p[n], q[n], k); A.ang = p.ang + envolver(q.ang - p.ang) * k; A.v = q.v; }
  dibuja(dt) { this.ave?.dibuja(dt); } borrar() { this.ave?.borrar(); }
}
const Junto = {
  I: [], C: null, aco: null, prof: false,
  vuelo: id => VUELOS.find(v => v.id === id && v.P),
  get red() { return Avi.ev?.red ? Avi.ev : null; },
  // el primero que sigue en carrera mueve a los rivales
  lider() { const C = this.C; return C ? C.I.find(i => i === Amigos.id ? !!this.red : Amigos.L.has(i) && !C.F.has(i)) ?? -1 : -1; },
  // ---------- carrera de aviones entre amigos
  larga(d, I) {
    if (Avi.ev || AV.act) return Amigos.manda(['jG', 1e6]); if (estado === 'pausa') pausar(false); if (AV.neg && estado === 'local') AV.salir(); this.baja(true); if (Avi.on) Avi.sale(); if (Avi.para) { Avi.para = false; if (Avi.tela) Avi.tela.visible = false; }
    if (!Pie.on) { yo.vel = yo.vx = yo.vz = 0; if (!Pie.bajar(true)) return Amigos.manda(['jG', 1e6]); } if (!Avi.H[d.av]) { Avi.H[d.av] = { e: 1, d: 0, col: { ...avionDe(d.av).col }, p: null, pr: 1 }; cartel(`Te prestan un ${avionDe(d.av).nombre.toLowerCase()} para la carrera`, 2.6); }
    this.C = { d, I, F: new Map() }; this.directo = true; Avi.empezar(d.id); this.directo = false; const E = Avi.ev; if (!E) { this.C = null; return Amigos.manda(['jG', 1e6]); } E.red = 1; E.d = { ...d };
    const n = I.length, bots = E.R.slice(0, Math.max(0, 4 - n)), tot = n + bots.length, c = Math.cos(Avi.ang), s = Math.sin(Avi.ang), [X, Y, Z] = [Avi.x, Avi.y, Avi.z], pon = (o, k) => { const u = (k - (tot - 1) / 2) * 17; o.x = X + c * u; o.z = Z - s * u; o.y = Y + k * 1.5; }; for (const r of E.R) if (!bots.includes(r)) r.borrar();
    bots.forEach((b, k) => pon(b, n + k)); pon(Avi, I.indexOf(Amigos.id)); E.R = [...bots.map(b => new Otro({ ave: b, vel: b.vel, nom: b.nom })), ...I.filter(i => i !== Amigos.id).map(i => new Otro({ am: i, vel: avionDe(d.av).vm * .8, nom: Amigos.L.get(i)?.nom }))]; Avi.sigue(); Avi.camara(1, true); this.tE = 0;
  },
  cuenta(now) { const E = this.red; if (!E || now - (this.tE || 0) < 95) return; this.tE = now; const r = (v, k = 100) => Math.round(v * k) / k; Amigos.manda(['jE', Math.round(now), E.i, this.lider() === Amigos.id ? E.R.filter(q => q.ave).map(q => [r(q.ave.x), r(q.ave.y), r(q.ave.z), r(q.ave.ang, 1000), r(q.ave.cab, 1000), r(q.ave.bal, 1000), r(q.ave.v), q.i_, r(q.fin || 0)]) : 0]); },
  fin(E, gano, txt, t) {
    const m = /^(\d+)/.exec(txt), ok = !!m && t > 0; Amigos.manda(['jG', ok ? +t.toFixed(2) : 1e6]); const g = ok ? E.R.length + 1 - +m[1] : 0, plata = Crea.on || !ok ? 0 : g * 25; if (plata) cobrarH(plata); cartel(txt + (plata ? `. Ganaste ${pesos(plata)}` : ''), 4, gano ? 'bien' : 'aviso'); if (ok) { if (gano) Sonido.meta(); Amigos.escribe(null, `${d3(+m[1])} en ${E.d.n}`); } guardarHist();
  },
  // ---------- de acompañante en el vehículo diseñado de un amigo
  asientos(cl) { const C = cl?.C, d = cl?.dis; if (!C || !d) return []; if (cl.asi) return cl.asi; const b = C.bu?.k, L = []; for (const k in d.p) if (d.p[k][0] === 'but' && k !== b) { const [x, y, z] = Dis.deK(k); L.push([Dis.xDe(x + .5), C.y0 + y * Dis.S, Dis.zDe(d, z + 1.5) - C.zc]); } return cl.asi = L; },
  auto(id) { return id === Amigos.id ? yo : Amigos.L.get(id)?.a; },
  ocupa(id, k) { for (const o of Amigos.L.values()) { const q = o.S[o.S.length - 1]?.P?.[16]; if (q && q[0] === id && q[1] === k) return true; } return false; },
  busca() {
    if (!Amigos.on || this.aco || Pie.empuja || Cable.f === 'mano') return null; for (const o of Amigos.L.values()) { const a = o.a; if (!a?.clase.dis || o.pie || !a.modelo.grupo.visible || !Jug.mismo(o) || Math.abs(Pie.y - a.y) > 1.8) continue; const L = this.asientos(a.clase); if (!L.length || Jug.cerca(a).d > 1.3) continue; if (Math.hypot(a.vx, a.vz) > 2.5) return { t: `${o.nom} tiene que frenar para que subas`, no: 1 }; const k = L.findIndex((_, i) => !this.ocupa(o.id, i)); return k < 0 ? { t: `El vehículo de ${o.nom} está lleno`, no: 1 } : { t: `Subir con ${o.nom}`, f: () => this.sube(o.id, k) }; } return null;
  },
  sube(id, k) { const a = this.auto(id); if (!a || this.ocupa(id, k)) return; Pie.cortar(); Pie.ran = -1; Pie.mano(); this.aco = { id, k, a0: a.ang }; Pie.yaw = a.ang; Pie.pit = .18; Pie.vx = Pie.vy = Pie.vz = 0; Pie.tV = null; Pie.usa = false; Sonido.golpe(1.5, true); AV.cerca = null; $('hCerca').hidden = true; },
  // se baja al costado; ya: sin preguntar, porque el vehículo no está más
  baja(ya) {
    const q = this.aco; if (!q) return true; const a = this.auto(q.id); if (!ya && a && Math.hypot(a.vx, a.vz) > 4) { cartel('Esperá a que frene', 1.4, 'aviso'); return false; } this.aco = null; if (Pie.g) { mundo.esc.add(Pie.g); Pie.g.rotation.set(0, Pie.ang, 0); Pie.g.scale.setScalar(1); } Pie.pj?.parado?.();
    if (a) { const m = Golpe.medidas(a), s = Math.sin(a.ang), c = Math.cos(a.ang); for (const [l, f] of [[m.hw + .5, .1], [-m.hw - .5, .1], [0, -m.hl - .7], [0, m.hl + .7]]) { const x = a.x + c * l + s * f, z = a.z - s * l + c * f; if (!Pie.fijos(x, z).some(h => !h.roto && Math.hypot(h.x - x, h.z - z) < h.r + .3)) { Pie.x = x; Pie.z = z; break; } } } Object.assign(Pie, { y: Casa.suelo(Pie.x, Pie.z, Pie.y), vx: 0, vy: 0, vz: 0, piso: true, tV: null, usa: false }); $('hAccion').hidden = true; Pie.camara(1, true); return true;
  },
  // el muñeco va colgado del chasis: se mueve con él sin temblar
  sienta(pj, a, k, dt, mira = 0) {
    const s = this.asientos(a.clase)[k]; if (!s) return false; const g = pj.g, h = pj.h; if (g.parent !== a.modelo.chasis) a.modelo.chasis.add(g); g.visible = true; g.position.set(s[0], s[1] - .74, s[2] - .1); g.rotation.set(0, 0, 0); pj.en(''); pj.escudo?.('');
    pj.pose(dt, { ang: 0, vy: 0, dir: null, suelo: () => 0, v: 0, aire: true, nada: false, trepa: 0, gesto: '', u: 0, lado: .25, pit: 0, cubre: 0, id: '', empuja: false, quieto: 0 }); const G = clamp((a.vx * Math.cos(a.ang) - a.vz * Math.sin(a.ang)) * .012, -.12, .12); h.cad.rotation.set(-.12, 0, G); h.esp.rotation.set(.04, 0, G); h.pec.rotation.set(.04, 0, 0); h.cab.rotation.set(.04, clamp(mira, -1.2, 1.2), 0);
    for (const [q, l] of [[1, 'I'], [-1, 'D']]) { h['pie' + l].rotation.set(-1.34, 0, q * .10); h['ro' + l].rotation.set(1.05, 0, 0); h['tob' + l].rotation.set(.1, 0, 0); h['bra' + l].rotation.set(-.45, 0, q * .12); h['ant' + l].rotation.set(-.95, 0, -q * .25); } pj.mo.visible = false; return true;
  },
  viaja(dt) {
    const q = this.aco, o = Amigos.L.get(q.id), a = o?.a, L = this.asientos(a?.clase); if (!a || o.pie || !L[q.k] || a.modelo.grupo.parent !== mundo.esc || Pie.cai > 0) { this.baja(true); return false; } if (Pie.usa) { Pie.usa = false; if (this.baja()) return false; } Pie.yaw += envolver(a.ang - q.a0); q.a0 = a.ang; const s = Math.sin(a.ang), c = Math.cos(a.ang), [u, h, w] = L[q.k]; Object.assign(Pie, { x: a.x + c * u + s * w, z: a.z - s * u + c * w, y: a.y + h, vx: 0, vz: 0, vy: 0, ang: a.ang, piso: true, nada: false, trepa: 0, t: (Pie.t || 0) + dt });
    if (Mando.cru?.camara) { Mando.cru.camara = false; this.prof = !this.prof; } this.sienta(Pie.pj, a, q.k, dt, envolver(Pie.yaw - a.ang)); const e = $('hAccion'), t = Math.hypot(a.vx, a.vz) > 4 ? `Viajás con ${o.nom}` : 'Bajarse'; if (Pie.tV !== t) { Pie.tV = t; e.innerHTML = (t === 'Bajarse' ? '<kbd>E</kbd>' : '') + '<span></span>'; e.lastChild.textContent = t; } e.hidden = false; return true;
  },
  camara() {
    const q = this.aco, a = this.auto(q.id); if (!a) return; mundo.uCor.value = 9; if (mundo.uPj) mundo.uPj.value.w = 0; const s = Math.sin(Pie.yaw), c = Math.cos(Pie.yaw); cam.up.set(0, 1, 0); Pie.pit = clamp(Pie.pit, -.5, 1.1);
    if (this.prof) { const p = this.vP ||= new THREE.Vector3(), w = this.asientos(a.clase)[q.k]; p.set(w[0], w[1] + .86, w[2] + .12); a.modelo.chasis.updateWorldMatrix(true, false); p.applyMatrix4(a.modelo.chasis.matrixWorld); cam.position.copy(p); const cp = Math.cos(Pie.pit - .1); cam.lookAt(p.x + s * cp * 9, p.y - Math.sin(Pie.pit - .1) * 9, p.z + c * cp * 9); cam.fov = 72; }
    else { const cp = Math.cos(Pie.pit), D = Math.max(1.6, Math.min(5.6 * (a.clase.lejos || 1), libreAtras({ x: a.x, z: a.z }, Pie.yaw, 5.6 * (a.clase.lejos || 1) * cp + .1, a.y + 1.3) / Math.max(.3, cp))), x = a.x - s * cp * D, z = a.z - c * cp * D, y = Math.max(a.y + 1.3 + Math.sin(Pie.pit) * D, pista.altura(x, z) + .5); cam.position.set(x, y, z); cam.lookAt(a.x, a.y + 1, a.z); cam.fov = 60; } cam.updateProjectionMatrix();
  }
};
// ---------- enganches con el resto del juego
{
  // vuelos
  const em = Avi.empezar; Avi.empezar = function (id) { const d = Junto.vuelo(id); if (d && !Junto.directo && Amigos.on && Amigos.listo !== false && Amigos.L.size && !this.ev && this.H[d.av]) { if (Amigos.es) return Amigos.largarYa(); return Amigos.invitar(d); } return em.call(this, id); };
  const fi = Avi.fin; Avi.fin = function (g, t) { const E = this.ev; if (!E?.red) return fi.call(this, g, t); this.ev = null; const ti = E.t; E.borrar(); Junto.fin(E, g, t, ti); };
  const la = Amigos.larga; Amigos.larga = function (d, I) { return d.P && d.av ? Junto.larga(d, I) : la.call(this, d, I); };
  const re = Amigos.responde; Amigos.responde = function (si) { const i = this.inv; if (!i?.d.av || i.ok) return re.call(this, si); if (si && (AV.act || Avi.ev)) si = false; this.manda([si ? 'si' : 'no', i.id]); if (!si) { this.inv = null; return this.cartelInv(''); } i.ok = true; this.cartelInv('Listo. Esperando la largada', false); setTimeout(() => { if (this.inv === i) { this.inv = null; this.cartelInv(''); } }, 26000); };
  const rc = Amigos.recibe; Amigos.recibe = function (id, m) {
    const t = m[0], o = this.L.get(id), d = (t === 'inv' || t === 'va') && typeof m[1] === 'string' && Junto.vuelo(m[1]); if (d && o) {
      if (!AV.on || !mundo) return; if (t === 'inv') { if (AV.act || Avi.ev) return this.manda(['no', id]); this.inv = { id, d, t: 20 }; Sonido.luz(true); return this.cartelInv(`<b>${o.nom}</b> te invita a volar <b>${d.n}</b>`, true); }
      const I = Array.isArray(m[2]) ? m[2].filter(Number.isInteger) : [], si = this.inv?.ok && this.inv.id === id && I.includes(this.id); if (this.inv?.id === id) { this.inv = null; this.cartelInv(''); } if (si) Junto.larga(d, I); return;
    }
    const C = Junto.C; if (t === 'jG') { if (C?.I.includes(id) && Number.isFinite(m[1])) { C.F.set(id, m[1]); const r = Junto.red?.R.find(r => r.am === id); if (r) r.fin = Math.max(.01, m[1]); } return; }
    if (t === 'jE') { const E = Junto.red; if (!E || !C?.I.includes(id)) return; const r = E.R.find(r => r.am === id); if (r && Number.isInteger(m[2])) r.i_ = clamp(m[2], 0, E.P.length); if (id === Junto.lider() && Array.isArray(m[3]) && o.off != null) { const T = NUM(m[1]) + o.off; E.R.filter(r => r.ave).forEach((r, k) => { const q = m[3][k]; if (!Array.isArray(q) || q.length < 9 || !q.every(Number.isFinite)) return; const u = r.S[r.S.length - 1]; if (u && T <= u.T) return; r.S.push({ T, x: q[0], y: q[1], z: q[2], ang: q[3], cab: q[4], bal: q[5], v: q[6] }); if (r.S.length > 20) r.S.shift(); r.i_ = clamp(q[7] | 0, 0, E.P.length); if (q[8] > 0) r.fin = q[8]; }); } return; }
    return rc.call(this, id, m);
  };
  // acompañante
  const bu = Pie.buscar; Pie.buscar = function () { return Junto.busca() || bu.call(this); };
  const pp = Pie.paso; Pie.paso = function (dt) { if (Junto.aco && Junto.viaja(dt)) return; return pp.call(this, dt); };
  const ca = Pie.camara; Pie.camara = function (dt, s) { return Junto.aco ? Junto.camara() : ca.call(this, dt, s); };
  const ap = AV.aPie; AV.aPie = function (dt, m) { if (!Junto.aco) return ap.call(this, dt, m); hist.seg += dt; this.guiar(dt); this.mensajes(dt); if (this.cerca) { this.cerca = null; $('hCerca').hidden = true; } this.antesE = !!Mando.teclas.Enter; };
  const tk = Pie.tecla; Pie.tecla = function (c) { if (!Junto.aco) return tk.call(this, c); if (estado !== 'carrera') return; if (c === 'KeyE') this.usa = true; if (c === 'KeyC') Junto.prof = !Junto.prof; };
  const sb = Pie.subir; Pie.subir = function () { Junto.baja(true); return sb.call(this); };
  const tr = Jug.trampas; Jug.trampas = function (dt) { if (!Junto.aco) return tr.call(this, dt); };
  const ma = Amigos.manda; Amigos.manda = function (m) { if (m[0] === 's' && m[3] && Junto.aco) m[3][16] = [Junto.aco.id, Junto.aco.k]; return ma.call(this, m); };
  const pa = Amigos.paso; Amigos.paso = function (dt) {
    pa.call(this, dt); if (!mundo) return; if (!this.on && Junto.aco) Junto.baja(true); if (Junto.red) { const E = Junto.red; for (const r of E.R) if (r.am && !this.L.has(r.am) && !r.fin) r.fin = 1e6; if (this.on) Junto.cuenta(performance.now()); } if (!Avi.on) for (const k in Avi.H) if (Avi.H[k].pr) delete Avi.H[k];
    for (const o of this.L.values()) { const j = o.pj, q = o.S[1]?.P?.[16] || o.S[0]?.P?.[16], a = o.pie && Array.isArray(q) ? Junto.auto(q[0]) : null; if (!j) continue; if (a?.modelo.chasis && Junto.sienta(j, a, q[1], dt)) o.sen = 1; else if (o.sen) { o.sen = 0; mundo.esc.add(j.g); j.g.rotation.set(0, o.pie?.ang || 0, 0); j.mo.visible = true; } }
  };
  Personaje.prototype.parado = function () { this.mo.visible = true; };
  // robar un poder del dragón: está en la cola del vehículo y lleva su tiempo
  const jb = Jug.buscar; Jug.buscar = function () {
    if (Amigos.on && !Pie.empuja && Cable.f !== 'mano') for (const o of Amigos.L.values()) { const a = o.a, P = Array.isArray(o.d?.pod) ? o.d.pod.filter(k => Pod.QUE[k]) : []; if (!P.length || !a || !o.pie || !a.modelo.grupo.visible || Math.abs(a.vel) > .5 || Math.abs(Pie.y - a.y) > 1.5) continue; const q = this.cerca(a); if (q.d > 1.1 || q.f > -q.m.hl * .8 || Math.abs(q.l) > q.m.hw || Pie.lejosAuto() < q.d || !this.libre(a.x, a.z) || !this.mismo(o) || this.enCasa(a, o.casas) || o.sabe && o.d.an?.el) continue; if (!this.tiene('barreta')) return { t: `${Crea.on ? '' : 'Necesitás '}una barreta para arrancarle el poder del dragón`, no: 1 }; return this.accion(o, 'poder', 0, a.x - Math.sin(a.ang) * q.m.hl, a.z - Math.cos(a.ang) * q.m.hl, o.d.an?.tr ? 45 : 25, `Arrancarle ${Pod.QUE[P[P.length - 1]][0]}`, 'Arrancando el poder'); } return jb.call(this);
  };
}
