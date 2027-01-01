// MÁQUINAS DE OBRA: excavadora, pala y camión volcador. La tierra que sacan, cargan y vuelcan vive en Tierra.
// También los vehículos que uno deja estacionados para subirse a otro.
// la carga va en unidades de juego al cubo: más de lo que entra de verdad en el balde, para que hacer una subida lleve minutos y no horas
const MAQ = { retro: { cap: 6, n: 'la excavadora' }, palam: { cap: 24, n: 'la pala' }, volca: { cap: 120, n: 'el volcador' } };
const Maq = {
  on: false, tw: 0, R: 3.6, ab: 0, sube: 0, cic: null, z: 1.9, y: .6, f: 0, E: new Map(), tS: 0,
  tipo: () => AV.on && !Pie.on && MAQ[yo?.clase?.id] ? yo.clase.id : '',
  // ---------- las partes que se mueven, cada una con su bisagra
  armar(m, clase) {
    const q = MAQ[clase.id]; if (!q) return; const o = m.obra = { id: clase.id }, g = (n, p, x = 0, y = 0, z = 0) => { const e = o[n] = new THREE.Group(); e.position.set(x, y, z); m.poner(n, e, false); p.add(e); return e; };
    if (clase.id === 'retro') { const t = g('torre', m.chasis, 0, 1.1, 0), p = g('pluma', t, -.10, .48, .58), b = g('brazo', p, 0, 0, 2.7), c = o.gira = new THREE.Group(); c.position.z = 1.9; b.add(c); const d = g('balde', c); d.rotation.y = Math.PI; g('carga', d); }
    else if (clase.id === 'palam') { const p = g('pluma', m.chasis, 0, 1.72, .5), c = g('balde', p, 0, 0, 2.2); g('carga', c); } else { const c = g('caja', m.chasis, 0, .95, -1.95); g('carga', c); }
    this.pose(o, { z: 1.9, y: .6, f: 0, tw: 0, ab: 0, sube: 0 }); this.lleno(o, 0);
  },
  lleno(o, k) { const c = o.carga; c.visible = k > .02; c.scale.set(1, .25 + .75 * k, 1); c.position.y = o.id === 'volca' ? -.35 * (1 - k) + .08 : o.id === 'palam' ? -.42 * (1 - k) * .6 : -.2 * (1 - k); },
  pose(o, s) {
    if (o.id === 'retro') { const dz = s.z - .58, dy = s.y - .48, A1 = 2.7, A2 = 1.9, d = clamp(Math.hypot(dz, dy), .95, 4.55), th = Math.atan2(dy, dz), a = th + Math.acos(clamp((A1 * A1 + d * d - A2 * A2) / (2 * A1 * d), -1, 1)), b = Math.PI - Math.acos(clamp((A1 * A1 + A2 * A2 - d * d) / (2 * A1 * A2), -1, 1)); o.torre.rotation.y = s.tw; o.pluma.rotation.x = -a; o.brazo.rotation.x = b; o.gira.rotation.x = s.f + a - b; }
    else if (o.id === 'palam') { const a = lerp(.17, .31, s.ab) - .9 * s.sube; o.pluma.rotation.x = a; o.balde.rotation.x = lerp(-.75, 0, s.ab) * (1 - s.sube) - .6 * s.sube + s.f - a; } else o.caja.rotation.x = -.92 * s.sube;
  },
  // ---------- teclas
  tecla() { const t = this.tipo(); if (!t || estado !== 'carrera' || AV.quieto) return; if (t === 'retro') { if (!this.on && Math.abs(yo.vel) > 1.2) return cartel('Frená para trabajar con el brazo', 1.6, 'aviso'); this.on = !this.on; this.cic = null; this.R = 3.6; } else if (t === 'palam') { if (this.cic) return; this.on = !this.on; } else { if (!this.on && Math.abs(yo.vel) > 5) return cartel('Frená para levantar la caja', 1.6, 'aviso'); this.on = !this.on; } Sonido.golpe(1, true); },
  soltar() { this.on = false; this.cic = null; },
  // lo que manda el jugador, según la máquina
  mandos() {
    const t = this.tipo(), c = yo.ctl; if (!t || AV.quieto) return; c.turbo = false; this.c = { giro: c.giro, gas: c.gas, freno: c.freno, mano: c.mano, hondo: Mando.teclas.ShiftLeft || Mando.teclas.ShiftRight || Mando.teclas.KeyX || Mando.pedal(Mando.mapa.turbo) > .5 };
    if (t === 'retro' && this.on) Object.assign(c, { giro: 0, gas: 0, freno: yo.vel > 1 ? .7 : 0, mano: 1 }); else if (t === 'palam') c.mano = 0;
  },
  // ---------- cada cuadro
  paso(dt) {
    this.estac(dt); const t = this.tipo(), e = $('hMaq'); if (this.de !== yo) { this.de = yo; this.soltar(); this.tw = 0; this.ab = this.sube = this.f = 0; this.z = 1.9; this.y = .6; } const o = yo?.modelo?.obra; if (!o) { e.hidden = true; if (this.aro) this.aro.visible = false; return; }
    if (!t || AV.quieto || AV.act) this.soltar(); const h = autoSel(), c = this.c || {}, cap = MAQ[o.id].cap; h.tie ||= 0; const ma = !!t && c.mano > .5, ap = ma && !this.maA; this.maA = ma; if (!t) this.maA = true;
    if (t) this['p_' + o.id](dt, h, c, cap, ap); const k = (v, q, r) => lerp(v, q, 1 - Math.exp(-r * dt));
    if (o.id === 'retro') { const q = this.meta || { z: 1.9, y: .6, f: 0 }; if (!this.on) { this.tw = k(this.tw, 0, 3); q.z = 1.9; q.y = .6; q.f = 0; } this.z = k(this.z, q.z, 7); this.y = k(this.y, q.y, 7); this.f = k(this.f, q.f, 7); }
    this.kL = k(this.kL || 0, h.tie / cap, 8); this.lleno(o, this.kL); this.pose(o, this); if (o.id === 'volca') yo.bultos = h.tie / cap;
    if (!t) { e.hidden = true; if (this.aro) this.aro.visible = false; return; } e.hidden = estado !== 'carrera' || Moch.abierta; const b = `<kbd>F</kbd> `, pc = Math.round(h.tie / cap * 100), tx = o.id === 'retro' ? this.on ? `${b}Guardar el brazo <kbd>Espacio</kbd> ${h.tie > .05 ? 'Soltar' : 'Cavar'} <small>El volante gira la cabina; gas y freno alejan y acercan el balde</small>` : `${b}Trabajar con el brazo` : o.id === 'palam' ? `${b}${this.on ? 'Levantar' : 'Bajar'} el balde${h.tie > .05 ? ' <kbd>Espacio</kbd> Volcar' : ''}${this.on ? ' <kbd>Shift</kbd> Cavar más hondo' : ''}` : `${b}${this.on ? 'Bajar' : 'Levantar'} la caja`, H = `${tx}<u><i style="width:${pc}%"></i></u>`; if (H !== this.tH) { this.tH = H; e.innerHTML = H; }
  },
  polvo(x, y, z, n, k = 1) { const C = this.col ||= new THREE.Color('#7d5233'), J = q => (Math.random() - .5) * q; for (let i = 0; i < n; i++) mundo.part.terron(x + J(1.1 * k), y + J(.3), z + J(1.1 * k), J(1.6), Math.random() * .8, J(1.6), .05 + Math.random() * .12, C, false); },
  // un camión debajo del punto donde se suelta
  camion(x, z) { for (const [id, a] of this.E) if (a.clase.id === 'volca') { const s = Math.sin(a.ang), c = Math.cos(a.ang), dx = x - a.x, dz = z - a.z, l = dx * c - dz * s, u = dx * s + dz * c; if (Math.abs(l) < 1.5 && u > -2.6 && u < 1.1) return { a, h: hist.autos.find(q => q.id === id) }; } return null; },
  suelta(h, x, z, r, v) { // devuelve si pudo
    const t = this.camion(x, z); if (t) { const e = Math.min(v, h.tie, MAQ.volca.cap - (t.h.tie || 0)); if (e <= 1e-4) { this.aviso('El camión está lleno'); return false; } t.h.tie = (t.h.tie || 0) + e; h.tie -= e; this.polvo(x, t.a.y + 2.1, z, 3); return true; }
    const q = Tierra.veda(x, z); if (q) { this.aviso(q.replace('excavar', 'volcar tierra')); return false; } const e = Tierra.vuelca(x, z, r, Math.min(v, h.tie)); h.tie = Math.max(0, h.tie - e); if (h.tie < .01) h.tie = 0; this.polvo(x, pista.altura(x, z) + .6, z, 3, r); return true;
  },
  aviso(t) { const a = performance.now(); if (a - (this.tA || 0) < 1800) return; this.tA = a; cartel(t, 1.8, 'aviso'); },
  // árbol en el lugar: se voltea. Una piedra grande o un poste no
  limpia(x, z, r) { for (const f of Pie.fijos(x, z)) { if (f.roto || Math.hypot(f.x - x, f.z - z) > r + f.r) continue; if (!f.arbol) return false; const d = Math.hypot(f.x - yo.x, f.z - yo.z) || 1; f.roto = true; f.dano = 1; pista.roturas.push({ f, nx: (f.x - yo.x) / d, nz: (f.z - yo.z) / d, J: 60, vn: 5 }); } return true; },
  p_retro(dt, h, c, cap, ap) {
    const o = yo.modelo.obra, V = this.V ||= new THREE.Vector3(); if (!this.on) { if (this.aro) this.aro.visible = false; return; } if (Math.abs(yo.vel) > 2.5) return this.soltar();
    if (!this.cic) { this.tw += (c.giro || 0) * 1.15 * dt; this.R = clamp(this.R + ((c.gas || 0) - (c.freno || 0)) * 2.2 * dt, 2.3, 4.9); } const g = yo.ang + this.tw, x = yo.x + Math.sin(g) * this.R, z = yo.z + Math.cos(g) * this.R, tr = this.camion(x, z), yS = tr ? tr.a.y + 2.05 : pista.altura(x, z); o.torre.updateWorldMatrix(true, false); V.set(x, yS, z); o.torre.worldToLocal(V); const P = V.z, G = V.y; this.marca(x, yS, z, 1.3, !!tr);
    if (ap && !this.cic) { if (h.tie > .05) this.cic = { t: 0, s: 1 }; else if (tr) this.aviso('Primero cargá el balde'); else { const q = Tierra.veda(x, z); if (q) this.aviso(q); else if (!this.limpia(x, z, .9)) this.aviso('Hay una piedra grande en el medio'); else if (pista.altura(x, z) < yo.y - 3.4) this.aviso('El brazo no llega más abajo'); else this.cic = { t: 0, s: 0 }; } }
    const M = this.meta ||= {}, q = this.cic; if (!q) { M.z = P; M.y = G + 2.1; M.f = h.tie > .05 ? .1 : -1.1; return; } q.t += dt; const t = q.t;
    if (!q.s) { if (t < .45) { M.z = P + .3; M.y = G + 1.2; M.f = -1.6; } else if (t < .95) { M.z = P + .25; M.y = G + .25; M.f = -1.6; } else if (t < 1.6) { M.z = P - .35; M.y = G + .55; M.f = -.1; if (!q.h && t > 1.15) { q.h = 1; const roca = Tierra.piedra(x, z), v = Tierra.cava(x, z, 1.4, roca ? .6 : 1.75, cap * (roca ? .35 : 1), yo.y - 4.6); h.tie = Math.min(cap, v); this.polvo(x, pista.altura(x, z) + .3, z, 16); Sonido.pala?.(); if (roca) this.aviso('Acá hay piedra: sale de a poco'); } } else { M.z = P - .2; M.y = G + 2.1; M.f = .1; if (t > 2.1) this.cic = null; } }
    else { M.z = P + .15; M.y = G + (tr ? 1.5 : 1.7); M.f = t < .3 ? .1 : -2.5; if (t > .55 && h.tie > 0 && !this.suelta(h, x, z, 1.5, cap * dt / .6)) { this.cic = null; return; } if (t > .55 && !q.h) { q.h = 1; Sonido.pala?.(); } if (h.tie <= 0 && t > 1.0) this.cic = null; }
  },
  p_palam(dt, h, c, cap, ap) {
    const s = Math.sin(yo.ang), k = Math.cos(yo.ang), v = Math.abs(yo.vel), q = this.cic, l = (a, b, r) => lerp(a, b, 1 - Math.exp(-r * dt)); if (ap && !q && h.tie > .05) { this.cic = { t: 0 }; this.on = false; }
    this.ab = l(this.ab, this.on ? 1 : 0, 5); this.sube = l(this.sube, q ? .8 : 0, q ? 5 : 3); this.f = l(this.f, q && q.t > .6 ? 1.75 : 0, 6);
    if (q) { q.t += dt; const cm = this.camion(yo.x + s * 3.5, yo.z + k * 3.5), D = cm ? 3.5 : 4.4, x = yo.x + s * D, z = yo.z + k * D; this.marca(x, cm ? yo.y + 2.1 : pista.altura(x, z), z, cm ? 1.3 : 1.8, !!cm); if (q.t > .8 && h.tie > 0 && !this.suelta(h, x, z, 2, cap * dt / 1.3)) { this.cic = null; return; } if (h.tie <= 0 && q.t > 1.7) this.cic = null; return; } if (this.aro) this.aro.visible = false;
    if (!this.on || this.ab < .8) return; const cu = yo.cuesta || [0, 0], D = 3.35, x = yo.x + s * D, z = yo.z + k * D, P0 = clamp(cu[0] * s + cu[1] * k, -.38, .38), muro = pista.altura(x + s * 1.5, z + k * 1.5) - yo.y - P0 * (D + 1.5) > 1.1, P = muro && !c.hondo ? Math.max(P0, .33) : P0, y = yo.y + P * D + .03 - (c.hondo && !muro ? .32 : 0), lim = 5; // contra un cerro va subiendo con pendiente de camino if (v > lim) { const e = Math.exp(-dt * (v - lim) * .9); yo.vx *= e; yo.vz *= e; }
    if (yo.vel < .15) return; const w = Tierra.veda(x, z); if (w) { if (pista.altura(x, z) > y + .12) this.aviso(w); return; } for (const d of [-.9, 0, .9]) this.limpia(x + k * d, z - s * d, .5);
    const [e, m] = Tierra.cuchilla(x, z, s, k, 1.36, y, cap - h.tie, dt); h.tie += e; const a = (e + m) / dt; if (a > .05) { const r = Math.exp(-dt * Math.min(3.2, .5 + a * .03)); yo.vx *= r; yo.vz *= r; if (Math.random() < .5) this.polvo(x, y + .4, z, 2, 2); if ((this.tP = (this.tP || 0) - dt) < 0) { this.tP = .7; Sonido.pala?.(); } }
    if (pista.altura(x + s * .5, z + k * .5) - y > .8) { const r = Math.exp(-dt * 4); yo.vx *= r; yo.vz *= r; } // todavía hay una pared adelante: avanza a medida que la come
  },
  p_volca(dt, h) {
    this.sube = clamp(this.sube + (this.on ? .75 : -.9) * dt, 0, 1); if (this.sube > .1 && Math.abs(yo.vel) > 4) { const r = Math.exp(-dt * 3); yo.vx *= r; yo.vz *= r; } if (this.sube > .5 && h.tie > 0) { const s = Math.sin(yo.ang), c = Math.cos(yo.ang), x = yo.x - s * 3.5, z = yo.z - c * 3.5; if (!this.suelta(h, x, z, 1.8, 22 * dt)) this.on = false; else if ((this.tP = (this.tP || 0) - dt) < 0) { this.tP = .5; Sonido.pala?.(); } }
  },
  // aro finito en el piso: dónde va a caer el balde
  marca(x, y, z, r, plano) {
    const N = 40; if (!this.aro || this.aro.parent !== mundo.esc) { const g = new THREE.BufferGeometry(), id = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3)); for (let i = 0; i < N; i++) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(id); this.aro = new THREE.Mesh(g, this.mA ||= transparente(new THREE.MeshBasicMaterial({ color: '#fff', opacity: .55, side: 2 }))); this.aro.frustumCulled = false; mundo.esc.add(this.aro); }
    const p = this.aro.geometry.attributes.position; for (let i = 0; i <= N; i++) for (const e of [0, 1]) { const a = i / N * Math.PI * 2, R = r + e * .05, X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R; p.setXYZ(i * 2 + e, X, (plano ? y : pista.altura(X, Z)) + .07, Z); } p.needsUpdate = true; this.aro.visible = true;
  },
  // ---------- vehículos estacionados
  caja(a) { return { m: Golpe.medidas(a), s: Math.sin(a.ang), c: Math.cos(a.ang) }; },
  estac(dt) {
    const L = hist.est ||= []; if ((this.tS -= dt) < 0 || this.esc !== mundo.esc) {
      this.tS = .4; if (this.esc !== mundo.esc) { this.esc = mundo.esc; for (const a of this.E.values()) a.modelo.borrar(); this.E.clear(); } if (L.some(e => e.id === hist.sel || !hist.autos.some(a => a.id === e.id))) hist.est = L.filter(e => e.id !== hist.sel && hist.autos.some(a => a.id === e.id)); const q = quien();
      for (const [id, a] of this.E) { const e = hist.est.find(e => e.id === id); if (!e || Math.hypot(e.x - q.x, e.z - q.z) > 300) { a.modelo.grupo.removeFromParent(); a.modelo.borrar(); this.E.delete(id); } }
      for (const e of hist.est) if (!this.E.has(e.id) && Math.hypot(e.x - q.x, e.z - q.z) < 260) { const a = this.crear(e); this.E.set(e.id, a); mundo.esc.add(a.modelo.grupo); break; }
      for (const e of hist.est) { const a = this.E.get(e.id); if (a) this.asienta(a); }
    }
    for (const [id, a] of this.E) { if (a.modelo.obra) { const h = hist.autos.find(q => q.id === id); this.lleno(a.modelo.obra, (h?.tie || 0) / MAQ[a.clase.id].cap); }
      const { m, s, c } = this.caja(a); if (!Pie.on) { if (Math.hypot(a.x - yo.x, a.z - yo.z) < 9 && Math.abs(a.y - yo.y) < 2) for (const u of [-1, 0, 1]) { const d = u * (m.hl - m.hw); Golpe.circulo(yo, { x: a.x + s * d, z: a.z + c * d, r: m.hw, y: 1e3 }); } continue; }
      const dx = Pie.x - a.x, dz = Pie.z - a.z, l = dx * c - dz * s, u = dx * s + dz * c, ex = m.hw + .28 - Math.abs(l), ez = m.hl + .28 - Math.abs(u); if (ex > 0 && ez > 0 && Math.abs(Pie.y - a.y) < 1.7) { if (ex < ez) { const k = Math.sign(l || 1) * ex; Pie.x += c * k; Pie.z -= s * k; } else { const k = Math.sign(u || 1) * ez; Pie.x += s * k; Pie.z += c * k; } } }
  },
  crear(e) { const h = hist.autos.find(a => a.id === e.id), c = CLASES.find(q => q.id === h.c), a = new Auto(aspecto(h, AUTOS[op.auto]), 'Estacionado', false, c, ajusteHist(h)); a.ubicarEn(pista, 0, 0); Object.assign(a, { x: e.x, z: e.z, ang: e.a, y: pista.altura(e.x, e.z), pista }); Gomas.vestir(a, h); Abolla.poner(a.modelo, h.ab || []); for (const p of a.modelo.piezas) if ((h.sin || []).includes(p.nombre)) { p.fuera = true; p.g.visible = false; } a.modelo.uSucio.value = h.suc; a.modelo.grupo.traverse(o => { if (o.isMesh && /^(casco|visor|traje|guante)$/.test(o.material.name || '')) o.visible = false; }); this.asienta(a, true); return a; },
  asienta(a, ya) { const F = a.F, A = pista.altura, s = Math.sin(a.ang), c = Math.cos(a.ang), h = (f, l) => A(a.x + s * f + c * l, a.z + c * f - s * l), d = (h(F.ejeDel, F.medioAncho) + h(F.ejeDel, -F.medioAncho)) / 2, t = (h(-F.ejeTra, F.medioAncho) + h(-F.ejeTra, -F.medioAncho)) / 2, y = (d + t) / 2, q = Math.atan2(t - d, F.ejeDel + F.ejeTra), r = Math.atan2(h(0, F.medioAncho) - h(0, -F.medioAncho), 2 * F.medioAncho); if (!ya && Math.abs(y - a.y) < .01 && Math.abs(q - a.cab) < .01) return; a.y = y; a.cab = q; a.rol = r; a.AL = A; a.dibujar(0); },
  buscar(mete, ve) { if (Pie.empuja) return; for (const [id, a] of this.E) { const { m, s, c } = this.caja(a), dx = Pie.x - a.x, dz = Pie.z - a.z, d = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - m.hw), Math.max(0, Math.abs(dx * s + dz * c) - m.hl)); if (d < 1.15 && Math.abs(Pie.y - a.y) < 2) mete(.3 + d, { t: `Subir a: ${a.clase.nombre}`, f: () => this.tomar(id) }); } },
  tomar(id) { const a = this.E.get(id), e = hist.est.find(q => q.id === id); if (!a || faltaA(hist.autos.find(q => q.id === id)).length) return cartel('A este le faltan piezas', 1.8, 'aviso'); const v = { id: autoSel().id, x: yo.x, z: yo.z, a: yo.ang }; if (Cable.f) Cable.soltar(); hist.est = hist.est.filter(q => q.id !== id); hist.est.push(v); hist.sel = id; AV.cambiarYo(); Object.assign(yo, { x: e.x, z: e.z, ang: e.a, y: a.y, vx: 0, vz: 0, vy: 0, w: 0 }); a.modelo.grupo.removeFromParent(); a.modelo.borrar(); this.E.delete(id); const b = this.crear(v); this.E.set(v.id, b); mundo.esc.add(b.modelo.grupo); yo.dibujar(0); Pie.subir(); },
  // ---------- flete: traer al lado una máquina que ya es tuya
  FLETE: 150,
  panel() { const e = $('fleteB'); e.hidden = !AV.on || !!AV.act || Abuelo.on; if (e.hidden) return; const L = hist.autos.filter(a => MAQ[a.c] && a.id !== hist.sel); if (!L.length) { e.hidden = true; return; } const q = quien(); e.innerHTML = `<h2>Traer una máquina al lado tuyo</h2><div class="op">${L.map(a => { const p = hist.est?.find(x => x.id === a.id), ya = p && Math.hypot(p.x - q.x, p.z - q.z) < 25; return `<button type="button" class="suave" data-id="${a.id}" ${ya ? 'disabled' : ''}>${CLASES.find(c => c.id === a.c).nombre}${ya ? ', ya está acá' : Crea.on ? '' : `, flete ${pesos(this.FLETE)}`}</button>`; }).join('')}</div>`; },
  traer(id) {
    const q = quien(), g = Pie.on ? Pie.yaw : yo.ang; if (Mina.en(q.x)) return cartel('A la mina no entra', 1.8, 'aviso'); if (enCiudad(q.x, q.z, 4) || enPueblo(q.x, q.z, 4)) return cartel('En la ciudad no la pueden bajar: pedila afuera', 2.2, 'aviso'); let P = null; for (const d of [6, 8, 10, 13, 16]) { for (const a of [1.57, -1.57, .8, -.8, 2.4, -2.4, 0, 3.14]) { const x = q.x + Math.sin(g + a) * d, z = q.z + Math.cos(g + a) * d; if (Math.max(Math.abs(x), Math.abs(z)) < pista.borde - 8 && !Pie.fijos(x, z).some(f => !f.roto && Math.hypot(f.x - x, f.z - z) < f.r + 2.4) && Math.abs(pista.altura(x, z) - q.y) < 4 && pista.pendiente(x, z) < .6 && !(pista.zonaEn(0, { x, z })?.tipo === 'agua') && Math.hypot(x - yo.x, z - yo.z) > 5.4 && !(hist.est || []).some(e => e.id !== id && Math.hypot(e.x - x, e.z - z) < 5.6)) { P = [x, z]; break; } } if (P) break; }
    if (!P) return cartel('Acá no hay lugar para bajarla del camión', 2, 'aviso'); if (!Crea.on && !pagar(this.FLETE)) return cartel('No te alcanza para el flete', 2, 'aviso'); hist.est = (hist.est || []).filter(e => e.id !== id); hist.est.push({ id, x: P[0], z: P[1], a: g }); const a = this.E.get(id); if (a) { a.modelo.grupo.removeFromParent(); a.modelo.borrar(); this.E.delete(id); } guardarHist(); this.tS = 0; cartel('Te la dejaron al lado', 2, 'bien'); return true;
  },
  mapa(g, e) { for (const q of hist.est || []) { const h = hist.autos.find(a => a.id === q.id); if (!h) continue; g.fillStyle = '#f2a900'; g.strokeStyle = '#15171c'; g.lineWidth = 2 * e; g.beginPath(); g.rect(q.x - 5 * e, q.z - 5 * e, 10 * e, 10 * e); g.fill(); g.stroke(); } }
};
{ const o = AV.ordenar; AV.ordenar = function () { const r = o.call(this); if (!r) Maq.mandos(); else Maq.c = null; return r; };
  const p = AV.paso; AV.paso = function (dt, m) { if (m.obra) Maq.tecla(); Maq.paso(dt); return p.call(this, dt, m); };
  const b = Pie.bajar; Pie.bajar = function (ya) { const r = b.call(this, ya); if (r) { Maq.soltar(); if (yo.modelo.obra) Maq.maA = true; } return r; };
  const u = Abuelo.buscar; Abuelo.buscar = function (mete, ve) { Maq.buscar(mete, ve); return u.call(this, mete, ve); };
  const x = Auxilio.boton; Auxilio.boton = function () { x.call(this); Maq.panel(); };
  const d = AV.dibMapa; AV.dibMapa = function (g, e) { const r = d.call(this, g, e); Maq.mapa(g, e); return r; };
  const c = Pie.cargaAuto; Pie.cargaAuto = function () { c.call(this); if (yo.modelo.obra) yo.bultos = (autoSel().tie || 0) / MAQ[yo.clase.id].cap; };
  const k = Pie.calor; Pie.calor = function () { const g = k.call(this), f = yo.modelo.grupo.position; Maq.marca(f.x, f.y, f.z, 1, true); for (const id of ['volca']) { const a = new Auto(AUTOS[0], '', false, CLASES.find(q => q.id === id)); a.modelo.grupo.position.copy(f); g.add(a.modelo.grupo); a.modelo.obra.carga.visible = true; } return g; };
  $('fleteB').onclick = e => { const q = e.target.closest('button'); if (q && Maq.traer(+q.dataset.id)) pausar(false); };
}
