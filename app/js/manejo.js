// MOUSE, MIRA Y NIVEL DE LAS MÁQUINAS: el mouse se toma solo al jugar, mueve la cámara también manejando, la mira está siempre a la vista según lo que
// tengas en la mano, y las palas trabajan contra una rampa marcada con la altura y la inclinación que elijas.
const Raton = {
  tS: -9e9, tP: 0, iz: false, tU: -9e9,
  on: () => document.pointerLockElement === $('lienzo'),
  mio() { const m = this.sol; this.sol = false; return m; }, // la soltó el juego, no el jugador con Esc
  // hace falta mientras se juega; en menús, mochila, negocios o chat queda libre
  quiere() { return (estado === 'carrera' || estado === 'largada') && document.body.classList.contains('corriendo') && !Moch.abierta && !AV.quieto && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ''); },
  toma() { if (!this.on() && this.quiere()) $('lienzo').requestPointerLock?.()?.catch?.(() => {}); },
  pide() { this.tP = performance.now(); this.toma(); },
  paso() {
    const q = this.quiere(), t = performance.now(); if (this.on()) { if (!q) { this.tS = t; this.iz = false; document.exitPointerLock(); } return; } this.iz = false;
    if (!q || !document.hasFocus() || t - this.tP < 450 || t - this.tS < 250) return; this.tP = t; if (navigator.userActivation?.isActive) this.toma(); else window.nativo?.gesto?.();
  }
};
// la cámara del que maneja: cuánto se corrió con el mouse
const Vis = {
  a: 0, p: 0, m: 0, mt: false, V: null,
  mover(dx, dy) { const w = this.w; this.a = w ? this.a - dx * .0024 : clamp(this.a - dx * .0024, -Math.PI, Math.PI); this.p = clamp(this.p + dy * .0020, w ? -.55 : -.45, w ? .75 : 1); Raton.tU = performance.now(); this.mt = true; },
  centra() { this.a = this.p = 0; },
  trabaja: () => !Pie.on && estado === 'carrera' && Maq.on && Maq.tipo() === 'retro' && op.cam !== 1,
  paso(dt) {
    const w = this.trabaja(); if (w !== !!this.w) { this.w = w; if (w) { this.a = Maq.tw; this.p = 0; } else { this.a = envolver(this.a); this.p = clamp(this.p, -.45, 1); this.centra(); } }
    if (Pie.on) { this.a = this.p = 0; return; } if (!w && !(Maq.tipo() && Maq.on) && Math.abs(yo.vel) > 3 && performance.now() - Raton.tU > 1600) { const k = Math.exp(-dt * 3.2); this.a *= k; this.p *= k; if (Math.abs(this.a) < .002) this.a = 0; if (Math.abs(this.p) < .002) this.p = 0; }
  },
  // trabajando con el brazo: la cámara gira alrededor de la máquina por arriba del hombro, y el centro de la pantalla es a dónde va el balde
  obra(dt, salto) {
    this.m = clamp(this.m + (this.w ? 1 : -1) * dt / .45, 0, 1); if (!this.m) return; const g = yo.ang + this.a, e = .62 + this.p, s = Math.sin(g), c = Math.cos(g), ce = Math.cos(e), se = Math.sin(e), P = this.P ||= new THREE.Vector3(), Q = this.Q ||= new THREE.Quaternion(), C = this.C ||= new THREE.PerspectiveCamera(), px = yo.x - c * 1.25, pz = yo.z + s * 1.25, py = yo.y + 2.9; let D = 4.6;
    for (let t = .5; t <= D; t += .3) if (pista.altura(px - s * ce * t, pz - c * ce * t) > py + se * t - .4) { D = Math.max(.6, t - .3); break; } P.set(px - s * ce * D, py + se * D, pz - c * ce * D); C.position.copy(P); C.up.set(0, 1, 0); C.lookAt(P.x + s * ce, P.y - se, P.z + c * ce); const u = this.m * this.m * (3 - 2 * this.m);
    cam.position.lerp(P, u); cam.quaternion.slerp(Q.copy(C.quaternion), u); cam.fov = lerp(cam.fov, 58, u); cam.updateProjectionMatrix();
  },
  // lleva el brazo a lo que está en la mira. Devuelve si manda el mouse
  apunta(M, c, dt) {
    if (Math.abs(c.giro || 0) > .2 || (c.gas || 0) > .2 || (c.freno || 0) > .2) { this.mt = false; return false; } if (!this.mt || op.cam === 1) return false;
    const e = .62 + this.p, g = yo.ang + this.a, s = Math.sin(g), k = Math.cos(g), ce = Math.cos(e), se = Math.sin(e), px = yo.x - k * 1.25, pz = yo.z + s * 1.25, py = yo.y + 2.9; let X, Z; for (let t = .5; t < 14; t += .12) { X = px + s * ce * t; Z = pz + k * ce * t; const y = py - se * t; if (y < pista.altura(X, Z)) break; const q = y < yo.y + 3.4 && M.camion(X, Z); if (q && y < q.a.y + 2.05) break; }
    const dx = X - yo.x, dz = Z - yo.z, R = clamp(Math.hypot(dx, dz), 2.3, 4.9), f = 1 - .35 * (autoSel().tie || 0) / MAQ.retro.cap, d = envolver(Math.atan2(dx, dz) - yo.ang - M.tw); M.tw += clamp(d * 7, -1.5 * f, 1.5 * f) * dt; M.R = lerp(M.R, R, 1 - Math.exp(-5 * dt)); return true;
  }
};
// la mira: siempre a la vista a pie, con una forma para cada cosa. Se pone de color cuando lo que tenés enfrente está al alcance
const Mira = {
  de(u) { return !u ? 'mano' : u === 'arco' ? 'arco' : /^(pico|pala|hacha)$/.test(u) ? 'pico' : /^(bloque|escalera|mueble|puesto|trampa|luz)$/.test(u) ? 'obra' : /^(espada|daga|lanza|maza|cuchillo)$/.test(u) ? 'arma' : 'mano'; },
  pinta(q, T, dt) {
    const e = $('mira'), pi = Pie.on && !Moch.abierta && !AV.quieto && !(Vida.v <= 0) && !Avi.on, mq = !pi && !!Vis.w && !AV.quieto, v = !!(pi || mq); if (e.hidden === v) e.hidden = !v; if (!v) return;
    const h = q || (pi && !Pie.empuja ? Pie.enMano() : null), u = h ? OBJ[h.i].uso : '', t = mq ? 'maq' : Pie.empuja ? 'mano' : Casa.obra || Obr.on ? 'obra' : this.de(u); if (t !== this.t) { this.t = t; e.dataset.t = t; }
    const r = t === 'arco' ? 26 - 18 * (T?.g === 'tensar' ? clamp(T.t / (T.arco.cadencia * .75), 0, 1) : 0) : t === 'pico' ? 5 : 9; if (r !== this.r) { this.r = r; e.style.setProperty('--r', r + 'px'); }
    if ((this.tB = (this.tB || 0) - dt) < 0) { this.tB = .1; const o = Pie.ob; e.classList.toggle('hay', mq ? autoSel().tie > .05 : t === 'arma' ? !!q && !!Armas.blanco(OBJ[q.i].alcance) : t === 'pico' || t === 'mano' ? !!o && !o.no && (t === 'mano' || /golpe|cavar/.test(o.g || '')) : false); }
  }
};
// ---------- NIVEL: una rampa marcada en el mundo. El filo sigue ese plano en todas las pasadas
const Niv = {
  on: false, S: 12, H: 0, hp: .9, tH: 0, LAR: 34,
  tipo: () => { const t = Maq.tipo(); return /^(retro|palam|topad)$/.test(t) ? t : ''; },
  alt(x, z) { const u = (x - this.x) * this.dx + (z - this.z) * this.dz; return this.y + Math.max(0, u) * this.tg; },
  pen(s, c) { return ((yo.x - this.x) * this.dx + (yo.z - this.z) * this.dz > -3.4 ? this.tg : 0) * (s * this.dx + c * this.dz); },
  quita() { this.on = false; this.H = 0; if (this.g) this.g.visible = false; },
  marca() {
    const t = this.tipo(); if (!t) return; if (this.on) { this.quita(); return cartel('Rampa quitada', 1.2); } const g = yo.ang + (t === 'retro' ? Maq.tw : 0), s = Math.sin(g), c = Math.cos(g), D = t === 'palam' ? 3.35 : 2.15, cu = yo.cuesta || [0, 0];
    Object.assign(this, { on: true, H: 0, x: yo.x + s * D, z: yo.z + c * D, dx: s, dz: c, y: yo.y + clamp(cu[0] * s + cu[1] * c, -.5, .5) * D }); this.pone(); cartel(`Rampa de ${this.S}° marcada`, 1.6, 'bien'); Sonido.golpe(1.2, true);
  },
  pone() { this.tg = Math.tan(this.S * Math.PI / 180); this.tD = 0; },
  altura(n) { const t = this.tipo(); if (!t || !Maq.on && !this.on) return; if (this.on) { this.y += n * .05; this.tD = 0; } else if (t === 'retro') this.hp = clamp(Math.round((this.hp - n * .1) * 10) / 10, .2, 1.7); else { this.H = clamp(Math.round((this.H + n * .05) * 100) / 100, -.5, 1.2); this.tH = 1.5; } },
  inclina(n) { if (!this.tipo()) return; if (!this.on) { this.marca(); return; } this.S = clamp(this.S + n, -25, 28); this.pone(); },
  txt(t) {
    const cm = Math.round(this.H * 100); if (this.on) return `<br><kbd>Rueda</kbd>Subir o bajar la rampa <kbd>Shift + rueda</kbd>Inclinación: <b>${this.S}°</b> <kbd>Q</kbd>Quitarla`;
    return `<br><kbd>Rueda</kbd>${t === 'retro' ? `Hondo: <b>${Math.round(this.hp * 100)} cm</b>` : `Altura: <b>${cm ? `${Math.abs(cm)} cm ${cm > 0 ? 'arriba' : 'abajo'}` : 'al ras'}</b>`} <kbd>Q</kbd>Marcar una rampa`;
  },
  // la rampa dibujada: naranja donde sobra tierra, celeste donde falta, verde donde ya está
  dibuja(dt) {
    const v = this.on && !Pie.on && !!this.tipo() && estado === 'carrera'; if (!this.g || this.g.parent !== mundo.esc) { if (!v) return; const N = this.LAR * 3, g = new THREE.BufferGeometry(), id = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 12), 3)); for (let i = 0; i < N; i++) id.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); g.setIndex(id); this.g = new THREE.Mesh(g, this.mat ||= transparente(new THREE.MeshBasicMaterial({ vertexColors: true, opacity: .75, side: 2, depthTest: false, depthWrite: false, fog: false }))); this.g.frustumCulled = false; this.g.renderOrder = 9; mundo.esc.add(this.g); this.tD = 0; }
    this.g.visible = v; if (!v || (this.tD -= dt) > 0) return; this.tD = .25; const P = this.g.geometry.attributes.position, C = this.g.geometry.attributes.color, W = 1.7, co = this.co ||= [new THREE.Color('#ff8a1f'), new THREE.Color('#54e07a'), new THREE.Color('#58c8ff')]; let n = 0;
    const q = (u0, l0, u1, l1) => { const X = (u0 + u1) / 2, L = (l0 + l1) / 2, x = this.x + this.dx * X + this.dz * L, z = this.z + this.dz * X - this.dx * L, d = pista.altura(x, z) - this.y - X * this.tg, c = co[d > .1 ? 0 : d > -.15 ? 1 : 2]; for (const [u, l] of [[u0, l0], [u0, l1], [u1, l0], [u1, l1]]) { P.setXYZ(n, this.x + this.dx * u + this.dz * l, this.y + u * this.tg + .04, this.z + this.dz * u - this.dx * l); C.setXYZ(n++, c.r, c.g, c.b); } };
    for (let u = 0; u < this.LAR; u++) { q(u, -W, u + .9, -W + .12); q(u, W - .12, u + .9, W); q(u, -W + .12, u + .1, W - .12); } P.needsUpdate = C.needsUpdate = true;
  }
};
{
  const li = $('lienzo'); addEventListener('mousemove', e => { if (!Raton.on() || Pie.on || estado !== 'carrera') return; Vis.mover(e.movementX, e.movementY); });
  li.addEventListener('mousedown', e => { if (Pie.on || estado !== 'carrera') return; if (!Raton.on()) Raton.pide(); if (e.button === 0) Raton.iz = true; else if (e.button === 1) { e.preventDefault(); Vis.centra(); } else if (e.button === 2) Niv.marca(); }); addEventListener('mouseup', e => { if (e.button === 0) Raton.iz = false; }); addEventListener('blur', () => { Raton.iz = false; });
  addEventListener('wheel', e => { if (Pie.on || estado !== 'carrera' || AV.quieto || !Niv.tipo()) return; const d = e.deltaY || e.deltaX; if (!d) return; if (e.shiftKey) Niv.inclina(d < 0 ? 1 : -1); else Niv.altura(d < 0 ? 1 : -1); });
  // teclas y botones del volante: si se dejan apretados, siguen de a poco
  const A = { palaS: () => Niv.altura(1), palaB: () => Niv.altura(-1), incS: () => Niv.inclina(1), incB: () => Niv.inclina(-1), rampa: () => Niv.marca() }, R0 = {}, le = Mando.leer; Mando.leer = function (dt) { const r = le.call(this, dt); if (estado === 'carrera' && !Pie.on && !AV.quieto && Niv.tipo()) for (const k in A) { const v = this.tec[k]?.some(x => x && this.teclas[x]) || this.pedal(this.mapa[k]) > .5; if (!v) R0[k] = 0; else if (!R0[k]) { R0[k] = .4; A[k](); } else if (k !== 'rampa' && (R0[k] = Math.max(.001, R0[k] - dt)) <= .001) { R0[k] = .1; A[k](); } } return r; };
  const mp = Maq.paso; Maq.paso = function (dt) { mp.call(this, dt); Niv.tH = Math.max(0, Niv.tH - dt); this.alz = lerp(this.alz || 0, this.on ? this.aq || 0 : 0, 1 - Math.exp(-8 * dt)); };
  const pc = ponerCam; ponerCam = function (dt, s) { if (estado !== 'repe') Vis.paso(dt); pc(dt, s); if (!Pie.on && estado !== 'repe') Vis.obra(dt, s); else Vis.m = 0; if (yo && pista?.abierto) Niv.dibuja(dt); if (!Pie.on) Mira.pinta(null, null, dt); };
  setInterval(() => Raton.paso(), 120);
}
// si el que suelta el mouse es el juego (mochila, chat, un negocio), no es una pausa
{ const ex = document.exitPointerLock.bind(document); document.exitPointerLock = () => { if (document.pointerLockElement) { Raton.sol = true; Raton.tS = performance.now(); } ex(); }; }
// ---------- a la mina se entra a pie, con la carretilla o con la Tolvita. Los demás vehículos quedan en la puerta
{
  const entra = () => autoSel()?.c === 'tolva', pa = Mina.paso; Mina.paso = function (dt) {
    const b = this.boca; if (b && !entra() && !AV.act) {
      if (this.en(yo.x)) { Object.assign(yo, { x: b.x, z: b.z + 14, y: pista.altura(b.x, b.z + 14), ang: 0, vx: 0, vz: 0, vy: 0, w: 0, seguro: [], tum: null }); hist.pos = { x: yo.x, z: yo.z, a: 0 }; if (!Pie.on) { camAng = 0; ponerCam(1, true); this.avisa(); } }
      else if (!Pie.on && Math.abs(yo.x - b.x) < 5) { const z = b.z + 1.2 + Golpe.medidas(yo).hl; if (yo.z < z && yo.z > b.z - 5) { yo.z = z; yo.vz = Math.max(0, yo.vz); this.avisa(); } }
    }
    if (b && hist.est !== this.esR) { this.esR = hist.est; let n = 0; for (const e of hist.est || []) if (this.en(e.x) && hist.autos.find(q => q.id === e.id)?.c !== 'tolva') { e.x = b.x + (n & 1 ? -1 : 1) * 6; e.z = b.z + 16 + (n++ >> 1) * 7; e.a = 0; delete e.y; Maq.E.get(e.id)?.modelo.grupo.removeFromParent(); Maq.E.delete(e.id); } }
    return pa.call(this, dt);
  };
  Mina.avisa = function () { const t = performance.now(); if (t - (this.tAv || -9e9) < 3500) return; this.tAv = t; cartel('A la mina se entra a pie o con la Tolvita', 2.6, 'aviso'); };
}
