// MUNDO COMPARTIDO: con amigos hay un solo mundo. La PC que abrió la sala mueve las criaturas, el tránsito y los
// corredores de la ruta, y las demás muestran lo mismo. Los golpes y los choques viajan al revés: los avisa el que los da.
const Comp = {
  sin: 99, Q: new Map(), nid: 0, I: [], de: undefined, eraT: false,
  EST: ['duerme', 'prepara', 'pega', 'sigue', 'huye', 'vuelve', 'busca', 'ataca', 'rodea', 'huevo', 'bajo', 'avisa', 'fuera'],
  get TI() { return this.ti ||= [...Object.keys(ESPECIES), 'huevo']; }, get TT() { return this.tt ||= Object.keys(TIPOS_T); }, get CO() { return this.co ||= [...COLORES_T, ...COL_BUS, '#1c1d21']; },
  // ¿muevo yo el mundo de todos? ¿o lo mueve otro?
  get due() { return Amigos.on && Amigos.due && Amigos.L.size > 0 && AV.on; },
  get tit() { return Amigos.on && !Amigos.due && Amigos.mundoAjeno && AV.on && this.sin < 6; },
  lugar(o) { const a = o.pie || o.a; return a && o.S.length ? a : null; },
  // ---------- a quién pueden ver y atacar las criaturas
  presas() {
    const q = quien(), M = this.Q, pone = (id, d) => { let p = M.get(id); if (!p) M.set(id, p = { id, n: 0 }); return Object.assign(p, d); }, R = [], v = Pie.on ? Pie.vel || 0 : Math.abs(yo.vel), fuera = Amigos.on && (estado !== 'carrera' || !!AV.act);
    R.push(pone(-1, { x: q.x, y: q.y, z: q.z, vx: q.vx, vz: q.vz, pie: Pie.on, hw: Math.max(Golpe.medidas(yo).hw, .8), vivo: Vida.v > 0 && !fuera, yo: true, luz: Mina.dentro, mov: Pie.on ? v > .4 : v > .5 || yo.ctl.gas > .1, ru: Pie.on ? v > 4 ? 11 : v > .5 ? 5 : 0 : v > 1 || yo.ctl.gas > .1 ? 26 : 8 }));
    if (this.due) for (const o of Amigos.L.values()) { const a = this.lugar(o); if (!a) continue; const pie = !!o.pie, u = o.S[o.S.length - 1], w = Math.hypot(a.vx || 0, a.vz || 0); R.push(pone(o.id, { x: a.x, y: a.y, z: a.z, vx: a.vx || 0, vz: a.vz || 0, pie, hw: pie ? .3 : Math.max(Golpe.medidas(o.a).hw, .8), vivo: !(u.C[11] & 8) && !(pie && u.P && u.P[7] & 16), yo: false, luz: Mina.en(a.x), mov: w > .5, ru: pie ? w > 4 ? 11 : w > .5 ? 5 : 0 : w > 1 ? 26 : 8 })); }
    return R;
  },
  // la que tiene más cerca, sin cambiar a cada rato
  presa(b, Q) { let m = 1e9, r = Q[0]; for (const q of Q) { const d = Math.hypot(q.x - b.x, q.z - b.z) * (q === b.pr ? .7 : 1) + (q.vivo ? 0 : 500) + (b.odia === q.id ? -6 : 0); if (d < m) { m = d; r = q; } } return r; },
  aparta(b) { for (const q of this.Q.values()) { if (q.yo || !Amigos.L.has(q.id) || b.E.vuela || Math.abs(q.y - b.y) > 2) continue; const dx = b.x - q.x, dz = b.z - q.z, d = Math.hypot(dx, dz), m = Math.min(b.E.r, 1.5) + (q.pie ? .3 : 1.1); if (d < m && d > .01) { b.x = q.x + dx / d * m; b.z = q.z + dz / d * m; } } },
  // alrededor de quién hay tránsito
  centros(q, act) { const C = act ? [q] : []; if (this.due) for (const o of Amigos.L.values()) { const a = this.lugar(o); if (a && a.x < 2000) C.push(a); } return C; },
  // ---------- avisos
  r: (v, k = 100) => Math.round((v || 0) * k) / k,
  avisa(...m) { Amigos.manda(m.map(v => typeof v === 'number' ? this.r(v, 1000) : v)); },
  pega(b, d, q, alza) { this.avisa('gp', q.id, d, b.x, b.z, b.E.e || 1, alza ? 1 : 0); },
  tiro(t) { const o = {}; for (const k in t) if (k !== 't') o[k] = this.r(t[k]); Amigos.manda(['gR', o]); },
  murio(b) { Amigos.manda(['gm', b.id ||= ++this.nid, [...(b.gol || [])], this.TI.indexOf(b.t), this.r(b.x), this.r(b.z), b.E.jefe ? 1 : 0]); },
  // le pegué a una que mueve otro: se ve enseguida y la vida la baja el que la mueve
  hiere(b, d, x, z, emp, k) { if (b.fin) return; b.dol = 1; if (b.est !== 'huevo') { const dx = b.x - x, dz = b.z - z, l = Math.hypot(dx, dz) || 1; Bichos.salpica(b, dx / l, dz / l); } this.avisa('gh', b.id, d, x, z, emp ?? 1, k || ''); },
  traer(t) { if (!this.crea) return cartel('Solo se puede si el que abrió la sala juega en Creativo', 2.6, 'aviso'); const q = quien(), g = Pie.on ? Pie.yaw : yo.ang; for (let d = 12; d > 3; d--) { const x = q.x + Math.sin(g) * d, z = q.z + Math.cos(g) * d; if (x > 2000 ? Mina.i(x, z) < ESPECIES[t].r + .2 : !pista.libre(x, z, 1)) continue; this.avisa('gt', this.TI.indexOf(t), x, z); return true; } },
  // ---------- el que mueve el mundo lo cuenta 15 veces por segundo; a cada uno, lo que tiene cerca
  enc(a) { const r = this.r, f = 1000; return [r(a.x, f), r(a.y, f), r(a.z, f), r(a.ang, f), r(a.cab, f), r(a.rol, f), r(a.vx), r(a.vz), r(a.vel), r(a.delta, f), (a.piso ? 1 : 0) | (a.ctl.freno > .1 ? 2 : 0) | (a.usando ? 4 : 0), r(a.sp.y, f), r(a.sp.p, f), r(a.sp.r, f), r(a.s, 10), r(a.fin), r(a.giraT), r(a.tumA, f)]; },
  cuenta(now) {
    const r = this.r, R = AV.act ? 0 : autos.filter(a => a !== yo).map(a => this.enc(a)), par = this.par = !this.par, T = trafico;
    for (const p of Amigos.P.values()) {
      if (!p.ok || p.cola || p.c.carga() > 150000) continue; const o = Amigos.L.get(p.id), a = o && this.lugar(o); if (!a) { p.c.envia(JSON.stringify([0, 'm', Math.round(now), [], 0, 0, 0, Crea.on ? 1 : 0])); continue; }
      const ce = (q, d) => Math.hypot(q.x - a.x, q.z - a.z) < d, G = Bichos.L.filter(b => ce(b, 150)).map(b => [b.id ||= ++this.nid, this.TI.indexOf(b.t), r(b.x), r(b.y), r(b.z), r(b.ang), b.fin ? 99 : this.EST.indexOf(b.est), r(b.est === 'huevo' ? (b.late > 0 ? 1 : 0) : b.prep), r(b.peg), r(b.vr), b.est === 'huevo' ? r(b.E.e) : r(Math.max(0, b.hp / b.E.vida), 1000), r(b.te)]);
      const V = !par || !T ? 0 : T.L.filter(q => ce(q, 235)).sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z)).slice(0, 40).map(q => [q.k, this.TT.indexOf(q.n), this.CO.indexOf(q.col), r(q.x), r(q.z), r(q.a, 1000), r(q.v), r(q.giro), (q.fr ? 1 : 0) | (q.suelto > 0 ? 2 : 0) | (T.t - (q.toca ?? -9) < .25 ? 4 : 0), r(q.cruza), ...(q.tum ? [[r(q.tum.t), r(q.tum.d), r(q.tum.k), q.tum.s]] : [])]);
      p.c.envia(JSON.stringify([0, 'm', Math.round(now), G, V, R, T ? r(T.t) : 0, Crea.on ? 1 : 0]));
    }
  },
  // dos avisos seguidos y en qué punto entre los dos estamos
  entre(S, off, D = 115) { const t = performance.now() - off - D; while (S.length > 2 && S[1].T <= t) S.shift(); const a = S[0]; if (!a) return null; const b = S[1] || a, d = b.T - a.T; return { a: a.D, b: b.D, k: d > 0 ? clamp((t - a.T) / d, 0, 1 + 200 / d) : 1 }; },
  mete(S, T, D) { const u = S[S.length - 1]; if (u && T <= u.T) return; S.push({ T, D }); if (S.length > 30) S.shift(); },
  SG: [], ST: [], SR: [], SB: [],
  recibe(id, m) {
    const t = m[0], n = (...i) => i.every(k => Number.isFinite(m[k]));
    if (id === 0 && !Amigos.due) {
      if (t === 'm') { if (!n(1)) return; this.sin = 0; this.crea = !!m[6]; const T = m[1]; if (Array.isArray(m[2])) this.mete(this.SG, T, m[2].filter(q => Array.isArray(q) && q.length > 11 && q.every(Number.isFinite) && this.TI[q[1]])); if (Array.isArray(m[3])) { this.mete(this.ST, T, m[3].filter(q => Array.isArray(q) && q.slice(0, 10).every(Number.isFinite) && this.TT[q[1]])); this.tSem = NUM(m[5]); } this.mete(this.SR, T, Array.isArray(m[4]) ? m[4].filter(q => Array.isArray(q) && q.length > 17 && q.every(Number.isFinite)) : []); return; }
      if (!AV.on || !mundo) return;
      if (t === 'gp') { if (m[1] === Amigos.id && n(2, 3, 4) && estado === 'carrera' && !AV.act) Bichos.pega({ x: m[3], z: m[4], y: quien().y, E: { e: NUM(m[5], 1) } }, clamp(m[2], 0, 200), null, m[6]); return; }
      if (t === 'gR') { const o = m[1]; if (o && ['x', 'y', 'z', 'vx', 'vy', 'vz', 'g', 'd', 'e'].every(k => Number.isFinite(o[k])) && !AV.act && estado === 'carrera') Bichos.R.push({ ...o, t: 0 }); return; }
      if (t === 'gm') { const b = Bichos.L.find(q => q.id === m[1]), E = ESPECIES[this.TI[m[3]]]; if (!E || !Array.isArray(m[2]) || !n(4, 5)) return; const c = b || { E, t: this.TI[m[3]], x: m[4], z: m[5], y: pista.altura(m[4], m[5]) }; if (m[2].includes(Amigos.id) || E.jefe && Bichos.lej(c) < 60) Bichos.botin(c); return; }
    }
    if (t === 'rb') { if (AV.act?.d.red && n(1) && Array.isArray(m[2]) && id === this.lider()) this.mete(this.SB, m[1], m[2].filter(q => Array.isArray(q) && q.length > 17 && q.every(Number.isFinite))); return; }
    if (t === 'rc') { if (m[1] !== Amigos.id || !n(2, 3, 4, 5)) return; const a = this.bots()[m[2]]; if (a && !this.ajenos()) { a.vx += clamp(m[3], -25, 25); a.vz += clamp(m[4], -25, 25); a.w += clamp(m[5], -6, 6); } return; }
    if (t === 'gx') { if (n(1, 2, 3, 4) && AV.on && mundo) { const d = Bichos.lej({ x: m[1], z: m[3] }); if (d < 160) { Efectos.explotar(m[1], m[2] + .6, m[3], .35 + .07 * clamp(m[4], 1, 9)); mundo.estallar(m[1], m[2], m[3], 30, 8); Sonido.explosion?.(clamp(1.1 - d / 60, .1, 1)); sacude = Math.max(sacude, clamp(6 - d * .25, 0, 5)); } } return; }
    if (!this.due) return; const o = Amigos.L.get(id), b = typeof m[1] === 'number' && /^g[hq]$/.test(t) ? Bichos.L.find(q => q.id === m[1]) : null;
    if (t === 'gh') { if (!b || !n(2, 3, 4, 5)) return; this.de = id; b.odia = id; Bichos.herir(b, clamp(m[2], 0, 3000), m[3], m[4], clamp(m[5], 0, 4), m[6] || undefined); this.de = undefined; }
    else if (t === 'gq') { if (b && n(2, 3, 4)) { b.quieta = clamp(m[2], 0, 10); b.x = m[3]; b.z = m[4]; b.vx = b.vz = 0; } }
    else if (t === 'gr') { if (n(1, 2, 3)) Bichos.ruido(m[1], m[2], clamp(m[3], 0, 80)); }
    else if (t === 'gt') { const k = this.TI[m[1]]; if (Crea.on && ESPECIES[k] && n(2, 3)) { const c = Bichos.nace(k, m[2], m[3], null), q = o && this.lugar(o); if (c && q) Object.assign(c, { est: 'busca', ux: q.x, uz: q.z, tu: 20, y: ESPECIES[k].vuela ? pista.altura(m[2], m[3]) + 2 : c.y }); } }
    else if (t === 'tc') { const q = trafico?.L.find(q => q.k === m[1]); if (q && n(2, 3, 4, 5)) { q.vx = clamp(m[2], -40, 40); q.vz = clamp(m[3], -40, 40); q.w = clamp(m[4], -5, 5); q.suelto = Math.max(q.suelto, clamp(m[5], 0, 5.2)); const u = m[6]; if (Array.isArray(u) && u.every(Number.isFinite) && T_VUELCA(q)) q.tum = { t: 0, d: clamp(u[0], .3, 2), k: clamp(u[1], 0, .62), s: u[2] < 0 ? -1 : 1 }; } }
  },
  off() { return Amigos.L.get(0)?.off ?? null; },
  // ---------- las criaturas que mueve otro
  bichos(dt) {
    const B = Bichos, off = this.off(); if (AV.act || off === null) { B.L = []; return; } const e = this.entre(this.SG, off); if (!e) return; const A = new Map(e.a.map(q => [q[0], q])), por = new Map(B.L.map(b => [b.id, b])), L = [];
    for (const n of e.b) {
      const a = A.get(n[0]) || n, k = Math.hypot(a[2] - n[2], a[4] - n[4]) > 9 ? 1 : e.k, l = i => a[i] + (n[i] - a[i]) * k, t = this.TI[n[1]]; let b = por.get(n[0]); por.delete(n[0]);
      if (!b) { if (t === 'huevo') b = B.huevo(n[2], n[4], n[0], n[10]); else { const E = ESPECIES[t], D = MOLDES[E.m]; b = { E, t, x: n[2], z: n[4], y: n[3], ang: n[5], vx: 0, vz: 0, vy: 0, vr: 0, f: Math.random() * 6, s: n[0] * 2.4 % 6.3, hp: E.vida, est: this.EST[n[6]] || 'duerme', te: 0, prep: 0, peg: 0, dol: 0, R: new Float32Array(D.J.length * 3), tinte: new THREE.Color(E.tinte || '#fff'), cT: new THREE.Color(), alto: n[3] }; } b.tit = 1; b.id = n[0]; }
      L.push(b); const E = b.E, x0 = b.x, z0 = b.z; b.dol = Math.max(0, b.dol - dt * 4); if (b.fin) { b.fin += dt; if (t !== 'huevo') B.cae(b, dt); continue; } if (n[6] === 99) { b.fin = .01; b.hp = 0; b.vx = (n[2] - x0) * 2; b.vz = (n[4] - z0) * 2; if (t === 'huevo') { mundo.estallar(b.x, b.y + .3, b.z, 10, 3); Gruta.son('corte', b.x, b.z); } else B.desarma(b); continue; }
      b.x = l(2); b.y = l(3); b.z = l(4); b.ang = a[5] + envolver(n[5] - a[5]) * k; b.vx = (b.x - x0) / Math.max(dt, .004); b.vz = (b.z - z0) / Math.max(dt, .004); if (t === 'huevo') { b.late = n[7]; continue; }
      b.prep = clamp(l(7), 0, 1); b.peg = clamp(l(8), 0, 1); b.vr = Math.max(0, l(9)); b.te = n[6] === a[6] ? l(11) : n[11]; const hp = n[10] * E.vida; if (hp < b.hp - .5 && b.dol < .3) { b.dol = 1; B.salpica(b, 0, 0); } b.hp = hp; const an = b.est; b.est = this.EST[n[6]] || b.est; b.ve = b.est !== 'duerme'; if (an !== b.est) this.cambia(b, an);
      b.f += dt * (E.m === 'arana' ? 5 + b.vr * 2.6 / E.e : E.m === 'golem' ? 1.2 + b.vr * 1.6 / E.e : 4 + b.vr * 1.5) * (b.vr > .1 ? 1 : 0); const d = B.lej(b); if (E.m === 'golem' && b.vr > .5) { const c = Math.floor(b.f / Math.PI); if (c !== b.pasoN) { b.pasoN = c; Gruta.son('golpe', b.x, b.z, .5 * E.e); if (d < 16) sacude = Math.max(sacude, E.e * (1 - d / 16)); } }
      if (E.id === 'gusano') this.gusano(b, dt, d); else { if (b.ve && Math.random() < dt * .16) Gruta.son(E.de || (E.id === 'coloso' ? 'golem' : E.id), b.x, b.z, .8); B.contra(b); }
    }
    for (const b of por.values()) if (b.fin && b.fin < 7) { b.fin += dt; if (b.t !== 'huevo') B.cae(b, dt); L.push(b); } B.L = L;
  },
  cambia(b, a) { // los ruidos y golpes que acompañan cada movimiento
    const E = b.E, n = b.est, d = Bichos.lej(b); if (E.id === 'gusano') { if (a === 'duerme') { Gruta.son('gusano', b.x, b.z, 1.2); if (d < 70) cartel('Algo se mueve bajo la arena', 2.6, 'aviso'); } else if (n === 'avisa') Gruta.son('gusano', b.x, b.z, 1.1); else if (n === 'fuera') { b.cayo = false; mundo.estallar(b.x, b.y, b.z, 40, 9); sacude = Math.max(sacude, clamp(6 - d * .1, 0, 5)); Sonido.explosion?.(.3); Gruta.son('gusano', b.x, b.z, 1.5); } return; }
    if (a === 'duerme') Gruta.son(b.t === 'lobo' ? 'aullido' : E.id === 'cria' ? 'arana' : E.id === 'coloso' ? 'golem' : E.id, b.x, b.z); if (n === 'pega') { Gruta.son('silbo', b.x, b.z, .7); if (E.golpe) { sacude = Math.max(sacude, clamp(6 - d * .25, 0, 4)); mundo.estallar(b.x + Math.sin(b.ang) * 3, b.y, b.z + Math.cos(b.ang) * 3, 22, 7); Sonido.explosion?.(.25); } }
  },
  gusano(b, dt, d) {
    if (b.est === 'bajo') { if (Math.random() < dt * 30) mundo.estallar(b.x + (Math.random() - .5) * 2, b.y, b.z + (Math.random() - .5) * 2, 4, 2.5); sacude = Math.max(sacude, clamp(1.4 - d * .05, 0, 1.2)); } else if (b.est === 'avisa') { sacude = Math.max(sacude, clamp(1.9 - d * .03, 0, 1.2)); if (Math.random() < dt * 60) mundo.estallar(b.x + (Math.random() - .5) * 4, b.y, b.z + (Math.random() - .5) * 4, 5, 4); }
    else if (b.est === 'fuera' && b.te > 1.7 && !b.cayo) { b.cayo = true; const x = b.x + Math.sin(b.ang) * 10, z = b.z + Math.cos(b.ang) * 10; sacude = Math.max(sacude, clamp(5 - d * .1, 0, 4)); mundo.estallar(x, pista.altura(x, z), z, 34, 8); Gruta.son('golpe', x, z, 1.6); }
  },
  // ---------- el tránsito que mueve otro
  transito(T, dt, q0, act) {
    const off = this.off(), e = off === null ? null : this.entre(this.ST, off, 190); T.t += dt; if (this.tSem) { const d = this.tSem - T.t; if (Math.abs(d) > .5) T.t = this.tSem; else T.t += d * Math.min(1, dt); } if (!e) return T.limpiar(); const A = new Map(e.a.map(q => [q[0], q])), por = new Map(T.L.map(q => [q.k, q])), L = []; T.cerca = [];
    for (const n of e.b) {
      const a = A.get(n[0]) || n, k = Math.hypot(a[3] - n[3], a[4] - n[4]) > 14 ? 1 : e.k, l = i => a[i] + (n[i] - a[i]) * k; let q = por.get(n[0]); if (!q) q = { k: n[0], n: this.TT[n[1]], T: TIPOS_T[this.TT[n[1]]], col: this.CO[n[2]] || '#888888', x: n[3], z: n[4], y: 0, a: n[5], v: n[6], vx: 0, vz: 0, w: 0, giro: 0, rod: 0, cab: 0, rol: 0, suelto: 0, cruza: n[9], ox: 0, oz: 0, oa: 0, tit: 1 };
      if (q.env && !(q.tE > performance.now())) { q.env = 0; q.tE = performance.now() + 90; const u = q.tum?.t < .1 ? [this.r(q.tum.d), this.r(q.tum.k), q.tum.s] : 0; this.avisa('tc', q.k, q.vx, q.vz, q.w, q.suelto, u); } if (q.tum && (q.tum.t += dt) >= q.tum.d) q.tum = null;
      const X = l(3), Z = l(4), G = a[5] + envolver(n[5] - a[5]) * k; if (q.pre > 0) { q.pre -= dt; T.patina(q, dt); q.ox = q.x - X; q.oz = q.z - Z; q.oa = envolver(q.a - G); } else { const f = Math.exp(-dt * 4); q.ox *= f; q.oz *= f; q.oa *= f; if (Math.hypot(q.ox, q.oz) > 25) q.ox = q.oz = 0; q.x = X + q.ox; q.z = Z + q.oz; q.a = G + q.oa; q.v = l(6); q.vx = Math.sin(q.a) * q.v; q.vz = Math.cos(q.a) * q.v; q.w = 0; q.suelto = n[8] & 2 ? .5 : 0; if (n[10] && !q.tum && n[10][0] < .3) q.tum = { t: n[10][0], d: n[10][1], k: n[10][2], s: n[10][3] }; }
      q.giro = l(7); q.fr = !!(n[8] & 1); const d = Math.hypot(q.x - q0.x, q.z - q0.z); if (n[8] & 4 && !q.boci && d < 45 && act) Sonido.bocina?.(q.n === 'colectivo' || q.n === 'tractor' ? .7 : 1 + (q.cruza - 1) * 1.5, clamp(1 - d / 45, 0, 1)); q.boci = n[8] & 4; T.piso(q, dt); L.push(q); if (act && d < 40) T.cerca.push(q);
    }
    T.L = L; T.ver(q0, act); T.semaforos(); T.dibujar(dt, q0);
  },
  // ---------- los corredores: los de la ruta los mueve el dueño; los de una carrera, el primero que la sigue corriendo
  bots: () => autos.filter(a => a !== yo), lider() { return this.I.find(i => i === Amigos.id ? AV.act && !AV.act.fin : Amigos.L.get(i)?.a && !Amigos.L.get(i).a.fin) ?? -1; },
  ajenos() { if (!Amigos.on || !AV.on) return false; return AV.act ? !!AV.act.d.red && this.lider() !== Amigos.id : this.tit; },
  pon(c, u, v, k) {
    const L = i => u[i] + (v[i] - u[i]) * k, G = i => u[i] + envolver(v[i] - u[i]) * k; if (Math.hypot(u[0] - v[0], u[2] - v[2]) > 25) { u = v; k = 1; } c.x = L(0); c.y = L(1); c.z = L(2); c.ang = G(3); c.cab = G(4); c.rol = G(5); c.vx = v[6]; c.vz = v[7]; c.vel = L(8); c.delta = L(9); c.piso = !!(v[10] & 1); c.aire = c.piso ? 0 : .2; c.ctl.freno = v[10] & 2 ? 1 : 0; c.ctl.gas = c.vel > 1 && !(v[10] & 2) ? .6 : 0; c.usando = !!(v[10] & 4); c.sp.y = L(11); c.sp.p = L(12); c.sp.r = L(13); c.giraT = c.giraD = L(16); c.tumA = L(17); c.w = 0;
  },
  corredores(dt) {
    const aj = this.ajenos(), red = AV.act?.d.red, B = this.bots(); if (this.carA && !red) { this.carA = 0; this.SB = []; }
    if (aj) {
      AV.vivos = [yo]; const id = red ? this.lider() : 0, off = Amigos.L.get(id)?.off, e = off == null ? null : this.entre(red ? this.SB : this.SR, off); B.forEach((c, i) => { const u = e?.a[i], v = e?.b[i], h = !!v; if (red && !v) return; c.modelo.grupo.visible = h; if (!h) { c.x = c.z = 9e4; c.vel = c.vx = c.vz = 0; return; } this.pon(c, u || v, v, u ? e.k : 1); if (red) { c.fin = v[15]; c.s = Math.min(v[14], c.fin ? 1e9 : AV.act.meta - 1); c.idx = Math.round(c.s); } else c.s = v[14]; if (c.dI && !(c.tI > performance.now())) { c.tI = performance.now() + 60; this.avisa('rc', id, i, ...c.dI); c.dI = null; } });
    } else if (this.eraA && !AV.act) { AV.paseo(); for (const a of autos) a.modelo.grupo.visible = true; } else if (red) AV.vivos = autos;
    if (red && !aj && !AV.act.fin && B.length) { const V = AV.act.V; for (const o of Amigos.L.values()) { const a = o.a; if (!a || !AV.act.rivales.includes(a)) continue; const p = V.punto(a.s, 0), q = V.punto(a.s, 1); a.lat = (a.x - p.x) * (q.x - p.x) + (a.z - p.z) * (q.z - p.z); } const now = performance.now(); if (now - (this.tB || 0) > 64) { this.tB = now; Amigos.manda(['rb', Math.round(now), B.map(a => this.enc(a))]); } } this.eraA = aj;
  },
  chocar() { if (Pie.on || !this.ajenos()) return; for (const c of this.bots()) { if (!c.modelo.grupo.visible || Math.hypot(c.x - yo.x, c.z - yo.z) > 6) continue; const a = c.vx, b = c.vz, w = c.w; chocarAutos([yo, c]); c.golpe = 0; if (c.vx !== a || c.vz !== b) { const D = c.dI ||= [0, 0, 0]; D[0] += c.vx - a; D[1] += c.vz - b; D[2] += c.w - w; } } },
  // ---------- cada cuadro
  olvida() { Bichos.vaciar(); NIDOS.forEach(n => { n.on = false; }); trafico?.limpiar(); },
  paso(dt) {
    if (!AV.on || !mundo || !yo || !/carrera|pausa|largada|local/.test(estado)) return; if (Amigos.on && Amigos.mundoAjeno && !this.ent) { this.ent = true; this.sin = 0; } if (!Amigos.on) { this.ent = false; this.SG = []; this.ST = []; this.SR = []; this.SB = []; if (!this.eraA && !this.eraT) return; }
    this.sin += Math.min(dt, .1); const t = this.tit; if (t !== this.eraT) { this.eraT = t; this.olvida(); } this.corredores(dt); if (!this.due) return; const now = performance.now(); if (/pausa|local/.test(estado)) this.solo(Math.min(dt, .05)); if (now - (this.tM || 0) > 64) { this.tM = now; this.cuenta(now); }
  },
  // el dueño puso pausa o entró a un negocio: el mundo de los demás sigue
  solo(dt) { Bichos.mueve(dt); const act = !AV.act; trafico?.paso(dt, quien(), [...Amigos.autos(), ...Amigos.pies(), ...(act ? autos.filter(a => a !== yo) : [])], act); if (!act) return; const n = Math.max(1, Math.round(dt * 240)); for (let i = 0; i < n; i++) for (const a of autos) if (a !== yo) { AV.pensar(a, dt / n); trafico?.esquivar(a); a.paso(dt / n, true); a.golpe = a.aterriza = 0; } for (const a of autos) if (a !== yo) a.dibujar(dt); }
};
Amigos.pies = function () { return this.on ? [...this.L.values()].filter(o => o.pie).map(o => { o.pie.modelo = o.a.modelo; return o.pie; }) : []; };
{
  const p0 = Amigos.paso; Amigos.paso = function (dt) { p0.call(this, dt); Comp.paso(dt); };
  const r0 = Amigos.recibe; Amigos.recibe = function (id, m) { if (/^(m|g[a-zR]|rb|rc|tc)$/.test(m[0])) return Comp.recibe(id, m); return r0.call(this, id, m); };
  const c0 = Amigos.chocar; Amigos.chocar = function () { c0.call(this); Comp.chocar(); };
}
