// MODO CREATIVO: el mismo mundo de la Historia con todo gratis y desbloqueado, para probar. Tiene su propia partida: la de la Historia no se toca.
const Crea = {
  get on() { return op.modo === 8; },
  // una partida nueva con un auto de cada clase y las mejores herramientas
  nueva() { const L = Array(24).fill(null), T = {}; for (const o of Object.values(OBJ)) if (o.uso && (!T[o.uso] || o.nivel > T[o.uso].nivel)) T[o.uso] = o; ['hacha', 'pico', 'pala', 'cana', 'cuchillo'].forEach(u => { if (T[u]) L[L.findIndex(q => !q)] = Moch.nuevo(T[u].id); }); return { ...JSON.parse(JSON.stringify(HIST0)), autos: [], mapa: 2, casa: 1, empezo: 1, moch: { L, m: 2 } }; },
  // pasa de una partida a la otra. Primero guarda la que estaba, y recién ahí cambia
  perfil() {
    if (op.modo !== 7 && op.modo !== 8) return; const k = this.on ? 'histC' : 'hist'; if (k !== CLAVE.hist) { guardarHist(); let n = Guardado.leer(k, JSON.parse(JSON.stringify(HIST0))); if (!n.autos) { if (!this.on) return; n = this.nueva(); } CLAVE.hist = k; for (const q in hist) delete hist[q]; Object.assign(hist, n); }
    if (this.on) { hist.plata = 9999999; hist.fama = 99999; hist.debe = 0; for (const c of CLASES) if (!hist.autos.some(a => a.c === c.id)) hist.autos.push(autoNuevo(hist.num++, c.id, 2)); if (!hist.autos.some(a => a.id === hist.sel)) hist.sel = hist.autos[0].id; guardarHist(); }
  },
  // ---------- pantalla de pausa
  panel() {
    const e = $('crea'); e.hidden = !this.on; $('pausa').classList.toggle('crea', this.on); if (!this.on) return; $('grua').hidden = true; const s = autoSel(), m = AV.meta, b = (k, t, si, no) => `<button type="button" class="suave" data-k="${k}" ${si === undefined ? '' : `aria-pressed="${!!si}"`} ${no ? 'disabled' : ''}>${t}</button>`, act = !!AV.act;
    e.innerHTML = `<button type="button" class="fuerte chico" data-k="ir" ${m && !act ? '' : 'disabled'}>${m ? `Ir ya a: ${m.n}` : 'Ir a un lugar del mapa'}</button><small>Elegí el lugar en el mapa y tocá este botón. Los puntos violetas son minerales; los naranjas y rojos, piezas escondidas.</small><h2>Vehículo</h2><div class="op">${hist.autos.map(a => b('auto:' + a.id, CLASES.find(c => c.id === a.c).nombre, a === s, act)).join('')}</div><h2>Hora</h2><div class="op">${[[8, 'Mañana'], [13, 'Mediodía'], [19.3, 'Atardecer'], [23, 'Noche']].map(([h, t]) => b('hora:' + h, t)).join('')}</div><h2>Clima</h2><div class="op">${[['despejado', 'Despejado'], ['nublado', 'Nublado'], ['lluvia', 'Lluvia']].map(([c, t]) => b('clima:' + c, t, this.cl === c)).join('')}</div><div class="op">${b('sano', 'Reparar y llenar todo')}${b('alisar', 'Borrar huellas y pozos')}</div>`;
  },
  tocar(k) {
    const [q, a] = k.split(':'); if (q === 'ir') { const m = AV.meta; if (!m || AV.act) return; this.ir(m.x, m.z); AV.meta = null; return pausar(false); }
    if (q === 'auto') { hist.sel = +a; AV.cambiarYo(); guardarHist(); } else if (q === 'hora') Dia.h = +a; else if (q === 'clima') { this.cl = a; mundo.fijar(a, true); proxClima = 1e9; } else if (q === 'sano') { for (const h of hist.autos) this.sanar(h); AV.faltantes(); AV.cambiarYo(); cartel('Todo como nuevo', 1.8, 'bien'); } else if (q === 'alisar') { Tierra.borrarTodo().then(() => { Tierra.fija = true; }); cartel('El suelo quedó como al principio', 1.8, 'bien'); }
    Sonido.luz(true); this.panel();
  },
  sanar(h) { Object.assign(h, { rot: [0, 0, 0, 0], rev: null, dm: 0, sin: [], ab: [], e: 1 }); if (h.cub) h.cub.d = [1, 1, 1, 1]; if (h.mal) h.mal.d = 40; },
  ir(x, z) { // va a donde sea, con el auto. En el agua busca la orilla más cercana
    let X = x, Z = z; for (let r = 0; r < 260; r += 4) { let ok = false; for (let a = 0; a < 6.28; a += .5) { X = x + Math.cos(a) * r; Z = z + Math.sin(a) * r; if (Math.abs(X) < pista.borde - 6 && Math.abs(Z) < pista.borde - 6 && pista.zonaEn(0, { x: X, z: Z })?.tipo !== 'agua' && pista.libre(X, Z, 3)) { ok = true; break; } } if (ok) break; }
    if (Cable.f) Cable.soltar(); Auxilio.quitar(); Object.assign(yo, { x: X, z: Z, vx: 0, vy: 0, vz: 0, w: 0, y: pista.altura(X, Z), giraT: 0, giraD: 0, cava: 0, tum: null }); camAng = yo.ang; AV.ruta = null; AV.tR = 0; if (Pie.on) { Object.assign(Pie, { x: X + 2.4, z: Z, y: pista.altura(X + 2.4, Z), vx: 0, vz: 0, act: null }); Pie.camara(1, true); } else ponerCam(1, true); hist.pos = { x: X, z: Z, a: yo.ang }; guardarHist();
  },
  // ---------- mochila: cualquier cosa, gratis
  catalogo() { const C = [['Herramientas', o => /^(herramienta|rescate|mueble|carga|escalar)$/.test(o.cat)], ['Materias primas', o => o.cat === 'materia'], ['Materiales', o => o.cat === 'material']]; return `<h2>Sacar cualquier cosa</h2>${C.map(([t, f]) => { const L = Object.values(OBJ).filter(o => f(o) && Moch.sirve(o)); return L.length ? `<small>${t}</small><div class="celdas cat">${L.map(o => `<button type="button" data-k="dar:${o.id}" title="${o.nombre}"><img src="iconos/${o.id}.webp" alt="${o.nombre}"></button>`).join('')}</div>` : ''; }).join('')}`; },
  dar(id) { const o = OBJ[id], n = /^materia/.test(o.cat) ? Math.min(10, pilaDe(o)) : 1; if (/^(banco|carretilla)$/.test(id) && Pie.on) { if (Pie.plantar(id)) Moch.cerrar(); return; } if (Moch.sumar(Moch.L, { ...Moch.nuevo(id), n })) cartel('La mochila está llena', 1.6, 'aviso'); else cartel(o.nombre, 1); guardarHist(); }
};
