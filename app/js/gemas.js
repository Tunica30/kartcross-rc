// GEMAS Y BLINDAJE: gemas engarzadas en piezas del vehículo (h.gem), en armas, herramientas y protecciones (it.g), y chapas que aguantan golpes (h.bl).
const Gemas = {
  EN: { motor: ['rubi'], turbo: ['rubi'], freno: ['zafiro'], ruedas: ['esmeralda'], susp: ['topacio'], chasis: ['amatista'] }, L: RECETAS.gemas.map(g => g.id),
  // lugares: una gema de Calle a Carrera, dos en Prototipo
  lugaresP: n => n >= 4 ? 2 : n >= 2 ? 1 : 0, entraP(s, n, id, G = []) { return G.length < this.lugaresP(n) && (this.EN[s].includes(id) || id === 'diamante' && n >= 4 && !G.includes('diamante')); },
  tipo(id) { const o = OBJ[id]; return o.cat === 'proteccion' ? 'proteccion' : o.cat === 'arma' ? 'arma' : o.cat === 'herramienta' ? 'herramienta' : ''; },
  entraI(it, id) { const o = OBJ[it.i], t = this.tipo(it.i); return !!t && (it.g?.length || 0) < (o.gemas || 0) && !(id === 'diamante' && (t === 'proteccion' || o.gemas < 2 || it.g?.includes('diamante'))); },
  // cuánto vale una gema en una lista: el diamante duplica a la otra
  fuerza(G, id) { if (!G) return 0; const n = G.filter(g => g === id).length; return n * (G.includes('diamante') ? 2 : 1); },
  auto(h, id) { let n = 0; for (const s in h.gem || {}) if (h.p[s] >= 2 && this.EN[s].includes(id)) n += this.fuerza(h.gem[s], id); return n; },
  mano(id) { return Pie.on ? this.fuerza(Pie.enMano()?.g, id) : 0; }, ropa(id) { let n = 0; for (const q of Moch.L) if (q?.g && OBJ[q.i].cat === 'proteccion') n = Math.max(n, this.fuerza(q.g, id)); return n; },
  hay(id, F = Moch.fuentes()) { return Crea.on ? 9 : Moch.cuenta(id, F); }, toma(id) { if (!Crea.on) Moch.gastar(id, 1, Moch.fuentes()); }, vuelve(id) { if (!Crea.on) { const r = Moch.sumar(Moch.dep, { i: id, n: 1 }); if (r) Moch.dep.push({ i: id, n: r }); } },
  // al cambiar una pieza, sus gemas vuelven al depósito
  suelta(h, s) { for (const g of h.gem?.[s] || []) this.vuelve(g); if (h.gem) delete h.gem[s]; },
  que: id => OBJ[id].efecto.split(': ')[1], queI: (id, t) => { const s = OBJ[id].otros[t]; return s.includes(': ') ? s.split(': ')[1] : s; }, nom: id => OBJ[id].nombre,
  // ---------- blindaje
  ZONAS: [['f', 'Adelante', 1], ['l', 'Costados', 2], ['a', 'Atrás', 1]], BAJA: [0, .2, .3, .35],
  kg(h) { const b = h.bl; return b ? this.ZONAS.reduce((s, [z, , n]) => s + (b[z] ? OBJ['blind_' + b[z]].peso * n : 0), 0) + (b.m ? 40 : 0) : 0; },
  pone(h, z, n) { const b = h.bl ||= {}, can = z === 'm' ? 1 : this.ZONAS.find(q => q[0] === z)[2], id = v => z === 'm' ? 'cub_mac' : 'blind_' + v, pide = {}, v0 = b[z] || 0; if (n === v0) n = 0; if (n) for (const [k, v] of Object.entries(OBJ[id(n)].receta)) pide[k] = v * can; const F = Moch.fuentes(); if (!Moch.puede(pide, F)) return false; if (!Crea.on) { for (const k in pide) Moch.gastar(k, pide[k], F); if (v0) for (const [k, v] of Object.entries(OBJ[id(v0)].receta)) { const r = Moch.sumar(Moch.dep, { i: k, n: v * can }); if (r) Moch.dep.push({ i: k, n: r }); } } b[z] = n; guardarHist(); return true; },
  // qué zona recibe el golpe
  zona(a, gx, gz) { const s = Math.sin(a.ang), c = Math.cos(a.ang), ad = gx * s + gz * c, iz = gx * c - gz * s; return Math.abs(ad) < Math.abs(iz) * .8 ? 'l' : ad > 0 ? 'f' : 'a'; },
  sanoB(b) { const r = {}; if (b && typeof b === 'object') for (const z of ['f', 'l', 'a']) { const v = b[z] | 0; if (v > 0 && v < 4) r[z] = v; } return r; },
  // chapas a la vista
  chapas(mo, clase, b) {
    const A = APOYO[clase.id] || APOYO.kart, r = clase.ruedas, T = { 1: 'hierroM', 2: 'acero', 3: 'aluminio' }, pon = (m, P, N) => { const p = [], n = [], u = [], c = []; for (const [Q, k] of P) for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...Q[i]); n.push(...k); u.push(Q[i][0] + Q[i][2], Q[i][1]); c.push(1, 1, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); R.mod[clase.pre + 'bl'] = [{ geo: g, m }]; mo.poner('bl', mo.chasis, false); delete R.mod[clase.pre + 'bl']; (mo.geoB ||= []).push(g); };
    // caja con un costado inclinado y remaches
    const caja = (x0, y0, z0, x1, y1, z1, ix = 0, iz = 0) => { const q = (x, y, z) => [x + (y === y1 ? ix : 0), y, z + (y === y1 ? iz : 0)], L = [[[q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)], [0, 0, 1]], [[q(x1, y0, z0), q(x0, y0, z0), q(x0, y1, z0), q(x1, y1, z0)], [0, 0, -1]], [[q(x1, y0, z1), q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1)], [1, 0, 0]], [[q(x0, y0, z0), q(x0, y0, z1), q(x0, y1, z1), q(x0, y1, z0)], [-1, 0, 0]], [[q(x0, y1, z1), q(x1, y1, z1), q(x1, y1, z0), q(x0, y1, z0)], [0, 1, 0]], [[q(x0, y0, z0), q(x1, y0, z0), q(x1, y0, z1), q(x0, y0, z1)], [0, -1, 0]]]; return L; };
    const y = Math.max(.24, A.d[0] - .16), al = .30 * A.e, w = Math.min(.62 * A.e, r[0][0] - r[0][4] / 2 + .16); if (b.f) { const z = A.d[1] + .04, P = caja(-w, y, z, w, y + al, z + .045, 0, -.07); for (let i = -2; i <= 2; i++) for (const k of [.05, al - .08]) P.push(...caja(i * w * .42 - .016, y + k, z + .04 - k * .2, i * w * .42 + .016, y + k + .032, z + .062 - k * .2)); pon(T[b.f], P); }
    if (b.a) { const z = -Math.max(clase.caja[2] * .93, -r[2][2] + r[2][3] * .55) - .02, P = caja(-w, y, z - .045, w, y + al, z, 0, .05); for (let i = -2; i <= 2; i++) for (const k of [.05, al - .08]) P.push(...caja(i * w * .42 - .016, y + k, z - .062, i * w * .42 + .016, y + k + .032, z - .03)); pon(T[b.a], P); }
    if (b.l) { const z0 = r[2][2] + r[2][3] + .06, z1 = r[0][2] - r[0][3] - .06, x = Math.max(r[0][0] - r[0][4] * .32, .45), P = []; if (z1 - z0 > .2) for (const s of [-1, 1]) { P.push(...caja(s > 0 ? x : -x - .04, y, z0, s > 0 ? x + .04 : -x, y + al, z1, -s * .05)); for (let i = 0; i < 5; i++) for (const k of [.05, al - .08]) { const q = lerp(z0 + .06, z1 - .06, i / 4), X = s * (x + .05 - k * .17); P.push(...caja(X - .016, y + k, q - .016, X + .016, y + k + .032, q + .016)); } } if (P.length) pon(T[b.l], P); }
  },
  // ---------- pantalla del taller
  html(h, bt) {
    const F = Moch.fuentes(), ic = id => `<img class="icL" src="iconos/${id}.webp" alt="">`; let H = `<div class="op tabs">${[['gemas', 'Gemas'], ['blin', 'Blindaje']].map(([k, t]) => `<button type="button" data-k="gT:${k}" aria-pressed="${AV.tab === k}">${t}</button>`).join('')}</div><p class="sub"><b>${CLASES.find(c => c.id === h.c).nombre}</b></p>`;
    if (AV.tab === 'gemas') { for (const r of RANURAS) { const n = h.p[r.id], G = h.gem?.[r.id] || [], lu = this.lugaresP(n); H += `<div class="ran"><p><b>${r.nombre}</b> <i class="cal" style="background:${n < 0 ? '#c22' : COLCAL[n]}">${nomCal(r.id, n)}</i><small>${lu ? `${G.length} de ${lu} ${lu > 1 ? 'lugares' : 'lugar'}` : 'Sin lugar para gemas'}</small></p>${G.map((g, i) => `<div class="lin"><span>${ic(g)} ${this.nom(g)}<small>${this.que(g)}</small></span>${bt(`gS:${r.id}:${i}`, 'Sacar')}</div>`).join('')}${G.length < lu ? [...this.EN[r.id], ...(n >= 4 && !G.includes('diamante') ? ['diamante'] : [])].map(g => `<div class="lin"><span>${ic(g)} ${this.nom(g)}<small>${this.que(g)}</small></span>${bt(`gP:${r.id}:${g}`, this.hay(g, F) ? 'Poner' : 'No tenés', !this.hay(g, F))}</div>`).join('') : ''}</div>`; } H += '<small>Las gemas salen en la mina y de los jefes. Si cambiás la pieza, la gema vuelve al depósito. En armas, herramientas y protecciones se ponen desde la mochila.</small>'; }
    else { const b = h.bl || {}; for (const [z, t, can] of this.ZONAS) H += `<div class="ran"><p><b>${t}</b><small>${b[z] ? `${OBJ['blind_' + b[z]].nombre}: ${Math.round(this.BAJA[b[z]] * 100)} % menos de daño` : 'Sin blindaje'}</small></p><div class="op cu" style="grid-template-columns:repeat(3,1fr)">${[1, 2, 3].map(n => { const o = OBJ['blind_' + n], p = Object.fromEntries(Object.entries(o.receta).map(([k, v]) => [k, v * can])), ok = b[z] === n || Moch.puede(p, F); return `<button type="button" data-k="bP:${z}:${n}" aria-pressed="${b[z] === n}" ${ok ? '' : 'disabled'}>${o.nombre.replace('Chapa de ', '').replace(/^./, c => c.toUpperCase())}<small>${b[z] === n ? 'Tocá para sacar' : Object.entries(p).map(([k, v]) => `${v} de ${OBJ[k].nombre.toLowerCase().replace(/^lingote de /, '')}`).join(', ')}</small></button>`; }).join('')}</div></div>`; const o = OBJ.cub_mac; H += `<div class="lin"><span>${ic('cub_mac')} ${o.nombre}<small>${o.efecto}. Lleva ${Object.entries(o.receta).map(([k, v]) => `${v} de ${OBJ[k].nombre.toLowerCase()}`).join(' y ')}</small></span>${bt('bP:m:1', b.m ? 'Sacar' : 'Poner', !b.m && !Moch.puede(o.receta, F))}</div><p class="sub">Suma ${this.kg(h)} kg. Con más peso cuesta más arrancar y frenar.</p>`; }
    return H;
  }
};
{
  // ---------- en el vehículo
  const g0 = golpeHist; golpeHist = function (a, f, gx, gz, h) { const k = (1 - .1 * Math.min(2, Gemas.auto(h, 'amatista'))) * (1 - Gemas.BAJA[h.bl?.[Gemas.zona(a, gx, gz)] || 0]); return g0(a, f > 6 ? 6.001 + (f - 6) * k : f, gx, gz, h); };
  const c0 = caidaHist; caidaHist = function (a, f, h) { return c0(a, f >= 13 ? 13 + (f - 13) * (1 - .15 * Math.min(2, Gemas.auto(h, 'topacio'))) : f, h); };
  const p0 = Gomas.paso; Gomas.paso = function (a, h, dt) {
    const e = Gemas.auto(h, 'esmeralda'), an = e || h.bl?.m ? [...conGomas(h).cub.d] : null, r = p0.call(this, a, h, dt); if (an) h.cub.d.forEach((d, i) => { if (d < an[i]) h.cub.d[i] = an[i] - (an[i] - d) * (1 - .25 * Math.min(2, e)); if (h.bl?.m && h.cub.d[i] < .03) h.cub.d[i] = .03; });
    const z = Gemas.auto(h, 'zafiro'); if (z && a.ctl.freno > .15 && a.F.mu < a.F0.mu && a.vel > .5) a.F.mu = lerp(a.F.mu, a.F0.mu, z > 1 ? .8 : .55); return r;
  };
  const rv = Gomas.reventar; Gomas.reventar = function (a, h, i) { if (h.bl?.m) return; return rv.call(this, a, h, i); };
  // si cambia la pieza, la gema queda en el depósito
  const cp = comprarPieza; comprarPieza = function (a, s, n) { const v = a.p[s], r = cp(a, s, n); if (r && a.p[s] !== v) Gemas.suelta(a, s); return r; }; const pi = ponerDeInv; ponerDeInv = function (a, k) { const s = hist.inv[k]?.s, r = pi(a, k); if (r) Gemas.suelta(a, s); return r; }; const sp = sacarPieza; sacarPieza = function (a, s) { const r = sp(a, s); if (r) Gemas.suelta(a, s); return r; }; const cb = cambiarPieza; cambiarPieza = function (a, b, s) { Gemas.suelta(a, s); Gemas.suelta(b, s); return cb(a, b, s); }; const va = venderAuto; venderAuto = function (id) { const a = hist.autos.find(q => q.id === id), r = va(id); if (r) { for (const s in a.gem || {}) Gemas.suelta(a, s); } return r; };
  const m0 = modeloAuto; modeloAuto = function (d, clase = CLASES[0]) { const mo = m0(d, clase); if (d.bl && (d.bl.f || d.bl.l || d.bl.a)) { Gemas.chapas(mo, clase, d.bl); const b = mo.borrar; mo.borrar = () => { b(); mo.geoB.forEach(g => g.dispose()); }; } return mo; };
  const de = Amigos.desc, sa = Amigos.sano; Amigos.desc = function () { const r = de.call(this), b = Gemas.sanoB(autoSel().bl); if (Object.keys(b).length) r.bl = b; return r; }; Amigos.sano = function (d) { const r = sa.call(this, d); r.d.bl = Gemas.sanoB(d?.bl); return r; };
  // pantalla
  const pn = AV.pintar; AV.pintar = function () {
    if (!(this.neg === 'taller' || this.neg === 'cochera')) return pn.call(this); const mia = /^(gemas|blin)$/.test(this.tab); if (!mia || this.neg === 'taller') { const t = this.tab; if (mia) this.tab = 'acc'; pn.call(this); this.tab = t; } else pn.call(this);
    const e = $('neg'), c = e.querySelector('.cuerpo'), bt = (k, t, no, cl = '') => `<button type="button" data-k="${k}" class="${cl || 'suave'}" ${no ? 'disabled' : ''}>${t}</button>`, h = this.neg === 'cochera' ? hist.autos.find(a => a.id === this.sel) : autoSel(), y = e.scrollTop;
    if (mia) { c.innerHTML = Gemas.html(h, bt) + bt('gT:piezas', 'Volver'); if (this.gF) e.querySelector(`[data-k="${CSS.escape(this.gF)}"]`)?.focus({ preventScroll: true }); e.scrollTop = y; }
    else { const d = document.createElement('div'); d.className = 'op cu dosc'; d.innerHTML = bt('gT:gemas', 'Gemas') + bt('gT:blin', 'Blindaje'); const r = c.querySelector(this.neg === 'taller' ? '.tabs' : 'h2'); if (r) this.neg === 'taller' ? r.after(d) : r.before(d); else c.append(d); }
  };
  const tc = AV.tocar; AV.tocar = function (k) {
    const [q, a, b] = k.split(':'), h = this.neg === 'cochera' ? hist.autos.find(z => z.id === this.sel) : autoSel(); if (!/^(gT|gP|gS|bP)$/.test(q)) return tc.call(this, k); this.gF = k;
    if (q === 'gT') { this.tab = a; $('neg').scrollTop = 0; } else if (q === 'gP') { const G = (h.gem ||= {})[a] ||= []; if (Gemas.entraP(a, h.p[a], b, G) && Gemas.hay(b)) { Gemas.toma(b); G.push(b); Sonido.luz(true); } } else if (q === 'gS') { const g = h.gem[a].splice(+b, 1)[0]; if (g) Gemas.vuelve(g); if (!h.gem[a].length) delete h.gem[a]; } else if (Gemas.pone(h, a, +b)) { Sonido.martillo?.(); this.vista(); }
    guardarHist(); this.pintar();
  };
  const en = AV.entrar; AV.entrar = function (n) { this.gF = null; return en.call(this, n); };

  // ---------- en la mochila
  const mp = Moch.pintar; Moch.pintar = function () {
    mp.call(this); const s = this.sel !== -1 && this.cual(this.sel)[+this.sel.slice(1)], f = s && $('moch').querySelector('.ficha'); if (!f) return; const o = OBJ[s.i], t = Gemas.tipo(s.i); if (!t || !o.gemas) return; const d = document.createElement('div'), F = this.fuentes(), L = Gemas.L.filter(g => Gemas.entraI(s, g) && Gemas.hay(g, F));
    d.innerHTML = `<p class="sub"><b>Gemas: ${s.g?.length || 0} de ${o.gemas}</b></p>${(s.g || []).map((g, i) => `<div class="lin"><span><img class="icL" src="iconos/${g}.webp" alt=""> ${Gemas.nom(g)}<small>${Gemas.queI(g, t)}</small></span><button type="button" class="suave" data-k="gemS:${i}">Sacar</button></div>`).join('')}${(s.g?.length || 0) < o.gemas ? L.length ? L.map(g => `<div class="lin"><span><img class="icL" src="iconos/${g}.webp" alt=""> ${Gemas.nom(g)}<small>${Gemas.queI(g, t)}</small></span><button type="button" class="suave" data-k="gemP:${g}">Poner</button></div>`).join('') : '<small>No tenés gemas para ponerle. Salen en la mina y de los jefes.</small>' : ''}`; f.after(d);
  };
  const mt = Moch.tocar; Moch.tocar = function (k, d) { const [q, a] = k.split(':'); if (q !== 'gemP' && q !== 'gemS') return mt.call(this, k, d); const s = this.sel !== -1 && this.cual(this.sel)[+this.sel.slice(1)]; if (!s) return; if (q === 'gemP') { if (Gemas.entraI(s, a) && Gemas.hay(a)) { Gemas.toma(a); (s.g ||= []).push(a); Sonido.luz(true); } } else { const g = s.g.splice(+a, 1)[0]; if (g && !Crea.on) { const r = this.sumar(this.L, { i: g, n: 1 }); if (r) Gemas.vuelve(g); } if (!s.g.length) delete s.g; } guardarHist(); this.pintar(); };

  // ---------- a pie
  const mine = { min_hierro: 'hierro', min_cobre: 'cobre', bauxita: 'aluminio', min_titanio: 'titanio', min_estano: 'estano', min_plomo: 'plomo', min_plata: 'plata', min_oro: 'oro', min_cromo: 'cromo' };
  const dr = Pie.dar; Pie.dar = function (id, n) { const a = Gemas.mano('amatista'), r = Gemas.mano('rubi'); if (a && Math.random() < .15 * Math.min(2, a)) { n *= 2; cartel('¡Doble!', 1, 'bien'); } if (r && OBJ[mine[id]] && Math.random() < .1 * Math.min(2, r)) { id = mine[id]; cartel('¡Salió fundido!', 1.2, 'bien'); } return dr.call(this, id, n); };
  const ga = Pie.gasta; Pie.gasta = function (q) { const e = Gemas.tipo(q.i) === 'herramienta' ? Gemas.fuerza(q.g, 'esmeralda') : 0; if (e && Math.random() < 1 - 1 / (1 + .25 * Math.min(2, e))) return; return ga.call(this, q); };
  const ha = Pie.hacer; Pie.hacer = function (o) { const q = this.enMano(), t = q?.g && o.id === q.i && !o.f ? Gemas.fuerza(q.g, 'topacio') : 0; return ha.call(this, t && o.dur ? { ...o, dur: o.dur / (1 + (o.arma ? .08 : .15) * Math.min(2, t)) } : o); };
  const pe = Pie.pescar; Pie.pescar = function (q, ...r) { pe.call(this, q, ...r); const z = Gemas.fuerza(q.g, 'zafiro'); if (z && this.act?.pica) this.act.pica /= 1 + .25 * Math.min(2, z); };
  const pp = Pie.paso; Pie.paso = function (dt, ...r) {
    const x = this.x, z = this.z, vy = this.vy, pi = this.piso, ag = this.aguante; const s = pp.call(this, dt, ...r); if (!this.on || dt <= 0) return s;
    if (this.nada) { const k = Gemas.ropa('zafiro'), dx = this.x - x, dz = this.z - z; if (k && Math.hypot(dx, dz) < 1) { const X = this.x + dx * .35 * k, Z = this.z + dz * .35 * k; if (pista.altura(X, Z) < this.y + .4) { this.x = X; this.z = Z; } } }
    // caer de muy alto duele
    if (!pi && this.piso && !this.nada && vy < -15.5) Vida.recibir(Math.min(70, (-vy - 15) * 7) * (1 - .15 * Gemas.ropa('topacio')), null);
    if (Vida.t > 3 && Vida.v < 100 && Vida.v > 0 && Gemas.ropa('esmeralda')) Vida.v = Math.min(100, Vida.v + dt * .2);
    // frío en la nieve: sin abrigo te cansás antes
    const fr = this.x < 2000 && pista.suelo(this.x, this.z) === 5 && !Casa.cerca(this.x, this.z, 0) && !Vida.lleva('campera') && !Gemas.ropa('rubi'); this.frio = clamp((this.frio || 0) + (fr ? dt / 25 : -dt / 6), 0, 1); if (this.frio >= 1) { if (!this.avF) { this.avF = 1; cartel('Tenés frío y te cansás antes. Una campera gruesa abriga', 3, 'aviso'); } if (this.aguante < ag) this.aguante = Math.max(0, this.aguante - (ag - this.aguante) * .6); else this.aguante = ag + (this.aguante - ag) * .5; } else if (this.frio <= 0) this.avF = 0; return s;
  };
  // armas: el golpe lleva la gema de lo que tenés en la mano
  let G = null; const go = Armas.golpe; Armas.golpe = function (o, a) { G = Pie.enMano()?.g; try { return go.call(this, o, a); } finally { G = null; } }; const ap = Armas.paso; Armas.paso = function (dt) { const q = Pie.on && Pie.enMano(); G = q && OBJ[q.i].uso === 'arco' ? q.g : null; try { return ap.call(this, dt); } finally { G = null; } };
  const he = Bichos.herir; Bichos.herir = function (b, ...r) { const g = G; G = null; const s = he.call(this, b, ...r); if (g && !b.fin) { const q = Gemas.fuerza(g, 'rubi'), z = Gemas.fuerza(g, 'zafiro'), e = Gemas.fuerza(g, 'esmeralda'); if (q) { b.arde = 3; b.ardeK = Math.min(2, q); b.tAr = .9; } if (z) { b.lento = 1.5; b.lentoK = .2 * Math.min(2, z); } if (e) Vida.v = Math.min(100, Vida.v + 2 * Math.min(2, e)); } G = g; return s; };
  const mu = Bichos.mueve; Bichos.mueve = function (dt) {
    const L = this.L.filter(b => b.lento > 0 && !b.fin), P = L.map(b => [b.x, b.z]); mu.call(this, dt); L.forEach((b, i) => { b.lento -= dt; if (!b.tit && Math.hypot(b.x - P[i][0], b.z - P[i][1]) < 2) { b.x = lerp(b.x, P[i][0], b.lentoK); b.z = lerp(b.z, P[i][1], b.lentoK); } });
    for (const b of this.L) if (b.arde > 0 && !b.fin) { b.arde -= dt; b.tAr -= dt; mundo.part?.chispas && Math.random() < dt * 14 && mundo.part.chispas(b.x, b.y + .6, b.z, 1, 0, 0); if (b.tAr <= 0) { b.tAr = 1; he.call(this, b, 2 * b.ardeK, b.x, b.z, 0); } }
  };
  const re = Vida.recibir; Vida.recibir = function (d, b) { if (Armas.cubre) d *= 1 - .1 * Math.min(2, Gemas.mano('amatista')); return re.call(this, d * (1 - .1 * Gemas.ropa('amatista')), b); };
}
