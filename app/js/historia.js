// HISTORIA: arrancás con un auto viejo, hacés carreras y misiones por el mundo y gastás lo que ganás en la ciudad.
// Este archivo no dibuja nada: guarda la partida, los precios, las piezas y las reglas de cada actividad.

// ---------- Piezas: cinco calidades por ranura. Los números multiplican los del vehículo
const CALIDAD = ['Gastado', 'De serie', 'Deportivo', 'Competición', 'Prototipo'], COLCAL = ['#8a6a4a', '#8d9399', '#2f6fd0', '#d9a21f', '#c0209a'];
const RANURAS = [
  { id: 'motor', nombre: 'Motor', que: 'Fuerza y velocidad final', precio: [90, 380, 950, 2550, 7500], f: (F, n) => ({ empuje: F.empuje * [.66, .87, 1, 1.15, 1.34][n], velMax: F.velMax * [.70, .87, 1, 1.10, 1.24][n] }) },
  { id: 'turbo', nombre: 'Turbo', que: 'Empujón extra cuando derrapás', precio: [0, 260, 700, 1750, 5100], cal: ['Sin turbo', 'Chico', 'Mediano', 'Grande', 'Doble'], f: (F, n) => ({ turboEmpuje: F.turboEmpuje * [0, .7, 1, 1.3, 1.65][n], turboVel: 1 + (F.turboVel - 1) * [0, .7, 1, 1.15, 1.35][n], turboGasto: F.turboGasto * [12, 1.2, 1, .85, .7][n] }) },
  { id: 'ruedas', nombre: 'Llantas', que: 'Más anchas y livianas: agarran mejor y se hunden menos', precio: [60, 240, 650, 1650, 4600], f: (F, n) => ({ mu: F.mu * [.88, .96, 1, 1.035, 1.07][n], hunde: F.hunde * [1.25, 1.1, 1, .82, .7][n] }) },
  { id: 'susp', nombre: 'Suspensión', que: 'Copia los pozos y aguanta los saltos', precio: [50, 220, 600, 1550, 4300], f: (F, n) => ({ bache: F.bache * [1.5, 1.15, 1, .8, .6][n], balanceo: F.balanceo * [1.7, 1.25, 1, .85, .7][n], despeje: F.despeje * [.85, 1, 1.05, 1.25, 1.4][n] }) },
  { id: 'chasis', nombre: 'Chasis', que: 'Resiste golpes y dobla más parejo', precio: [120, 420, 1100, 2750, 8000], f: (F, n) => ({ inercia: F.inercia * [1.12, 1.03, 1, .96, .92][n], alto: F.alto * [1.1, 1.03, 1, .95, .9][n], velMax: F.velMax * [.97, 1, 1, 1.02, 1.04][n] }) },
  { id: 'freno', nombre: 'Frenos', que: 'Frena antes', precio: [40, 160, 450, 1200, 3450], f: (F, n) => ({ freno: F.freno * [.72, .9, 1, 1.15, 1.32][n] }) }
];
const nomCal = (s, n) => n < 0 ? 'Falta' : RANURAS.find(r => r.id === s).cal?.[n] || CALIDAD[n], RESISTE = [1.5, 1.15, 1, .68, .42];
const ACCESORIOS = [
  { id: 'aleron', nombre: 'Alerón', op: [['Sin alerón', 0], ['Colita', 180], ['Deportivo', 520], ['Doble', 1300]] }, { id: 'luces', nombre: 'Luces', op: [['De fábrica', 0], ['Barra LED', 260], ['Cuatro faros', 480]] },
  { id: 'techo', nombre: 'Techo', op: [['Nada', 0], ['Portaequipaje', 220], ['Toma de aire', 340]] }, { id: 'defensa', nombre: 'Defensa', op: [['Nada', 0], ['De caño', 300], ['Con malacate', 760]] }, { id: 'neon', nombre: 'Luz de abajo', op: [['Nada', 0], ['Azul', 420], ['Verde', 420], ['Violeta', 420]] }
];
const PRECIO_PINTURA = { a: 80, b: 60, ac: 140, cal: 160, c: 40, ll: 90, num: 20 };
const NAFTA = { kart: 1, monster: 1, rally: 1, camion: 1, toro: 1, kumo: 1, monte: 1, pulga: 1, chata: 1, arenero: 1, tolva: 1, retro: 1, palam: 1, volca: 1, topad: 1, aplan: 1, grua: 1, rayo: 1, avispa: 1, flecha: 1 }, esNafta = c => !!NAFTA[c]; // los demás son eléctricos
const CARGA = { nafta: { dura: 520, precio: 130, seg: 5, cap: 50, u: 'L', un: 'litro' }, elec: { dura: 380, precio: 55, seg: 9, cap: 50, u: 'kWh', un: 'kWh' } };
const energiaDe = c => CARGA[esNafta(c) ? 'nafta' : 'elec'];
// catálogo de las concesionarias. Lo que no está acá se consigue ganando o encontrándolo
const CATALOGO = { conce: Object.entries(ECO.autos).map(([k, q]) => [k, q.nuevo]), usados: Object.entries(ECO.autos).filter(([, q]) => q.usado).map(([k, q]) => [k, q.usado]) };
const COMO = { monster: 'Su chasis está perdido en el cañadón colorado.', camion: 'Su chasis quedó en el fondo de la cantera vieja.', drift: 'Se lo ganás a Mecha en un mano a mano.', ...EXO_COMO };
// lo que paga el concesionario. Los ganados o encontrados no se venden: null
const valorDe = a => { const q = ECO.autos[a.c]; if (!q || a.gan) return null; let v = q.nuevo * ECO.vender.auto; for (const r of RANURAS) if (a.p[r.id] > 0) v += r.precio[a.p[r.id]] * ECO.vender.piezaEnAuto; if (a.usado || a.viejo) v = Math.min(v, q.usado * .8 + RANURAS.reduce((s, r) => s + (a.p[r.id] > 0 ? r.precio[a.p[r.id]] * ECO.vender.piezaEnAuto : 0), 0)); return Math.round(v / 10) * 10; };

// ---------- Partida
const HIST0 = { v: 1, plata: 250, fama: 0, sel: 1, num: 2, autos: null, inv: [], hechas: {}, cajas: [], chas: [], gom: [], cad: [], piso: 0, pos: null, dichos: {}, seg: 0 };
const autoNuevo = (id, c, n = 1, mas = {}) => ({ id, c, p: { motor: n, turbo: n, ruedas: n, susp: n, chasis: n, freno: n }, ac: {}, col: {}, ox: 0, e: 1, rot: [0, 0, 0, 0], dm: 0, suc: 0, ...((EXO_PINTA[c] || CALLE_PINTA[c]) ? { col: { ...(EXO_PINTA[c] || CALLE_PINTA[c]) } } : {}), ...mas });
const hist = Guardado.leer('hist', JSON.parse(JSON.stringify(HIST0))); hist.autos ||= (hist.ini = 0, [autoNuevo(1, 'kart', 0, { ox: 1, e: .7, suc: .35, col: { a: '#8c4a2c', b: '#a39a88' }, viejo: 1 })]); const mapaNuevo = () => { if (hist.mapa === 3) return; hist.mapa = 3; hist.pos = null; if (hist.obr?.length) hist.anc = 1; }; mapaNuevo(); // el mapa cambió: arranca en su garage, y los puentes se vuelven a apoyar en el suelo
if (!hist.casa) { hist.casa = 1; const p = hist.pos; if (hist.ini === undefined && p && p.x > -172 && p.x < -118 && p.z > 266 && p.z < 293) hist.pos = { x: -127, z: 297, a: 0 }; } // donde ahora está la casa del abuelo antes no había nada
const CLAVE = { hist: 'hist' }, guardarHist = () => Guardado.escribir(CLAVE.hist, hist); // el modo creativo guarda aparte
function reiniciarHist() { if (Crea.on) return; Tierra.borrarTodo(); for (const k in hist) delete hist[k]; Object.assign(hist, JSON.parse(JSON.stringify(HIST0))); hist.ini = 0; hist.casa = 1; hist.mapa = 3; hist.autos = [autoNuevo(1, 'kart', 0, { ox: 1, e: .7, suc: .35, col: { a: '#8c4a2c', b: '#a39a88' }, viejo: 1 })]; guardarHist(); }
const autoSel = () => hist.autos.find(a => a.id === hist.sel) || hist.autos[0], faltaA = a => RANURAS.filter(r => r.id !== 'turbo' && a.p[r.id] < 0);
const ajusteHist = a => { const cl = CLASES.find(c => c.id === a.c), F = { ...FISICA, ...cl.fis }, o = {}; for (const r of RANURAS) Object.assign(o, r.f({ ...F, ...o }, Math.max(0, a.p[r.id]))); if (!esNafta(a.c)) o.empuje *= 1.07; if (a.ac.aleron) o.trompa = F.trompa * (1 - .006 * a.ac.aleron); if (F.trepa < 1) o.trepa = F.trepa + .06 * Math.max(0, a.p.ruedas) + .035 * Math.max(0, a.p.susp); /* los pesados trepan poco si no están preparados */ const ru = Gemas.auto(a, 'rubi'), kb = Gemas.kg(a); if (ru) { o.turboEmpuje *= 1 + .04 * Math.min(2, ru); o.turboVel = 1 + (o.turboVel - 1) * (1 + .04 * Math.min(2, ru)); } if (kb) { const q = Math.pow(1 + kb / (560 * (cl.masa || 1)), -.6); o.empuje *= q; o.freno *= Math.sqrt(q); } if (a.bl?.m) o.mu *= .93; return o; };
// el óxido se va con mejores piezas y del todo con pintura nueva
const oxidoDe = a => a.pintado ? 0 : clamp(a.ox * (1.1 - RANURAS.reduce((s, r) => s + Math.max(0, a.p[r.id]), 0) / 6 * .42), 0, 1);
const aspecto = (a, base) => ({ ...base, num: a.col.num || (a.viejo ? 57 : base.num), ...(a.col.a ? { a: a.col.a } : {}), ...(a.col.b ? { b: a.col.b } : {}), ...(a.col.ll ? { ll: a.col.ll } : {}), ...(a.col.ac != null ? { pint: ACABADOS[a.col.ac][1] } : {}), ...(a.col.cal ? { cal: a.col.cal, c: a.col.c || a.col.b || base.b } : {}), acc: a.ac, bl: a.bl, pod: a.pod, ox: oxidoDe(a) });
const potencia = a => { const F = { ...FISICA, ...CLASES.find(c => c.id === a.c).fis, ...ajusteHist(a) }; return Math.round((F.empuje / 23 * .4 + F.velMax / 30 * .4 + F.mu / .93 * .2) ** 1.6 * 100); };

// ---------- Compras. Cada función devuelve si se pudo
const pagar = $ => Crea.on || hist.plata >= $ && (hist.plata -= $, true), cobrarH = $ => { if (Crea.on) return; hist.ganado = (hist.ganado || 0) + Math.max(0, $); if (hist.debe > 0 && $ > 0) { const c = Math.min(hist.debe, Math.ceil($ * ECO.gastos.auxilioDeudaRetiene)); hist.debe -= c; $ -= c; cartel(hist.debe ? `Pagaste ${pesos(c)} de la deuda del auxilio` : 'Terminaste de pagar el auxilio', 2.2); } hist.plata += $; };
function comprarPieza(a, s, n) { const r = RANURAS.find(q => q.id === s); if (a.p[s] === n || capituloDe(hist.fama) < Eco.capPieza(n) || !pagar(Eco.pieza(s, n))) return false; if (a.p[s] >= 0 && !(s === 'turbo' && !a.p[s])) hist.inv.push({ s, n: a.p[s] }); a.p[s] = n; guardarHist(); return true; }
function ponerDeInv(a, k) { const q = hist.inv[k]; if (!q) return false; hist.inv.splice(k, 1); if (a.p[q.s] >= 0 && !(q.s === 'turbo' && !a.p[q.s])) hist.inv.push({ s: q.s, n: a.p[q.s] }); a.p[q.s] = q.n; guardarHist(); return true; }
function sacarPieza(a, s) { if (!(a.p[s] >= (s === 'turbo' ? 1 : 0))) return false; hist.inv.push({ s, n: a.p[s] }); a.p[s] = s === 'turbo' ? 0 : -1; guardarHist(); return true; }
function cambiarPieza(a, b, s) { const t = a.p[s]; a.p[s] = b.p[s]; b.p[s] = t; guardarHist(); return true; }
const precioUsada = q => Math.max(10, Math.floor(Math.min(RANURAS.find(r => r.id === q.s).precio[q.n] * ECO.vender.piezaSuelta, (OBJ[`${q.s}_${q.n}`]?.valor ?? 1e9) * ECO.vender.topePiezaPorMateriales) / 10) * 10);
function venderPieza(k) { const q = hist.inv.splice(k, 1)[0]; if (!q) return false; hist.plata += precioUsada(q); guardarHist(); return true; }
function comprarAutoH(c, precio, usado) { if (capituloDe(hist.fama) < Eco.capAuto(c) || !pagar(precio)) return null; const a = autoNuevo(hist.num++, c, usado ? 0 : 1, usado ? { ox: .75, suc: .4, e: .5, usado: 1 } : {}); hist.autos.push(a); guardarHist(); return a; }
function venderAuto(id) { if (hist.autos.length < 2) return false; const i = hist.autos.findIndex(a => a.id === id); if (i < 0 || valorDe(hist.autos[i]) == null || !hist.autos.some(a => a.id !== id && !faltaA(a).length)) return false; hist.plata += valorDe(hist.autos[i]); hist.autos.splice(i, 1); if (hist.sel === id) hist.sel = hist.autos.find(a => !faltaA(a).length).id; guardarHist(); return true; }
const costoArreglo = a => { const K = factorAuto(a), c = a.rot.map(v => v > .04 ? Math.round(K * (25 + 95 * v) * (1 + .3 * Math.max(0, a.p.ruedas)) / 5) * 5 : 0), m = a.dm > .04 ? Math.round(K * (40 + 260 * a.dm) / 10) * 10 : 0; const ch = a.ab?.length ? Math.max(15, Math.round(K * Abolla.hondo(a) * 160 / 5) * 5) : 0; return { ruedas: c, motor: m, chapa: ch, piezas: Math.round((a.sin?.length || 0) * 45 * K / 5) * 5, total: c.reduce((s, v) => s + v, 0) + m + ch + Math.round((a.sin?.length || 0) * 45 * K / 5) * 5 }; };
function arreglar(a, que) { const c = costoArreglo(a), $ = que === 'todo' ? c.total : que === 'motor' ? c.motor : que === 'chapa' ? c.chapa : que === 'piezas' ? c.piezas : c.ruedas[que]; if (!$ || !pagar($)) return false; if (que === 'todo') { a.rot.forEach((v, i) => { if (v >= .7) Gomas.arreglada(a, i); }); a.rot = [0, 0, 0, 0]; a.dm = 0; a.sin = []; a.ab = []; } else if (que === 'chapa') a.ab = []; else if (que === 'motor') a.dm = 0; else if (que === 'piezas') a.sin = []; else { if (a.rot[que] >= .7) Gomas.arreglada(a, que); a.rot[que] = 0; } guardarHist(); return true; }
const precioU = k => (CARGA[k].precio / CARGA[k].cap).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), dec = (v, n = 1) => v.toLocaleString('es-AR', { minimumFractionDigits: n, maximumFractionDigits: n });
const costoLlenar = a => Math.ceil((1 - a.e) * energiaDe(a.c).precio);

// ---------- Roturas: un golpe fuerte daña la rueda que más cerca quedó del choque
const RUEDA = ['delantera izquierda', 'delantera derecha', 'trasera izquierda', 'trasera derecha'];
function golpeHist(a, f, gx, gz, h) { // h: ficha guardada. Devuelve lo que se rompió del todo
  const k = RESISTE[Math.max(0, h.p.chasis)]; let r = null; if (f > 6) { const sn = Math.sin(a.ang), cs = Math.cos(a.ang), ad = gx * sn + gz * cs, iz = gx * cs - gz * sn, i = (ad >= 0 ? 0 : 2) + (iz >= 0 ? 0 : 1), an = h.rot[i]; h.rot[i] = Math.min(1, an + (f - 5) * .035 * k); if (an < .7 && h.rot[i] >= .7) { h.rot[i] = 1; r = `Se rompió la rueda ${RUEDA[i]}`; } if (ad > .4) { const am = h.dm; h.dm = Math.min(1, am + (f - 6) * .016 * k); if (am < .6 && h.dm >= .6) r ||= 'El motor quedó muy golpeado'; } } return r;
}
function caidaHist(a, f, h) { if (f < 13) return null; const i = Math.random() * 4 | 0, an = h.rot[i]; h.rot[i] = Math.min(1, an + (f - 12) * .03 * RESISTE[Math.max(0, h.p.susp)]); if (an < .7 && h.rot[i] >= .7) { h.rot[i] = 1; return `Se rompió la rueda ${RUEDA[i]}`; } return null; }
function gastar(a, h, dt) { const E = energiaDe(h.c), an = h.e; h.e = Crea.on ? 1 : Math.max(0, h.e - dt * (.12 + .88 * a.ctl.gas) * (a.usando ? 1.7 : 1) / E.dura); if (!esNafta(h.c) && a.ctl.freno > .05 && a.vel > 4) h.e = Math.min(1, h.e + dt * a.ctl.freno * a.vel / 14 / E.dura); a.pot = (h.e > 0 ? 1 : .32) * (1 - .38 * h.dm); a.rotas = h.rot; return an > .2 && h.e <= .2 ? 'poco' : an > 0 && h.e <= 0 ? 'nada' : null; }

// ---------- Red de caminos: para trazar recorridos y para el GPS
class Red {
  constructor(caminos) {
    this.X = []; this.Z = []; this.v = []; const g = new Map(), k = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4);
    caminos.forEach((c, q) => { const i0 = this.X.length; c.P.forEach((p, i) => { const n = i0 + i; this.X.push(p.x); this.Z.push(p.z); this.v.push([]); if (i) { this.v[n].push(n - 1); this.v[n - 1].push(n); } const K = k(p.x, p.z); (g.get(K) || g.set(K, []).get(K)).push([n, q]); }); if (!q || c.cerrado) { this.v[i0].push(this.X.length - 1); this.v[this.X.length - 1].push(i0); } });
    const cerca = (x, z, f) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const e of g.get(k(x + a * 4, z + b * 4)) || []) f(e[0], e[1]); };
    let n = 0; caminos.forEach((c, q) => c.P.forEach(p => { const yo = n++; cerca(p.x, p.z, (m, o) => { if (o !== q && Math.hypot(this.X[m] - p.x, this.Z[m] - p.z) < 2.6) this.v[yo].push(m); }); }));
  }
  mas(x, z) { let m = 0, d = 1e9; for (let i = 0; i < this.X.length; i++) { const q = (this.X[i] - x) ** 2 + (this.Z[i] - z) ** 2; if (q < d) { d = q; m = i; } } return m; }
  camino(a, b) { // A* con montículo
    const { X, Z, v } = this, n = X.length, G = new Float32Array(n).fill(1e9), de = new Int32Array(n).fill(-1), Q = [], h = i => Math.hypot(X[i] - X[b], Z[i] - Z[b]), mete = (i, c) => { let k = Q.length; Q.push([c, i]); while (k) { const p = (k - 1) >> 1; if (Q[p][0] <= Q[k][0]) break; [Q[p], Q[k]] = [Q[k], Q[p]]; k = p; } }, saca = () => { const r = Q[0], u = Q.pop(); if (Q.length) { Q[0] = u; let k = 0; for (;;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < Q.length && Q[c][0] < Q[m][0]) m = c; if (m === k) break; [Q[m], Q[k]] = [Q[k], Q[m]]; k = m; } } return r; };
    G[a] = 0; mete(a, h(a)); while (Q.length) { const [c, i] = saca(); if (i === b) break; if (c > G[i] + h(i) + .01) continue; for (const j of v[i]) { const q = G[i] + Math.hypot(X[i] - X[j], Z[i] - Z[j]); if (q < G[j] - .001) { G[j] = q; de[j] = i; mete(j, q + h(j)); } } }
    const r = []; for (let i = b; i >= 0; i = de[i]) r.push(i); return r[r.length - 1] === a ? r.reverse() : [];
  }
  // recorrido por varios puntos: lista de {x, z} cada una unidad, con las esquinas redondeadas
  ruta(pts, cerrada, giro = 7) {
    const L = pts.map(p => this.mas(p[0], p[1])); if (cerrada) L.push(L[0]); let R = []; for (let i = 1; i < L.length; i++) { const c = this.camino(L[i - 1], L[i]); R.push(...(i > 1 ? c.slice(1) : c)); } if (cerrada) R.pop(); let P = R.map(i => ({ x: this.X[i], z: this.Z[i] })); P = P.filter((p, i) => !i || Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z) > .3);
    const n = P.length, e = i => cerrada ? P[((i % n) + n) % n] : P[clamp(i, 0, n - 1)]; for (let r = 0; r < 2; r++) P = P.map((p, i) => { const w = cerrada ? giro : Math.min(giro, i, n - 1 - i); let x = 0, z = 0; for (let k = -w; k <= w; k++) { x += e(i + k).x; z += e(i + k).z; } return { x: x / (2 * w + 1), z: z / (2 * w + 1) }; });
    const O = [], T = cerrada ? [...P, P[0]] : P; let acu = 0; for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], l = Math.hypot(b.x - a.x, b.z - a.z); let t = (1 - acu % 1) % 1; if (i === 1) t = 0; for (; t < l; t++) O.push({ x: lerp(a.x, b.x, t / l), z: lerp(a.z, b.z, t / l) }); acu += l; } return O;
  }
}
// una carrera corre sobre su propio recorrido, pero con el mismo suelo, piedras y barro del mundo
// a campo traviesa: una curva suave por los puntos, sin seguir los caminos
function trazoLibre(pts, cerrada) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), !!cerrada, 'centripetal'); c.arcLengthDivisions = 1200; const n = Math.round(c.getLength()); return c.getSpacedPoints(n).slice(0, cerrada ? n : n + 1).map(v => ({ x: v.x, z: v.z, h: 0 })); }
function vistaDe(pista, red, pts, cerrada, suelta, sup) { const P = suelta ? trazoLibre(pts, cerrada) : red.ruta(pts, cerrada); P.forEach(p => { p.h = pista.altura(p.x, p.z); }); const b = linea(P, cerrada); Object.assign(b, sup ? velocidades(b, 62, 32, 24) : velocidades(b)); return Object.assign(Object.create(pista), b, { dist: undefined, recorrido: true, lim: 2.7 }); }

// ---------- Personajes y capítulos
const GENTE = { Tito: '#d3202b', Rulo: '#3db4ec', Tati: '#a8d820', Colo: '#e3127e', Mecha: '#ffcb1f', Pancho: '#d3202b', Abuelo: '#8c6a4a', Elsa: '#13a08a', Lito: '#7a3fd0' };
const CAPITULOS = [
  { fama: 0, n: 'El fierro del abuelo', dice: [['Tito', 'Tu abuelo estaría contento. Está oxidado, pero arranca. En el mapa tenés marcados el trabajo y las carreras.'], ['Tito', 'Cuando juntes unos pesos pasá por mi taller, en la ciudad. Empezá por las ruedas y el motor.']] },
  { fama: 60, n: 'La liga del pueblo', dice: [['Rulo', '¿Así que ahora corrés en serio? En la costanera y en el pinar no perdonamos.'], ['Elsa', 'Se habla de vos en la ciudad. Tengo encargos mejor pagos.']] },
  { fama: 170, n: 'Jugar con los grandes', dice: [['Mecha', 'Me dijeron que andás rápido. Si me ganás un mano a mano, te llevás mi auto de drift.'], ['Tito', 'Con lo que viene vas a necesitar piezas de competición.']] },
  { fama: 330, n: 'El rey del nevado', dice: [['Pancho', 'La última se corre en el cerro, hasta la nieve. Nadie que arrancó de abajo la ganó nunca.']] }
];
const capituloDe = f => { let c = 0; CAPITULOS.forEach((q, i) => { if (f >= q.fama) c = i; }); return c; };

// ---------- Actividades. x, z: dónde se toma. f: fama que hace falta. $: premio. g: fama que da
const ACTIVIDADES = [
  // carreras: r = puntos por donde pasa, cal = calidad de los autos rivales, niv = qué tan bien corren
  { id: 'c1', t: 'carrera', n: 'Vuelta a la manzana', x: -12, z: -462, f: 0, quien: 'Rulo', dice: 'Tres vueltas al centro, con autos tan viejos como el tuyo.', r: [[-12, -462], [-12, -500], [-12, -528], [44, -528], [44, -476], [44, -424], [-12, -424]], cerrada: 1, v: 3, cal: 0, niv: .1, $: 260, g: 20 },
  { id: 'c2', t: 'carrera', n: 'Salida al campo', x: 100, z: -440, f: 0, quien: 'Tati', dice: 'De la ciudad hasta los saltos, por tierra. El que llega primero cobra.', r: [[100, -440], [116, -322], [128, -268], [-46, 2]], v: 1, cal: 0, niv: .3, $: 320, g: 22 },
  { id: 'c3', t: 'carrera', n: 'La picada', x: 236, z: 540, f: 20, quien: 'Colo', dice: 'Derecho por la pista de aterrizaje. Trescientos metros a fondo, uno contra uno.', r: [[236, 540], [100, 540], [-60, 540]], v: 1, cal: .6, niv: .6, solo: 'Colo', $: 300, g: 14 },
  { id: 'c4', t: 'carrera', n: 'Costanera del embalse', x: -320, z: 372, f: 60, quien: 'Rulo', dice: 'Una vuelta completa al lago. Rápida y con barro si llovió.', r: [[-320, 372], [-520, 340], [-650, 486], [-510, 636], [-310, 584], [-176, 500], [-240, 410]], cerrada: 1, v: 1, cal: .9, niv: .5, $: 700, g: 32 },
  { id: 'c5', t: 'carrera', n: 'Rally del pinar', x: -190, z: -528, f: 60, quien: 'Mecha', dice: 'Dos vueltas entre los pinos, por la picada del monte.', r: [[-262, -556], [-350, -600], [-372, -520], [-462, -370], [-430, -290], [-370, -206], [-292, -170], [-190, -272], [-180, -424], [-180, -520]], cerrada: 1, v: 1, cal: 1, niv: .7, $: 760, g: 34 },
  { id: 'c6', t: 'carrera', n: 'Cañadón colorado', x: -520, z: 330, f: 90, quien: 'Tati', dice: 'Entre paredones de tierra roja. Si te salís, chocás.', r: [[-520, 340], [-610, 196], [-548, 40], [-622, -110], [-540, -238], [-370, -206], [-292, -170]], v: 1, cal: 1.2, niv: .9, $: 900, g: 34 },
  { id: 'c7', t: 'carrera', n: 'Mano a mano con Mecha', x: 44, z: -528, f: 170, quien: 'Mecha', dice: 'Dos vueltas a toda la ciudad. Si ganás, el auto de drift es tuyo.', r: [[44, -528], [-68, -528], [-180, -528], [-180, -476], [-68, -476], [-68, -424], [44, -424], [100, -424], [100, -528]], cerrada: 1, v: 2, cal: 2, niv: 1.2, solo: 'Mecha', $: 600, g: 40, abre: 'drift' },
  { id: 'c8', t: 'carrera', n: 'Travesía de los médanos', x: 252, z: 284, f: 170, quien: 'Pancho', dice: 'Arena de punta a punta, y vuelta por la cordillera.', r: [[252, 284], [392, 356], [470, 500], [570, 500], [604, 410], [600, 250], [652, -30]], v: 1, cal: 1.9, niv: 1.1, $: 1500, g: 44 },
  { id: 'c9', t: 'carrera', n: 'La vuelta grande', x: 0, z: -140, f: 230, quien: 'Rulo', dice: 'Toda la ruta de tierra. Llevá el tanque lleno y un auto sano.', r: [[0, -140], [-190, -272], [-262, -104], [-276, 186], [-90, 312], [112, 226], [252, 284], [282, 152], [136, 66], [-46, 2], [70, -30], [262, -118], [196, -288]], cerrada: 1, v: 1, cal: 2.6, niv: 1.4, $: 2400, g: 56 },
  { id: 'c11', t: 'carrera', n: 'Camino a las minas', x: -292, z: -684, f: 90, quien: 'Colo', dice: 'De los galpones hasta el playón de las minas. Camino de camiones, con piedra suelta.', r: [[-292, -684], [-380, -730], [-480, -770], [-580, -760], [-680, -730], [-812, -704]], v: 1, cal: 1.2, niv: .7, $: 820, g: 30 },
  { id: 'c12', t: 'carrera', n: 'Ruta del desierto', x: 300, z: 862, f: 170, quien: 'Tati', dice: 'Salimos del aeropuerto y cruzamos el desierto entero. Es la más rápida de todas.', r: [[300, 862], [420, 858], [520, 870], [660, 890], [800, 870], [900, 800], [930, 690], [880, 580], [790, 500], [690, 450], [604, 410]], v: 1, cal: 2, niv: 1, $: 1500, g: 40 },
  { id: 'c13', t: 'carrera', n: 'Circuito de las dunas', x: 765, z: 584, f: 60, quien: 'Pancho', suelta: 1, dice: 'Dos vueltas por el medio del desierto, sin camino. Mirá las huellas: en la segunda vuelta la arena ya es otra.', r: [[765, 584], [815, 556], [872, 592], [943, 648], [947, 708], [875, 775], [810, 767], [756, 700], [730, 635]], cerrada: 1, v: 2, cal: 1, niv: .6, $: 850, g: 32 },
  { id: 'c14', t: 'carrera', n: 'La gran travesía', x: 732, z: 782, f: 170, quien: 'Mecha', suelta: 1, dice: 'De una punta a la otra del desierto, por arriba de las dunas grandes. Desinflá un poco las ruedas.', r: [[732, 782], [774, 774], [838, 720], [906, 699], [928, 626], [945, 562], [876, 552], [804, 547], [735, 559], [709, 644]], v: 1, cal: 1.8, niv: 1, $: 1400, g: 40 },
  // solo superautos, todo por asfalto. sup 2: solo monoplazas
  { id: 'sa1', t: 'carrera', sup: 1, n: 'Pique de la autopista', x: 1262, z: 440, f: 170, quien: 'Mecha', dice: 'De Los Talas hasta la curva del sur, a fondo y sin pisar la banquina. Solo para superautos.', r: [[1262, 440], [1236, 800], [1112, 1092], [800, 1190], [395, 1168]], v: 1, cal: 2, niv: 1, $: 1900, g: 36 },
  { id: 'sa2', t: 'carrera', sup: 1, n: 'La vuelta de la autopista', x: -1262, z: 60, f: 330, quien: 'Pancho', dice: 'La autopista entera, pasando por los dos pueblos. Solo para superautos, y el que toca la tierra pierde.', r: [[-1262, 60], [-1262, -440], [-1222, -830], [-760, -1206], [-40, -1190], [800, -1212], [1222, -820], [1262, -60], [1262, 440], [1236, 800], [800, 1190], [0, 1160], [-800, 1196], [-1226, 800], [-1262, 430]], cerrada: 1, v: 1, cal: 2.6, niv: 1.3, $: 3400, g: 50 },
  { id: 'sa3', t: 'carrera', sup: 2, n: 'Gran premio del norte', x: 800, z: -1212, f: 330, quien: 'Colo', dice: 'Monoplazas solamente. Rueda al aire, alerón cargado y quinientos metros para decidir todo.', r: [[800, -1212], [380, -1196], [-40, -1190], [-380, -1196], [-760, -1206], [-1092, -1108], [-1222, -830], [-1262, -440]], v: 1, cal: 3, niv: 1.4, $: 4200, g: 50 },
  { id: 'c10', t: 'carrera', n: 'El rey del nevado', x: 560, z: -280, f: 330, quien: 'Pancho', dice: 'La final. Desde la ruta hasta la cumbre, contra los mejores autos del mundo abierto. Arriba hay nieve: llevá cubiertas de nieve o cadenas.', r: [[560, -280], [660, -130], [652, -30], [628, 10], [607, 53], [466, 170], [324, 34], [466, -70], [560, 34], [466, 100], [420, 34], [474, 24]], v: 1, cal: 3, niv: 1.7, $: 6000, g: 100, final: 1 },
  // de noche, en la ciudad: ganando las tres se consigue el Kumo GT
  { id: 'n1', t: 'carrera', noche: 1, n: 'Nocturna del centro', x: -68, z: -462, f: 90, quien: 'Colo', dice: 'De noche la ciudad es nuestra. Dos vueltas, sin preguntar.', r: [[-68, -462], [-68, -528], [44, -528], [44, -476], [-12, -476], [-12, -424], [-68, -424]], cerrada: 1, v: 2, cal: 1.2, niv: .8, $: 900, g: 24 },
  { id: 'n2', t: 'carrera', noche: 1, n: 'Nocturna de la avenida', x: 100, z: -500, f: 90, quien: 'Mecha', dice: 'La vuelta larga, con las luces de los faroles y nada más.', r: [[100, -500], [100, -580], [-180, -580], [-180, -424], [100, -424]], cerrada: 1, v: 2, cal: 1.7, niv: 1, $: 1200, g: 28 },
  { id: 'n3', t: 'carrera', noche: 1, n: 'La última de la noche', x: -124, z: -500, f: 170, quien: 'Mecha', dice: 'Si ganás esta y las otras dos, el naranja es tuyo.', r: [[-124, -500], [-124, -580], [-12, -580], [-12, -528], [100, -528], [100, -476], [-68, -476], [-68, -424], [-124, -424]], cerrada: 1, v: 2, cal: 2.2, niv: 1.2, $: 1800, g: 34 },
  { id: 'g88', t: 'radar', noche: 1, secreta: 1, n: '¿Y esas luces?', x: 262, z: 536, f: 170, quien: 'Un desconocido', dice: 'Pasá a 60 por la pista de aterrizaje, justo donde brilla. Con un auto bien armado se puede. No preguntes.', a: [-20, 540], v: 60, s: 60, $: 880, g: 30 },
  // encargos
  { id: 'e1', t: 'entrega', n: 'El asado de Lito', x: -68, z: -450, f: 0, quien: 'Lito', dice: 'Llevá la parrilla hasta los saltos antes de que se enfríe el fuego.', a: [-20, 40], s: 95, $: 180, g: 14 },
  { id: 'e2', t: 'entrega', n: 'Huevos de campo', x: 128, z: -290, f: 0, quien: 'Elsa', dice: 'Un maple de huevos a la ciudad. Cada golpe rompe unos cuantos.', a: [-40, -424], s: 80, frag: 1, $: 240, g: 16 },
  { id: 'e3', t: 'entrega', n: 'Repuesto para la avioneta', x: -90, z: 330, f: 40, quien: 'Elsa', dice: 'La avioneta sale en un rato y le falta una pieza. Está en el hangar.', a: [76, 550], s: 62, $: 380, g: 18 },
  { id: 'e4', t: 'entrega', n: 'La torta de cumpleaños', x: -40, z: -580, f: 110, quien: 'Lito', dice: 'De la ciudad a la cantera, sin que se desarme.', a: [592, -520], s: 88, frag: 1, $: 720, g: 24 },
  { id: 'e6', t: 'entrega', n: 'Pierde el avión', x: -40, z: -424, f: 40, quien: 'Elsa', dice: 'Me olvidé el pasaporte en casa y el avión sale en un rato. ¿Me lo llevás al aeropuerto? Queda lejos.', a: [0, 860], s: 200, $: 950, g: 26 },
  { id: 'e5', t: 'entrega', n: 'Agua para el cerro', x: 640, z: 170, f: 200, quien: 'Elsa', dice: 'Hay gente varada en la cumbre del nevado. Llegá rápido.', a: [470, 30], s: 120, $: 1100, g: 32 },
  // juntar cosas
  { id: 'j1', t: 'juntar', n: 'Conos perdidos', x: 20, z: 20, f: 0, quien: 'Tito', dice: 'Se me volaron los conos por la zona de los saltos. Traé los seis.', it: [[0, 60], [50, 80], [90, 30], [70, -10], [20, -40], [-30, 20]], s: 75, $: 200, g: 14 },
  { id: 'j2', t: 'juntar', n: 'Bidones en los médanos', x: 180, z: 262, f: 60, quien: 'Pancho', dice: 'El viento desparramó mis bidones en la arena.', it: [[210, 230], [245, 200], [270, 170], [225, 150], [190, 190], [260, 240]], s: 75, $: 480, g: 22 },
  { id: 'j3', t: 'juntar', n: 'Fósiles del cañadón', x: -560, z: 60, f: 130, quien: 'Elsa', dice: 'El museo busca seis piedras raras entre los paredones.', it: [[-580, 10], [-600, -60], [-625, -120], [-600, -200], [-560, -225], [-590, 100]], s: 90, $: 800, g: 26 },
  // velocidad, saltos y derrapes
  { id: 'r3', t: 'radar', n: 'Despegue', x: -300, z: 878, f: 60, quien: 'Colo', dice: 'La pista larga está libre. Pasá por el medio a 40 o más antes de que baje un avión.', a: [60, 900], v: 40, s: 40, $: 420, g: 18 },
  { id: 'r1', t: 'radar', n: 'El radar del aeródromo', x: 262, z: 552, f: 0, quien: 'Colo', dice: 'Pasá por el radar a 34 o más. Es pista de aterrizaje: aprovechá.', a: [20, 540], v: 34, s: 45, $: 220, g: 14 },
  { id: 'r2', t: 'radar', n: 'Radar de la costanera', x: -500, z: 626, f: 110, quien: 'Colo', dice: 'Ahora a 68, y en tierra.', a: [-330, 595], v: 68, s: 40, $: 650, g: 22 },
  { id: 's1', t: 'salto', n: 'Para la foto', x: 96, z: -30, f: 20, quien: 'Tati', dice: 'Necesito una foto en el aire. Saltá tres metros en la rampa grande.', rampa: 4, m: 3, s: 70, $: 260, g: 16 },
  { id: 's2', t: 'salto', n: 'La rampa del aeródromo', x: 90, z: 590, f: 130, quien: 'Tati', dice: 'Es la más alta de todas. Cinco metros y sos leyenda.', rampa: 13, m: 5, s: 80, $: 900, g: 28 },
  { id: 'd1', t: 'derrape', n: 'Cruzado en la plaza', x: -68, z: -490, f: 40, quien: 'Mecha', dice: 'Sumá 3.000 puntos derrapando por la ciudad, en un minuto.', pts: 3000, s: 60, $: 360, g: 18 },
  { id: 'd2', t: 'derrape', n: 'Lluvia de polvo', x: -400, z: 122, f: 150, quien: 'Mecha', dice: 'Ahora 9.000, donde quieras.', pts: 9000, s: 60, $: 900, g: 28 },
  // persecuciones y trepadas
  { id: 'p1', t: 'caza', n: 'Se llevó la recaudación', x: -124, z: -476, f: 60, quien: 'Tito', dice: 'Ese se va con la plata de la gomería. Tocalo antes de que se escape por el pinar.', r: [[-150, -476], [-180, -476], [-180, -528], [-262, -556], [-450, -616], [-612, -500], [-590, -310]], quienes: 'Colo', cal: .7, niv: .2, s: 85, $: 620, g: 26 },
  { id: 'p2', t: 'caza', n: 'El ladrón de turbos', x: 400, z: 560, f: 230, quien: 'Tito', dice: 'Me robó tres turbos y va para la cordillera. Alcanzalo.', r: [[440, 568], [570, 500], [604, 410], [600, 250], [652, -30], [660, -130], [560, -280]], quienes: 'Tati', cal: 2, niv: .7, s: 95, $: 1400, g: 38, da: { s: 'turbo', n: 3 } },
  { id: 't1', t: 'trepar', n: 'Bandera en el Morro', x: 262, z: -248, f: 60, quien: 'Lito', dice: 'Subí al Morro por donde puedas y bajá con la vista.', a: [184, -190], s: 65, $: 460, g: 20 },
  { id: 't2', t: 'trepar', n: 'La cumbre más alta', x: 800, z: -556, f: 230, quien: 'Pancho', dice: 'Dicen que arriba de todo se escuchan ruidos raros. Subí, mirá y contame.', a: [800, -780], s: 170, $: 1600, g: 36 }
];
const ICONO = { carrera: '#d3202b', entrega: '#13a08a', juntar: '#13a08a', radar: '#7a3fd0', salto: '#7a3fd0', derrape: '#7a3fd0', caza: '#1d63b8', trepar: '#7a3fd0' };
const TIPO = { carrera: 'Carrera', entrega: 'Encargo', juntar: 'Encargo', radar: 'Desafío', salto: 'Desafío', derrape: 'Desafío', caza: 'Persecución', trepar: 'Desafío' };
const disponible = a => hist.fama >= a.f && (!a.noche || !window.Dia || Dia.noche), pendiente = a => disponible(a) && !hist.hechas[a.id];
const objetivo = () => { const l = ACTIVIDADES.filter(pendiente); return l.sort((a, b) => a.f - b.f)[0] || null; };

// ---------- Cajones con repuestos y chasis escondidos
// Cajones: pocos y escondidos. El número arranca en 100 para no pisar los que ya abrió una partida vieja (esos repuestos siguen en el garage)
const CAJAS = [[165, -165], [-136, 109], [-245, 312], [405, -502], [411, 184], [505, 335], [-323, 451], [-680, 90], [-485, -515], [-955, -720], [1030, 635], [-824, 355], [465, -1030], [-730, -35], [915, -810], [-205, -170]].map(([x, z], i) => { const r = azar(900 + i), lejos = Math.hypot(x, z + 200) / 700; return { i: 100 + i, x, z, s: RANURAS[i * 5 % 6].id, n: clamp(1 + (r() * 1.3 + lejos * 1.7 | 0), 1, 3), $: 150 + 50 * (r() * 8 | 0) }; });
const CHASIS = [{ i: 0, c: 'monster', x: -660, z: 70 }, { i: 1, c: 'camion', x: 395, z: -482 }];
function abrirCaja(c) { hist.cajas.push(c.i); hist.inv.push({ s: c.s, n: c.n }); cobrarH(c.$); guardarHist(); }
function tomarChasis(c) { hist.chas.push(c.i); const a = autoNuevo(hist.num++, c.c, -1, { ox: 1, suc: .8, e: .3, gan: 1 }); a.p.turbo = 0; a.p.chasis = 0; hist.autos.push(a); guardarHist(); return a; }

// ---------- Una actividad en curso. cuando(evento) avisa a la pantalla
class Actividad {
  constructor(d, yo, rivales, pista, red) {
    Object.assign(this, { d, yo, pista, t: 0, queda: d.s ?? null, fin: false, gano: false, aviso: null, largada: 0, golpes: 0, sano: 1, i: 0, combo: 0, pts: 0, dura: 0, corte: 0, mult: 1, rivales: [] });
    if (d.t === 'carrera') {
      const V = this.V = vistaDe(pista, red, d.r, d.cerrada, d.suelta, d.sup), n = V.N; this.rivales = rivales; this.meta = d.cerrada ? n * d.v : n - 4; this.PC = Math.max(1, Math.round(this.meta / 90)); this.cadaPC = this.meta / this.PC; this.pc = 1; this.largada = 3.9;
      const g = [...rivales, yo]; g.forEach((a, i) => { a.ubicarEn(V, d.cerrada ? -4 - (g.length - 1 - i) * 3.4 + (g.length - 1) * 0 : 3 + (g.length - 1 - i) * 3.4, i % 2 ? -1.9 : 1.9); a.corre = true; a.fin = 0; a.ultima = false; a.preso = false; }); this.puesto = g.length;
    } else if (d.t === 'caza') { const V = this.V = vistaDe(pista, red, d.r, false); this.rivales = rivales; rivales[0].ubicarEn(V, 14, 0); rivales[0].corre = true; rivales[0].preso = false; }
    else if (d.t === 'rally') {
      const V = this.V = vistaDe(pista, red, d.r, false), n = V.N; this.meta = n - 4; this.PC = Math.max(1, Math.round(this.meta / 90)); this.cadaPC = this.meta / this.PC; this.pc = 1; this.largada = 3.9; yo.ubicarEn(V, 4, 0); yo.corre = true; yo.fin = 0;
      this.T = relojDe(V); this.otros = tiemposRival(d.et.id, this.T, d.et.k || d.k); this.puesto = this.pe = 1; this.dif = 0; this.parcial = Math.max(1, Math.round(this.PC / 3));
    } else if (d.t === 'remolque') { const q = rivales[0], [x, z] = d.q; this.rivales = rivales; q.ubicarEn(pista, 0, 0); Object.assign(q, { x, z, ang: d.ang, vx: 0, vz: 0, w: 0, vy: 0, y: pista.altura(x, z), s: 0, idx: 0, fin: 0, preso: true }); q.pista = pista; this.soga = 0; this.tEng = 0; }
    this.items = d.it ? d.it.map(([x, z]) => ({ x, z, y: pista.altura(x, z), ya: false })) : null;
  }
  get corre() { return this.d.t === 'carrera' || this.d.t === 'rally'; }
  get destino() { const d = this.d; if (d.t === 'remolque' && !this.soga) return this.rivales[0]; if (d.a) return { x: d.a[0], z: d.a[1] }; if (d.t === 'salto') { const s = this.pista.saltos[d.rampa]; return { x: s.x, z: s.z }; } if (this.items) return this.items.filter(q => !q.ya).sort((a, b) => Math.hypot(a.x - this.yo.x, a.z - this.yo.z) - Math.hypot(b.x - this.yo.x, b.z - this.yo.z))[0]; if (d.t === 'caza') return this.rivales[0]; if (this.V) return this.puerta(this.pc); return null; }
  puerta(k) { const s = Math.min(k, this.PC) * this.cadaPC, p = this.V.punto(this.d.cerrada ? s : Math.min(s, this.V.N - 2), 0); return { ...p, y: this.pista.altura(p.x, p.z), fin: k >= this.PC }; }
  // progreso del jugador: solo cuenta entre la puerta anterior y la próxima, así no se puede cortar todo el recorrido
  seguirYo() { const { V, yo } = this, a = Math.floor((this.pc - 1) * this.cadaPC) - 14, b = Math.ceil(this.pc * this.cadaPC) + 3; let m = a, d = 1e9; for (let s = a; s <= b; s++) { if (!this.d.cerrada && (s < 0 || s >= V.N)) continue; const p = V.en(s), q = (p.x - yo.x) ** 2 + (p.z - yo.z) ** 2; if (q < d) { d = q; m = s; } } yo.s = m; yo.idx = m; yo.lat = Math.sqrt(d); const g = this.puerta(this.pc); if (Math.hypot(g.x - yo.x, g.z - yo.z) < 9) { if (this.pc >= this.PC) return true; this.pc++; this.paso1 = true; } return false; }
  terminar(gano, aviso) { this.fin = true; this.gano = gano; if (aviso) this.aviso = aviso; for (const a of [...this.rivales, this.yo]) a.corre = false; }
  paso(dt) {
    this.aviso = null; this.paso1 = false; if (this.fin) return; const { d, yo } = this; if (this.largada > 0) { this.largada -= dt; return; } this.t += dt;
    if (yo.golpe > 4 && !(this.gt > 0)) { this.golpes++; this.gt = .6; if (d.frag) { this.sano = Math.max(0, this.sano - .2 - (yo.golpe > 9 ? .15 : 0)); this.aviso = [this.sano > 0 ? `Cuidado: queda sano el ${Math.round(this.sano * 100)} %` : 'Se rompió todo', 1.6, 'aviso']; if (this.sano <= 0) return this.terminar(false, this.aviso); } } this.gt = (this.gt || 0) - dt;
    if (this.queda != null) { this.queda -= dt; if (this.queda <= 0 && !(d.t === 'derrape' && this.combo)) { this.queda = 0; if (d.t === 'derrape') this.cerrarCombo(); if (!this.fin) return this.terminar(false, ['Se acabó el tiempo', 2, 'aviso']); } }
    const cerca = (p, r) => Math.hypot(p.x - yo.x, p.z - yo.z) < r;
    if (d.t === 'carrera') {
      const llego = this.seguirYo(); for (const a of this.rivales) if (!a.fin && a.s >= this.meta) a.fin = this.t; const o = [...this.rivales, yo].sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.s - a.s); this.puesto = o.indexOf(yo) + 1; this.orden = o;
      if (llego) { yo.fin = this.t; this.puesto = this.rivales.filter(a => a.fin).length + 1; this.terminar(this.puesto === 1, [this.puesto === 1 ? '¡Ganaste!' : `Llegaste ${this.puesto}.º`, 2, this.puesto <= 3 ? 'bien' : '']); }
    } else if (d.t === 'rally') {
      const llego = this.seguirYo(), f = this.otros[0], T = this.T, fr = T[clamp(Math.round(yo.s), 0, T.length - 1)] / T[T.length - 1]; if (this.paso1 && !llego && (this.pc - 1) % this.parcial === 0 && this.PC - this.pc > 1) { const e = this.t - f.t * fr; this.dif = e; this.aviso = [`${e < 0 ? '−' : '+'}${Math.abs(e).toFixed(1).replace('.', ',')} con ${f.n}`, 1.8, e < 0 ? 'bien' : 'aviso']; }
      if (llego) { this.pe = this.otros.filter(o => o.t < this.t).length + 1; this.terminar(this.pe === 1); }
    } else if (d.t === 'remolque') this.tirar(dt); else if (d.t === 'entrega' || d.t === 'trepar') { if (cerca(this.destino, 6)) this.terminar(true, [d.t === 'trepar' ? '¡Llegaste arriba!' : '¡Entregado!', 2, 'bien']); }
    else if (d.t === 'juntar') { for (const q of this.items) if (!q.ya && cerca(q, 3.2)) { q.ya = true; this.i++; const f = this.items.length - this.i; if (!f) this.terminar(true, ['¡Los juntaste todos!', 2, 'bien']); else this.aviso = [`Faltan ${f}`, 1, 'bien']; } }
    else if (d.t === 'radar') { const v = Math.abs(yo.vel) * 2.1; if (cerca(this.destino, 9)) { this.v = Math.max(this.v || 0, v); if (v >= d.v) this.terminar(true, [`¡${Math.round(v)} km/h!`, 2, 'bien']); this.en = true; } else if (this.en) { this.en = false; this.aviso = [`Pasaste a ${Math.round(this.v)}. Hacen falta ${d.v}`, 2, 'aviso']; this.v = 0; } }
    else if (d.t === 'salto') { if (yo.aire > .1) { this.vu ||= { x: yo.x, z: yo.z }; } else if (this.vu && yo.piso) { const l = Math.hypot(yo.x - this.vu.x, yo.z - this.vu.z) / 6; const p = Math.hypot(this.vu.x - this.destino.x, this.vu.z - this.destino.z) < 30; this.vu = null; if (p && l > 1) { if (l >= d.m) this.terminar(true, [`¡${l.toFixed(1).replace('.', ',')} metros!`, 2.2, 'bien']); else this.aviso = [`${l.toFixed(1).replace('.', ',')} metros. Hacen falta ${String(d.m).replace('.', ',')}`, 1.8, 'aviso']; } } }
    else if (d.t === 'derrape') {
      const b = Math.abs(Math.atan2(yo.lado, Math.max(.1, yo.vel))) * 57.3, v = Math.hypot(yo.vel, yo.lado), va = yo.piso && v > 5 && b > 8 && yo.vel > 0 && b < 80; if (yo.golpe > 3) { this.combo = this.dura = 0; this.mult = 1; }
      if (va) { this.corte = 0; this.dura += dt; this.mult = Math.min(4, 1 + Math.floor(this.dura / 1.3)); this.combo += Math.min(1.5, b / 26) * v * dt * 25; } else if (this.combo && (this.corte += dt) > .75) this.cerrarCombo(); if (this.queda <= -5) this.cerrarCombo();
      if (!this.fin && this.pts + this.combo * this.mult >= d.pts) { this.cerrarCombo(); }
    } else if (d.t === 'caza') { const q = this.rivales[0]; if (Math.hypot(q.x - yo.x, q.z - yo.z) < q.clase.radio + yo.clase.radio + 1.1 && Math.abs(q.y - yo.y) < 1.6) { q.preso = true; this.terminar(true, ['¡Lo agarraste!', 2, 'bien']); } else if (q.s >= this.V.N - 6) this.terminar(false, ['Se escapó', 2, 'aviso']); }
  }
  cerrarCombo() { this.pts += this.combo * this.mult; this.combo = this.dura = this.corte = 0; this.mult = 1; if (this.pts >= this.d.pts && !this.fin) this.terminar(true, ['¡Qué derrape!', 2, 'bien']); }
  // la soga va de tu cola a la trompa del encajado. Tira solo cuando está estirada, y con un tirón muy fuerte se corta
  tirar(dt) {
    const { yo, d } = this, q = this.rivales[0], A = cabo(yo, -1), B = cabo(q, 1), dx = A[0] - B[0], dz = A[2] - B[2], l = Math.hypot(dx, dz) || .01; this.cabos = [...A, ...B, LSOGA]; this.tensa = 0;
    if (!this.soga) { const v = Math.hypot(yo.vx, yo.vz); this.tEng = l < LSOGA * .92 && v < 3 ? this.tEng + dt : 0; if (this.tEng > .7) { this.soga = 1; this.tEng = 0; this.aviso = ['¡Enganchado! Salí despacio y tirá parejo', 2.4, 'bien']; } else if (l < LSOGA && v < 9 && !this.dijo) { this.dijo = 1; this.aviso = ['Frená adelante de su trompa para enganchar la soga', 2.4]; } return; }
    const vr = ((yo.vx - q.vx) * dx + (yo.vz - q.vz) * dz) / l; if (vr > 11 && l - LSOGA > .25) { this.soga = 0; this.dijo = 1; this.aviso = ['Se cortó la soga: demasiado tirón. Volvé a engancharlo', 2.6, 'aviso']; return; }
    this.tensa = tironea(q, yo, B, A, 1, 1, dt); tironea(yo, q, A, B, -1, .62, dt); if (Math.hypot(q.x - d.a[0], q.z - d.a[1]) < 8) { this.soga = 0; this.terminar(true, ['¡Afuera! Lo salvaste', 2.4, 'bien']); }
  }
  // cómo maneja cada rival en una actividad
  pensar(a, nivel, dt) {
    if (this.d.t === 'remolque') { const c = this.cabos, e = c && this.soga ? envolver(Math.atan2(c[0] - c[3], c[2] - c[5]) - a.ang) : 0; Object.assign(a.ctl, { giro: clamp(e * 1.6, -1, 1), gas: this.soga && this.tensa > .1 ? .35 : 0, freno: 0, mano: this.soga ? 0 : 1, turbo: false }); a.directo = false; return; }
    if (a.preso || a.fin || this.largada > 0) { Object.assign(a.ctl, { gas: 0, freno: a.vel > 1 ? .7 : 0, mano: a.vel > 1 ? 0 : 1, giro: 0, turbo: false }); if (a.fin && a.vel > 1 && this.d.cerrada) { a.pensar(this.rivales, NIVELES_H[0], null, dt); a.ayuda = .5; } return; }
    a.pensar([...this.rivales, this.yo], nivel, this.d.t === 'carrera' ? this.yo : null, dt); if (this.d.t === 'caza') { const l = Math.hypot(a.x - this.yo.x, a.z - this.yo.z); a.ayuda = nivel.v * (l < 40 ? .82 : .68); }
  }
  premio() { // plata y fama según cómo salió; repetir algo ya hecho paga mucho menos
    const d = this.d, ya = hist.hechas[d.id]; let k = this.gano ? 1 : 0; if (this.corre && !d.solo) k = [1, .6, .35, .12, .06, .03][this.puesto - 1] ?? 0; if (d.frag) k *= .5 + .5 * this.sano;
    const paso = this.corre && !d.solo ? this.puesto <= 3 : this.gano, PU = ECO.premios.puestos, mejora = ya && this.corre && !d.solo && ya.p > this.puesto ? k - PU[ya.p - 1] : 0, plata = Math.round(d.$ * Math.max(mejora, k * Eco.parte(d)) / 10) * 10, fama = paso && !ya ? (this.corre && this.puesto > 1 ? Math.round(d.g * .7) : d.g) : ya && ya.p > 1 && this.puesto === 1 ? Math.round(d.g * .3) : 0, c0 = capituloDe(hist.fama);
    if (ya && !mejora) Eco.anotar(d); cobrarH(plata); hist.fama += fama; const r = { plata, fama, paso, primera: paso && !ya }; if (paso) hist.hechas[d.id] = { p: Math.min(ya?.p ?? 9, this.corre ? this.puesto : 1) };
    if (this.gano && d.da && !ya) { hist.inv.push({ ...d.da }); r.da = d.da; } if (this.gano && d.abre && !hist.autos.some(a => a.c === d.abre)) { hist.autos.push(autoNuevo(hist.num++, d.abre, 2, { gan: 1 })); r.abre = d.abre; } r.exo = exoGanado();
    const c1 = capituloDe(hist.fama); if (c1 > c0) r.cap = c1; if (d.final && this.gano && !hist.termino) { hist.termino = 1; r.final = true; } guardarHist(); return r;
  }
}
const NIVELES_H = [{ v: .8, c: .72, goma: .05, turbo: false, malo: .3 }];
