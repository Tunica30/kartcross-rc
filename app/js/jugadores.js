// ENTRE JUGADORES: pelea fuera de la ciudad, policía, cambio de cosas, mesa de venta, robo de ruedas y turbo, y los sistemas antirrobo.
// Regla: cada PC decide sobre lo suyo. El que pega o roba lo avisa, y la PC del otro revisa si corresponde y responde.
const ANTI = { tu: 'tuercas', tr: 'traba', al: 'alarma', el: 'trampa', vi: 'vidrio_b' }, ROBO = RECETAS.reglas?.robo || {};
const ANTI_QUE = { tu: 'Sacar cada rueda pasa de 8 a 40 segundos, y el ladrón necesita un extractor', tr: 'Abrir el capot pasa de 15 a 35 segundos', al: 'Suena fuerte y te marca el auto en el mapa', el: 'Lastima al ladrón y lo voltea. Cada descarga gasta 5 % de la carga. Se desarma con una pinza aislada', vi: 'Las flechas no le llegan al que maneja' };
const Jug = {
  si: true, F: [], AL: new Map(), falt: 0, tF: 0, pan: '', T: null, pend: [], t1: 0, ult: null, kT: '', kV: '', avR: 0,
  get B() { return hist.botin ||= []; }, get rue() { return hist.rue ||= []; },
  nom: id => Amigos.L.get(id)?.nom || 'Alguien',
  // ¿acá se puede pelear y robar? ¿y con este amigo? (en Creativo todo es gratis: no se mezcla con la Historia)
  libre(x, z) { return Amigos.on && this.si && !enCiudad(x, z, 2); }, mismo(o) { return !!o?.d?.cr === Crea.on; },
  vivo(o) { const u = o.S[o.S.length - 1]; return !!o.pie && !!o.pj?.g.visible && !(u?.P?.[7] & 16); },
  manda: (...m) => Amigos.manda(m.map(v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)),

  // ---------- pelea
  golpe(o, a) {
    if (!Amigos.on) return; const ar = o.uso === 'lanza' ? .4 : o.uso === 'espada' ? 1 : .8; let n = 0;
    for (const q of Amigos.L.values()) { if (!this.vivo(q) || !this.libre(q.pie.x, q.pie.z)) continue; const dx = q.pie.x - Pie.x, dz = q.pie.z - Pie.z, d = Math.hypot(dx, dz); if (d - .3 > o.alcance + .45 || Math.abs(q.pie.y - Pie.y) > 1.7 || d > .5 && Math.abs(envolver(Math.atan2(dx, dz) - a)) > ar) continue; n++; this.manda('jp', q.id, o.dano * (.92 + Math.random() * .16), Pie.x, Pie.z, 0, o.fz || 0); Pel.hs = .05; }
    if (n) { Gruta.son('corte', Pie.x, Pie.z); sacude = Math.max(sacude, .7); cartelito(); } else Pel.golpeAuto(o, a);
  },
  recibo(id, d, x, z, flecha, fz) {
    if (!this.libre(quien().x, quien().z) || estado !== 'carrera' || AV.act) return; d = clamp(d, 0, 120); this.ult = { id, t: performance.now() };
    if (Pie.on) { if (Vida.v <= 0) return; fz = clamp(NUM(fz, .5), 0, 2); Pel.res = 0; Vida.recibir(d, { x, z }); const r = Pel.res; if (r === 1 && fz > 1) { const a = Math.atan2(Pie.x - x, Pie.z - z); Pie.vx += Math.sin(a) * 2.6 * fz; Pie.vz += Math.cos(a) * 2.6 * fz; if (Pie.act && Pie.act.g !== 'esquiva') Pie.cortar(); if (fz >= 2) Pel.tor = .3; } if (r) this.manda('jg', id, r, Vida.v, fz); return; } if (!flecha) return; if (autoSel().anti?.vi) { Sonido.golpe(2, true); return cartel('El vidrio blindado frenó una flecha', 1.8, 'bien'); } if (Crea.on && hist.inmortal) return; Vida.v = Math.max(5, Vida.v - d * .5); Vida.t = 0; sacude = Math.max(sacude, 1.5); cartel('¡Te dio una flecha!', 1.6, 'aviso');
  },
  flechas(dt) {
    for (const f of Armas.F) { // las mías contra los amigos
      if (f.cl && f.ju) continue; if (f.cl && (f.cl.b || f.x0 === undefined)) { f.ju = 1; continue; } if (f.cl) f.ju = 1; if (f.x0 === undefined) { f.x0 = f.x - f.vx * f.t; f.y0 = f.y - f.vy * f.t; f.z0 = f.z - f.vz * f.t; } for (const q of Amigos.L.values()) { let to = 0, hx = f.x, hy = f.y, hz = f.z; const pa = Math.max(4, Math.ceil(Math.hypot(f.x - f.x0, f.z - f.z0) / .2)); for (let i = 0; i <= pa && !to; i++) { const x = hx = lerp(f.x0, f.x, i / pa), y = hy = lerp(f.y0, f.y, i / pa), z = hz = lerp(f.z0, f.z, i / pa); if (this.vivo(q)) { if (Math.hypot(x - q.pie.x, z - q.pie.z) < .48 && y > q.pie.y - .1 && y < q.pie.y + 1.95) to = 1; } if (!to && q.a?.modelo.grupo.visible) { const m = Golpe.medidas(q.a), s = Math.sin(q.a.ang), c = Math.cos(q.a.ang), dx = x - q.a.x, dz = z - q.a.z; if (Math.abs(dx * c - dz * s) < m.hw && Math.abs(dx * s + dz * c) < m.hl && y > q.a.y && y < q.a.y + (q.a.clase.techo || 1.4) + .5) to = q.pie ? 2 : 3; } }
        if (!to) continue; f.cl = {}; f.ju = 1; f.x = hx; f.y = hy; f.z = hz; Gruta.son(to === 1 ? 'corte' : 'golpe', f.x, f.z); const ru = to > 1 && Pel.autoDe(q) ? Pel.rueda(q.a, f.x, f.y, f.z) : -1; if (ru >= 0) { this.manda('jd', q.id, 'f', 0, f.x, f.z, ru); cartel('¡Le pinchaste la rueda!', 1.4, 'bien'); cartelito(); } else if (to !== 2 && this.libre(f.x, f.z)) { this.manda('jp', q.id, f.o.dano * f.k, f.x - f.vx * .1, f.z - f.vz * .1, 1); cartelito(); } break; } f.x0 = f.x; f.y0 = f.y; f.z0 = f.z;
    }
    for (const f of this.F) { f.t += dt; if (f.cl) continue; for (let k = 0; k < 3; k++) { const h = dt / 3; f.vy -= 9 * h; f.x += f.vx * h; f.y += f.vy * h; f.z += f.vz * h; const q = quien(); if (f.y < pista.altura(f.x, f.z) || Math.hypot(f.x - q.x, f.z - q.z) < .4 && Math.abs(f.y - q.y - 1) < 1) { f.cl = {}; break; } } } this.F = this.F.filter(f => f.t < 12).slice(-20);
  },
  // el que gana se lleva la mochila
  caigo() {
    const u = this.ult, o = u && performance.now() - u.t < 12000 && Amigos.L.get(u.id); this.ult = null; if (!o || enCiudad(Pie.x, Pie.z, 0)) return; const L = Moch.L.filter(Boolean); if (!Crea.on && this.mismo(o) && L.length) { for (let i = 0; i < Moch.L.length; i++) Moch.L[i] = null; this.manda('jb', o.id, Pie.x, Pie.z, L); setTimeout(() => cartel(`${o.nom} se quedó con tu mochila`, 3, 'aviso'), 2600); guardarHist(); } else this.manda('jb', o.id, Pie.x, Pie.z, []); Amigos.escribe(null, `${o.nom} te volteó`);
  },
  saco(b) { const g = new THREE.Group(); for (const { geo, m } of R.mod.pj_mochila) { const q = new THREE.Mesh(Pie.pj.mo.children[g.children.length]?.geometry || geo, material(CLASE_PJ(m))); q.castShadow = true; g.add(q); } g.position.y = -.88; const w = new THREE.Group(); w.add(g); w.position.set(b.x, pista.altura(b.x, b.z), b.z); mundo.esc.add(w); return w; },
  junta(b) { for (const q of b.L) { const n = Moch.sumar(Moch.L, q); if (n) Pie.dejar({ ...q, n }); } this.B.splice(this.B.indexOf(b), 1); cartel('Te llevaste su mochila', 2, 'bien'); Pie.mano(); guardarHist(); },

  // ---------- policía: en la ciudad no se pelea
  arma() {
    if (!Pie.on || !enCiudad(Pie.x, Pie.z, 0) || this.pol) return; let c = gente?.L.some(q => Math.hypot(q.X - Pie.x, q.Z - Pie.z) < 6); for (const o of Amigos.L.values()) if (this.vivo(o) && Math.hypot(o.pie.x - Pie.x, o.pie.z - Pie.z) < 8) c = true; if (!c) return;
    const now = performance.now(); if (now - this.tF > 45000) { this.falt = 1; this.tF = now; this.silbato(); cartel('La policía te está mirando: en la ciudad no se pelea', 3, 'aviso'); return; } if (now - this.tF < 900) return; this.llama();
  },
  silbato() { for (const t of [0, 260, 420]) setTimeout(() => Sonido.tocar?.('verde', .28, 2.1), t); },
  llama() {
    let m = null; for (let i = 0; i < 16; i++) { const a = Pie.yaw + Math.PI + i * .39 * (i % 2 ? 1 : -1); let d = 2; for (; d < 20; d += 1) { const x = Pie.x + Math.sin(a) * d, z = Pie.z + Math.cos(a) * d; if (Pie.fijos(x, z).some(f => !f.roto && Math.hypot(f.x - x, f.z - z) < f.r + .5) || this.pared(x, z)) break; } if (!m || d > m.d + 2) m = { d, a }; }
    const d = Math.max(4, m.d - 1.5), x = Pie.x + Math.sin(m.a) * d, z = Pie.z + Math.cos(m.a) * d; this.pj ||= new Personaje({ pjRopa: '#1c2f55', pjManga: '#1c2f55', jean: '#1a2236', bota: '#141416', pjRopa2: '#1c2f55', pjCintura: '#101114' }); this.gorra(); mundo.esc.add(this.pj.g); this.pj.g.visible = true; this.pj.mo.visible = false; this.pol = Object.assign(Object.create(Pie), { x, z, y: pista.altura(x, z), vx: 0, vz: 0, ang: m.a + Math.PI, t: 0, fin: 0, cortar() { }, cai: 0 }); this.silbato(); cartel('¡Alto, policía!', 2.4, 'aviso');
  },
  gorra() { // gorra de policía y chaleco claro, para que se lo distinga de lejos
    if (this.gor) return; const g = this.gor = new THREE.Group(), m = (c, r = .8, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: e }), p = (q, c, x, y, z, ...k) => { const o = new THREE.Mesh(q, m(c, ...k)); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    p(new THREE.CylinderGeometry(.112, .108, .05, 28), '#101114', 0, 0, 0, .35); const t = p(new THREE.CylinderGeometry(.150, .114, .062, 28), '#16264a', 0, .052, .006); t.scale.z = 1.08; t.rotation.x = -.10; const v = p(new THREE.CylinderGeometry(.112, .112, .010, 28, 1, false, -1.25, 2.5), '#0c0d10', 0, -.022, .045, .2); v.scale.z = 1.25; v.rotation.x = .26; p(new THREE.CircleGeometry(.020, 6), '#e8c65a', 0, .030, .136, .3, .8).rotation.x = -.35; g.position.set(0, .192, .010); g.rotation.x = -.06; this.pj.h.cab.add(g);
  },
  pared(x, z) { return !!pista.pared?.(x, z); },
  policia(dt) {
    const p = this.pol; if (!p) return; if (!Pie.on && !p.fin) return this.huiste(); p.t += dt; let v = 0;
    if (!p.fin) { const dx = Pie.x - p.x, dz = Pie.z - p.z, d = Math.hypot(dx, dz); if (!enCiudad(Pie.x, Pie.z, 0) || p.t > 30 || d > 45) return this.huiste(); p.ang += envolver(Math.atan2(dx, dz) - p.ang) * Math.min(1, dt * 8); if (d > 1.3) v = Math.min(7.4, 3 + p.t * 2.5); else this.multa(p); }
    else { p.fin += dt; if (p.fin > 3) { p.ang += envolver(p.sale - p.ang) * Math.min(1, dt * 5); v = 1.9; } if (p.fin > 14 || p.fin > 6 && Math.hypot(p.x - quien().x, p.z - quien().z) > 24) return this.seVa(); }
    p.vx = Math.sin(p.ang) * v; p.vz = Math.cos(p.ang) * v; const x = p.x, z = p.z; p.x += p.vx * dt; p.z += p.vz * dt; Pie.chocar.call(p); p.cai = 0; p.y = pista.altura(p.x, p.z); if (v && Math.hypot(p.x - x, p.z - z) < v * dt * .4) { p.x += Math.cos(p.ang) * dt * 2; p.z -= Math.sin(p.ang) * dt * 2; }
    const g = this.pj.g; g.position.set(p.x, p.y, p.z); g.rotation.y = p.ang; this.pj.pose(dt, { ang: p.ang, vy: 0, dir: v ? [0, 1] : null, suelo: (a, b) => pista.altura(p.x + a, p.z + b) - p.y, v, aire: false, nada: false, trepa: 0, gesto: '', u: 0, lado: .25, pit: 0, cubre: 0, id: '', empuja: false, quieto: v ? 0 : 1, caido: 0 });
  },
  monto() { const n = hist.reinc = (hist.reinc || 0) + 1; return Math.min(hist.plata, 100 + 75 * Math.min(5, n)); },
  multa(p) {
    p.fin = .01; p.sale = p.ang + Math.PI; Pie.cortar(); const q = Pie.enMano(), a = q && OBJ[q.i].cat === 'arma', $ = Crea.on ? 0 : this.monto(); if (!Crea.on) hist.plata -= $; if (a) { Moch.L[Moch.L.indexOf(q)] = null; (hist.guarda ||= []).push({ it: q, t: (RECETAS.reglas?.policia?.guardaArmaMin || 5) * 60 }); Pie.mano(); } this.tF = 0; AV.decir('Policía', `En Villa Barro no se pelea.${$ ? ` Son ${pesos($)} de multa.` : ''}${a ? ` ${OBJ[q.i].nombre} queda guardada cinco minutos: después pasala a buscar por tu garage.` : ''}`); guardarHist();
  },
  huiste() { const $ = Crea.on ? 0 : this.monto(); if ($) { hist.plata -= $; cartel(`Te escapaste, pero te llegó la multa: ${pesos($)}`, 3, 'aviso'); guardarHist(); } this.tF = 0; this.seVa(); },
  seVa() { this.pol = null; if (this.pj) this.pj.g.visible = false; },

  // ---------- cosas que cambian de manos: { k: 'o', it } de la mochila, { k: 'p', s, n } pieza, { k: 'g', t, d } juego de cubiertas
  sanoC(c) {
    if (!c || typeof c !== 'object') return null; if (c.k === 'o') { const o = OBJ[c.it?.i]; if (!o || !Moch.sirve(o)) return null; const it = { i: c.it.i, n: clamp(Math.round(NUM(c.it.n, 1)), 1, pilaDe(o)) }; if (o.dura || c.it.d != null) it.d = clamp(NUM(c.it.d, o.dura || 40), 1, o.dura || 40); if (Array.isArray(c.it.g)) { const g = c.it.g.filter(x => OBJ[x]?.cat === 'gema').slice(0, o.gemas || 0); if (g.length) it.g = g; } return { k: 'o', it }; }
    if (c.k === 'p') return RANURAS.some(r => r.id === c.s) && Number.isInteger(c.n) && c.n >= 0 && c.n <= 4 ? { k: 'p', s: c.s, n: c.n } : null; if (c.k === 'g') return Object.hasOwn(CUBIERTAS, c.t) && Array.isArray(c.d) && c.d.length === 4 ? { k: 'g', t: c.t, d: c.d.map(v => clamp(NUM(v), 0, 1)) } : null; return null;
  },
  mias() { return [...Moch.L.map(it => it && { k: 'o', it }).filter(Boolean), ...hist.inv.map(q => ({ k: 'p', s: q.s, n: q.n })), ...hist.gom.map(q => ({ k: 'g', t: q.t, d: q.d.map(v => +v.toFixed(3)) }))]; },
  saca1(c) { const j = JSON.stringify(c), L = this.mias().findIndex(q => JSON.stringify(q) === j); if (L < 0) return false; const q = this.mias()[L]; if (q.k === 'o') Moch.L[Moch.L.indexOf(q.it)] = null; else if (q.k === 'p') hist.inv.splice(hist.inv.findIndex(i => i.s === q.s && i.n === q.n), 1); else hist.gom.splice(hist.gom.findIndex(g => JSON.stringify({ k: 'g', t: g.t, d: g.d.map(v => +v.toFixed(3)) }) === j), 1); return true; },
  pone1(c, dep) { if (c.k === 'o') { let n = dep ? c.it.n : Moch.sumar(Moch.L, c.it); if (n) n = Moch.sumar(Moch.dep, { ...c.it, n }); if (n) Moch.dep.push({ ...c.it, n }); } else if (c.k === 'p') hist.inv.push({ s: c.s, n: c.n }); else hist.gom.push({ t: c.t, d: c.d }); },
  nomC(c) { return c.k === 'o' ? OBJ[c.it.i].nombre + (c.it.n > 1 ? ` x${c.it.n}` : '') : c.k === 'p' ? `${RANURAS.find(r => r.id === c.s).nombre} ${nomCal(c.s, c.n)}` : `Cubiertas ${CUBIERTAS[c.t].n.toLowerCase()}`; },
  icC(c) { const i = c.k === 'o' ? c.it.i : c.k === 'p' ? `${c.s}_${Math.max(1, c.n)}` : Object.keys(NOMC).find(k => NOMC[k] === c.t); return `<img src="iconos/${i}.webp" alt="">${c.k === 'o' && c.it.n > 1 ? `<b>${c.it.n}</b>` : ''}`; },
  valC(c) { return Math.max(5, Math.round((c.k === 'o' ? (OBJ[c.it.i].valor || 5) * c.it.n * (c.it.d != null && OBJ[c.it.i].dura ? .4 + .6 * c.it.d / OBJ[c.it.i].dura : 1) + (c.it.g || []).reduce((s, g) => s + OBJ[g].valor, 0) : c.k === 'p' ? precioUsada(c) : Gomas.precioU(c)) / 5) * 5); },

  // ---------- cambio cara a cara. Cada modificación invalida el "listo" de los dos
  pide(o) { if (this.T) return; this.T = { id: o.id, espera: 1, t: 20 }; this.manda('jt', o.id, 'pide'); cartel(`Le pediste un cambio a ${o.nom}`, 2); },
  empieza(id) { this.T = { id, mias: [], plata: 0, suyas: [], suPl: 0, v: 1, sv: 0, ok: false, suOk: false }; this.abre('trato'); this.oferta(); },
  oferta() { const T = this.T; this.manda('jt', T.id, 'of', T.mias, T.plata, T.v, T.ok ? T.sv : -1); this.pinta(); if (T.ok && T.suOk) this.cierraTrato(); },
  toca() { const T = this.T; T.v++; T.ok = T.suOk = false; this.oferta(); },
  cierraTrato() { const T = this.T; if (T.fijo || Amigos.id > T.id) return; T.fijo = 1; T.t = 8; this.manda('jt', T.id, 'hace', T.v, T.sv); this.pinta(); },
  aplica() { const T = this.T, M = this.mias().map(c => JSON.stringify(c)); for (const c of T.mias) { const i = M.indexOf(JSON.stringify(c)); if (i < 0) return false; M.splice(i, 1); } if (T.plata > hist.plata) return false; for (const c of T.mias) this.saca1(c); for (const c of T.suyas) this.pone1(c); if (!Crea.on) hist.plata += T.suPl - T.plata; guardarHist(); Pie.mano(); Sonido.luz(true); return true; },
  corta(t) { const T = this.T; this.T = null; if (this.pan === 'trato') this.cierra(true); if (t) cartel(t, 2.4, t[0] === '¡' ? 'bien' : 'aviso'); return T; },
  trato(id, m) {
    const q = m[2], T = this.T, o = Amigos.L.get(id); if (q === 'pide') { if (T?.espera && T.id === id) { this.manda('jt', id, 'si'); return this.empieza(id); } if (T || !Pie.on || Moch.abierta || AV.quieto || estado !== 'carrera' || !this.mismo(o)) return this.manda('jt', id, 'no'); this.ped = { id, t: 20 }; Sonido.luz(true); return Amigos.cartelInv(`<b>${o.nom}</b> quiere cambiar cosas con vos`, true); }
    if (!T || T.id !== id) { if (q !== 'fin' && q !== 'no') this.manda('jt', id, 'fin'); return; } if (q === 'si' && T.espera) return this.empieza(id); if (q === 'no') return this.corta(`${o.nom} no puede ahora`); if (q === 'fin') return this.corta('Se cortó el cambio'); if (T.espera) return;
    if (q === 'of') { if (T.fijo) return; const L = (Array.isArray(m[3]) ? m[3] : []).slice(0, 24).map(c => this.sanoC(c)).filter(Boolean), v = NUM(m[5]); if (v !== T.sv) T.ok = false; T.suyas = L; T.suPl = clamp(Math.round(NUM(m[4])), 0, 1e7); T.sv = v; T.suOk = m[6] === T.v; this.pinta(); if (T.ok && T.suOk) this.cierraTrato(); return; }
    if (q === 'hace') { if (!T.ok || m[3] !== T.sv || m[4] !== T.v || !this.aplica()) return this.manda('jt', id, 'mal'); this.manda('jt', id, 'hecho'); return this.corta('¡Cambio hecho!'); } if (q === 'hecho' && T.fijo) { this.aplica(); return this.corta('¡Cambio hecho!'); } if (q === 'mal') { T.fijo = 0; this.toca(); }
  },

  // ---------- mesa de venta. Lo puesto se guarda en hist.ven['terreno:x:z']
  clave: (l, m) => `${l.id}:${m.x}:${m.z}`,
  mesas() { const R = []; for (const l of LOTES) { const D = hist.casas?.[l.id]; if (D) for (const m of D.m) if (m.i === 'cartel') R.push([this.clave(l, m), l, m]); } return R; },
  compra(id, k, i) { const o = Amigos.L.get(id), v = o?.ven?.[k]?.[i]; if (!v) return; if (!this.mismo(o)) return cartel('Uno juega en Creativo y el otro en la Historia: no se puede comprar', 2.6, 'aviso'); if (!Crea.on && hist.plata < v[1]) return cartel('No te alcanza la plata', 1.8, 'aviso'); if (this.pend.length) return; if (!Crea.on) hist.plata -= v[1]; this.pend.push({ id, $: v[1], c: v[0] }); this.manda('jc', id, k, v[0], v[1]); guardarHist(); this.pinta(); },
  vecino() { // de vez en cuando alguien del pueblo compra algo a buen precio
    if (Crea.on) return; for (const [k] of this.mesas()) { const L = hist.ven?.[k] || [], i = L.findIndex(([c, $]) => $ <= this.valC(c) * 1.15); if (i < 0) continue; const [c, $] = L.splice(i, 1)[0]; cobrarH($); cartel(`Un vecino compró en tu mesa: ${this.nomC(c)}, ${pesos($)}`, 3, 'bien'); guardarHist(); if (this.pan === 'mesa') this.pinta(); return; }
  },

  // ---------- robo
  tiene(...L) { return Crea.on || L.every(i => Moch.cuenta(i, [Moch.L]) > 0); },
  puntoR(a, i) { const r = a.clase.ruedas[i], s = Math.sin(a.ang), c = Math.cos(a.ang); return [a.x + c * r[0] + s * r[2], a.z - s * r[0] + c * r[2]]; },
  enCasa(a, casas) { return LOTES.some(l => casas?.[l.id] && Math.abs(a.x - l.x) < l.a + 1 && Math.abs(a.z - l.z) < l.a + 1); },
  cerca(a) { const m = Golpe.medidas(a), s = Math.sin(a.ang), c = Math.cos(a.ang), dx = Pie.x - a.x, dz = Pie.z - a.z, l = dx * c - dz * s, f = dx * s + dz * c; return { m, l, f, d: Math.hypot(Math.max(0, Math.abs(l) - m.hw), Math.max(0, Math.abs(f) - m.hl)) }; },
  rueda(a, falta, con) { let b = -1, m = 1.35; for (let i = 0; i < 4; i++) { if (!!falta?.[i] !== con) continue; const [x, z] = this.puntoR(a, i), d = Math.hypot(x - Pie.x, z - Pie.z); if (d < m) { m = d; b = i; } } return b; },
  buscar() {
    if (Pie.empuja || Cable.f === 'mano') return null; const s = Math.sin(Pie.ang), c = Math.cos(Pie.ang); for (const b of this.B) if (Math.hypot(b.x - Pie.x - s * .4, b.z - Pie.z - c * .4) < 1.5) return { t: `Juntar la mochila de ${b.de}`, x: b.x, z: b.z, g: 'agachar', dur: .8, fin: () => this.junta(b) };
    // mi auto sin una rueda
    const h = autoSel(); if (h.sinR?.some(Boolean) && Math.abs(Pie.y - yo.y) < 1.5 && Math.abs(yo.vel) < .5) { const i = this.rueda(yo, h.sinR, true); if (i >= 0) { const [x, z] = this.puntoR(yo, i); if (!Crea.on && !this.rue.length) return { t: 'Falta la rueda. Te la ponen en el taller, o con el auxilio', no: 1 }; if (!this.tiene('criquet', 'llave_cruz')) return { t: 'Para poner la rueda necesitás críquet y llave cruz', no: 1 }; return { t: 'Poner una rueda', x, z, g: 'agachar', id: '', dur: 8, robo: 1, espera: 1, txt: 'Poniendo la rueda', fin: () => { const r = this.rue.pop() || { d: 1 }; h.sinR[i] = 0; h.rot[i] = 0; if (h.rev) h.rev[i] = 0; conGomas(h).cub.d[i] = r.d; Gomas.vestir(yo, h); Sonido.martillo?.(); guardarHist(); cartel('Rueda puesta', 1.6, 'bien'); } }; } }
    if (!Amigos.on) return null;
    for (const o of Amigos.L.values()) if (this.vivo(o)) { const dx = o.pie.x - Pie.x, dz = o.pie.z - Pie.z, d = Math.hypot(dx, dz); if (!Armas.q() && d < 2.2 && (d < .6 || (dx * s + dz * c) / d > .5) && !AV.act) return this.mismo(o) ? { t: `Cambiar cosas con ${o.nom}`, f: () => this.pide(o) } : null; }
    for (const o of Amigos.L.values()) { for (const k in o.ven || {}) { const [l, x, z] = k.split(':'), L = LOTES.find(q => q.id === l); if (L && o.ven[k].length && Math.hypot(L.x + +x - Pie.x, L.z + +z - Pie.z) < 2) return { t: `Ver la mesa de venta de ${o.nom}`, f: () => { this.mes = { id: o.id, k }; this.abre('puesto'); } }; } }
    for (const o of Amigos.L.values()) {
      const a = o.a; if (!a || !o.pie || !a.modelo.grupo.visible || Math.abs(a.vel) > .5 || Math.abs(Pie.y - a.y) > 1.5) continue; const q = this.cerca(a); if (q.d > 1.1 || Pie.lejosAuto() < q.d) continue; if (!this.libre(a.x, a.z) || !this.mismo(o) || this.enCasa(a, o.casas)) return null; const A = o.d.an || {}, ve = Crea.on ? '' : 'Necesitás ';
      if (o.sabe && A.el) return this.tiene('pinza') ? { t: 'Desarmar la trampa eléctrica', x: a.x, z: a.z, g: 'agachar', id: '', dur: 12, robo: 1, espera: 1, txt: 'Desarmando la trampa', fin: () => { o.sabe = 0; this.manda('jr', o.id, 'desarma'); } } : { t: 'Tiene una trampa eléctrica: se desarma con una pinza aislada', no: 1 };
      if (q.f > q.m.hl * .8 && Math.abs(q.l) < q.m.hw) { if (!(o.d.tb > 0)) return { t: `El auto de ${o.nom} no tiene turbo`, no: 1 }; if (!this.tiene('barreta')) return { t: `${ve}una barreta para abrir el capot`, no: 1 }; return this.accion(o, 'capot', 0, a.x + Math.sin(a.ang) * q.m.hl, a.z + Math.cos(a.ang) * q.m.hl, A.tr ? 35 : 15, 'Sacarle el turbo', 'Forzando el capot'); }
      const i = this.rueda(a, a.falta, false); if (i < 0) continue; if (!this.tiene('criquet', 'llave_cruz')) return { t: `${ve}críquet y llave cruz para sacar la rueda`, no: 1 }; if (A.tu && !this.tiene('extractor')) return { t: 'Tiene tuercas antirrobo: hace falta un extractor', no: 1 }; return this.accion(o, 'rueda', i, ...this.puntoR(a, i), A.tu ? 40 : 8, 'Sacarle una rueda', 'Sacando la rueda');
    } return null;
  },
  accion(o, que, i, x, z, dur, t, txt) {
    return { t: `${t} a ${o.nom}`, f: () => {
      if (o.d.an?.el) { o.sabe = 1; this.manda('jr', o.id, 'chispa'); this.chispa(x, z); Vida.recibir(25, null); Pie.cortar(); Pie.cai = 3; return cartel('¡Trampa eléctrica!', 2.2, 'aviso'); }
      this.manda('jr', o.id, 'ini'); Pie.act = null; const b = { x, z, g: 'agachar', id: '', dur, robo: 1, espera: 1, txt, fin: () => this.manda('jr', o.id, que, i) }; Pie.hacer(b);
    } };
  },
  chispa(x, z) { const y = pista.altura(x, z) + .7; for (let i = 0; i < 4; i++) setTimeout(() => mundo.part.chispas(x, y, z, 14, 0, 0), i * 120); Gruta.son('escudo', x, z); },
  alarma(a, id) { this.AL.set(id, { t: 20, a, n: 0 }); },
  meRoban(id, m) { // en la PC del dueño del auto
    const h = autoSel(), o = Amigos.L.get(id), p = o?.pie, q = m[2]; if (!p || !Pie.on || Math.abs(yo.vel) > 1 || !this.mismo(o) || !this.libre(yo.x, yo.z) || this.enCasa(yo, hist.casas) || Math.hypot(p.x - yo.x, p.z - yo.z) > 9) return; const an = h.anti || {}, hay = an.el && (Crea.on || h.e > .05);
    if (q === 'chispa') { if (hay) { h.e = Math.max(0, h.e - .05); this.chispa(yo.x, yo.z); } } else if (q === 'desarma') { delete an.el; this.tD = 0; } if (an.al && /ini|chispa|desarma/.test(q) && !this.AL.has(-1)) { this.alarma(yo, -1); this.manda('jx'); cartel('¡Suena la alarma de tu auto!', 3, 'aviso'); hist.alarmaT = 1; }
    if (hay && /rueda|capot|poder/.test(q)) return; if (!(this.tRo === undefined) && /rueda|capot|poder/.test(q) && performance.now() - this.tRo < 1000) return;
    if (q === 'rueda') { const i = m[3]; if (!Number.isInteger(i) || i < 0 || i > 3 || h.sinR?.[i]) return; const C = conGomas(h).cub; (h.sinR ||= [0, 0, 0, 0])[i] = 1; h.rot[i] = 1; this.tRo = performance.now(); this.manda('js', id, { k: 'r', d: clamp(C.d[i], 0, 1), t: C.t }); this.avR = 0; guardarHist(); }
    if (q === 'poder') { const k = h.pod?.pop(); if (!k) return; if (!h.pod.length) delete h.pod; this.tRo = performance.now(); this.manda('js', id, { k: 'o', it: { i: k, n: 1 } }); cartel(`${o.nom} te robó: ${Pod.QUE[k][0]}`, 3.4, 'aviso'); guardarHist(); AV.cambiarYo?.(); }
    if (q === 'capot') { const n = h.p.turbo; if (!(n > 0)) return; this.tRo = performance.now(); Gemas.suelta(h, 'turbo'); h.p.turbo = 0; this.manda('js', id, { k: 'p', s: 'turbo', n }); this.avT = 1; guardarHist(); AV.cambiarYo?.(); }
  },
  robe(c) { if (c?.k === 'r' && Object.hasOwn(CUBIERTAS, c.t)) { const R = this.rue; R.push({ t: c.t, d: clamp(NUM(c.d, .5), 0, 1) }); for (const t in CUBIERTAS) { const L = R.filter(r => r.t === t); if (L.length >= 4) { const q = L.slice(0, 4); hist.gom.push({ t, d: q.map(r => r.d) }); hist.rue = R.filter(r => !q.includes(r)); cartel('Juntaste cuatro ruedas: el juego está en la gomería', 2.8, 'bien'); guardarHist(); return; } } cartel(`Sacaste la rueda. Tenés ${this.rue.length}`, 2, 'bien'); } else { const q = this.sanoC(c); if (!q) return; this.pone1(q); cartel(`Te llevaste: ${this.nomC(q)}. Está en tu garage`, 2.6, 'bien'); } Sonido.martillo?.(); guardarHist(); },

  // ---------- trampas de los amigos
  trampas(dt) {
    const q = quien(), now = performance.now(); if (this.pego > 0) { this.pego -= dt; if (Pie.on) { Pie.x = this.px; Pie.z = this.pz; Pie.vx = Pie.vz = 0; } }
    for (const o of Amigos.L.values()) {
      if (!o.tr) continue; if (o.trS || o.trE !== mundo.esc) { o.trS = 0; for (const m of o.trM || []) m.removeFromParent(); o.trE = mundo.esc; o.trM = o.tr.map(t => { if (/^soga/.test(t.i)) return Trampas.mallaSoga(t); const m = Trampas.malla(t.i); m.position.set(t.x, pista.altura(t.x, t.z) - (t.i === 'bomba_tierra' ? .42 : 0), t.z); m.rotation.y = t.a; return m; }); } if (!this.libre(q.x, q.z) || AV.act || estado !== 'carrera') continue;
      for (const t of o.tr) { const dx = q.x - t.x, dz = q.z - t.z; if (Math.abs(dx) + Math.abs(dz) > 12) { t.v = undefined; continue; } if (/^soga/.test(t.i)) { const c = Math.cos(t.a), s = Math.sin(t.a), u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < t.w / 2 + .3) { if ((t.v ?? v) * v < 0 && !(t.son > now)) { t.son = now + 6000; Gruta.son('campana', t.x, t.z, 1); this.manda('jq', o.id, t.i, t.x, t.z); } t.v = v; } else t.v = undefined; continue; }
        if (t.ya > now || Math.hypot(dx, dz) > (Pie.on ? .7 : 1.25)) continue; t.ya = now + 2500; const O = OBJ[t.i], h = autoSel(); this.ult = { id: o.id, t: now }; this.manda('jq', o.id, t.i, t.x, t.z); if (t.i !== 'pinchos') t.ya = 1e15;
        if (t.i === 'bomba_tierra') { Trampas.explota(t.x, pista.altura(t.x, t.z), t.z, O); if (!Pie.on && !Crea.on) { const i = Math.random() * 2 | 0; h.rot[i] = 1; } } else if (Pie.on) { Gruta.son(t.i === 'cepo' ? 'trampa' : 'corte', t.x, t.z); Vida.recibir(O.dano, null); if (t.i === 'cepo') { this.pego = O.frenaSeg; this.px = t.x; this.pz = t.z; cartel('¡Un cepo!', 2, 'aviso'); } } else if (t.i === 'pinchos') { const i = Math.random() * 2 | 0; if (h.rot[i] < .7 && Math.abs(yo.vel) > 1.5) { Gomas.reventar(yo, h, i); cartel('¡Pinchaste con los clavos de un amigo!', 2.4, 'aviso'); } } }
    }
  },

  // ---------- lo que llega
  recibe(id, m) {
    const t = m[0], o = Amigos.L.get(id), n = (...i) => i.every(k => Number.isFinite(m[k])); if (!o) return;
    if (t === 'jT') { o.tr = (Array.isArray(m[1]) ? m[1] : []).slice(0, 8).filter(q => Array.isArray(q) && /^(cepo|pinchos|bomba_tierra|soga_campana|soga_aviso)$/.test(q[0]) && q.slice(1, 5).every(Number.isFinite)).map(q => ({ i: q[0], x: q[1], z: q[2], a: q[3], w: clamp(q[4], 1, 9) })); o.trS = 1; return; }
    if (t === 'jv') { o.ven = {}; for (const k in m[1] || {}) if (/^[\w]+:-?[\d.]+:-?[\d.]+$/.test(k) && Array.isArray(m[1][k])) o.ven[k] = m[1][k].slice(0, 8).map(q => [this.sanoC(q?.[0]), clamp(Math.round(NUM(q?.[1], 5)), 5, 1e6)]).filter(q => q[0]); if (this.pan === 'puesto') this.pinta(); return; }
    if (t === 'jx') { if (o.a) this.alarma(o.a, id); return; } if (!AV.on || !mundo) return; if (t === 'jf') { if (n(1, 2, 3, 4, 5, 6)) this.F.push({ x: m[1], y: m[2], z: m[3], vx: m[4], vy: m[5], vz: m[6], t: 0 }); return; }
    if (m[1] !== Amigos.id) { if (t === 'jb') Amigos.escribe(null, `${this.nom(m[1])} volteó a ${o.nom}`); return; }
    if (t === 'jp') { if (n(2, 3, 4)) this.recibo(id, m[2], m[3], m[4], m[5], m[6]); } else if (t === 'jb') { Amigos.escribe(null, `Volteaste a ${o.nom}`); const L = (Array.isArray(m[4]) ? m[4] : []).slice(0, 60).map(it => this.sanoC({ k: 'o', it })?.it).filter(Boolean); if (L.length && n(2, 3) && !Crea.on) { this.B.push({ x: m[2], z: m[3], L, de: o.nom }); if (this.B.length > 6) this.B.shift(); guardarHist(); } }
    else if (t === 'jt') this.trato(id, m); else if (t === 'jr') this.meRoban(id, m); else if (t === 'js') this.robe(m[2]);
    else if (t === 'jq') { const q = Trampas.L.find(q => q.i === m[2] && Math.hypot(q.x - m[3], q.z - m[4]) < .1); if (!q) return; if (/^soga/.test(q.i)) { Gruta.son('campana', q.x, q.z, 1); if (q.i === 'soga_aviso') { Sonido.luz(true); cartel(`Tu alarma: se acerca ${o.nom}`, 2.8, 'aviso'); q.av = performance.now() + 15000; } } else if (q.i !== 'pinchos' || --q.n <= 0) Trampas.quitar(q); }
    else if (t === 'jc') { const k = m[2], L = typeof k === 'string' && hist.ven?.[k], j = JSON.stringify(this.sanoC(m[3])), i = L ? L.findIndex(([c, $]) => JSON.stringify(this.sanoC(c)) === j && $ === m[4]) : -1; if (i < 0 || !this.mismo(o)) return this.manda('jd', id, 0); const [c, $] = L.splice(i, 1)[0]; cobrarH($); this.manda('jd', id, 1); cartel(`${o.nom} te compró: ${this.nomC(c)}, ${pesos($)}`, 3, 'bien'); guardarHist(); this.t1 = 0; if (this.pan === 'mesa') this.pinta(); }
    else if (t === 'jd') { const p = this.pend.find(p => p.id === id); if (!p) return; this.pend.splice(this.pend.indexOf(p), 1); if (m[2]) { this.pone1(p.c); Sonido.luz(true); cartel(`Compraste: ${this.nomC(p.c)}`, 2.2, 'bien'); Pie.mano(); } else { if (!Crea.on) hist.plata += p.$; cartel('Ya no está a la venta', 2, 'aviso'); } guardarHist(); this.pinta(); }
  },

  // ---------- pantalla
  abre(p) { this.pan = p; AV.quieto = true; document.exitPointerLock?.(); document.body.classList.remove('corriendo'); this.pinta(); },
  cierra(ya) { if (!this.pan) return; const p = this.pan; this.pan = ''; $('trato').hidden = true; AV.quieto = false; if (estado === 'carrera') document.body.classList.add('corriendo'); document.activeElement?.blur(); if (p === 'trato' && !ya && this.T) { this.manda('jt', this.T.id, 'fin'); this.T = null; } Pie.mano(); },
  pinta() {
    if (!this.pan) return; const e = $('trato'), foco = document.activeElement?.closest?.('#trato') && (document.activeElement.dataset.k || document.activeElement.id), cel = (L, k) => L.map((c, i) => `<button type="button" data-k="${k}:${i}" title="${this.nomC(c)}">${this.icC(c)}</button>`).join(''); let H = ''; const cab = (t, s) => `<header class="fila"><h1>${t}</h1><button type="button" class="suave" data-k="x">Cerrar</button></header><p class="sub">${s}</p>`;
    if (this.pan === 'trato') {
      const T = this.T, o = Amigos.L.get(T?.id); if (!T || !o) return this.corta('Se cortó el cambio'); const M = this.mias(), us = T.mias.map(c => JSON.stringify(c)); const li = M.map((c, i) => [c, i]).filter(([c]) => { const j = us.indexOf(JSON.stringify(c)); if (j < 0) return true; us.splice(j, 1); return false; });
      H = cab(`Cambio con ${o.nom}`, 'Tocá lo tuyo para ofrecerlo. El cambio se hace cuando los dos tocan Acepto.') + `<div class="cuer"><div class="izq"><h2>Lo tuyo</h2><div class="celdas">${li.map(([c, i]) => `<button type="button" data-k="da:${i}" title="${this.nomC(c)}">${this.icC(c)}</button>`).join('') || '<small>No tenés nada encima</small>'}</div></div><div class="der"><h2>Ofrecés</h2><div class="celdas">${cel(T.mias, 'qu') || '<small>Nada todavía</small>'}</div>${Crea.on ? '' : `<label class="pla">Plata <input id="trP" type="number" min="0" max="${hist.plata}" step="10" value="${T.plata}"> <small>Tenés ${pesos(hist.plata)}</small></label>`}<h2>${o.nom} ofrece</h2><div class="celdas">${T.suyas.map(c => `<button type="button" data-k="mira:${T.suyas.indexOf(c)}" title="${this.nomC(c)}">${this.icC(c)}</button>`).join('') || '<small>Nada todavía</small>'}</div>${T.suPl ? `<p><b>${pesos(T.suPl)}</b></p>` : ''}<p class="sub">${T.fijo ? 'Haciendo el cambio…' : T.suOk ? `${o.nom} ya aceptó` : `${o.nom} todavía no aceptó`}</p><button type="button" class="${T.ok ? 'suave' : 'fuerte'}" data-k="ok" ${T.fijo || !T.mias.length && !T.plata && !T.suyas.length && !T.suPl ? 'disabled' : ''}>${T.ok ? 'Esperá, quiero cambiar algo' : 'Acepto'}</button></div></div>`;
    } else if (this.pan === 'mesa') {
      const L = (hist.ven ||= {})[this.mes.k] ||= []; H = cab('Tu mesa de venta', 'Tus amigos compran acá cuando juegan con vos. Si el precio es bueno, cada tanto también compra un vecino.') + `<div class="cuer"><div class="izq"><h2>Lo tuyo</h2><div class="celdas">${cel(this.mias(), 'sel') || '<small>No tenés nada encima</small>'}</div></div><div class="der"><h2>A la venta: ${L.length} de 8</h2>${L.map(([c, $], i) => `<div class="lin"><span>${this.nomC(c)}<small>Vale unos ${pesos(this.valC(c))}</small></span><span class="dosb"><input type="number" min="5" step="5" value="${$}" data-pr="${i}" aria-label="Precio"><button type="button" class="suave" data-k="baja:${i}">Sacar</button></span></div>`).join('') || '<small>Tocá algo tuyo para ponerlo a la venta. Después le cambiás el precio.</small>'}</div></div>`;
    } else { const o = Amigos.L.get(this.mes.id), L = o?.ven?.[this.mes.k] || []; H = cab(`Mesa de ${o?.nom || 'tu amigo'}`, Crea.on ? 'En Creativo es gratis.' : `Tenés ${pesos(hist.plata)}`) + `<div class="der">${L.map(([c, $], i) => `<div class="lin"><span class="ci">${this.icC(c).split('<b>')[0]}</span><span>${this.nomC(c)}</span><button type="button" class="suave" data-k="com:${i}" ${this.pend.length || !Crea.on && hist.plata < $ ? 'disabled' : ''}>${pesos($)}</button></div>`).join('') || '<p>Ya no queda nada.</p>'}</div>`; }
    e.innerHTML = H; e.hidden = false; const f = foco && (e.querySelector(`[data-k="${CSS.escape(foco)}"]`) || $(foco)); (f || e.querySelector('button'))?.focus({ preventScroll: true });
  },
  toque(k) {
    const [q, a] = k.split(':'), T = this.T; if (q === 'x') return this.cierra(); if (this.pan === 'trato') { if (!T || T.fijo) return; if (q === 'da') { const c = this.mias()[+a]; if (c && T.mias.length < 24) { T.mias.push(JSON.parse(JSON.stringify(c))); this.toca(); } } else if (q === 'qu') { T.mias.splice(+a, 1); this.toca(); } else if (q === 'mira') cartel(this.nomC(T.suyas[+a]), 1.6); else if (q === 'ok') { T.ok = !T.ok; this.oferta(); } return; }
    if (this.pan === 'mesa') { const L = hist.ven[this.mes.k]; if (q === 'sel') { const c = this.mias()[+a]; if (!c || L.length >= 8) return cartel('La mesa está llena', 1.6, 'aviso'); const j = JSON.parse(JSON.stringify(c)); if (this.saca1(c)) L.push([j, this.valC(j)]); } else if (q === 'baja') { const v = L.splice(+a, 1)[0]; if (v) this.pone1(v[0]); } this.t1 = 0; guardarHist(); this.pinta(); } else if (q === 'com') this.compra(this.mes.id, this.mes.k, +a);
  },

  // ---------- cada cuadro
  paso(dt) {
    if (!AV.on || !mundo || !yo || !Pie.pj) return; const now = performance.now(), h = autoSel(); if (this.deB !== mundo.esc || this.nB !== this.B || this.B.length !== this.mB.length) { for (const m of this.mB || []) m.removeFromParent(); this.mB = this.B.map(b => this.saco(b)); this.deB = mundo.esc; this.nB = this.B; if (this.pol) this.seVa(); }
    this.policia(dt); if (h.sinR) { for (let i = 0; i < 4; i++) if (h.rot[i] < .7) h.sinR[i] = 0; } yo.falta = h.sinR; if (!Pie.on && estado === 'carrera') { if (h.sinR?.some(Boolean) && !this.avR) { this.avR = 1; cartel('Te robaron una rueda. Te la ponen en el taller, o con el auxilio', 3.4, 'aviso'); } if (this.avT) { this.avT = 0; cartel('Te robaron el turbo', 3, 'aviso'); } }
    if (hist.guarda?.length) for (const g of [...hist.guarda]) if ((g.t -= dt) <= 0) { hist.guarda.splice(hist.guarda.indexOf(g), 1); this.pone1({ k: 'o', it: g.it }, 1); cartel(`La policía devolvió tu arma: ${OBJ[g.it.i].nombre}. Está en el depósito de tu garage`, 3.4, 'bien'); guardarHist(); }
    if ((this.tVe = (this.tVe ?? 100) - dt) <= 0) { this.tVe = 100 + Math.random() * 80; this.vecino(); }
    for (const [id, q] of this.AL) { q.t -= dt; if ((q.n -= dt) <= 0) { q.n = .42; q.k = !q.k; const d = Math.hypot(q.a.x - quien().x, q.a.z - quien().z); if (d < 130) Sonido.bocina?.(q.k ? 1.5 : 1.15, clamp(1 - d / 130, 0, 1) * .8); } if (q.t <= 0 || id !== -1 && !Amigos.L.has(id)) this.AL.delete(id); }
    if (now - this.t1 > 1000) { this.t1 = now; if (hist.ven) { const V = new Set(this.mesas().map(q => q[0])); for (const k in hist.ven) if (!V.has(k)) { for (const [c] of hist.ven[k]) this.pone1(c, 1); delete hist.ven[k]; } } if (Amigos.on && Amigos.listo) { if (this.nL !== Amigos.L.size) { this.nL = Amigos.L.size; this.kT = this.kV = ''; } const T = Trampas.L.map(t => [t.i, +t.x.toFixed(2), +t.z.toFixed(2), +t.a.toFixed(2), +(t.w || 1).toFixed(1)]), a = JSON.stringify(T), v = JSON.stringify(hist.ven || {}); if (a !== this.kT) { this.kT = a; this.manda('jT', T); } if (v !== this.kV) { this.kV = v; this.manda('jv', hist.ven || {}); } } }
    if (!Amigos.on) { if (this.T) this.corta('Se cortó el cambio'); this.F.length = 0; this.nL = -1; this.devuelve(); return; } this.flechas(dt); this.trampas(dt); this.devuelve();
    const T = this.T; if (T) { const o = Amigos.L.get(T.id); if (!o) this.corta('Se cortó el cambio'); else if ((T.espera || T.fijo) && (T.t -= dt) <= 0) { if (T.espera) this.corta(`${o.nom} no contestó`); else { T.fijo = 0; this.toca(); } } } if (this.ped && ((this.ped.t -= dt) <= 0 || !Amigos.L.has(this.ped.id))) this.contesta(false);
    if (Pie.on && !Junto.aco) for (const o of Amigos.L.values()) { // su auto: no se atraviesa, y si me pasa por encima duele
      const a = o.a; if (!a?.modelo.grupo.visible || Math.abs(Pie.y - a.y) > 1.6 || Math.hypot(a.x - Pie.x, a.z - Pie.z) > 7) continue; const q = this.cerca(a), ex = q.m.hw + .28 - Math.abs(q.l), ez = q.m.hl + .28 - Math.abs(q.f); if (ex <= 0 || ez <= 0) continue; const s = Math.sin(a.ang), c = Math.cos(a.ang), v = Math.hypot(a.vx, a.vz); if (ex < ez) { const k = Math.sign(q.l || 1) * ex; Pie.x += c * k; Pie.z -= s * k; } else { const k = Math.sign(q.f || 1) * ez; Pie.x += s * k; Pie.z += c * k; }
      if (v > 5 && !(Pie.cai > 0) && !(Pie.inv > 0)) { Pie.cortar(); Pie.cai = 1.8; Pie.vx = a.vx * .8; Pie.vz = a.vz * .8; Pie.vy = 3.2; Pie.piso = false; Sonido.golpe(v * .5, true); if (this.libre(Pie.x, Pie.z)) { this.ult = { id: o.id, t: now }; Vida.recibir(Math.min(70, v * 1.5), null); } }
    }
  },
  devuelve() { for (const p of [...this.pend]) if (!Amigos.on || !Amigos.L.has(p.id)) { this.pend.splice(this.pend.indexOf(p), 1); if (!Crea.on) hist.plata += p.$; guardarHist(); } },
  contesta(si) { const p = this.ped; if (!p) return; this.ped = null; Amigos.cartelInv(''); if (si && Pie.on && !Moch.abierta && !AV.quieto && Amigos.L.has(p.id)) { this.manda('jt', p.id, 'si'); this.empieza(p.id); } else this.manda('jt', p.id, 'no'); }
};
{
  // ---------- armas
  const go = Armas.golpe; Armas.golpe = function (o, a) { const r = go.call(this, o, a); Jug.golpe(o, a); Jug.arma(); return r; };
  const bl = Armas.blanco; Armas.blanco = function (al) { const r = bl.call(this, al); let m = r ? Math.hypot(r.x - Pie.x, r.z - Pie.z) : 1e9, s = r; if (Amigos.on) for (const o of Amigos.L.values()) { if (!Jug.vivo(o) || !Jug.libre(o.pie.x, o.pie.z)) continue; const d = Math.hypot(o.pie.x - Pie.x, o.pie.z - Pie.z), g = Math.abs(envolver(Math.atan2(o.pie.x - Pie.x, o.pie.z - Pie.z) - Pie.yaw)); if (d - .3 > al + 1.3 || g > .5 && d > .8 || d > m) continue; m = d; s = { b: {}, x: o.pie.x, z: o.pie.z }; } return s; };
  const so = Armas.soltar; Armas.soltar = function (a) { const n = this.F[this.F.length - 1], r = so.call(this, a), f = this.F[this.F.length - 1]; if (f && f !== n) { if (Amigos.on) Jug.manda('jf', f.x, f.y, f.z, f.vx, f.vy, f.vz); Jug.arma(); } return r; };
  const di = Armas.dibujar; Armas.dibujar = function () { if (!Jug.F.length) return di.call(this); const F = this.F; this.F = F.concat(Jug.F).slice(-39); try { di.call(this); } finally { this.F = F; } };
  const ca = Vida.cae; Vida.cae = function () { Jug.caigo(); return ca.call(this); };
  // ---------- a pie
  const bu = Pie.buscar; Pie.buscar = function () { const r = Jug.buscar(); return r || bu.call(this); };
  const cb = Casa.buscar; Casa.buscar = function (mete, ve) { cb.call(this, mete, ve); if (this.obra || Pie.empuja) return; for (const [k, l, m] of Jug.mesas()) { const d = ve(l.x + m.x, l.z + m.z, .7, 1.5); if (d >= 0 && Math.abs(this.y(l) + (m.n || 0) * CH - Pie.y) < 1.2) mete(d, { t: `Tu mesa de venta (${hist.ven?.[k]?.length || 0} cosas)`, f: () => { Jug.mes = { k }; Jug.abre('mesa'); } }); } };
  // ---------- la rueda que falta no se ve
  const ad = Auto.prototype.dibujar; Auto.prototype.dibujar = function (...a) { const r = ad.apply(this, a); if (this.falta || this.faltaba) { this.faltaba = this.falta; this.modelo.ruedas.forEach(({ eje }, i) => { if (i < 4) eje.visible = !this.falta?.[i]; }); } return r; };
  // ---------- red
  const de = Amigos.desc; Amigos.desc = function () { const r = de.call(this), h = autoSel(), an = {}; for (const k in ANTI) if (h.anti?.[k] && (k !== 'el' || Crea.on || h.e > .05)) an[k] = 1; r.an = an; r.tb = h.p.turbo || 0; r.sr = (h.sinR || [0, 0, 0, 0]).map(v => v ? 1 : 0); if (Crea.on) r.cr = 1; return r; };
  const sa = Amigos.sano; Amigos.sano = function (d) { const r = sa.call(this, d); r.sr = [0, 1, 2, 3].map(i => d?.sr?.[i] ? 1 : 0); return r; };
  const ar = Amigos.arma; Amigos.arma = function (o) { ar.call(this, o); if (o.a) o.a.falta = this.sano(o.d).sr; };
  const re = Amigos.recibe; Amigos.recibe = function (id, m) {
    if (/^j[a-zA-Z]$/.test(m[0])) return Jug.recibe(id, m); if (m[0] === 'd' && (!m[1] || typeof m[1] !== 'object')) return; if (m[0] === 'w' && id === 0 && !this.due) Jug.si = m[4] !== 0; const r = re.call(this, id, m);
    if (m[0] === 'gx' && Number.isFinite(m[4]) && AV.on && mundo && Pie.on && Jug.libre(Pie.x, Pie.z)) { const R = m[4] * 1.15, d = Math.hypot(Pie.x - m[1], Pie.z - m[3]); if (d < R) { Jug.ult = { id, t: performance.now() }; Vida.recibir((m[4] > 4 ? 72 : 30) * (1 - d / R), { x: m[1], z: m[3] }); } } return r;
  };
  const sc = Amigos.saca; Amigos.saca = function (id) { const o = this.L.get(id); for (const m of o?.trM || []) m.removeFromParent(); return sc.call(this, id); };
  const ap = Amigos.paso; Amigos.paso = function (dt) { ap.call(this, dt); Jug.paso(dt); Pel.paso(dt); };
  const ab = Amigos.abrir; Amigos.abrir = function (n) { Jug.si = Guardado.leer('amigos', {}).pelea !== 0; return ab.call(this, n); };
  const rs = Amigos.responde; Amigos.responde = function (si) { if (Jug.ped) return Jug.contesta(si); return rs.call(this, si); };
  const pi = Amigos.pintar; Amigos.pintar = function () { pi.call(this); let b = $('amiPe'); if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'amiPe'; b.className = 'suave'; $('amiL')?.after(b); b.onclick = () => { if (!Amigos.due) return; Jug.si = !Jug.si; Guardado.escribir('amigos', { ...Guardado.leer('amigos', {}), pelea: Jug.si ? 1 : 0 }); Amigos.tW = 0; Amigos.pintar(); }; } b.disabled = !this.due; b.setAttribute('aria-pressed', Jug.si); b.textContent = `Pelea y robo entre amigos, fuera de la ciudad: ${Jug.si ? 'sí' : 'no'}`; };
  const dm = AV.dibMapa; AV.dibMapa = function (g, k) { dm.call(this, g, k); const c = (x, z, col, r) => { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2 * k; g.beginPath(); g.arc(x, z, r * k, 0, 6.3); g.fill(); g.stroke(); }; for (const b of Jug.B) c(b.x, b.z, '#b0702c', 5); const q = Jug.AL.get(-1); if (q) c(yo.x, yo.z, q.k ? '#e01020' : '#ffd23c', 9); };
  // ---------- taller: antirrobo
  const html = h => { const F = Moch.fuentes(); return `<h2>Antirrobo</h2><p class="sub"><b>${CLASES.find(c => c.id === h.c).nombre}</b>. Sirve cuando jugás con amigos y dejás el auto solo fuera de la ciudad. En tu terreno y en la ciudad nadie lo toca.</p>${Object.entries(ANTI).map(([k, id]) => { const o = OBJ[id], si = h.anti?.[k], ok = si || Moch.puede(o.receta, F); return `<div class="lin"><span><img class="icL" src="iconos/${id}.webp" alt=""> ${o.nombre}<small>${ANTI_QUE[k]}</small>${si || Crea.on ? '' : `<small>${Moch.chips(o.receta, F)}</small>`}</span><button type="button" class="suave" data-k="aP:${k}" ${ok ? '' : 'disabled'}>${si ? 'Sacar' : 'Poner'}</button></div>`; }).join('')}`; };
  const pn = AV.pintar; AV.pintar = function () {
    if (!(this.neg === 'taller' || this.neg === 'cochera')) return pn.call(this); const mia = this.tab === 'anti'; if (mia) this.tab = 'gemas'; pn.call(this); const c = $('neg').querySelector('.cuerpo'); if (mia) { this.tab = 'anti'; const h = this.neg === 'cochera' ? hist.autos.find(a => a.id === this.sel) : autoSel(); c.innerHTML = html(h) + '<button type="button" class="suave" data-k="gT:piezas">Volver</button>'; if (this.gF) c.querySelector(`[data-k="${CSS.escape(this.gF)}"]`)?.focus({ preventScroll: true }); return; }
    const b = c.querySelector('[data-k="gT:blin"]'); if (b && !c.querySelector('[data-k="gT:anti"]')) { b.insertAdjacentHTML('afterend', `<button type="button" data-k="gT:anti" class="${b.className}">Antirrobo</button>`); b.parentNode.style.gridTemplateColumns = 'repeat(3,1fr)'; }
  };
  const tc = AV.tocar; AV.tocar = function (k) { const [q, a] = k.split(':'); if (q !== 'aP') return tc.call(this, k); const h = this.neg === 'cochera' ? hist.autos.find(z => z.id === this.sel) : autoSel(), A = h.anti ||= {}, o = OBJ[ANTI[a]], F = Moch.fuentes(); if (!o) return; if (A[a]) { delete A[a]; if (!Crea.on) for (const [i, n] of Object.entries(o.receta)) Jug.pone1({ k: 'o', it: { i, n } }, 1); } else { if (!Moch.puede(o.receta, F)) return; if (!Crea.on) for (const [i, n] of Object.entries(o.receta)) Moch.gastar(i, n, F); A[a] = 1; Sonido.martillo?.(); } this.gF = k; guardarHist(); this.pintar(); };
  // ---------- pantalla
  const e = $('trato'); e.addEventListener('click', v => { const k = v.target.closest('button')?.dataset.k; if (k) Jug.toque(k); });
  e.addEventListener('change', v => { const t = v.target; if (t.id === 'trP' && Jug.T && !Jug.T.fijo) { Jug.T.plata = clamp(Math.round(NUM(+t.value)), 0, hist.plata); Jug.toca(); } else if (t.dataset.pr !== undefined) { const L = hist.ven[Jug.mes.k][+t.dataset.pr]; if (L) { L[1] = clamp(Math.round(NUM(+t.value, 5)), 5, 1e6); Jug.t1 = 0; guardarHist(); } } });
  addEventListener('keydown', v => { if (!Jug.pan) return; v.stopImmediatePropagation(); if (v.code === 'Escape') { v.preventDefault(); Jug.cierra(); } else if (v.code === 'Enter' && v.target.tagName === 'INPUT') v.target.blur(); }, true);
}
