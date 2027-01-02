// PELEA: golpes encadenados, golpe cargado, esquivar, fijar a un rival, desviar a tiempo, daño a los vehículos de los amigos y revivir con un kit.
// La cuenta del daño sigue en armas.js y jugadores.js. Acá va lo que hace que se sienta: ritmo, acercarse al rival, el freno corto al pegar y cómo responde el otro.
Object.assign(OBJ, { kit: { id: 'kit', nombre: 'Kit para revivir', cat: 'proteccion', estacion: 'mano', receta: { venda: 2, resina: 2, tela: 1 }, peso: .8, valor: 45, efecto: 'Levanta a un amigo caído. Vuelve con 40 de vida y conserva su mochila' } }); RECETAS.objetos.push(OBJ.kit);
const KIT_$ = 120;
const Pel = {
  n: 0, tu: -9, nu: 0, tN: 0, f: null, hs: 0, due: 0, duL: 1, tC: -9, tE: -9, cub: false, tor: 0, caido: 0, ult: null, B: [], res: 0, tG: 0,

  // ---------- a quién se le puede pegar
  rivales() { const R = []; if (Amigos.on) for (const o of Amigos.L.values()) if (Jug.vivo(o) && Jug.mismo(o) && Jug.libre(o.pie.x, o.pie.z)) R.push(o); return R; },
  pos(f) { if (!f) return null; if (f.o) { const p = Jug.vivo(f.o) && f.o.pie; return p ? { x: p.x, y: p.y, z: p.z, h: 1.15 } : null; } const b = f.b; if (b.fin || !Bichos.L.includes(b)) return null; const P = Bichos.puntos(b)[0]; return { x: b.x, y: b.y, z: b.z, h: P ? Math.max(.3, P[1] - b.y) : .8 }; },
  fijar(otro) {
    if (this.f && !otro) { this.f = null; return; } let m = 1e9, r = null; const ve = (x, y, z, f, mas) => { const dx = x - Pie.x, dz = z - Pie.z, d = Math.hypot(dx, dz); if (d > 20 || Math.abs(y - Pie.y) > 6) return; const g = Math.abs(envolver(Math.atan2(dx, dz) - Pie.yaw)); if (g > 1.1 && d > 3) return; const c = d + g * 9 + mas; if (c < m) { m = c; r = f; } };
    for (const b of Bichos.L) if (!b.fin && b.est !== 'huevo') ve(b.x, b.y, b.z, { b }, b.est === 'duerme' ? 8 : 0); for (const o of this.rivales()) ve(o.pie.x, o.pie.y, o.pie.z, { o }, Jug.ult?.id === o.id ? -6 : Bichos.L.length ? 5 : 0);
    this.f = r; if (r) Sonido.luz?.(false); else if (!otro) cartel('No hay nadie cerca para fijar', 1.2);
  },

  // ---------- golpes
  atacar(q, o, carga) {
    const g0 = AGARRE[o.uso][2], t = Armas.blanco(o.alcance), a = t ? Math.atan2(t.x - Pie.x, t.z - Pie.z) : Pie.yaw, n = this.n = carga ? 2 : Pie.t - this.tu < .7 ? (this.n + 1) % 3 : 0, fuerte = n === 2, g = fuerte && o.uso === 'espada' ? 'golpe' : g0, dur = o.cadencia * (carga ? 1.15 : [.78, .70, .95][n]);
    Armas.lado = n === 1 ? -1 : 1; this.tu = Pie.t; const A = { carga: carga ? 1 : 0, q: 0 }; Pie.hacer({ g, arma: 1, libre: 1, id: q.i, x: Pie.x + Math.sin(a) * 9, z: Pie.z + Math.cos(a) * 9, y: Pie.y + 1, dur, lado: Armas.lado, fin: () => Armas.golpe({ ...o, dano: o.dano * (A.carga ? 1.25 + .85 * clamp(A.q / .8, 0, 1) : [.85, .85, 1.25][n]), fz: A.carga ? 2 : fuerte ? 1.4 : .6 }, Pie.act?.a ?? a) });
    const T = Pie.act; T.a = a; T.cg = A; if (t && Pie.piso) { const d = Math.hypot(t.x - Pie.x, t.z - Pie.z), fa = d - o.alcance * .72; if (fa > .05) T.v = Math.min(8, fa / (dur * .44)); } T.t0 = t;
  },
  esquivar() {
    const T = Pie.act; if (!Pie.on || !Pie.pj || Pie.cai > 0 || this.caido || Pie.nada || Pie.empuja || Pie.trepa || !Pie.piso || Moch.abierta || AV.quieto || T?.g === 'esquiva' || Pie.t - this.tE < .55) return; if (Pie.aguante < .16) return cartel('Sin aguante para esquivar', 1.2, 'aviso'); if (T) Pie.cortar();
    const k = a => Mando.tec[a].some(c => c && Mando.teclas[c]), ad = (k('gas') ? 1 : 0) - (k('freno') ? 1 : 0), la = (k('izq') ? 1 : 0) - (k('der') ? 1 : 0), s = Math.sin(Pie.yaw), c = Math.cos(Pie.yaw), n = Math.hypot(ad, la), dx = n ? (s * ad + c * la) / n : -s, dz = n ? (c * ad - s * la) / n : -c;
    this.tE = Pie.t; Pie.aguante -= .16; Pie.inv = Math.max(Pie.inv || 0, .32); Pie.act = { g: 'esquiva', libre: 1, da: true, t: 0, u: 0, dur: .40, dx, dz, lado: .25 }; Gruta.son('silbo', Pie.x, Pie.z, .5); const C = Pie.cT ||= new THREE.Color('#7a5a3c'); for (let i = 0; i < 5; i++) mundo.part.terron(Pie.x, Pie.y + .05, Pie.z, -dx * 2 + Math.random() - .5, 1.2, -dz * 2 + Math.random() - .5, .05, C, .1);
  },
  // freno cortito y chispas cuando el golpe llega
  llego(x, y, z, fz = 1, metal) { this.hs = .05 + .03 * fz; sacude = Math.max(sacude, .6 + .6 * fz); if (metal) mundo.part.chispas(x, y, z, 7, 0, 0); else { const C = this.cP ||= new THREE.Color('#cbb89a'); for (let i = 0; i < 6; i++) mundo.part.terron(x, y, z, (Math.random() - .5) * 4, 1 + Math.random() * 2, (Math.random() - .5) * 4, .035, C, .05); } },

  // ---------- lo que contesta la PC del que recibió. 1 le dio, 2 se cubrió, 3 lo desvió, 4 lo esquivó
  resp(id, a, res, v, fz) {
    const o = Amigos.L.get(id); if (!o) return; o.vida = clamp(NUM(v, 100), 0, 100); o.vT = performance.now(); if (res === 1) { o.due = Math.min(1, .6 + .25 * fz); o.duL = Math.random() < .5 ? -1 : 1; } if (o.pie && res > 1 && res < 4) { const x = o.pie.x + Math.sin(o.pie.ang) * .5, z = o.pie.z + Math.cos(o.pie.ang) * .5; mundo.part.chispas(x, o.pie.y + 1.2, z, 9, 0, 0); Gruta.son('escudo', x, z); }
    if (a !== Amigos.id) return; if (res === 1 && o.pie) this.llego(o.pie.x, o.pie.y + 1.15, o.pie.z, fz); else if (res === 2) { Pie.vx *= -.3; Pie.vz *= -.3; } else if (res === 3) { Pie.cortar(); this.tor = .75; this.due = .8; cartel(`${o.nom} te desvió el golpe`, 1.3, 'aviso'); } else if (res === 4) cartel('Lo esquivó', .8);
  },

  // ---------- caído: un amigo lo puede levantar
  ayuda() { if (!Amigos.on) return false; for (const o of Amigos.L.values()) { const u = o.S[o.S.length - 1], p = o.pie || o.a; if (!u || !p || !Jug.mismo(o) || u.C[11] & 8 || o.pie && u.P?.[7] & 16) continue; if (Math.hypot(p.x - Pie.x, p.z - Pie.z) < 160) return true; } return false; },
  caer() { Pie.cortar(); Armas.cubre = false; this.f = null; this.caido = 30; this.tR = 0; this.ult = Jug.ult; Pie.cai = 3; this.tP = 0; if (Pie.empuja) Pie.soltarCar(); Jug.manda('jy', 1); cartel('Caíste', 1.8, 'aviso'); },
  pasoCaido(dt) {
    const e = $('hCaido'); if (!this.caido) { if (!e.hidden) e.hidden = true; return; } if (!Pie.on) { this.caido = 0; return; } this.caido -= dt; Pie.cai = Math.max(Pie.cai, 1.2); Vida.v = 0; Vida.t = 0; this.tR = Mando.teclas.KeyE ? this.tR + dt : 0; const s = Math.ceil(this.caido); e.hidden = false; if (s !== this.sC || this.tR) { this.sC = s; e.innerHTML = `<b>Caíste</b><span>Un amigo te puede levantar con un kit. Quedan ${Math.max(0, s)} segundos</span><small><kbd>E</kbd>Mantené para rendirte</small><u><i style="width:${Math.min(1, this.tR / 1.2) * 100}%"></i></u>`; }
    if (this.caido <= 0 || this.tR > 1.2 || !this.ayuda()) { this.caido = 0; e.hidden = true; Jug.ult = this.ult && { id: this.ult.id, t: performance.now() }; this.final(); }
  },
  levanta(id) { const o = Amigos.L.get(id); if (!this.caido || !o?.pie || Math.hypot(o.pie.x - Pie.x, o.pie.z - Pie.z) > 5) return; this.caido = 0; this.ult = Jug.ult = null; Pie.cai = .5; Vida.v = 40; Vida.t = 0; Pie.inv = 2; Sonido.luz(true); cartel(`${o.nom} te levantó`, 2.2, 'bien'); guardarHist(); },
  buscar() {
    if (!Amigos.on || Pie.empuja || this.caido) return null;
    for (const o of Amigos.L.values()) { const u = o.S[o.S.length - 1]; if (!o.pie || !(u?.P?.[7] & 32) || !Jug.mismo(o) || Math.hypot(o.pie.x - Pie.x, o.pie.z - Pie.z) > 2 || Math.abs(o.pie.y - Pie.y) > 1.6) continue; if (!Crea.on && !Moch.cuenta('kit', [Moch.L])) return { t: `Para levantar a ${o.nom} hace falta un kit`, no: 1 }; return { t: `Levantar a ${o.nom} con el kit`, x: o.pie.x, z: o.pie.z, g: 'revivir', id: '', dur: 3, espera: 1, txt: `Levantando a ${o.nom}`, fin: () => { const w = o.S[o.S.length - 1]; if (!(w?.P?.[7] & 32)) return; if (!Crea.on) Moch.gastar('kit', 1, [Moch.L]); Jug.manda('jl', o.id); cartel(`Levantaste a ${o.nom}`, 2, 'bien'); guardarHist(); } }; }
    for (const b of this.B) { const p = this.donde(b); if (p && Math.hypot(p.x - Pie.x, p.z - Pie.z) < 1.5 && Math.abs(p.y - Pie.y) < 2) return { t: 'Sacar la bomba', x: p.x, z: p.z, g: 'atar', id: '', dur: 1.5, espera: 1, txt: 'Sacando la bomba', fin: () => { if (!this.B.includes(b)) return; Jug.manda('jK', b.n); this.saca(b); Pie.dar('bomba', 1); } }; }
    const q = Pie.enMano(); if (q?.i === 'bomba') for (const o of Amigos.L.values()) if (this.autoDe(o)) { const c = Jug.cerca(o.a); if (c.d < .9 && Math.abs(o.a.y - Pie.y) < 1.6) return { t: `Pegarle la bomba al vehículo de ${o.nom}`, x: o.a.x, z: o.a.z, g: 'atar', id: '', dur: 1, espera: 1, txt: 'Pegando la bomba', fin: () => this.pega(o, q) }; }
    return null;
  },

  // ---------- daño a los vehículos
  autoDe(o) { const a = o.a; return !!a?.modelo.grupo.visible && Jug.mismo(o) && Jug.libre(a.x, a.z) && !Jug.enCasa(a, o.casas); },
  golpeAuto(o, a) {
    if (!Amigos.on) return false; for (const q of Amigos.L.values()) {
      if (!this.autoDe(q)) continue; const A = q.a, c = Jug.cerca(A); if (c.d > o.alcance * .5 + .25 || Math.abs(A.y - Pie.y) > 2) continue; const s = Math.sin(A.ang), k = Math.cos(A.ang), l = clamp(c.l, -c.m.hw, c.m.hw), f = clamp(c.f, -c.m.hl, c.m.hl), x = A.x + k * l + s * f, z = A.z - s * l + k * f; if (c.d > .15 && Math.abs(envolver(Math.atan2(x - Pie.x, z - Pie.z) - a)) > 1) continue;
      const i = o.uso === 'maza' ? -1 : this.rueda(A, x, A.y + .3, z, .75); Jug.manda('jd', q.id, 'g', o.dano, x, z, i); this.llego(x, A.y + .6, z, 1, 1); Gruta.son('escudo', x, z); cartelito(); return true;
    } return false;
  },
  rueda(a, x, y, z, R = .55) { let b = -1, m = R; if (y > a.y + .95) return -1; for (let i = 0; i < 4; i++) { if (a.falta?.[i]) continue; const [X, Z] = Jug.puntoR(a, i), d = Math.hypot(X - x, Z - z); if (d < m) { m = d; b = i; } } return b; },
  puedeA(id) { const o = Amigos.L.get(id); return !!o && estado === 'carrera' && !AV.act && Jug.mismo(o) && Jug.libre(yo.x, yo.z) && !Jug.enCasa(yo, hist.casas) && !(Crea.on && hist.inmortal); },
  // en la PC del dueño: q es 'g' golpe, 'f' flecha, 'b' bomba
  danio(id, q, d, x, z, i) {
    if (!this.puedeA(id)) return; const h = autoSel(), o = Amigos.L.get(id), dx = x - yo.x, dz = z - yo.z; if (Math.hypot(dx, dz) > (q === 'b' ? 11 : 5)) return; d = clamp(NUM(d), 0, 130); const de = Number.isInteger(i) && i >= 0 && i < 4 ? i : -1; let r = null;
    if (q !== 'f') { const f = 6.01 + d * (q === 'b' ? .16 : .11); r = golpeHist(yo, f, dx, dz, h); h.dm = clamp((h.dm || 0) + d * .0011, 0, 1); Abolla.sumar(yo.modelo, Abolla.de(yo, f + 1, dx, dz)); h.ab = yo.modelo.ab; } if (de >= 0 && h.rot[de] < .7 && !h.sinR?.[de]) { h.rot[de] = Math.min(1, h.rot[de] + (q === 'g' ? d * .009 : 1)); if (h.rot[de] >= .7) { Gomas.reventar(yo, h, de); r = `${o.nom} te pinchó la rueda ${RUEDA[de]}`; } }
    Jug.t1 = 0; Amigos.tD = 0; if (q === 'g') Gruta.son('escudo', x, z); const now = performance.now(); if (r) cartel(r, 2.6, 'aviso'); else if (now - this.tG > 4000) { this.tG = now; cartel(`${o.nom} le está pegando a tu vehículo`, 2, 'aviso'); } if (h.anti?.al && !Jug.AL.has(-1)) { Jug.alarma(yo, -1); Jug.manda('jx'); hist.alarmaT = 1; } guardarHist();
  },
  explota(id, m) { // una bomba de un amigo cerca de mi vehículo
    const R = m[4] * 1.15, d = Jug.cerca.call(null, yo), D = Math.hypot(yo.x - m[1], yo.z - m[3]) - d.m.hw; if (D > R || Math.abs(m[2] - yo.y) > R) return; const k = 1 - clamp(D / R, 0, 1); this.danio(id, 'b', (m[4] > 4 ? 120 : 75) * k, m[1], m[3], k > .45 ? this.rueda(yo, m[1], yo.y, m[3], 2.2) : -1); if (!Pie.on) { sacude = 5; if (this.puedeA(id)) { yo.w += (Math.random() - .5) * 2.4; Vida.v = Math.max(5, Vida.v - 18 * k); Vida.t = 0; } }
  },
  // bomba pegada: todos la ven, el que la puso la hace explotar
  pega(o, q) { const c = Jug.cerca(o.a), n = Math.random() * 1e6 | 0, l = clamp(c.l, -c.m.hw, c.m.hw), f = clamp(c.f, -c.m.hl, c.m.hl); if (!this.autoDe(o)) return; if (!Crea.on && --q.n <= 0) Moch.L[Moch.L.indexOf(q)] = null; Pie.mano(); Jug.manda('jk', o.id, n, l, .45, f); this.mete(Amigos.id, o.id, n, l, .45, f); cartel('Bomba pegada: explota en 6 segundos. Alejate', 2.4, 'aviso'); guardarHist(); },
  mete(de, du, n, l, y, f) { if (this.B.length > 11) this.saca(this.B[0]); this.B.push({ de, du, n, l: clamp(l, -3, 3), y: clamp(y, 0, 2), f: clamp(f, -5, 5), t: 6, m: Trampas.malla('bomba'), esc: mundo.esc }); if (du === Amigos.id) { cartel('¡Te pegaron una bomba! Bajate y sacala', 2.8, 'aviso'); Sonido.luz(true); } },
  saca(b) { b.m.removeFromParent(); const i = this.B.indexOf(b); if (i >= 0) this.B.splice(i, 1); },
  donde(b) { const a = b.du === Amigos.id ? yo : Amigos.L.get(b.du)?.a; if (!a) return null; const s = Math.sin(a.ang), c = Math.cos(a.ang); return { x: a.x + c * b.l + s * b.f, y: a.y + b.y, z: a.z - s * b.l + c * b.f }; },
  bombas(dt) {
    for (const b of [...this.B]) { const p = this.donde(b); if (!p || b.esc !== mundo.esc || !Amigos.on) { this.saca(b); continue; } b.t -= dt; b.m.position.set(p.x, p.y, p.z); if (Math.random() < dt * 30) mundo.part.chispas(p.x, p.y + .36, p.z, 1, 0, 0); const s = Math.ceil(b.t * (b.t < 2 ? 4 : 1)); if (s !== b.s) { b.s = s; Gruta.son('trampa', p.x, p.z, .35); } if (b.t > 0) continue; const mia = b.de === Amigos.id || b.t < -1 && b.du === Amigos.id && !Amigos.L.has(b.de); if (mia) { this.saca(b); Trampas.explota(p.x, p.y, p.z, OBJ.bomba); } else if (b.t < -2) this.saca(b); }
  },

  // ---------- cada cuadro
  aviso() { // un destello arriba de la criatura que está por pegar
    if (!this.S || this.S[0].parent !== mundo.esc) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.fillStyle = '#fff4d0'; g.strokeStyle = '#e02818'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 27, a = i / 8 * 6.283; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.closePath(); g.stroke(); g.fill(); const t = this.tS ||= new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.S = [0, 1, 2].map(() => { const s = new THREE.Sprite(transparente(new THREE.SpriteMaterial({ map: t, fog: false }))); s.visible = false; mundo.esc.add(s); return s; }); }
    let n = 0; if (Pie.on) for (const b of Bichos.L) { if (n > 2) break; if (b.fin || b.est !== 'prepara' || Bichos.lej(b) > 16) continue; let y = b.y; for (const p of Bichos.puntos(b)) y = Math.max(y, p[1] + p[3]); const u = clamp(b.te / b.E.prep, 0, 1), s = this.S[n++]; s.visible = true; s.position.set(b.x, y + .35, b.z); s.scale.setScalar(.25 + .5 * Math.sin(u * Math.PI)); s.material.rotation = u * 1.6; } for (; n < 3; n++) this.S[n].visible = false;
  },
  barras() { // vida del amigo debajo del nombre, solo si le falta
    for (const o of Amigos.L.values()) { const v = o.vT && performance.now() - o.vT < 1500 ? o.vida : NUM(o.d?.v, 100), ver = !!o.car?.visible && !!o.pie && v < 99; if (!o.bv) { if (!ver) continue; const c = document.createElement('canvas'); c.width = 128; c.height = 16; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; o.bv = new THREE.Sprite(transparente(new THREE.SpriteMaterial({ map: t, fog: false }))); o.bv.c = c; } const b = o.bv; if (b.parent !== mundo.esc) mundo.esc.add(b); b.visible = ver; if (!ver) continue; const r = Math.round(v); if (b.v !== r) { b.v = r; const g = b.c.getContext('2d'); g.fillStyle = '#15171c'; g.fillRect(0, 0, 128, 16); g.fillStyle = r < 30 ? '#ff3a2a' : '#e8483c'; g.fillRect(3, 3, 122 * r / 100, 10); b.material.map.needsUpdate = true; } const e = o.car.scale.y; b.position.copy(o.car.position); b.position.y -= e * .58; b.scale.set(e * 1.7, e * .21, 1); }
  },
  marca() { const e = $('hFijo'), p = this.pos(this.f), v = this.vM ||= new THREE.Vector3(); if (!p || !Pie.on) { if (!e.hidden) e.hidden = true; return; } v.set(p.x, p.y + p.h, p.z).project(cam); const ve = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; if (e.hidden === ve) e.hidden = !ve; if (ve) { e.style.left = `${(v.x * .5 + .5) * 100}%`; e.style.top = `${(-v.y * .5 + .5) * 100}%`; } },
  paso(dt) {
    if (!AV.on || !mundo || !Pie.pj) return; this.pasoCaido(dt); this.bombas(dt); this.aviso(); this.due = Math.max(0, this.due - dt * 3.4); for (const o of Amigos.L.values()) if (o.due) o.due = Math.max(0, o.due - dt * 3.4); if (Amigos.on) this.barras();
    if (this.nu > 0) this.nu -= dt; if (!Pie.on) { this.f = null; this.marca(); return; } if (!this.caido && !(Pie.cai > 0) && Vida.v <= 0) Vida.v = 1;
    if (this.tor > 0) { this.tor -= dt; const e = Math.exp(-9 * dt); Pie.vx *= e; Pie.vz *= e; } if (Armas.cubre && !this.cub) this.tC = Pie.t; this.cub = Armas.cubre; if (this.nu > 0 && !Pie.act && !Pie.apr && !(this.tor > 0) && Armas.toma()) Armas.clic();
    if (this.f) { const p = this.pos(this.f), d = p ? Math.hypot(p.x - Pie.x, p.z - Pie.z) : 99; if (!p || d > 26) { const b = !p; this.f = null; if (b) this.fijar(true); } else if (!Moch.abierta) { const a = Math.atan2(p.x - Pie.x, p.z - Pie.z); if (d > .6) Pie.yaw += envolver(a - Pie.yaw) * Math.min(1, dt * 9); const pi = clamp(.16 - (p.y + p.h - Pie.y - 1.2) / Math.max(3, d) * .8, -.5, .7); Pie.pit += (pi - Pie.pit) * Math.min(1, dt * 4); Pie.raton = Pie.t || 0; } } this.marca();
  }
};
{
  document.head.insertAdjacentHTML('beforeend', `<style>#hFijo{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border:3px solid #ffd21f;border-radius:50%;box-shadow:0 0 0 2px #15171cb0,inset 0 0 0 2px #15171cb0;pointer-events:none}#hFijo[hidden],#hCaido[hidden]{display:none!important}#hCaido{position:absolute;left:50%;top:34%;transform:translateX(-50%);background:#15171ce6;color:#fff;border-left:7px solid #d3202b;border-radius:10px;padding:18px 28px;display:grid;gap:7px;text-align:center;text-shadow:none;font:600 19px Barlow,sans-serif}#hCaido b{font:italic 800 42px/1 "Barlow Condensed",sans-serif}#hCaido small{font-size:16px}#hCaido kbd{margin-right:8px;background:#ffd21f;color:#15171c}#hCaido u{display:block;height:5px;background:#ffffff22}#hCaido u i{display:block;height:100%;background:#ffd21f}</style>`);
  $('hud').insertAdjacentHTML('beforeend', '<div id="hFijo" hidden></div><div id="hCaido" hidden></div>');
  const li = $('lienzo'), jue = () => Pie.on && AV.on && estado === 'carrera' && !Moch.abierta;
  li.addEventListener('mousedown', e => { if (!jue() || document.pointerLockElement !== li) return; if (e.button === 0) Pel.nu = .32; else if (e.button === 1) { e.preventDefault(); Pel.fijar(); } });
  addEventListener('keydown', e => { if (e.repeat || !jue() || Casa.obra || Obr.on || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) return; if (e.code === 'KeyQ') Pel.esquivar(); else if (e.code === 'KeyV') Pel.fijar(); });

  // ---------- armas
  const cl = Armas.clic; Armas.clic = function () { const q = Pie.enMano(), o = q && OBJ[q.i]; if (Pel.tor > 0) return; if (!o || !AGARRE[o.uso] || AGARRE[o.uso][2] === 'tensar') { Pel.nu = 0; return cl.call(this); } if (Pie.act || Pie.nada || Pie.cai > 0) return; const nu = Pel.nu > 0; Pel.nu = 0; Pel.atacar(q, o, !nu); };
  const bl = Armas.blanco; Armas.blanco = function (al) {
    const dis = (x, z) => Math.hypot(x - Pie.x, z - Pie.z), f = Pel.pos(Pel.f); if (f && dis(f.x, f.z) < al + 2.6) return { ...Pel.f, x: f.x, z: f.z }; let r = bl.call(this, al), m = r ? dis(r.x, r.z) : 1e9; for (const o of Pel.rivales()) { const p = o.pie, x = p.x + (p.vx || 0) * .1, z = p.z + (p.vz || 0) * .1, d = dis(x, z), g = Math.abs(envolver(Math.atan2(x - Pie.x, z - Pie.z) - Pie.yaw)); if (d > al + 1.9 || g > .6 && d > .6 || Math.abs(p.y - Pie.y) > 1.8 || d > m) continue; m = d; r = { o, x, z }; } return r;
  };
  const go = Armas.golpe; Armas.golpe = function (o, a) { const t = Pie.act?.t0; if (t) { const p = Pel.pos(t); if (p) { const n = Math.atan2(p.x - Pie.x, p.z - Pie.z); if (Math.abs(envolver(n - a)) < .9) a = n; } } const V = Bichos.L.map(b => b.hp); const L = [...Bichos.L]; go.call(this, o, a); const i = L.findIndex((b, k) => b.hp < V[k]); if (i >= 0) { const b = L[i]; Pel.llego(b.x, b.y + .7, b.z, o.fz || 1, b.E.m === 'golem'); if (o.fz >= 2 && !b.E.jefe && b.est === 'prepara') { b.est = 'sigue'; b.te = 0; b.rec = .9; } } };
  const ay = Armas.ayuda; Armas.ayuda = function (u) { const h = ay.call(this, u); return document.pointerLockElement === li ? `${u === 'arco' ? h : '<kbd>Clic</kbd>Golpear<kbd>Mantener</kbd>Golpe fuerte<kbd>Clic derecho</kbd>Cubrirse'}<kbd>Q</kbd>Esquivar<kbd>V</kbd>Fijar` : h; };
  // recibir: cubrirse justo a tiempo desvía, cubrirse gasta aguante
  const re = Vida.recibir; Vida.recibir = function (d, b) {
    if (this.v <= 0 || !Pie.on) return; if (Pie.inv > 0) { Pel.res = Pie.act?.g === 'esquiva' ? 4 : 0; return; } Pel.res = 1; if (b && Armas.cubre && Math.cos(envolver(Math.atan2(b.x - Pie.x, b.z - Pie.z) - Pie.ang)) > .25) {
      if (Pie.t - Pel.tC < .24) { Pel.res = 3; Pie.inv = .35; const a = Math.atan2(b.x - Pie.x, b.z - Pie.z); mundo.part.chispas(Pie.x + Math.sin(a) * .6, Pie.y + 1.25, Pie.z + Math.cos(a) * .6, 14, 0, 0); Gruta.son('escudo', Pie.x, Pie.z, 1.4); sacude = Math.max(sacude, 1); cartel('¡Desviado!', .9, 'bien'); if (b.E && !b.E.jefe) { b.est = 'sigue'; b.te = 0; b.rec = 1.3; b.quieta = .8; if (b.tit) Comp.avisa('gq', b.id, .8, b.x, b.z); } return; }
      if (Pie.aguante < .06) { Armas.cubre = false; cartel('Te rompieron la guardia', 1.2, 'aviso'); } else { Pel.res = 2; Pie.aguante = Math.max(0, Pie.aguante - .07 - d * .003); } } if (Pel.res === 1) { Pel.due = 1; Pel.duL = Math.random() < .5 ? -1 : 1; } return re.call(this, d, b);
  };
  const ca = Vida.cae; Pel.final = () => ca.call(Vida); Vida.cae = function () { if (Pel.caido) return; if (Pel.ayuda()) return Pel.caer(); return ca.call(this); };
  // ---------- a pie
  const ac = Pie.actuar; Pie.actuar = function (dt) {
    const a = this.act; if (Pel.hs > 0) { Pel.hs -= dt; dt *= .1; } if (a.g === 'esquiva') { const k = a.u < .65 ? 9 - 5 * a.u : 2.5; this.vx = a.dx * k; this.vz = a.dz * k; }
    if (a.arma && !a.da) { if (a.cg?.carga && a.t / a.dur > .40 && this.apr && a.cg.q < 1.6) { a.cg.q += dt; a.t = a.dur * .41; dt = 0; if (a.cg.q > .8 && !a.cg.l) { a.cg.l = 1; Gruta.son('escudo', this.x, this.z, .25); } a.a = Pel.f && Pel.pos(Pel.f) ? Math.atan2(Pel.pos(Pel.f).x - this.x, Pel.pos(Pel.f).z - this.z) : this.yaw; } else if (a.v && !a.cg?.carga) { const e = a.t0 && Pel.pos(a.t0), d = e ? Math.hypot(e.x - this.x, e.z - this.z) : 9; if (d > .95) { this.vx = Math.sin(a.a) * a.v; this.vz = Math.cos(a.a) * a.v; } } }
    ac.call(this, dt); if (a.arma) Pel.tu = this.t; if (a.arma && !this.act && Pel.tor > 0) this.mano();
  };
  const bu = Pie.buscar; Pie.buscar = function () { return Pel.buscar() || bu.call(this); };
  // ---------- red
  const de = Amigos.desc; Amigos.desc = function () { const r = de.call(this); r.v = Pie.on ? Math.round(Vida.v / 10) * 10 : 100; return r; };
  const rc = Jug.recibe; Jug.recibe = function (id, m) {
    const t = m[0], n = (...i) => i.every(k => Number.isFinite(m[k])), o = Amigos.L.get(id); if (!/^j[gdkKly]$/.test(t)) return rc.call(this, id, m); if (!o || !AV.on || !mundo) return;
    if (t === 'jg') { if (n(1, 2, 3, 4)) Pel.resp(id, m[1], m[2], m[3], clamp(m[4], 0, 2)); } else if (t === 'jd') { if (m[1] === Amigos.id && /^[gf]$/.test(m[2]) && n(3, 4, 5)) Pel.danio(id, m[2], m[3], m[4], m[5], m[6]); }
    else if (t === 'jk') { if (!n(1, 2, 3, 4, 5) || m[1] === Amigos.id && !Pel.puedeA(id) || Pel.B.filter(b => b.de === id).length > 3) return; Pel.mete(id, m[1], m[2], m[3], m[4], m[5]); } else if (t === 'jK') { const b = Pel.B.find(b => b.n === m[1]); if (b) Pel.saca(b); }
    else if (t === 'jl') { if (m[1] === Amigos.id) Pel.levanta(id); } else if (t === 'jy' && Jug.mismo(o)) { const p = o.pie; if (p && Math.hypot(p.x - quien().x, p.z - quien().z) < 160) cartel(`${o.nom} cayó. Lo podés levantar con un kit`, 3, 'aviso'); }
  };
  const ra = Amigos.recibe; Amigos.recibe = function (id, m) { const r = ra.call(this, id, m); if (m[0] === 'gx' && [1, 2, 3, 4].every(k => Number.isFinite(m[k])) && AV.on && mundo && yo) Pel.explota(id, m); return r; };
  const sc = Amigos.saca; Amigos.saca = function (id) { this.L.get(id)?.bv?.removeFromParent(); return sc.call(this, id); };
  // ---------- herrería: el kit ya hecho
  const co = Moch.compras; Moch.compras = function () { return co.call(this).replace('</p>', `</p><div class="lin"><img class="icL" src="iconos/kit.webp" alt=""><span>Kit para revivir<small>Para levantar a un amigo caído. Tenés ${this.cuenta('kit', this.fuentes())}</small></span><button type="button" class="suave" data-k="comK:1" ${hist.plata < KIT_$ ? 'disabled' : ''}>${pesos(KIT_$)}</button></div>`); };
  const to = AV.tocar; AV.tocar = function (k) { if (k !== 'comK:1') return to.call(this, k); if (Moch.entra(Moch.dep, 'kit', 1) && pagar(KIT_$)) { Moch.sumar(Moch.dep, { i: 'kit', n: 1 }); Sonido.luz(true); guardarHist(); } return this.pintar(); };
}
