// FÚTBOL CON AMIGOS: la PC que abrió la sala mueve la pelota, los autos de la compu, el reloj y el marcador.
// Cada uno maneja su auto y avisa cuando le pega a la pelota, así el golpe se siente enseguida.
const Fut = {
  on: false, due: false, J: [], m: 0, sq: 0, S: new Map(), off: new Map(), eco: {}, lat: .02, nH: 0, ack: 0, tH: 0, tP: 0, tB: 0, abierto: false, nb: 0, quiere: new Map(), ESP: 60,
  // ¿este partido es con amigos? El que abrió la sala siempre; los demás, cuando él ya está en la cancha
  get si() { return this.on || Amigos.on && op.modo === 6 && op.loco === 1 && (Amigos.due || this.abierto); },
  get yoId() { return this.due ? 0 : Amigos.id; },
  clase: id => { const c = CLASES.find(q => q.id === id); return c && !c.dis && !c.avion ? c : CLASES[0]; },
  // ---------- armar el partido
  armar() {
    const due = this.on ? this.due : Amigos.due; this.on = true; this.due = due; this.nH = this.ack = 0; this.S.clear(); this.eco = {};
    for (const o of Amigos.L.values()) if (o.a) o.a.modelo.grupo.visible = false;
    if (due) { this.m++; this.sq = 0; if (!this.J.some(j => j.i === 0)) this.J = [{ i: 0, n: Amigos.nom || 'Vos', c: claseMia().id, a: op.auto, e: 0, r: 0 }]; else Object.assign(this.J.find(j => j.i === 0), { c: claseMia().id, a: op.auto }); this.completar(); }
    else this.J = this.J.filter(() => false);
    for (const a of autos) if (a !== yo) this.quita(a); autos = [yo]; yo.j = null; yo.k = ''; yo.eq = yo.eq ?? 0; yo.pue = 0; const L = new FutbolRed(yo, autos, pista); loco = L;
    if (due) { this.poner(); L.saque(); this.cuenta(); } else { L.quieto = 9; this.pido(); }
    return loco;
  },
  pido() { this.tI = performance.now(); Amigos.manda(['jI', claseMia().id, op.auto]); },
  // completa con la compu hasta tres contra tres. Si en un equipo hay cuatro amigos, los dos juegan de a cuatro
  completar() {
    const H = this.J.filter(j => j.i >= 0), N = Math.max(3, ...[0, 1].map(e => H.filter(j => j.e === e).length)), R = [];
    for (const e of [0, 1]) { const h = H.filter(j => j.e === e), b = this.J.filter(j => j.i < 0 && j.e === e).slice(0, N - h.length); while (h.length + b.length < N) { const k = ++this.nb; b.push({ i: -k, n: '', c: op.mezcla ? CLASES_B[(Math.max(0, CLASES_B.indexOf(claseMia())) + k) % CLASES_B.length].id : claseMia().id, a: (op.auto + k) % 6, e, r: 0 }); } [...h, ...b].forEach((j, r) => { j.r = r; R.push(j); }); }
    const usa = new Set(R.map(j => j.n)); for (const j of R) if (!j.n) { j.n = [...PILOTOS, 'Beto', 'Chola', 'Nacho'].find(n => !usa.has(n)) || 'Compu'; usa.add(j.n); } this.J = R;
  },
  quita(a) { a.modelo.grupo.removeFromParent(); a.modelo.borrar(); if (a.car) { a.car.removeFromParent(); a.car.material.map.dispose(); a.car.material.dispose(); } },
  haz(j) {
    const c = this.clase(j.c), mio = j.i === this.yoId, a = new Auto({ ...pintar_(AUTOS[j.a] || AUTOS[0], c), ...EQUIPOS[j.e] }, mio ? 'Vos' : j.n, mio, c, mio ? ajusteMio() : null); a.humano = j.i >= 0; a.ubicarEn(pista, 0, 0); a.hu = null; a.ayuda = 1; a.auto = 0; a.totalV = Infinity; a.fin = 0; a.conBat = false; a.limB = null; a.modelo.uSucio.value = .08; if (ses.noche === 1 && a.modelo.faro) a.modelo.faro.emissiveIntensity = 9; mundo.esc.add(a.modelo.grupo);
    if (!mio && j.i >= 0) { a.car = Amigos.nombre({ nom: j.n, col: EQUIPOS[j.e].a }); mundo.esc.add(a.car); } return a;
  },
  // deja en la cancha los autos que dice la lista
  poner() {
    const L = loco; if (!(L instanceof FutbolRed)) return; const A = [], k = j => [j.i, j.c, j.a, j.e, j.n].join('|');
    for (const j of this.J) {
      let a = autos.find(q => q.k === k(j)); const mio = j.i === this.yoId; if (!a && mio && !yo.j && j.c === yo.clase.id && yo.d.a === EQUIPOS[j.e].a) { a = yo; a.nuevo = true; }
      if (!a) { a = this.haz(j); if (mio) { const v = yo; if (v.j) for (const q of ['x', 'y', 'z', 'ang']) a[q] = v[q]; yo = a; L.yo = a; this.quita(v); autos = autos.filter(q => q !== v); mundo.esc.userData.yo = a; camAng = a.ang; } a.nuevo = true; }
      a.j = j; a.k = k(j); a.eq = j.e; a.pue = j.r; if (a.nuevo) { a.nuevo = false; L.lugar(a); } A.push(a);
    }
    for (const a of autos) if (!A.includes(a) && a !== yo) this.quita(a); if (!A.includes(yo)) A.push(yo); autos = [...A.filter(a => a !== yo), yo]; L.autos = autos; L.nAt = [0, 1].map(e => autos.some(a => a.eq === e && a.humano) ? 1 : 2);
    mundo.esc.userData.autos = autos.map(a => a.modelo.grupo); mundo.esc.userData.ref = autos; try { mundo.esc.updateMatrixWorld(); } catch { } $('futE').textContent = `Pasarme a los ${yo.eq ? 'celestes' : 'rojos'}`;
  },
  cuenta() { if (this.due && this.on) Amigos.manda(['jF', 1, this.J, this.m]); },
  // alguien entró, se fue o cambió de equipo
  cambio() { this.completar(); this.poner(); this.cuenta(); },
  entra(id, c, a) {
    const o = Amigos.L.get(id); if (!o) return; const n = e => this.J.filter(j => j.i >= 0 && j.e === e).length, v = this.J.find(j => j.i === id); c = this.clase(c).id; a = clamp(Math.round(NUM(a)), 0, 5);
    if (v) { if (v.c === c && v.a === a) return this.cuenta(); Object.assign(v, { c, a }); } else { const e = n(0) < n(1) ? 0 : 1; this.J.push({ i: id, n: o.nom, c, a, e, r: 0 }); Amigos.escribe(null, `${o.nom} entró a la cancha`); Sonido.luz(false); } this.cambio(); this.revisa();
  },
  sale(id) { const j = this.J.find(q => q.i === id); if (!j) return; this.J = this.J.filter(q => q !== j); this.S.delete(id); Amigos.escribe(null, `${j.n} dejó el partido y sigue la compu`); this.cambio(); this.revisa(); },
  pasa(id) { const j = this.J.find(q => q.i === id); if (!j) return; if (this.J.filter(q => q.i >= 0 && q.e !== j.e).length >= 4) return; j.e = 1 - j.e; this.J = this.J.filter(q => q.i >= 0); this.cambio(); },
  // ¿ya están todos? Entonces arranca de verdad
  revisa() { const L = loco; if (!this.due || !L?.previa) return; const f = [...Amigos.L.keys()].filter(i => !this.J.some(j => j.i === i)); if (!f.length) return this.arranca(); Amigos.cartelInv(`Calentando. ${f.length > 1 ? `Faltan ${f.length} amigos` : `Falta ${Amigos.L.get(f[0]).nom}`}`, false, true); },
  arranca() { const L = loco; if (!this.due || !L?.previa) return; L.previa = false; Amigos.cartelInv(''); L.t = 150; L.goles = [0, 0]; L.mios = 0; L.espera = 0; L.saque(); L.aviso = ['¡Empieza el partido!', 1.8, 'bien']; Sonido.luz(true); },
  cerrar(t) { // deja de estar en el partido
    if (!this.on) return; const due = this.due; this.on = this.due = false; this.m = 0; Amigos.cartelInv(''); if (Amigos.on) Amigos.manda(due ? ['jF', 0] : ['jO']); this.J = []; this.S.clear(); for (const a of autos) if (a.car) { a.car.removeFromParent(); a.car = null; } $('futE').hidden = true; if (t) { irMenu(); Amigos.est = t; Amigos.pintar(); if (Amigos.on) Amigos.ver(true); else cartel(t, 3, 'aviso'); }
  },
  // ---------- mensajes
  r: (v, k = 100) => Math.round((v || 0) * k) / k,
  num: (m, a, b) => { for (let i = a; i <= b; i++) if (!Number.isFinite(m[i])) return false; return true; },
  reloj(id, T) { const f = performance.now() - T, o = this.off.get(id); this.off.set(id, o == null || Math.abs(f - o) > 2000 || f < o ? f : o + (f - o) * .004); },
  buf(i) { let s = this.S.get(i); if (!s) this.S.set(i, s = []); return s; },
  recibe(id, m) {
    const t = m[0], L = loco instanceof FutbolRed ? loco : null;
    if (t === 'jF' && id === 0 && !Amigos.due) {
      const ya = this.abierto; this.abierto = !!m[1]; if (!this.abierto) { if (this.on) return this.cerrar(`${Amigos.L.get(0)?.nom || 'Tu amigo'} cerró el partido`); if (ya) { Amigos.est = ''; Amigos.pintar(); } return; }
      const J = Array.isArray(m[2]) ? m[2].filter(j => j && Number.isInteger(j.i) && (j.e === 0 || j.e === 1)).slice(0, 8).map(j => ({ i: j.i, n: LIMPIO(j.n, 16) || 'Amigo', c: this.clase(j.c).id, a: clamp(Math.round(NUM(j.a)), 0, 5), e: j.e, r: clamp(Math.round(NUM(j.r)), 0, 3) })) : [];
      if (!this.on) { if (!ya) this.avisar(); return; } const antes_ = this.m; this.m = NUM(m[3]); this.J = J; if (L && J.some(j => j.i === Amigos.id)) this.poner(); if (L && antes_ !== this.m && this.vista) this.otra(); this.vista = true; return;
    }
    if (t === 'jP') { if (this.on && id !== this.yoId && this.num(m, 1, 1) && Array.isArray(m[2]) && m[2].length > 17 && m[2].every(Number.isFinite)) { this.reloj(id, m[1]); Comp.mete(this.buf(id), m[1], m[2]); if (this.due) { const e = this.eco[id] ||= { n: 0 }; e.T = m[1]; e.R = performance.now(); } } return; }
    if (t === 'jB') { if (id === 0 && !Amigos.due && this.on && L) this.bola(m, L); return; }
    if (!this.due || !this.on) { if (t === 'jI' && Amigos.due) Amigos.P.forEach(p => { if (p.id === id) p.c.envia(JSON.stringify([0, 'jF', 0])); }); return; }
    if (t === 'jI') return this.entra(id, m[1], m[2]); if (t === 'jO') return this.sale(id); if (t === 'jC') return this.pasa(id); if (!L) return; const a = autos.find(q => q.j?.i === id);
    if (t === 'jH') { const e = this.eco[id] ||= { n: 0 }; if (!a || !this.num(m, 1, 9)) return; e.n = m[1]; const b = L.b; if (L.espera > 0 || L.quieto > 0 || m[9] !== L.nsq || Math.hypot(m[2] - b.x, m[4] - b.z) > 9) return; const v = Math.hypot(m[5], m[7]), k = v > 44 ? 44 / v : 1; Object.assign(b, { x: clamp(m[2], -CANCHA.A - 5, CANCHA.A + 5), y: clamp(m[3], -1, 20), z: clamp(m[4], -CANCHA.B, CANCHA.B), vx: m[5] * k, vy: clamp(m[6], -30, 20), vz: m[7] * k, ult: a }); b.golpe = Math.max(b.golpe, clamp(NUM(m[8]), 0, 30)); return; }
    if (t === 'jN') { const c = autos.find(q => q.j?.i === m[1]); if (c && c.j.i < 0 && this.num(m, 2, 4)) { c.vx += clamp(m[2], -20, 20); c.vz += clamp(m[3], -20, 20); c.w += clamp(m[4], -6, 6); } }
  },
  avisar() { const n = Amigos.L.get(0)?.nom || 'Tu amigo'; if (estado === 'menu') { Amigos.est = `${n} está en la cancha. Tocá Jugar para entrar al partido.`; if (!document.querySelector('#menu').hidden) Amigos.ver(true); Amigos.modo(6); Amigos.pintar(); } else { Amigos.escribe(null, `${n} armó un partido de fútbol. Para entrar, andá al menú`); cartel(`${n} armó un partido de fútbol`, 3, 'bien'); } },
  // lo que manda el que mueve la pelota
  bola(m, L) {
    const B = m[3], R = m[5], now = performance.now(); if (!this.num(m, 1, 2) || !Array.isArray(B) || B.length < 6 || !B.every(Number.isFinite) || !Array.isArray(R) || !this.num(R, 0, 6)) return; this.reloj(0, m[1]);
    if (Array.isArray(m[4])) for (const q of m[4]) if (Array.isArray(q) && q.length > 18 && q.every(Number.isFinite)) Comp.mete(this.buf(q[0]), m[1], q.slice(1));
    const e = m[6]?.[Amigos.id]; if (Array.isArray(e)) { const rtt = now - e[0] - e[1]; if (rtt >= 0 && rtt < 2000) this.lat += (rtt / 2000 - this.lat) * .1; if (e[2] > this.ack) { this.ack = e[2]; this.tAck = now; } }
    if (m[2] !== this.m) { this.m = m[2]; this.otra(); }
    L.t = R[0]; L.goles = [R[1], R[2]]; L.espera = R[3]; L.oro = !!(R[6] & 1); L.previa = !!(R[6] & 4); const sq = R[5];
    if (sq !== L.nsq) { L.nsq = sq; L.quieto = R[4]; L.saco = true; L.lugar(yo); this.ack = this.nH; this.toco = 0; Object.assign(L.b, { x: B[0], y: B[1], z: B[2], vx: B[3], vy: B[4], vz: B[5] }); if (L.visto && !L.previa && R[0] > 149 && !(R[1] + R[2])) L.aviso = ['¡Empieza el partido!', 1.8, 'bien']; L.visto = true; }
    else L.quieto = R[4];
    const G = m[7]; if (Array.isArray(G) && G[0] > L.ng) { if (L.ng >= 0) L.festeja(G[1], autos.find(a => a.j?.i === G[2])); L.ng = G[0]; } else if (L.ng < 0) L.ng = NUM(G?.[0]);
    if (this.toco || this.ack < this.nH && now - this.tH < 450) return; // todavía no le llegó mi último golpe
    const b = L.b, q = { b: { ...b, x: B[0], y: B[1], z: B[2], vx: B[3], vy: B[4], vz: B[5], golpe: 0 }, suelo: L.suelo, pista: L.pista, adentro: L.adentro }; for (let s = Math.min(.2, this.lat); s > 0; s -= .01) Futbol.prototype.bola.call(q, Math.min(s, .01), []);
    const f = q.b, d = Math.hypot(f.x - b.x, f.y - b.y, f.z - b.z), k = d > 7 ? 1 : .3; b.x += (f.x - b.x) * k; b.y += (f.y - b.y) * k; b.z += (f.z - b.z) * k; b.vx = f.vx; b.vy = f.vy; b.vz = f.vz; if (R[6] & 2 && !L.fin) L.cerrar();
  },
  // empieza otro partido en la misma cancha
  otra() { const L = loco; if (!(L instanceof FutbolRed)) return; L.limpia(); if (estado === 'fin') { estado = 'carrera'; mostrar('hud'); } else if (estado === 'pausa') volverA = 'carrera'; },
  // ---------- cada paso de la física
  sub(dt) {
    const L = loco, q = L.quieto > 0 || !yo.j || estado === 'pausa'; if (q) Object.assign(yo.ctl, { gas: 0, freno: Math.abs(yo.vel) > 1 ? .8 : 0, mano: Math.abs(yo.vel) > 1 ? 0 : 1, turbo: false });
    for (const a of autos) { if (a === yo || this.due && a.j?.i < 0) { if (a !== yo) L.pensar(a, NIVELES[ses.nivel], dt); Choque.frenar(a, dt); a.paso(dt, true); } }
    if (this.due) { chocarAutos(autos); for (const a of autos) if (a !== yo && a.j?.i >= 0) a.golpe = a.aterriza = 0; }
    else for (const c of autos) { if (c === yo || Math.hypot(c.x - yo.x, c.z - yo.z) > 6) continue; const u = c.vx, v = c.vz, w = c.w; chocarAutos([yo, c]); c.golpe = 0; if (c.j?.i < 0 && (c.vx !== u || c.vz !== v)) { const D = c.dI ||= [0, 0, 0]; D[0] += c.vx - u; D[1] += c.vz - v; D[2] += c.w - w; } }
    L.paso(dt); if (L.aviso) { cartel(...L.aviso); L.aviso = null; } if (L.fin && estado === 'carrera') terminarLoco();
  },
  // ---------- cada cuadro
  paso(dt) {
    if (!this.on) return; const L = loco; if (!Amigos.on && !this.due) return this.cerrar('Se cerró la sala'); if (!(L instanceof FutbolRed) || !/carrera|pausa|fin/.test(estado)) return; const now = performance.now(), r = this.r;
    if (this.due) { for (const j of [...this.J]) if (j.i > 0 && !(Amigos.on && Amigos.L.has(j.i))) this.sale(j.i); if (L.previa && (L.tE += dt) > this.ESP) this.arranca(); if (L.previa && Amigos.L.size !== this.nL) { this.nL = Amigos.L.size; this.revisa(); } }
    // los autos que mueve otro
    for (const a of autos) {
      if (a === yo || this.due && a.j?.i < 0) continue; const i = a.j?.i, off = this.off.get(i < 0 ? 0 : i), S = this.S.get(i); if (S && off != null) { const e = Comp.entre(S, off, 70); if (e) { const s = a.s; Comp.pon(a, e.a, e.b, e.k); a.s = s; } } a.golpe = a.aterriza = 0;
      if (a.dI && now - (a.tI || 0) > 45) { a.tI = now; Amigos.manda(['jN', i, ...a.dI.map(v => r(v))]); a.dI = null; }
      const n = a.car; if (n) { const e = clamp(Math.hypot(a.x - cam.position.x, a.z - cam.position.z) / 18, .7, 4); n.visible = true; n.position.set(a.x, a.y + (a.clase.techo || 1.4) + .6 + e * .45, a.z); n.scale.set(5.4 * e, 1.01 * e, 1); }
    }
    if (!this.due && !yo.j && now - this.tI > 2000) this.pido();
    if (estado === 'pausa') this.solo(dt); if (!Amigos.on || !Amigos.L.size) return;
    if (now - this.tP > 36 && yo.j) { this.tP = now; Amigos.manda(['jP', Math.round(now), Comp.enc(yo)]); }
    if (this.toco && now - this.tH > 38) { const b = L.b; this.toco = 0; this.tH = now; Amigos.manda(['jH', ++this.nH, r(b.x), r(b.y), r(b.z), r(b.vx), r(b.vy), r(b.vz), r(this.fH), L.nsq]); this.fH = 0; }
    if (this.due && now - this.tB > 40) { this.tB = now; const b = L.b, E = {}; for (const i in this.eco) { const e = this.eco[i]; if (e.R) E[i] = [e.T, Math.round(now - e.R), e.n]; } Amigos.manda(['jB', Math.round(now), this.m, [b.x, b.y, b.z, b.vx, b.vy, b.vz].map(v => r(v)), autos.filter(a => a.j?.i < 0).map(a => [a.j.i, ...Comp.enc(a)]), [r(L.t), ...L.goles, r(Math.max(0, L.espera)), r(Math.max(0, L.quieto)), L.nsq, (L.oro ? 1 : 0) | (L.fin ? 2 : 0) | (L.previa ? 4 : 0)], E, L.ug]); }
  },
  // con la pausa abierta el partido de los demás sigue
  solo(dt) { dt = Math.min(dt, .05); const n = Math.max(1, Math.round(dt * 240)); yo.ctl.giro = 0; for (let i = 0; i < n; i++) this.sub(dt / n); for (const a of autos) { a.golpe = a.aterriza = 0; a.dibujar(dt); } dibujarLoco(dt); }
};
class FutbolRed extends Futbol {
  constructor(yo, autos, pista) { super(yo, autos, pista); this.red = true; this.nsq = 0; this.ug = [0, 0, 0]; this.limpia(); this.previa = Fut.due && Amigos.L.size > 0 && Fut.m === 1 || !Fut.due; this.tE = 0; Fut.nL = -1; Fut.vista = false; }
  limpia() { Object.assign(this, { t: 150, goles: [0, 0], mios: 0, fin: false, gano: false, oro: false, espera: 0, ng: -1, visto: false, gol: null, tE: 0 }); }
  lugar(a) { const s = a.eq ? 1 : -1, [x, z] = [[17, 0], [27, 13], [40, 0], [27, -13]][a.pue || 0]; a.ubicarEn(this.pista, 0, 0); a.x = s * x; a.z = s * z; a.ang = a.eq ? -Math.PI / 2 : Math.PI / 2; a.y = this.suelo(a.x, a.z); a.turbo = .5; a.reversa = 0; a.gana = .82 + Math.random() * .3; a.err = 0; if (a === yo) camAng = a.ang; }
  saque() { super.saque(); this.nsq = (this.nsq || 0) + 1; }
  tiempo(dt) { if (Fut.due) { if (this.previa) { if (this.quieto > 0) this.quieto -= dt; if (this.espera > 0 && (this.espera -= dt) <= 0) this.saque(); return; } return super.tiempo(dt); } if (this.quieto > 0) this.quieto -= dt; if (this.espera > 0) this.espera -= dt; else if (!this.previa && !this.fin && this.quieto <= 0) this.t = Math.max(0, this.t - dt); }
  // el que mueve la pelota hace pegar a su auto y a los de la compu; los demás, solo al suyo
  paso(dt) { this.tiempo(dt); if (Fut.due) { this.bola(dt, autos.filter(a => a === yo || a.j?.i < 0)); this.arco(); } else this.bola(dt, this.quieto > 0 ? [] : [yo], () => { Fut.toco = 1; Fut.fH = Math.max(Fut.fH || 0, this.b.golpe); }); }
  anoto(e, u) { if (this.previa) { this.espera = 1.6; this.festeja(e, u); return; } this.goles[e]++; this.ug = [this.ug[0] + 1, e, u?.j?.i ?? 99]; this.festeja(e, u); this.espera = 2.6; if (this.oro) this.cerrar(); }
  festeja(e, u) { const n = e === yo.eq, mio = n && u === yo; if (mio && !this.previa) this.mios++; this.gol = { e: n ? 0 : 1, mio: mio && !this.previa }; this.aviso = [mio ? '¡Golazo tuyo!' : n ? u && u.eq === e ? `¡Gol de ${u.nombre}!` : '¡Gol en contra, sirve igual!' : u && u.eq !== e ? 'Gol en contra' : `Gol de ${u ? u.nombre : 'ellos'}`, 2.2, n ? 'bien' : 'aviso']; }
  cerrar() { this.fin = true; this.gano = this.goles[yo.eq] > this.goles[1 - yo.eq]; }
}
{
  const p0 = pasoCarrera; pasoCarrera = function (dt) { return Fut.on && loco instanceof FutbolRed ? Fut.sub(dt) : p0(dt); };
  const a0 = Amigos.paso; Amigos.paso = function (dt) { a0.call(this, dt); Fut.paso(dt); };
  const r0 = Amigos.recibe; Amigos.recibe = function (id, m) {
    if (/^j[FPBHNIOC]$/.test(m[0])) return Fut.recibe(id, m);
    if (m[0] === 'jR') { if (this.due && AV.on) for (const q of this.P.values()) if (q.id === id && q.ok && !q.cola) this.bienvenida(q); return; }
    if (m[0] === 'w' && id === 0 && Fut.reen && AV.on && !this.due) { Fut.reen = false; this.minaOk = false; this.manda(['jR']); return; }
    const q = r0.call(this, id, m); if (m[0] === 'bien' && id === 0 && !this.due) { Fut.abierto = Fut.on; if (!m[3]) { Fut.reen = true; this.minaOk = false; } } if (m[0] === 'entra' && this.due && Fut.on) Fut.cuenta(); return q;
  };
  const s0 = Amigos.suma; Amigos.suma = function (...x) { const o = s0.apply(this, x); if (this.due && Fut.on) setTimeout(() => Fut.cuenta(), 50); return o; };
  // largar de nuevo: semáforo no hay, arranca con el saque
  const l0 = largar; largar = function () {
    if (Fut.on && !Fut.due && op.modo === 6 && op.loco === 1) return; if (Fut.on && !(op.modo === 6 && op.loco === 1)) Fut.cerrar();
    if (Amigos.invitado && Fut.si && Amigos.mundoAjeno) { Amigos.mundoAjeno = false; hist.mina = Amigos.miMina; Amigos.miMina = null; Amigos.esp = null; Amigos.minaOk = false; Fut.reen = true; }
    if (!AV.on) $('hCerca').hidden = true; const r = l0(); if (Fut.on) { estado = 'carrera'; semaforo = 0; $('semaforo').className = ''; if (Fut.due) Fut.revisa(); } return r;
  };
  $('revancha').onclick = () => largar();
  const m0 = irMenu; irMenu = function () { const f = Fut.on; if (f) Fut.cerrar(); m0(); if (f) Menu.pend = true; };
  $('aMenu').onclick = $('aMenu2').onclick = () => irMenu();
  const c0 = Amigos.cortar; Amigos.cortar = function () { c0.call(this); if (!this.on) { Fut.abierto = Fut.reen = false; Fut.off.clear(); } };
  const u0 = pausar; pausar = function (si) { u0(si); const f = Fut.on; $('futE').hidden = !f; if (f && si) $('reiniciar').hidden = !Fut.due; };
  $('futE').onclick = () => { if (!Fut.on) return; if (Fut.due) Fut.pasa(0); else Amigos.manda(['jC']); pausar(false); };
  const f0 = finalLoco; finalLoco = function () { f0(); if (Fut.on && !Fut.due) { $('revancha').hidden = true; $('copaTexto').textContent += ` Esperá la revancha: la larga ${Amigos.L.get(0)?.nom || 'el que abrió la sala'}.`; } };
  const g0 = Amigos.modo; Amigos.modo = function (m) { g0.call(this, m); }; const v0 = Amigos.ver; Amigos.ver = function (si) { const f = this.md; v0.call(this, si); if (si && (Fut.on || this.invitado && Fut.abierto || f === 6 && !AV.on)) this.modo(6); };
  const j0 = Amigos.jugar; Amigos.jugar = function () {
    if (estado === 'menu' && this.md === 6) { if (this.invitado && !Fut.abierto) { this.manda(['c', '¿Jugamos al fútbol?']); this.est = `El partido lo arma ${this.L.get(0)?.nom || 'el que abrió la sala'}. Ya le avisé.`; return this.pintar(); } this.est = ''; if (op.loco !== 1 || op.modo !== 6) { op.loco = 1; op.modo = 6; guardar(); Menu.cambio(); } }
    return j0.call(this);
  };
  // con la sala abierta también se puede cambiar a qué se juega
  const t0 = Amigos.pintar; Amigos.pintar = function () { t0.call(this); const M = $('amiM'), h = this.on && (this.due || this.listo), D = document.querySelector('#amiS .amiD'); if (!M || !D) return; if (h && M.parentNode !== D.parentNode) D.before(M); else if (!h && M.parentNode !== $('amiF')) $('amiF').querySelector('label').after(M); M.hidden = estado !== 'menu'; };
  const e0 = Amigos.escribe; Amigos.escribe = function (o, t) { e0.call(this, o, t); if (o && estado === 'menu' && this.on && o.id != null && t) { this.est = `${o.nom}: ${t}`; this.pintar(); } };
  addEventListener('keydown', e => { if (e.code === 'KeyY' && Fut.on && Fut.due && loco?.previa && estado === 'carrera' && document.activeElement?.id !== 'chatI') Fut.arranca(); });
  const h0 = $('hInv').onclick; $('hInv').onclick = e => { if (Fut.on && loco?.previa) { if (e.target.closest('button')) Fut.arranca(); return; } return h0(e); };
}
