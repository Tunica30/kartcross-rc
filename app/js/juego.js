// JUEGO: estados, carrera, cámaras, pantallas.
const $ = id => document.getElementById(id);
const NIVELES = [
  { n: 'Tranqui', malo: .3, pifia: 1.5, v: .80, c: .72, goma: .08, turbo: false }, { n: 'Pareja', malo: .7, v: .94, c: .91, goma: .04, turbo: true }, { n: 'Picante', malo: 1, pifia: .6, v: 1, c: 1, goma: .015, turbo: true }
];
const op = Guardado.leer('op', { auto: 0, pista: 0, nivel: 0, vueltas: 3, estab: 1, cam: 0, vol: .7, volMotor: .6, sens: .4, manejo: 0, clima: 0, cal: 3, veh: 0, mezcla: 1, modo: 0, roturas: 1, noche: 0 });
if (!op.v3) { op.v3 = 1; op.cal = 3; Guardado.escribir('op', op); } // la 0.3 arranca en la mejor calidad
// Las opciones y el volante se conservan entre versiones. Si es la primera vez con esta, se avisa y la fuerza no pasa de 35 %
const estrena = op.version !== VERSION, venia = !!localStorage.getItem('kc.op') && estrena;
const FUERZA_V = '1.1', fzNueva = estrena && (op.fuerzaV || op.version) !== FUERZA_V; if (estrena) { op.version = VERSION; op.fuerzaV = FUERZA_V; Guardado.escribir('op', op); if (fzNueva && Mando.ffb.fuerza > .35) { Mando.ffb.fuerza = .35; Mando.guardarFfb(); } }
if (!PISTAS[op.pista] || PISTAS[op.pista].abierto || PISTAS[op.pista].cancha) op.pista = 0; if (!CLASES[op.veh] || !tieneExo(CLASES[op.veh])) op.veh = 0; if (!AUTOS[op.auto] || !tieneAuto(op.auto)) op.auto = 0;
// Lo que se corre ahora: en carrera y contrarreloj sale del menú; en campeonato, de la fecha que toca
const ses = { pista: 0, clima: 0, vueltas: 3, nivel: 0, noche: 0 };
if (!DESAFIOS[op.desa]) op.desa = 0; if (!LOCOS[op.loco]) op.loco = 0; let loco = null;
let desa = null; const marcas = Guardado.leer('desafios', {}), claseMia = () => op.modo === 4 ? CLASES.find(c => c.id === DESAFIOS[op.desa].veh) : op.modo === 5 ? CLASES.find(c => c.id === profe.veh) || CLASES[0] : CLASES[op.veh];
const ajusteMio = () => { const c = claseMia(); if (op.modo === 4) return {}; const o = ajusteDe(c, op.modo === 5 ? null : AUTOS[op.auto]); return op.modo === 5 ? { ...o, ...mejorasDe(c, { ...FISICA, ...c.fis, ...o }) } : o; };
const cambiaMundo = () => { armarSesion(); return PISTAS[ses.pista] !== pista.def || ses.noche !== pista.noche && !(!ses.noche && !pista.noche) || ses.noche === 2 && Dia.de !== op.modo; };
function armarSesion() {
  Crea.perfil();
  ses.box = op.modo === 0 && op.vueltas === VUELTAS_BOX; ses.niv = null;
  if (op.modo === 2) { const c = copa(), f = c.fechas[Math.min(camp.fecha, c.fechas.length - 1)]; Object.assign(ses, { pista: PISTAS.findIndex(q => q.id === f[0]), clima: f[1], vueltas: c.vueltas, nivel: c.nivel, noche: f[2] || 0 }); }
  else if (op.modo === 5) { const e = EVENTOS[profe.sel] || EVENTOS[0]; Object.assign(ses, { pista: PISTAS.findIndex(q => q.id === e.pista), clima: e.clima, vueltas: e.v, nivel: 0, noche: e.noche || 0, box: !!e.box, niv: nivelMezcla(e.niv) }); }
  else if (op.modo === 6) Object.assign(ses, { pista: op.loco === 0 ? op.pista : PISTAS.findIndex(q => q.id === (op.loco === 1 ? 'cancha' : 'campo')), clima: op.clima, vueltas: Infinity, nivel: op.nivel, noche: op.noche });
  else if (op.modo === 7 || op.modo === 8) Object.assign(ses, { pista: PISTAS.findIndex(q => q.abierto), clima: 3, vueltas: Infinity, nivel: 0, noche: 2 });
  else if (op.modo === 4) Object.assign(ses, { pista: PISTAS.findIndex(q => q.id === DESAFIOS[op.desa].pista), clima: 0, vueltas: Infinity, nivel: 0, noche: 0 });
  else if (op.modo === 3) Object.assign(ses, { pista: PISTAS.findIndex(q => q.abierto), clima: op.clima, vueltas: Infinity, nivel: op.nivel, noche: op.noche ? 1 : 2 });
  else Object.assign(ses, { pista: op.pista, clima: op.clima, vueltas: op.modo === 1 ? Infinity : op.vueltas, nivel: op.nivel, noche: op.noche });
}
const records = Guardado.leer('records', {});
const guardar = () => Guardado.escribir('op', op);
const tiempo = t => !isFinite(t) || t <= 0 ? '–:––.––' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

const lienzo = $('lienzo'), ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.NoToneMapping; ren.info.autoReset = false;
const cam = new THREE.PerspectiveCamera(60, 1, .1, 900);
let calidad = Math.min(devicePixelRatio || 1, 2);
function medida() { ren.setPixelRatio(calidad); ren.setSize(innerWidth, innerHeight, false); const b = ren.getDrawingBufferSize(new THREE.Vector2()); post?.medir(b.x, b.y); cam.aspect = innerWidth / innerHeight; encuadre(); }
function encuadre() { if (estado === 'local' && innerWidth > 760) cam.setViewOffset(innerWidth, innerHeight, -innerWidth * .19, 0, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }

let post = null, estado = 'menu', pista, mundo, autos = [], yo, reloj = 0, semaforo = 0, luces = -1, camAng = 0, empujon = 0, tMenu = 0, plano, ganadores = 0, camP = new THREE.Vector3(), mirar = new THREE.Vector3(), sacude = 0;
const TIEMPOS = [['Despejado', 'despejado'], ['Nublado', 'nublado'], ['Lluvia', 'lluvia'], ['Cambiante', 'nublado']];
let proxClima = 0, trafico = null, gente = null;
const CAMS = ['Detrás', 'A bordo', 'Tarima de pilotos'];

function cargarPista() { const viejos = mundo?.borrar(); autos.forEach(a => a.modelo.borrar()); autos = []; armarSesion(); pista = PISTAS[ses.pista].abierto ? crearCampo(PISTAS[ses.pista]) : crearPista(PISTAS[ses.pista]); pista.noche = ses.noche; Dia.on = false; if (ses.noche === 2) { Dia.iniciar(); Dia.de = op.modo; } mundo = crearMundo(pista, ren, op.cal, ses.noche); post.u.uExp.value = ses.noche ? 1.62 : 1.22; Sonido.ambiente(pista.def.lugar || 'patio'); plano = planito(); armarAutos(); mundo.esc.userData.preparar = compilar; const tM = performance.now(); ponerClima(); climaDe = mundo; trafico = pista.abierto && (op.modo === 3 || AV.on) && !op.sinTransito ? new Transito(pista, mundo.esc, op.cal, AV.red ||= new Red(pista.caminos)) : null; gente = trafico && R.mod.genteA ? new Gente(pista, mundo.esc, op.cal) : null; if (trafico) trafico.golpeado = () => { if (AV.on) AV.decir('Tito', 'Le diste a un auto de la calle. Ojo que esos no son de carrera, y el golpe también lo paga el tuyo.', 'transito'); };  if (pista.abierto) precalentar(); Tardo.mat = performance.now() - tM; if (viejos) { mundo.esc.traverse(o => { for (const m of [].concat(o.material || [])) viejos.delete(m); }); viejos.forEach(m => m.dispose()); } }
// Antes de largar dibuja algunos cuadros completos con el auto ya a la vista, así los primeros segundos no van a los saltos
function preparado() { if (preparado.de === mundo || !post) return; preparado.de = mundo; const g = ren.getContext(), px = new Uint8Array(4); for (let i = 0; i < 3; i++) { pintar(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); } cuadros = lentos = 0; }
// Mundo abierto: dibuja una vez todo lo que existe, en chiquito, para que nada se prepare recién al verlo (eso trababa la entrada a la ciudad)
let calorG = null;
function compilar() { // manda a preparar todos los materiales juntos: la placa los hace en paralelo
  const rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType }), c = new THREE.PerspectiveCamera(60, 1, .1, 2000); calorG = AV.on && pista.abierto ? Pie.calor() : null; ren.setRenderTarget(rt); ren.compile(mundo.esc, c); ren.setRenderTarget(null); rt.dispose(); calorG?.removeFromParent();
}
function precalentar() {
  const e = mundo.esc, q = [], rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: op.cal ? 4 : 0 }), c = new THREE.PerspectiveCamera(60, 1, .1, 2000), v = new Set(), oc = [], ca = calorG || (AV.on ? Pie.calor() : null), tx = t => { if (t?.isTexture && !t.isRenderTargetTexture && t.image && !v.has(t)) { v.add(t); ren.initTexture(t); } };
  calorG = null; if (ca && !ca.parent) e.add(ca);
  e.traverse(o => { if (o.userData.teja) return; if (!o.visible && !o.isLight) { oc.push(o); o.visible = true; } if (!o.material) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { for (const k in m) tx(m[k]); for (const k in m.uniforms || {}) tx(m.uniforms[k].value); } if (o.frustumCulled) { q.push(o); o.frustumCulled = false; } });
  const f = yo?.modelo.grupo.position || new THREE.Vector3(); c.position.set(f.x, f.y + 4, f.z + 8); c.lookAt(f); c.updateMatrixWorld(); mundo.bosque.calor = true; ren.setRenderTarget(rt); ren.compile(e, c); ren.render(e, c); mundo.bosque.calor = false; for (const o of q) o.frustumCulled = true; for (const o of oc) o.visible = false; ca?.removeFromParent(); ren.setRenderTarget(null); rt.dispose();
}
let climaDe = null; // el mundo que ya tiene el clima puesto: al largar no se rehace
function ponerClima() { armarSesion(); if (PISTAS[ses.pista].techo) ses.clima = 0; mundo.fijar(AV.on ? 'despejado' : TIEMPOS[ses.clima][1], true); proxClima = AV.on ? 110 : 25; }
const EQUIPOS = [{ a: '#3cb4ec', b: '#f6f1e6' }, { a: '#d5202a', b: '#22252b' }];
function armarAutos() {
  loco = null;
  autos.forEach(a => { mundo.esc.remove(a.modelo.grupo); a.modelo.borrar(); });
  Auxilio.quitar(); Rotos.limpiar(); Efectos.limpiar(); Roturas.sueltos.forEach(q => q.g.removeFromParent()); Roturas.sueltos = []; if (pista.abierto) Sueltos.olvidar(); else Sueltos.limpiar(); quitarFantasma(); cinta = null; if (AV.on) { AV.quitar(); AV.armar(); AV.estrenar(); grilla(); const p = hist.pos || pista.ciudad.puntos.cochera; Object.assign(yo, { x: p.x, z: p.z, ang: p.a ?? Math.PI, y: pista.altura(p.x, p.z) }); AV.faltantes(); yo.dibujar(0); return; } AV.quitar();
  const rivales = op.modo === 1 || op.modo === 4 || Fut.si ? [] : AUTOS.map((_, i) => i).filter(i => i < 6 && i !== op.auto).slice(0, 5), mia = claseMia(), fut = op.modo === 6 && op.loco === 1, dy = { ...pintar_(AUTOS[op.auto], mia), ...(fut ? EQUIPOS[0] : {}) };
  autos = rivales.map((i, n) => new Auto(fut ? { ...AUTOS[i], ...EQUIPOS[n < 2 ? 0 : 1] } : AUTOS[i], PILOTOS[n], false, op.modo === 5 || op.mezcla ? CLASES_B[(Math.max(0, CLASES_B.indexOf(mia)) + n + 1) % CLASES_B.length] : mia)); yo = new Auto(dy, 'Vos', true, mia, ajusteMio()); autos.push(yo);
  autos.forEach((a, i) => { mundo.esc.add(a.modelo.grupo); a.mania = Math.sin(i * 2.7) * .7; }); mundo.esc.userData.autos = autos.map(a => a.modelo.grupo); mundo.esc.userData.ref = autos; mundo.esc.userData.yo = yo; autos.forEach(a => { if (a !== yo) a.per = PERSONAS[a.nombre]; if (ses.noche === 1 && a.modelo.faro) a.modelo.faro.emissiveIntensity = 9; }); grilla();
}
function quitarFantasma() { const f = Fantasma.auto; if (f) { f.modelo.grupo.removeFromParent(); f.modelo.borrar(); Fantasma.auto = null; } }
// El fantasma se arma con la mejor vuelta guardada para esta pista, este vehículo y este clima
function armarFantasma() {
  quitarFantasma(); if (op.modo !== 1) return; Fantasma.cargar(Fantasma.clave(PISTAS[ses.pista], CLASES[op.veh], ses.clima)); if (!Fantasma.dato) return;
  const d = AUTOS[Fantasma.dato.d] || AUTOS[0], a = new Auto(d, 'Fantasma', false, CLASES[op.veh]); volverTransparente(a.modelo); a.ubicarEn(pista, 0, 0); a.modelo.grupo.visible = false; mundo.esc.add(a.modelo.grupo); Fantasma.auto = a;
}
function grilla() { mundo.reiniciar(); Roturas.arreglar(autos, mundo.esc); Choque.limpiar(); autos.forEach((a, i) => { a.ubicarEn(pista, pista.abierto ? (a === yo ? -3 : (i + .6) * pista.N / 6) : -4.5 - i * 3.5, pista.abierto && a === yo ? 0 : i % 2 ? -2.1 : 2.1); a.hu = null; a.ctl = { giro: 0, gas: 0, freno: 0, mano: 0, turbo: false }; a.ayuda = 1; a.auto = 0; a.modelo.uSucio.value = .08; }); camAng = yo.ang; }

// ---------- Mundo abierto: banderines escondidos, saltos medidos y mapa
const M6 = 6; // una unidad del juego son unos 17 cm
const Explora = {
  d: Guardado.leer('campo', { ban: [], salto: 0 }), zona: '', vuelo: null, agua: 0,
  get tiene() { return this.d.ban.length; },
  empezar() { this.vuelo = null; this.zona = ''; this.n = pista.banderas.length; pista.banderas.forEach((b, i) => { mundo.campo.ban[i].visible = !this.d.ban.includes(i); }); },
  paso(dt) {
    for (const b of pista.banderas) if (!this.d.ban.includes(b.i) && Math.hypot(b.x - yo.x, b.z - yo.z) < 3.4 && Math.abs(yo.y - b.y) < 4) { this.d.ban.push(b.i); Guardado.escribir('campo', this.d); mundo.campo.ban[b.i].visible = false; Sonido.meta(); cartel(this.tiene === this.n ? '¡Encontraste todos los banderines!' : `¡Banderín! ${this.tiene} de ${this.n}`, 2.2, 'bien'); }
    if (yo.aire > .12) { this.vuelo ||= { x: yo.x, z: yo.z, y: yo.y, t: 0 }; this.vuelo.t = yo.aire; }
    else if (this.vuelo && yo.piso) { const v = this.vuelo, l = Math.hypot(yo.x - v.x, yo.z - v.z) / M6; this.vuelo = null; if (v.t > .45 && l > 1) { const re = l > this.d.salto + .05; if (re) { this.d.salto = l; Guardado.escribir('campo', this.d); } cartel(`${re ? '¡Salto récord! ' : 'Salto de '}${l.toFixed(1).replace('.', ',')} metros`, 1.7, re ? 'bien' : ''); } }
    if (yo.ahogado) { yo.ahogado = false; this.vuelo = null; cartel('Muy hondo: te sacamos del agua', 2.2, 'aviso'); }
    const z = pista.comarca(yo.x, yo.z); if (z !== this.zona) { const pri = !this.zona; this.zona = z; if (!pri && z !== 'El campo') cartel(z, 1.6); }
  },
  mapa() { // relieve pintado una sola vez; el programa ya lo trae hecho
    if (this.plano) return this.plano; if (R.mapa) return this.plano = R.mapa; const n = pista.W, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), P = pista, D = P.def, col = q => { const k = new THREE.Color(q); return [Math.sqrt(k.r) * 255, Math.sqrt(k.g) * 255, Math.sqrt(k.b) * 255]; }, C = [col(D.pasto[1]), col('#d9b98c'), col(D.arena), col(D.roca), col('#8d8f94'), col('#dfe7f0')], ag = col('#3f86a8'), av = col('#9cc6c4'), ba = col(D.barro);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i - n / 2, z = j - n / 2, h = P.altura(x, z), s = clamp(1 + (P.altura(x - 1, z - 1) - h) * -.38, .45, 1.5), w = P.zonaEn(0, { x, z }), q = w ? w.tipo === 'agua' ? (w.nivel - h < .45 ? av : ag) : Math.hypot(x - w.x, z - w.z) < w.r ? ba : C[0] : C[P.suelo(x, z)], o = (j * n + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = q[k] * (w ? 1 : s); im.data[o + 3] = 255; if (q === C[0]) { const Z = Bioma.lee(x, z), T = [[190, 160, 92], [78, 88, 46], null, [66, 92, 46]]; for (const e of [0, 1, 3]) if (Z[e] > 0) for (let k = 0; k < 3; k++) im.data[o + k] = lerp(im.data[o + k], T[e][k] * s, Z[e] * .9); const hu = P.humedo(x, z) * Z[1]; for (let k = 0; k < 3; k++) im.data[o + k] = lerp(im.data[o + k], [74, 56, 36][k] * s, hu * .85); } if (h > Bioma.nieve(x, z) && !w && q !== C[1] && q !== C[4]) { im.data[o] = 232 * s; im.data[o + 1] = 238 * s; im.data[o + 2] = 246 * s; } else if (q === C[0] || q === C[3]) { const k = P.colorado(x, z) * .85; if (k > 0) { im.data[o] = lerp(im.data[o], 190 * s, k); im.data[o + 1] = lerp(im.data[o + 1], 96 * s, k); im.data[o + 2] = lerp(im.data[o + 2], 58 * s, k); } } } g.putImageData(im, 0, 0); g.translate(n / 2, n / 2); for (const p of P.ciudad.L) if (p.w && p.m && p.m !== 'autoE') { g.save(); g.translate(p.x, p.z); g.rotate(-p.r); g.fillStyle = p.neg ? NEGOCIOS[p.neg].c : '#e9e2d3'; g.fillRect(-p.w / 2, -p.d / 2, p.w, p.d); g.strokeStyle = '#4d4a45'; g.lineWidth = .8; g.strokeRect(-p.w / 2, -p.d / 2, p.w, p.d); g.restore(); } return this.plano = c;
  },
  marcas(g, k) { // en coordenadas del mundo; k = tamaño de un punto
    for (const b of pista.banderas) if (!this.d.ban.includes(b.i)) { g.beginPath(); g.moveTo(b.x, b.z); g.lineTo(b.x, b.z - 9 * k); g.lineTo(b.x + 6 * k, b.z - 6.5 * k); g.lineTo(b.x, b.z - 4 * k); g.closePath(); g.fillStyle = '#ffd21f'; g.strokeStyle = '#15171c'; g.lineWidth = 1.6 * k; g.stroke(); g.fill(); }
    for (const a of autos) { g.save(); g.translate(a.x, a.z); g.rotate(-a.ang + Math.PI); g.beginPath(); const r = (a === yo ? 6.5 : 4) * k; g.moveTo(0, -r * 1.3); g.lineTo(r * .85, r); g.lineTo(0, r * .55); g.lineTo(-r * .85, r); g.closePath(); g.fillStyle = a.d.a; g.strokeStyle = a === yo ? '#fff' : '#15171c'; g.lineWidth = 2.4 * k; g.stroke(); g.fill(); g.restore(); }
  },
  hud() {
    $('puesto').hidden = false; $('puesto').className = 'grande cuenta'; $('puesto').textContent = `${this.tiene}/${this.n}`; $('vuelta').textContent = 'banderines encontrados'; $('tVuelta').textContent = this.zona || 'El campo'; $('tMejor').textContent = this.d.salto ? `Mejor salto ${this.d.salto.toFixed(1).replace('.', ',')} m` : ''; $('dif').textContent = '';
    if (!op.mapaFijo) { let c = null, m = 1e9; for (const b of pista.banderas) if (!this.d.ban.includes(b.i)) { const d = Math.hypot(b.x - yo.x, b.z - yo.z); if (d < m) { m = d; c = b; } } return Radar.dibujar((g, k) => this.marcas(g, k), c); }
    const g = $('mini').getContext('2d'), e = 1.25; g.clearRect(0, 0, 400, 290); g.save(); g.beginPath(); g.roundRect(2, 2, 396, 286, 16); g.clip(); g.fillStyle = '#6b6457'; g.fillRect(0, 0, 400, 290); g.translate(200, 145); g.scale(e, e); g.translate(-yo.x, -yo.z); g.drawImage(plano, -pista.W / 2, -pista.H / 2, pista.W, pista.H); this.marcas(g, 1.5 / e); g.restore();
    let c = null, m = 1e9; for (const b of pista.banderas) if (!this.d.ban.includes(b.i)) { const d = Math.hypot(b.x - yo.x, b.z - yo.z); if (d < m) { m = d; c = b; } }
    if (c && (Math.abs(c.x - yo.x) * e > 185 || Math.abs(c.z - yo.z) * e > 130)) { const a = Math.atan2(c.z - yo.z, c.x - yo.x), k = Math.min(178 / Math.abs(Math.cos(a) || .01), 123 / Math.abs(Math.sin(a) || .01)); g.save(); g.translate(200 + Math.cos(a) * k, 145 + Math.sin(a) * k); g.rotate(a); g.beginPath(); g.moveTo(14, 0); g.lineTo(-9, 11); g.lineTo(-9, -11); g.closePath(); g.fillStyle = '#ffd21f'; g.strokeStyle = '#15171c'; g.lineWidth = 3; g.stroke(); g.fill(); g.restore(); }
  },
  grande() { const g = $('mapaG').getContext('2d'); const e = 720 / pista.W; g.save(); g.clearRect(0, 0, 720, 720); g.scale(e, e); g.translate(pista.W / 2, pista.H / 2); g.drawImage(plano, -pista.W / 2, -pista.H / 2, pista.W, pista.H); g.font = '700 38px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; for (const c of COMARCAS) { g.lineWidth = 9; g.strokeStyle = '#15171ccc'; g.strokeText(c.n, clamp(c.x, -590, 590), c.z + 46); g.fillStyle = '#fff'; g.fillText(c.n, clamp(c.x, -590, 590), c.z + 46); } this.marcas(g, 3.4); g.restore(); }
};

function largar() {
  $('novedad').hidden = true;  Sonido.iniciar(); autos.forEach((q, i) => { q.modelo.grupo.visible = true; q.conBat = ses.box; q.numB = i; q.totalV = ses.vueltas; q.fin = 0; q.limB = null; }); grilla(); Est.vuelo = null; yo.golpes = 0; yo.peor = 0; yo.pasoBox = false; avisoBat = -99; if (climaDe !== mundo) ponerClima(); climaDe = null; armarFantasma(); cinta = new Cinta(autos.length); premio = null; Fantasma.rec = null; avisoPista = SUELO.mojado > .35 ? 1 : 0; reloj = 0; avisoBarro = -9; semaforo = 3.9; luces = -1; ganadores = 0; estado = 'largada'; if (post) post.u.uBar.value = 0; mostrar('hud'); encuadre(); ponerCam(1, true); preparado(); $('semaforo').className = pista.abierto ? '' : 'ver'; $('hud').classList.toggle('libre', !!pista.abierto); $('puesto').className = 'grande'; $('hud').classList.toggle('desafio', op.modo === 4); $('hud').classList.toggle('bat', !!yo.conBat || AV.on); $('hud').classList.toggle('hist', AV.on); $('pTurbo').textContent = ''; $('hud').classList.toggle('gira', !!pista.abierto && op.modo !== 4 && op.modo !== 6 && !op.mapaFijo); $('hTabla').innerHTML = ''; desa = null; if (op.modo === 4) { cinta = null; desa = new Desafio(op.desa, yo, pista); camAng = yo.ang; ponerCam(1, true); $('semaforo').className = 'ver'; mundo.campo?.ban.forEach(b => { b.visible = false; }); marcar3d(); } else if (op.modo === 6) empezarLoco(); else if (AV.on) { AV.empezar(); $('hud').classList.add('libre'); } else if (pista.abierto) { estado = 'carrera'; cinta = null; Explora.empezar(); cartel(`Encontrá los ${pista.banderas.length} banderines`, 3); } document.activeElement?.blur(); Relator.callar(); Relator.empezar(op.modo); ponerMusica();
}
function mostrar(q) { for (const p of ['menu', 'mando', 'pausa', 'final', 'taller', 'opciones', 'repe', 'pintura', 'garage', 'logros', 'editor', 'neg', 'teclado']) $(p).hidden = p !== q; if (q !== 'hud') $('hRes').hidden = true; $('hud').hidden = !(q === 'hud' || q === 'final'); document.body.classList.toggle('corriendo', q === 'hud'); if (q !== 'hud') $('cartel').className = 'grande'; }
function irMenu() { if (Dia.on) Dia.guardar(); if (AV.on) { AV.act = null; AV.quieto = false; guardarHist(); } estado = 'menu'; $('semaforo').className = ''; Relator.callar(); Musica.para('menu'); quitarFantasma(); Menu.dejar(); grilla(); mostrar('menu'); encuadre(); pintarMenu(); }
function pausar(si) { if (si) { volverA = estado; estado = 'pausa'; mostrar('pausa'); const hi = AV.on, ab = op.modo === 3 || hi; $('pausa').classList.toggle('hist', hi); $('mapaL').hidden = $('mapaT').hidden = $('grua').hidden = !hi; AV.botonCad(hi); AV.botonAire(hi); Auxilio.boton(); if (Crea.on) $('auxB').hidden = true; if (hi) $('grua').textContent = `Volver a la ciudad en grúa (${pesos(AV.costoGrua())})`; $('mapaG').hidden = !ab; $('verRepe2').hidden = ab || op.modo === 4 || op.modo === 6; $('reiniciar').hidden = hi && !AV.act; $('reiniciar').textContent = hi ? 'Abandonar' : ab ? 'Volver al punto de partida' : 'Largar de nuevo'; Crea.panel(); if (hi) AV.mapaG(); else if (ab) Explora.grande(); $('seguir').focus({ preventScroll: true }); $('pausa').scrollTop = $('crea').scrollTop = 0; } else { estado = volverA; mostrar(estado === 'fin' ? 'final' : 'hud'); } }
let sintiendo = 0, pisoAnt = 'tierra', avisoPista = 0, volverA = 'carrera', avisoBat = -99, avisoBarro = -9, cinta = null, premio = null, resultado = null;
function cartel(t, seg = 1.6, clase = '') { const c = $('cartel'); c.textContent = t; c.className = 'grande ver ' + clase; clearTimeout(cartel.t); cartel.t = setTimeout(() => { c.className = 'grande'; }, seg * 1000); }

const orden = () => [...autos].sort((a, b) => (a.fin && b.fin) ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.s - a.s);

// ---------- Desafíos
let flecha3 = null;
function marcar3d() { // baliza sobre el próximo barrial
  if (flecha3 && flecha3.parent !== mundo.esc) flecha3 = null; const b = desa?.meta; if (!b) { if (flecha3) flecha3.visible = false; return; }
  if (!flecha3) { flecha3 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.4, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#ff9d00', emissiveIntensity: .7, roughness: .4 })); flecha3.castShadow = true; mundo.esc.add(flecha3); }
  flecha3.visible = !desa.fin; flecha3.position.set(b.x, pista.altura(b.x, b.z) + 8 + Math.sin(performance.now() * .004) * .6, b.z); flecha3.rotation.y = performance.now() * .002;
}
function terminarDesafio() {
  estado = 'fin'; Sonido.meta(); const { d, total } = desa, ant = marcas[d.id]; desa.record = total != null && total > 0 && (ant == null || (d.mas ? total > ant : total < ant)); if (desa.record) { marcas[d.id] = total; Guardado.escribir('desafios', marcas); }
  desa.med = total ? medallaDe(d, total) : -1; if (desa.med === 2) Est.uno('oros', d.id); setTimeout(() => logro(Est.revisar()), 2200); if (desa.med >= 0) cartel(`¡Medalla de ${MEDALLAS[desa.med]}!`, 1.6, 'bien'); setTimeout(() => { if (estado === 'fin') { mostrar('final'); pintarFinal(); $('revancha').focus(); } }, 1700);
}
function finalDesafio() {
  const { d, total, med, record } = desa; $('resultado').textContent = med >= 0 ? `Medalla de ${MEDALLAS[med]}` : 'Sin medalla'; $('siguiente').hidden = true; $('revancha').hidden = $('copaTexto').hidden = false; const sig = med < 2 ? med + 1 : -1;
  $('copaTexto').innerHTML = `${medallero(med)}${total ? `Hiciste ${d.fmt(total)}. ` : 'No llegaste a completarlo. '}${record ? '¡Es tu mejor marca!' : marcas[d.id] != null ? `Tu mejor marca es ${d.fmt(marcas[d.id])}.` : ''}${sig >= 0 ? `<br>Para la de ${MEDALLAS[sig]}: ${d.fmt(d.metas[sig])}${d.mas ? '' : ' o menos'}.` : ''}`;
}
const medallero = m => `<span class="meds">${MEDALLAS.map((n, i) => `<i class="${n}${i <= m ? ' si' : ''}" title="${n}"></i>`).join('')}</span>`;
function pintarDesafios() {
  $('oDesa').innerHTML = DESAFIOS.map((d, i) => `<button type="button" data-v="${i}" aria-pressed="${i === op.desa}">${d.nombre}${medallero(medallaDe(d, marcas[d.id]))}</button>`).join('');
  const d = DESAFIOS[op.desa], v = marcas[d.id]; $('dDesa').innerHTML = `${d.texto} Se corre con: ${CLASES.find(c => c.id === d.veh).nombre}.<br>${MEDALLAS.map((n, i) => `${n[0].toUpperCase() + n.slice(1)}: ${d.fmt(d.metas[i])}`).join(' · ')}${v != null ? `<br><b>Tu mejor marca: ${d.fmt(v)}</b>` : ''}`;
}
function hudDesafio() {
  const D = desa, d = D.d, p = $('puesto'); p.hidden = false; p.className = 'grande cuenta'; $('dif').className = 'grande gana'; const mej = marcas[d.id]; $('tMejor').textContent = mej != null ? `Mejor ${d.fmt(mej)}` : `Bronce: ${d.fmt(d.metas[0])}`;
  if (d.id === 'derrape') { p.textContent = Math.round(D.total).toLocaleString('es-AR'); $('vuelta').textContent = 'puntos'; $('tVuelta').textContent = tiempo(Math.max(.001, 60 - D.t)); $('dif').textContent = D.combo > 20 ? `+${Math.round(D.combo * D.mult).toLocaleString('es-AR')}${D.mult > 1 ? `  x${D.mult}` : ''}` : ''; }
  else if (d.id === 'salto') { p.textContent = `${Math.min(3, D.intento + (D.quieto ? 0 : 1))}/3`; $('vuelta').textContent = 'intento'; $('tVuelta').textContent = D.saltos.length ? `${coma(Math.max(...D.saltos))} m` : '0,0 m'; $('dif').textContent = D.saltos.map(l => coma(l)).join('  '); }
  else { p.textContent = `${Math.min(5, D.va)}/5`; $('vuelta').textContent = 'barriales'; $('tVuelta').textContent = tiempo(Math.max(.001, D.t)); $('dif').textContent = ''; }
  const g = $('mini').getContext('2d'); g.clearRect(0, 0, 400, 290); if (!pista.abierto) { g.drawImage(plano, 0, 0); g.beginPath(); g.arc(200 + yo.x * 1.95, 145 + yo.z * 1.95, 11, 0, 7); g.fillStyle = yo.d.a; g.fill(); g.lineWidth = 5; g.strokeStyle = '#15171c'; g.stroke(); return; }
  const e = 1.6, m = D.meta || (d.id === 'salto' ? SALTOS[RAMPA_D] : null); g.save(); g.beginPath(); g.roundRect(2, 2, 396, 286, 16); g.clip(); g.fillStyle = '#6b6457'; g.fillRect(0, 0, 400, 290); g.translate(200, 145); g.scale(e, e); g.translate(-yo.x, -yo.z); g.drawImage(plano, -pista.W / 2, -pista.H / 2, pista.W, pista.H); if (m) { g.beginPath(); g.arc(m.x, m.z, 6, 0, 7); g.fillStyle = '#ffd21f'; g.strokeStyle = '#15171c'; g.lineWidth = 2; g.fill(); g.stroke(); } g.translate(yo.x, yo.z); g.rotate(-yo.ang + Math.PI); g.beginPath(); g.moveTo(0, -8); g.lineTo(5, 6); g.lineTo(-5, 6); g.closePath(); g.fillStyle = yo.d.a; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fill(); g.restore();
}

// ---------- Progreso: estadísticas, logros, boxes y plata
function logro(l) { if (!l) return; const e = $('logro'); e.innerHTML = `<b>${l.n}</b>${l.t}`; e.className = 'ver'; Sonido.luz(true); clearTimeout(logro.t); logro.t = setTimeout(() => { e.className = ''; }, 4200); }
function progresar(dt) {
  if (yo.golpe > 3) yo.golpes++; if (op.modo !== 4) logro(Est.paso(yo, dt)); if (loco) return; if (pista.abierto) { Est.max('banderines', Explora.tiene); return; }
  if (autos.length > 1 && yo.vuelta >= 1) yo.peor = Math.max(yo.peor, orden().indexOf(yo) + 1);
  if (!yo.conBat) return; if (yo.cargando) { yo.pasoBox = true; if (!yo.arreglado && yo.modelo.piezas.some(p => p.fuera || p.dano > .3)) { Roturas.arreglar([yo], mundo.esc); cartel('Auto arreglado', 1.4, 'bien'); } yo.arreglado = true; } else yo.arreglado = false;
  if (yo.bat < .3 && reloj - avisoBat > 25) { avisoBat = reloj; cartel(yo.bat < BAT_BAJA ? 'Sin batería casi no tirás: entrá a boxes' : 'Batería baja: pará en el rectángulo amarillo', 3, 'aviso'); }
}
let cobro = null;
function anotarFin() {
  const p = orden().indexOf(yo) + 1, g = p === 1, D = Est; if (autos.length > 1) Relator.decir(op.modo === 2 && resultado?.fecha.termino && resultado.fecha.puesto === 1 ? 'copa' : g ? 'gane' : p <= 3 ? 'podio' : 'perdi', 3, 0); cobro = null; D.suma('carreras'); if (!pista.def.mia) D.uno('pistas', pista.def.id); else D.max('propias', 1); D.uno('autos', yo.clase.id); if (p <= 3) D.suma('podios');
  if (g) { D.suma('ganadas'); if (!ses.niv && ses.nivel === 2 || ses.niv && EVENTOS[profe.sel].niv >= 1.7) D.suma('picante'); if (!yo.golpes) D.suma('limpias'); if (yo.peor >= autos.length) D.suma('remontadas'); if (ses.noche) D.suma('noches'); if (SUELO.mojado > .5) D.suma('lluvias'); if (yo.pasoBox) D.suma('boxes'); }
  if (op.modo === 2 && resultado?.fecha.termino && resultado.fecha.puesto === 1) D.suma('copas'); if (op.modo === 5) { cobro = { ...cobrar(profe.sel, p), puesto: p }; if (cobro.fin) D.suma('final'); } D.guardar(); setTimeout(() => logro(D.revisar()), 1800);
}
function pintarProfe() {
  $('plata').textContent = pesos(profe.plata); $('eventos').innerHTML = EVENTOS.map((e, i) => { const b = profe.ev[i], ab = abierto(i); return `<button type="button" data-i="${i}" aria-pressed="${i === profe.sel}" ${ab ? '' : 'disabled'}><span>${i + 1}. ${e.n}<small>${PISTAS.find(q => q.id === e.pista).corto}, ${e.v} vueltas${e.noche ? ', de noche' : ''}${e.clima === 2 ? ', con lluvia' : e.clima === 3 ? ', clima cambiante' : ''}${e.box ? ', con boxes' : ''}</small></span><b>${b ? b + '.º' : ab ? pesos(e.premio) : 'Cerrada'}</b></button>`; }).join('');
  const m = profe.mej[profe.veh] || {}, n = Object.values(m).reduce((a, b) => a + b, 0); $('dProfe').textContent = `Corrés con ${claseMia().nombre}${n ? `, con ${n} ${n > 1 ? 'mejoras' : 'mejora'}` : ' de fábrica'}. Terminá entre los tres primeros para abrir la fecha siguiente.`; $('eventos').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
}
function pintarGarage() {
  $('plata2').textContent = pesos(profe.plata); $('gAutos').innerHTML = CLASES_B.map(c => { const t = profe.autos.includes(c.id), p = PRECIOS[c.id]; return `<button type="button" data-v="${c.id}" aria-pressed="${c.id === profe.veh}" ${t || profe.plata >= p ? '' : 'disabled'}>${c.corto || c.nombre}<small>${t ? 'Es tuyo' : pesos(p)}</small></button>`; }).join('');
  const m = profe.mej[profe.veh] || {}; $('gMejoras').innerHTML = MEJORAS.map(q => { const n = m[q.id] || 0, lleno = n >= TOPE_MEJORA; return `<div class="mej"><span><b>${q.nombre}</b><small>${q.que}</small></span><i class="niv">${[0, 1, 2].map(k => `<u class="${k < n ? 'si' : ''}"></u>`).join('')}</i><button type="button" class="suave" data-m="${q.id}" ${lleno || profe.plata < COSTO_MEJORA[n] ? 'disabled' : ''}>${lleno ? 'Al máximo' : pesos(COSTO_MEJORA[n])}</button></div>`; }).join('');
}
function pintarPintura() {
  const c = claseMia(), p = pintura[c.id] || {}, d = pintar_(AUTOS[op.auto], c), fila = (id, l, v) => { $(id).innerHTML = l.map(q => `<button type="button" data-c="${q}" aria-label="Color ${q}" aria-pressed="${(v || '').toLowerCase() === q}"><i style="background:${q}"></i></button>`).join('') + `<label title="Otro color"><input type="color" value="${v || '#ffffff'}" data-id="${id}"></label>`; };
  $('tPintura').textContent = c.nombre; fila('pA', COLORES, d.a); fila('pB', COLORES, d.b); fila('pC', COLORES, d.c || d.b); fila('pLl', LLANTAS, d.ll || c.llanta || '#e9e9e4'); $('pAc').innerHTML = ACABADOS.map((a, i) => `<button type="button" data-v="${i}" aria-pressed="${p.ac === i}">${a[0]}</button>`).join(''); $('pCal').innerHTML = CALCOS.map((a, i) => `<button type="button" data-v="${i}" aria-pressed="${(p.cal || 0) === i}">${a}</button>`).join(''); $('pNumA').value = d.num; $('bPC').hidden = !p.cal;
}
function cambiarPintura(k, v) { const c = claseMia(); (pintura[c.id] ||= {})[k] = v; Guardado.escribir('pintura', pintura); Est.d.pintados = 1; Menu.cambio(); pintarPintura(); }
function pintarLogros() {
  const n = Est.d.log ||= {}, d = Est.d, k = v => Math.round(v || 0).toLocaleString('es-AR'); LOGROS.forEach(l => { if (!n[l.id] && l.si(d)) n[l.id] = 1; }); $('nLogros').textContent = `${LOGROS.filter(l => n[l.id]).length} de ${LOGROS.length}`; $('lLogros').innerHTML = LOGROS.map(l => `<div class="${n[l.id] ? 'si' : ''}"><b>${l.n}</b><small>${l.t}</small></div>`).join('');
  $('lEst').innerHTML = [['Carreras', k(d.carreras)], ['Ganadas', k(d.ganadas)], ['Podios', k(d.podios)], ['Tiempo jugado', hhmm(d.seg || 0)], ['Distancia', `${coma((d.metros || 0) / 1000)} km`], ['Derrapando', `${k(d.derrape)} m`], ['Derrape más largo', `${coma(d.derrapeLargo || 0)} s`], ['Velocidad máxima', `${k(d.vel)} km/h`], ['Saltos', k(d.saltos)], ['Salto más largo', `${coma(d.salto || 0)} m`], ['Trompos', k(d.trompos)], ['Tiempo en el barro', hhmm(d.barro || 0)], ['Atajos usados', k(d.atajos)], ['Piezas perdidas', k(d.piezas)], ['Plata ganada', pesos(profe.ganado || 0)]].map(([a, b]) => `<li>${a}<b>${b}</b></li>`).join('');
}

// ---------- Modos locos
const recL = Guardado.leer('locos', {}); let pelota = null, faro3 = null;
const marcaLoco = () => { const r = recL[LOCOS[op.loco].id]; return r ? op.loco === 0 ? ` La ganaste ${r} ${r > 1 ? 'veces' : 'vez'}.` : op.loco === 1 ? ` Ganaste ${r} ${r > 1 ? 'partidos' : 'partido'}.` : ` Tu récord: los cinco en ${tiempo(r)}.` : ''; };
function empezarLoco() {
  cinta = null; mundo.campo?.ban.forEach(b => { b.visible = false; }); autos.forEach(a => { a.fuera = false; a.modelo.grupo.visible = true; }); loco = Fut.si ? Fut.armar() : new [Eliminacion, Futbol, Persecucion][op.loco](yo, autos, pista); camAng = yo.ang; ponerCam(1, true); $('semaforo').className = 'ver'; $('hud').classList.add('desafio');
  if (loco.b && pelota?.parent !== mundo.esc) { pelota = new THREE.Group(); const g = new THREE.Box3(); for (const { geo, m } of R.mod.pelota) { geo.computeBoundingBox(); g.union(geo.boundingBox); } const c = g.getCenter(new THREE.Vector3()), t = g.getSize(new THREE.Vector3()).y / 2; for (const { geo, m } of R.mod.pelota) { const x = new THREE.Mesh(geo, material(m)); x.castShadow = x.receiveShadow = true; x.position.copy(c).negate(); const e = new THREE.Group(); e.scale.setScalar(loco.b.R / t); e.add(x); pelota.add(e); } mundo.esc.add(pelota); }
  if (op.loco === 2) { if (yo.modelo.sirena == null) { const s = yo.modelo.sirena = new THREE.Group(); [[-.2, '#1450ff'], [.2, '#ff1a1a']].forEach(([x, c]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.3, .16, .2), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1, roughness: .3 })); m.position.x = x; s.add(m); }); s.position.set(0, yo.clase.techo + .02, -.15); yo.modelo.chasis.add(s); } cartel('Alcanzalos y tocalos', 2.4); }
}
function dibujarLoco(dt) {
  const L = loco; if (L.b && pelota) { const b = L.b, v = Math.hypot(b.vx, b.vz); pelota.position.set(b.x, b.y, b.z); if (v > .1) pelota.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(b.vz / v, 0, -b.vx / v), v * dt / b.R)); if (b.golpe > 2.5) { Sonido.golpe(Math.min(9, b.golpe * .55) * clamp(1 - Math.hypot(b.x - yo.x, b.z - yo.z) / 70, .15, 1), true); if (b.golpe > 7) mundo.estallar(b.x, b.y - b.R, b.z, 4, 3); } b.golpe = 0; if (L.gol) { Relator.decir(L.gol.e ? 'golellos' : L.gol.mio ? 'golmio' : 'golnos', 3, 0); L.gol.e ? Sonido.luz(false) : Sonido.meta(); mundo.estallar(b.x, b.y, b.z, 30, 9); if (L.gol.mio) { Est.suma('goles'); logro(Est.revisar()); } L.gol = null; } if (L.saco) { L.saco = false; camAng = yo.ang; ponerCam(1, true); } }
  if (L.agarro) { L.agarro = false; Sonido.luz(true); if (!L.fin) Relator.decir('atrapado', 2, 3); Est.suma('presos'); }
  if (yo.modelo.sirena) { const f = Math.floor(performance.now() / 130) % 2; yo.modelo.sirena.children.forEach((m, i) => { m.material.emissiveIntensity = i === f ? 9 : .3; }); }
  const o = L.b ? L.b : L.cerca?.(); if (faro3 && faro3.parent !== mundo.esc) faro3 = null; if (!o) { if (faro3) faro3.visible = false; return; } if (!faro3) { faro3 = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.2, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#ffd21f', emissive: '#ff9d00', emissiveIntensity: .7, roughness: .4 })); mundo.esc.add(faro3); } faro3.visible = true; faro3.position.set(o.x, o.y + (L.b ? 3 : 4) + Math.sin(performance.now() * .005) * .25, o.z); faro3.rotation.y = performance.now() * .002;
}
function terminarLoco() {
  estado = 'fin'; Sonido.meta(); if (!loco.gol) setTimeout(() => Relator.decir(loco?.gano ? 'gane' : 'perdi', 3, 0), 900); const id = LOCOS[op.loco].id; loco.record = false; if (loco.gano) { if (id === 'caza') { loco.record = !recL.caza || loco.usado < recL.caza; if (loco.record) recL.caza = loco.usado; } else recL[id] = (recL[id] || 0) + 1; Guardado.escribir('locos', recL); Est.uno('locos', id); } setTimeout(() => logro(Est.revisar()), 2000);
  setTimeout(() => { if (estado === 'fin') { mostrar('final'); pintarFinal(); $('revancha').focus(); } }, 2300);
}
function finalLoco() {
  const L = loco; if (!L) return; $('siguiente').hidden = true; $('revancha').hidden = $('copaTexto').hidden = false; const n = L.presos?.length;
  $('resultado').textContent = L.id === 'elim' ? (L.gano ? '¡Ganaste!' : `Quedaste ${L.puesto}.º`) : L.id === 'futbol' ? `${L.gano ? '¡Ganaron' : 'Perdieron'} ${L.goles[L.yo.eq]} a ${L.goles[1 - L.yo.eq]}${L.gano ? '!' : ''}` : L.gano ? '¡Los cinco!' : `${n} de 5`;
  $('copaTexto').textContent = L.id === 'elim' ? (L.gano ? 'Eliminaste a los cinco rivales.' : 'Te alcanzó la cuenta regresiva en el último lugar.') : L.id === 'futbol' ? (L.mios ? `Metiste ${L.mios} ${L.mios > 1 ? 'goles' : 'gol'}.` : 'Esta vez no metiste goles.') : L.gano ? `Tardaste ${tiempo(L.usado)}.${L.record ? ' ¡Es tu récord!' : ` Tu récord es ${tiempo(recL.caza)}.`}` : 'Se te escaparon por la ruta. Cortar camino por el campo ayuda.';
}
function hudLoco() {
  const L = loco, p = $('puesto'); p.hidden = false; p.className = 'grande cuenta'; $('dif').className = 'grande pierde'; $('dif').textContent = ''; $('tMejor').textContent = '';
  if (L.id === 'elim') { const v = L.orden(), i = v.indexOf(yo); p.textContent = `${i + 1}.º`; $('vuelta').textContent = `de ${L.vivos().length}`; $('tVuelta').textContent = `${Math.max(0, Math.ceil(L.t))} s`; $('tMejor').textContent = L.ultimo ? `Último: ${L.ultimo.nombre}` : ''; if (L.ultimo === yo && !L.fin) $('dif').textContent = 'Vas último'; }
  else if (L.id === 'futbol') { p.textContent = `${L.goles[0]} - ${L.goles[1]}`; $('vuelta').textContent = L.red ? `Sos ${yo.eq ? 'rojo' : 'celeste'}` : 'Celestes y rojos'; $('tVuelta').textContent = L.previa ? 'Calentando' : L.oro ? 'Gol de oro' : tiempo(Math.max(.001, L.t)).slice(0, -3); }
  else { p.textContent = `${L.presos.length}/5`; $('vuelta').textContent = 'atrapados'; $('tVuelta').textContent = tiempo(Math.max(.001, L.t)).slice(0, -3); const q = L.cerca(); $('tMejor').textContent = q ? `${q.nombre} a ${Math.round(Math.hypot(q.x - yo.x, q.z - yo.z) / 6)} m` : ''; }
  const g = $('mini').getContext('2d'); g.clearRect(0, 0, 400, 290); const punto = (x, z, r, c, w = 3) => { g.beginPath(); g.arc(x, z, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = w; g.strokeStyle = '#15171c'; g.stroke(); };
  if (L.b) { const e = 3.4, C = CANCHA; g.save(); g.translate(200, 145); g.scale(e, e); g.fillStyle = '#8a6038e8'; g.strokeStyle = '#fff'; g.lineWidth = .8; g.beginPath(); g.roundRect(-C.A, -C.B, C.A * 2, C.B * 2, C.r); g.fill(); g.stroke(); g.beginPath(); g.moveTo(0, -C.B); g.lineTo(0, C.B); g.stroke(); g.fillStyle = '#3cb4ec'; g.fillRect(-C.A - 3, -C.G, 3, C.G * 2); g.fillStyle = '#d5202a'; g.fillRect(C.A, -C.G, 3, C.G * 2); g.restore(); for (const a of autos) punto(200 + a.x * e, 145 + a.z * e, a === yo ? 11 : 8, a.d.a, a === yo ? 5 : 3); punto(200 + L.b.x * e, 145 + L.b.z * e, 8, '#fff'); return; }
  if (L.id === 'elim') { g.drawImage(plano, 0, 0); for (const a of L.vivos()) punto(200 + a.x * 1.95, 145 + a.z * 1.95, a === yo ? 11 : 8, a.d.a, a === yo ? 5 : 3); return; }
  const e = .95; g.save(); g.beginPath(); g.roundRect(2, 2, 396, 286, 16); g.clip(); g.fillStyle = '#6b6457'; g.fillRect(0, 0, 400, 290); g.translate(200, 145); g.scale(e, e); g.translate(-yo.x, -yo.z); g.drawImage(plano, -pista.W / 2, -pista.H / 2, pista.W, pista.H); g.restore(); for (const a of L.r) if (!a.preso) punto(clamp(200 + (a.x - yo.x) * e, 14, 386), clamp(145 + (a.z - yo.z) * e, 14, 276), 9, a.d.a); g.save(); g.translate(200, 145); g.rotate(-yo.ang + Math.PI); g.beginPath(); g.moveTo(0, -13); g.lineTo(8, 9); g.lineTo(-8, 9); g.closePath(); g.fillStyle = yo.d.a; g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.fill(); g.restore();
}

function pasoCarrera(dt) {
  const correr = estado !== 'largada';
  for (const a of autos) {
    if (a.fuera && a !== yo || AV.on && !AV.vivos.includes(a)) continue; const nv = ses.niv || NIVELES[ses.nivel]; if (AV.on && a !== yo) { AV.pensar(a, dt); trafico?.esquivar(a); } else if (loco?.pensar) { if (!a.humano) loco.pensar(a, nv, dt); } else if (!a.humano || a.fin) a.pensar(loco ? loco.vivos() : autos, a.humano ? NIVELES[0] : ses.niv || NIVELES[ses.nivel], a.humano || yo.fin ? null : yo, dt);
    Choque.frenar(a, dt); a.paso(dt, correr && !(AV.on && AV.act?.largada > 0));
    if (!correr) continue;
    if (pista.abierto || loco) continue;
    const v = Math.floor(a.s / pista.N); // vueltas empezadas, contando cruces de la línea
    a.ultima = v + 1 >= ses.vueltas;
    if (v + 1 > a.vuelta) {
      if (a.vuelta > 0 && !a.fin) {
        const t = reloj - a.inicioVuelta; a.ultima = t; a.mejor = Math.min(a.mejor, t);
        if (a === yo) alCompletar(t);
        if (a.vuelta >= ses.vueltas) { a.fin = reloj; ganadores++; if (a === yo) terminar(); }
      }
      a.vuelta = v + 1; a.inicioVuelta = reloj; if (a === yo && op.modo === 1) Fantasma.empezar(v * pista.N);
    }
  }
  chocarAutos(loco?.fuera ? loco.vivos() : AV.on ? AV.vivos : autos); if (trafico && correr) trafico.chocar(AV.on ? AV.vivos : autos); if (AV.on && correr) { Auxilio.chocar(); AV.sub(dt); }
  if (loco && correr) { loco.paso(dt); if (loco.aviso) { cartel(...loco.aviso); loco.aviso = null; const q = loco.oro && loco.espera <= 0 && !loco.fin ? 'oro' : loco.n && loco.ultimo === yo ? 'cuenta' : null; if (q) Relator.decir(q, 2, 15); } if (loco.salio) { const a = loco.salio; if (!loco.fin) Relator.decir('afuera', 2, 5); loco.salio = null; mundo.estallar(a.x, a.y, a.z, 16, 6); if (a !== yo) { a.modelo.grupo.visible = false; a.y = -60; } } if (loco.fin && estado === 'carrera') terminarLoco(); }
  if (correr && op.modo === 1) Fantasma.grabar(yo, reloj - yo.inicioVuelta);
}
function alCompletar(t) {
  if (op.modo === 1) {
    const antes = Fantasma.dato?.t, mejora = Fantasma.cerrar(yo, t, op.auto); cartel(mejora ? `${antes ? '¡Mejor vuelta! ' : 'Primera vuelta '}${tiempo(t)}` : `${tiempo(t)}  +${(t - antes).toFixed(2)}`, 2.6, mejora ? 'bien' : '');
    if (mejora) { const k = Fantasma.k; armarFantasma(); Fantasma.k = k; } return;
  }
  const id = PISTAS[ses.pista].id, rec = records[id];
  if (!rec || t < rec) { records[id] = t; Guardado.escribir('records', records); cartel(`¡Récord! ${tiempo(t)}`, 2.4, 'bien'); if (rec) Relator.decir('record', 2, 20); }
  else if (yo.vuelta < ses.vueltas) cartel(yo.vuelta === ses.vueltas - 1 ? `Última vuelta  ${tiempo(t)}` : tiempo(t), 2);
}
function terminar() {
  estado = 'fin'; Sonido.meta(); if (op.modo === 2) { const o = orden(); resultado = { lista: o, fecha: sumarFecha(o.map(a => a.nombre)) }; premio = resultado.fecha.premio || null; }
  anotarFin(); setTimeout(() => { if (estado === 'fin') { mostrar('final'); pintarFinal(); $($('siguiente').hidden ? 'revancha' : 'siguiente').focus(); } }, 1300);
}
function pintarFinal() {
  $('tabla').parentElement.hidden = op.modo === 4 || op.modo === 6; $('verRepe').hidden = op.modo === 4 || op.modo === 6; $('revancha').textContent = op.modo === 4 ? 'Otra vez' : 'Revancha'; if (op.modo === 4) return finalDesafio(); if (op.modo === 6) return finalLoco();
  if (op.modo === 5) { $('thPuntos').hidden = true; }
  const pf = op.modo === 5; 
  const c = op.modo === 2, o = c ? resultado.lista : orden(), p = o.indexOf(yo) + 1, f = c && resultado.fecha; $('resultado').textContent = p === 1 ? '¡Ganaste!' : `Llegaste ${p}.º`;
  $('tabla').innerHTML = o.map((a, i) => `<tr class="${a === yo ? 'yo' : ''}"><td>${i + 1}</td><td><i style="background:${a.d.a}"></i>${a.nombre}${a.per ? `<small>${a.per.es}</small>` : ''}</td><td>${tiempo(a.mejor)}</td><td>${a.fin ? tiempo(a.fin) : 'en pista'}</td>${c ? `<td>${camp.puntos?.[a.nombre] ?? 0}</td>` : ''}</tr>`).join('');
  $('thPuntos').hidden = !c; $('revancha').hidden = c; $('siguiente').hidden = !c; $('siguiente').textContent = !c ? '' : f.termino ? 'Terminar la copa' : 'Siguiente fecha';
  if (pf && cobro?.sig >= 0) { $('siguiente').hidden = false; $('siguiente').textContent = 'Siguiente fecha'; }
  $('copaTexto').hidden = !c && !pf; if (pf && cobro) $('copaTexto').textContent = `Cobrás ${pesos(cobro.gana)}. Tenés ${pesos(profe.plata)}.${cobro.fin ? ' ¡Ganaste la final de Mi carrera!' : cobro.abre ? ` Se abrió la fecha "${cobro.abre}".` : cobro.puesto > 3 && !(profe.ev[profe.sel] <= 3) ? ' Para abrir la fecha siguiente tenés que terminar entre los tres primeros.' : ''}`; if (c) $('copaTexto').textContent = f.termino ? `${f.puesto === 1 ? `¡Ganaste la ${copa().nombre}!` : `Terminaste ${f.puesto}.º en la ${copa().nombre}.`}${premio ? ` Desbloqueaste la edición ${premio.nombre}: motor más potente, para cualquier vehículo.` : f.puesto > 3 ? ' Hay premio si terminás entre los tres primeros.' : ''}` : `${copa().nombre}: fecha ${camp.fecha} de ${copa().fechas.length}. Vas ${tablaCopa().findIndex(q => q[0] === 'Vos') + 1}.º en el campeonato.`;
}
function siguienteFecha() { if (op.modo === 5) { profe.sel = cobro.sig; guardarProfe(); return cargando(() => { cargarPista(); largar(); }); } if (resultado?.fecha.termino) { camp.puntos = null; camp.fecha = 0; guardarCamp(); estado = 'menu'; cargando(() => { cargarPista(); irMenu(); }); } else cargando(() => { cargarPista(); largar(); }); }

// ---------- Repetición
const rep = { t: 0, cam: 0, a: null, pausa: false, lento: false, tv: [], iTv: -1, mira: new THREE.Vector3(), fov: 40 }, CAMREP = ['Cámaras de TV', 'Detrás', 'A bordo'];
function verRepeticion() {
  if (!cinta || cinta.L < 60) return; Object.assign(rep, { t: 0, cam: 0, a: yo, pausa: false, lento: false, iTv: -1, desde: estado }); estado = 'repe'; quitarFantasma(); mundo.reiniciar(); Roturas.arreglar(autos, mundo.esc); post.u.uBar.value = 0;
  rep.tv = Array.from({ length: 11 }, (_, k) => { const s = (k + .35) / 11 * pista.N, l = ANCHO / 2 + 2.6, a = pista.punto(s, l), b = pista.punto(s, -l), q = pista.aPista(a.x, a.z) >= pista.aPista(b.x, b.z) - .01 === !(k % 2) ? a : b; return { s, p: new THREE.Vector3(q.x, pista.altura(q.x, q.z) + [1.5, 3.4, 5.6][k % 3], q.z) }; });
  rep.ie = 0; mostrar('repe'); pintarRepe();
}
function saltarRep(t) { rep.t = clamp(t, 0, cinta.dura); rep.iTv = -1; rep.ie = 0; Roturas.arreglar(autos, mundo.esc); for (const e of cinta.ev) if (e.t <= rep.t) { rep.ie++; if (e.ab) Abolla.sumar(autos[e.a].modelo, e.ab); else if (e.p != null) { const p = autos[e.a].modelo.piezas[e.p]; p.fuera = true; p.g.visible = false; } } }
function salirRep() { if (rep.desde === 'fin') { estado = 'fin'; mostrar('final'); pintarFinal(); } else irMenu(); }
function pintarRepe() { $('rAuto').textContent = rep.a.nombre === 'Vos' ? 'Tu auto' : rep.a.nombre; $('rCam').textContent = CAMREP[rep.cam]; $('rPausa').textContent = rep.pausa ? 'Seguir' : 'Pausa'; $('rLento').setAttribute('aria-pressed', rep.lento); }
function pasoRep(dt, m) {
  if (m.camara) { rep.cam = (rep.cam + 1) % 3; pintarRepe(); } if (m.volver) return salirRep();
  const vuela = rep.cam === 0 && rep.a.aire > .12 && !rep.pausa; rep.k = lerp(rep.k ?? 1, vuela || rep.lento ? .35 : 1, 1 - Math.exp(-8 * dt)); const d = rep.pausa ? 0 : dt * rep.k; rep.t += d; if (rep.t >= cinta.dura) { rep.t = cinta.dura; rep.pausa = true; pintarRepe(); }
  cinta.poner(autos, rep.t);
  if (d && pista.subeBaja) for (const a of autos) pista.subeBaja.paso(a, d);
  while (rep.ie < cinta.ev.length && cinta.ev[rep.ie].t <= rep.t) { const e = cinta.ev[rep.ie++], a = autos[e.a], cerca = clamp(1 - Math.hypot(a.x - rep.a.x, a.z - rep.a.z) / 30, 0, 1); if (e.ab) Abolla.sumar(a.modelo, e.ab); else if (e.p != null) Roturas.sacar(a, a.modelo.piezas[e.p]); else { mundo.estallar(a.x, a.y, a.z, Math.min(10, e.f), 4); if (cerca) Sonido.golpe(e.f * cerca * .8, e.c); } }
  for (const a of autos) { a.dibujar(d); if (d) mundo.marcar(a, d); } Roturas.paso(autos, d, pista); $('rBarra').value = rep.t / Math.max(.01, cinta.dura); $('rTiempo').textContent = tiempo(Math.max(.001, rep.t));
  if (rep.cam) ponerCam(dt); else camTv(dt);
  mundo.paso(Math.max(d, .0005), rep.a.modelo.grupo.position, cam, post.h); post.u.uLente.value = 0; Sonido.motor(rep.a, !rep.pausa, autos.filter(a => a !== rep.a), dt); sentir(dt);
}
// Cámaras al costado de la pista: cada una toma el auto cuando se acerca y lo sigue con zoom
function camTv(dt) {
  const a = rep.a, N = pista.N, lejos = c => Math.abs(((c.s - a.s - 7) % N + N * 1.5) % N - N / 2); let j = 0; rep.tv.forEach((c, i) => { if (lejos(c) < lejos(rep.tv[j])) j = i; });
  const corte = rep.iTv < 0 || (j !== rep.iTv && lejos(rep.tv[j]) < lejos(rep.tv[rep.iTv]) - 5); if (corte) rep.iTv = j; const c = rep.tv[rep.iTv], o = new THREE.Vector3(a.x + a.vx * .06, a.y + .7, a.z + a.vz * .06), k = corte ? 1 : 1 - Math.exp(-9 * dt);
  rep.mira.lerp(o, k); const d = c.p.distanceTo(o); rep.fov = lerp(rep.fov, clamp(620 / d, 13, 62), corte ? 1 : 1 - Math.exp(-3 * dt)); cam.up.set(0, 1, 0); cam.position.copy(c.p); cam.lookAt(rep.mira); cam.fov = rep.fov; cam.updateProjectionMatrix(); autos.forEach(q => q.modelo.cabeza.forEach(m => { m.visible = true; }));
}

// en la ciudad, la cámara no se mete adentro de los edificios
function libreAtras(a, ang, D, y) {
  if (a.x > 2000) { const s = Math.sin(ang), k = Math.cos(ang); for (let t = .4; t <= D; t += .2) if (Blq.iA(a.x - s * t, a.z - k * t) < .45) return Math.max(.7, t - .2); return D; }
  const c = pista.ciudad; if (!c) return D; if (!pista.solidos) pista.solidos = c.L.filter(l => l.w > 5 && l.d > 5 && l.m !== 'autoE' && l.neg !== 'estacion'); const s = Math.sin(ang), k = Math.cos(ang);
  for (const l of pista.solidos) { if (Math.abs(l.x - a.x) > 34 || Math.abs(l.z - a.z) > 34) continue; const cr = Math.cos(l.r || 0), sr = Math.sin(l.r || 0); for (let t = 1.2; t <= D; t += .4) { const x = a.x - s * t - l.x, z = a.z - k * t - l.z; if (Math.abs(x * cr - z * sr) < l.w / 2 + .5 && Math.abs(x * sr + z * cr) < l.d / 2 + .5) { D = Math.max(1.6, t - .4); break; } } }
  if (AV.on) for (let t = 1; t <= D; t += .2) if (Abuelo.tapa(a.x - s * t, a.z - k * t)) return Math.max(1.6, t - .3); return D;
}
function ponerCam(dt, salto) {
  if (Pie.on && estado !== 'repe') return Pie.camara(dt, salto);
  mundo.uCor.value = 5.5; if (mundo.uPj) mundo.uPj.value.w = 0; const yy = estado === 'repe' ? rep.a : yo, cq = estado === 'repe' ? rep.cam - 1 : op.cam;
  yy.modelo.cabeza.forEach(m => { m.visible = cq !== 1; });
  const v = Math.abs(yy.vel), k = r => salto ? 1 : 1 - Math.exp(-r * dt);
  if (cq === 1) {
    yy.modelo.grupo.updateMatrixWorld(true); const m = yy.modelo.chasis.matrixWorld;
    const [cy, cz, my] = yy.clase.cam; cam.position.set(0, cy, cz).applyMatrix4(m); mirar.set(0, my, 6 + cz).applyMatrix4(m); cam.up.set(0, 1, 0).transformDirection(m).lerp(new THREE.Vector3(0, 1, 0), .5).normalize(); cam.lookAt(mirar); if (estado !== 'repe' && (Vis.a || Vis.p)) { cam.rotateY(clamp(Vis.a, -2.7, 2.7)); cam.rotateX(-clamp(Vis.p, -.6, .8)); } cam.fov = 74 + v * .25;
  } else {
    cam.up.set(0, 1, 0);
    if (cq === 2 && pista.abierto) { // dron: alto y atrás, mirando el terreno
      camAng += envolver(yy.ang - camAng) * k(1.6); const x = yy.x - Math.sin(camAng) * 17, z = yy.z - Math.cos(camAng) * 17, y = Math.max(yy.y + 21, pista.altura(x, z) + 6); camP.set(x, lerp(salto ? y : camP.y, y, k(3)), z); cam.position.copy(camP); cam.lookAt(yy.x + Math.sin(camAng) * 5, yy.y, yy.z + Math.cos(camAng) * 5); cam.fov = 50; mundo.uCor.value = 24;
    } else if (cq === 2) { // como en una pista de RC de verdad: parado en la tarima
      const P = mundo.torre, d = Math.hypot(yy.x - P.x, yy.z - P.z); cam.position.copy(P); const o = new THREE.Vector3(yy.x + yy.vx * .15, yy.y + .5, yy.z + yy.vz * .15); mirar.lerp(o, k(9)); cam.lookAt(mirar); cam.fov = clamp(1500 / d, 14, 52);
    } else {
      const dir = v > 4 && yy.vel > 0 ? Math.atan2(yy.vx, yy.vz) : yy.ang; camAng += envolver(yy.ang + envolver(dir - yy.ang) * .45 - camAng) * k(6.5);
      const vi = estado !== 'repe', ca = camAng + (vi ? Vis.a : 0), vp = vi ? Vis.p : 0, lj = yy.clase.lejos, D0 = 6.4 * lj + v * .045, h0 = 1.95 * lj, L0 = Math.hypot(D0, h0), el = clamp(Math.atan2(h0, D0) + vp, -.06, 1.35), De = L0 * Math.cos(el), y = yy.y + .95 * lj + L0 * Math.sin(el), D = libreAtras(yy, ca, De, y), x = yy.x - Math.sin(ca) * D, z = yy.z - Math.cos(ca) * D, ade = 4.5 * clamp(1 - Math.abs(vp) * 1.1, .1, 1);
      camP.set(x, lerp(salto ? y : camP.y, y, k(vp ? 16 : 7)), z); camP.y = Math.max(camP.y, pista.altura(x, z) + .9); cam.position.copy(camP);
      cam.lookAt(yy.x + Math.sin(ca) * ade, lerp(yy.y, camP.y - .95 * lj - L0 * Math.sin(el), .5) + .95 * lj, yy.z + Math.cos(ca) * ade); cam.fov = 58 + v * .28 + (yy.usando ? 5 : 0) - 12 * Choque.zoom;
    }
  }
  if (cam.position.x > 2000 && !Pie.on) cam.position.y = Math.min(cam.position.y, Mina.techo(cam.position.x, cam.position.z) - .3);
  if (sacude > .01 && cq !== 2) { cam.position.x += (Math.random() - .5) * sacude * .1; cam.position.y += (Math.random() - .5) * sacude * .1; sacude *= Math.exp(-9 * dt); }
  cam.updateProjectionMatrix();
}

function planito() {
  if (pista.abierto) return Explora.mapa(); const c = document.createElement('canvas'); c.width = 400; c.height = 290; const g = c.getContext('2d'); g.translate(200, 145); g.scale(1.95, 1.95);
  for (const [w, s] of [[13, '#15171c'], [8.5, '#ffffff']]) { g.beginPath(); pista.P.forEach(p => g.lineTo(p.x, p.z)); g.closePath(); g.lineWidth = w; g.strokeStyle = s; g.lineJoin = 'round'; g.stroke(); if (pista.atajo) { g.beginPath(); pista.atajo.P.slice(4, -4).forEach(p => g.lineTo(p.x, p.z)); g.lineWidth = w * .5; g.strokeStyle = s === '#ffffff' ? '#ffb46b' : s; g.stroke(); } }
  const a = pista.punto(0, -6), b = pista.punto(0, 6); g.beginPath(); g.moveTo(a.x, a.z); g.lineTo(b.x, b.z); g.lineWidth = 3; g.strokeStyle = '#d3202b'; g.stroke(); return c;
}
function hud() {
  Tablero.dibujar();
  $('vel').textContent = Math.round(Math.abs(yo.vel) * 2.1); $('barra').style.transform = `scaleX(${yo.turbo})`; tablaHud(); if (desa) return hudDesafio(); if (AV.on) { if (Pie.on) Pie.hud(); return AV.hud(); } if (loco) return hudLoco(); if (pista.abierto) return Explora.hud();
  const o = orden(), p = o.indexOf(yo) + 1; $('puesto').textContent = p; const cr = op.modo === 1, df = cr && estado === 'carrera' && yo.vuelta ? Fantasma.dif(yo.s - (yo.vuelta - 1) * pista.N, reloj - yo.inicioVuelta) : null;
  $('puesto').hidden = cr; $('vuelta').textContent = cr ? `Contrarreloj, vuelta ${Math.max(1, yo.vuelta)}` : `Vuelta ${clamp(yo.vuelta, 1, ses.vueltas)} de ${ses.vueltas}`; $('dif').textContent = df == null ? '' : (df < 0 ? '−' : '+') + Math.abs(df).toFixed(2); $('dif').className = 'grande ' + (df < 0 ? 'gana' : 'pierde');
  $('tVuelta').textContent = estado === 'largada' ? '0:00.00' : yo.fin ? tiempo(yo.fin) : tiempo(Math.max(.001, reloj - yo.inicioVuelta)); $('tMejor').textContent = 'Mejor ' + tiempo(cr ? Fantasma.dato?.t : yo.mejor);
  if (!yo.conBat) $('pTurbo').textContent = ''; else $('pTurbo').textContent = yo.cargando ? 'Cargando la batería' : `Boxes en ${Math.round(distBox(yo) / 6)} m`; $('bateria').style.width = `${yo.bat * 100}%`; $('bateria').className = yo.bat < .3 ? 'baja' : ''; $('nBat').textContent = `Batería ${Math.round(yo.bat * 100)} %`;
  const c = $('mini'), g = c.getContext('2d'); g.clearRect(0, 0, 400, 290); g.drawImage(plano, 0, 0); if (yo.conBat) { const q = pista.punto(pista.boxes.s + 8, 0); g.beginPath(); g.arc(200 + q.x * 1.95, 145 + q.z * 1.95, 9, 0, 7); g.fillStyle = '#ffd21f'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#15171c'; g.stroke(); g.fillStyle = '#15171c'; g.font = '800 14px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B', 200 + q.x * 1.95, 146 + q.z * 1.95); }
  for (const a of cr && Fantasma.auto?.modelo.grupo.visible ? [Fantasma.auto, ...autos] : autos) { g.beginPath(); g.arc(200 + a.x * 1.95, 145 + a.z * 1.95, a === yo ? 11 : 8, 0, 7); g.fillStyle = a.d.a; g.fill(); g.lineWidth = a === yo ? 5 : 3; g.strokeStyle = '#15171c'; g.stroke(); }
}

// Lista de posiciones con la diferencia en segundos. Se rehace pocas veces por segundo
function tablaHud() {
  const act = AV.on ? AV.act : null, va = !loco && !desa && op.modo !== 1 && op.modo !== 3 && (act ? act.d.t === 'carrera' : !AV.on) && autos.length > 1; $('hud').classList.toggle('corre', !!va && AV.on); if (!va) { if ($('hTabla').firstChild) $('hTabla').innerHTML = ''; return; } if (performance.now() - (tablaHud.t || 0) < 240) return; tablaHud.t = performance.now();
  const o = act ? act.orden || [...act.rivales, yo] : orden(), l = o[0], v = Math.max(9, Math.abs(l.vel)); $('hTabla').innerHTML = o.map((a, i) => `<li class="${a === yo ? 'yo' : ''}"><b>${i + 1}</b><i style="background:${a.d.a}"></i>${a.nombre}<em>${a.fin ? 'Llegó' : i ? '+' + coma(Math.min(99, Math.max(0, (l.s - a.s) / v))) : ''}</em></li>`).join('');
}
// Mapa redondo que gira con el auto. marcas(g, k) dibuja encima, en coordenadas del mundo
const Radar = {
  capas(R) { return this.cap ||= [g => { g.beginPath(); g.arc(0, 0, R, 0, 7); g.shadowColor = '#000b'; g.shadowBlur = 12; g.fillStyle = '#4d5a3a'; g.fill(); }, g => { const m = g.createLinearGradient(0, -R, 0, R); m.addColorStop(0, '#f2f4f6'); m.addColorStop(.5, '#5d6268'); m.addColorStop(1, '#c6cbd0'); g.beginPath(); g.arc(0, 0, R, 0, 7); g.lineWidth = 9; g.strokeStyle = '#15171c'; g.stroke(); g.beginPath(); g.arc(0, 0, R + 4, 0, 7); g.lineWidth = 4; g.strokeStyle = m; g.stroke(); }].map(f => { const c = document.createElement('canvas'); c.width = c.height = 440; const g = c.getContext('2d'); g.translate(220, 220); f(g); return c; }); },
  z: 1.5, giro: 0, dibujar(marcas, D) {
    const g = $('radar').getContext('2d'), R = 208, v = Math.abs(quien().vel); this.z += (lerp(1.75, 1.05, clamp(v / 32, 0, 1)) - this.z) * .03; const z = this.z, t = this.giro = quien().ang - Math.PI; g.clearRect(0, 0, 440, 440); g.save(); g.translate(220, 220); g.drawImage(this.capas(R)[0], -220, -220); g.beginPath(); g.arc(0, 0, R, 0, 7); g.save(); g.clip(); g.rotate(t); g.scale(z, z); g.translate(-quien().x, -quien().z); Mina.dentro ? Mina.pintarMapa(g) : g.drawImage(plano, -pista.W / 2, -pista.H / 2, pista.W, pista.H); marcas(g, 1.75 / z); g.restore();
    g.drawImage(this.capas(R)[1], -220, -220);
    const cn = Math.cos(t - Math.PI / 2), sn = Math.sin(t - Math.PI / 2); g.beginPath(); g.arc(cn * R, sn * R, 15, 0, 7); g.fillStyle = '#d3202b'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '800 21px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', cn * R, sn * R + 1);
    if (Mina.dentro) { g.beginPath(); g.roundRect(-70, R - 46, 140, 40, 20); g.fillStyle = '#15171ce0'; g.fill(); g.fillStyle = '#ffce8a'; g.font = '700 30px "Barlow Condensed",sans-serif'; g.fillText(`${Math.max(0, Math.round(-quien().y / 6 * 10) / 10).toLocaleString('es-AR')} m abajo`, 0, R - 25); } else if (Dia.on) { g.beginPath(); g.roundRect(-52, R - 46, 104, 40, 20); g.fillStyle = '#15171ce0'; g.fill(); g.fillStyle = Dia.nk > .5 ? '#a9c4ff' : '#ffe08a'; g.font = '700 30px "Barlow Condensed",sans-serif'; g.fillText(Dia.texto(), 0, R - 25); }
    if (D) { const x = D.x - quien().x, y = D.z - quien().z, X = (x * Math.cos(t) - y * Math.sin(t)) * z, Y = (x * Math.sin(t) + y * Math.cos(t)) * z; if (Math.hypot(X, Y) > R - 12) { g.rotate(Math.atan2(Y, X)); g.translate(R - 20, 0); g.beginPath(); g.moveTo(17, 0); g.lineTo(-10, 13); g.lineTo(-4, 0); g.lineTo(-10, -13); g.closePath(); g.fillStyle = '#ffd21f'; g.strokeStyle = '#15171c'; g.lineWidth = 3.5; g.stroke(); g.fill(); } } g.restore();
  }
};
// Tamaño y ubicación de la pantalla de carrera: útil en monitores ultraanchos
function acomodarHud() { const an = innerWidth, al = innerHeight, sobra = Math.max(0, an - al * 16 / 9) / 2; op.hudT ??= 1; op.hudJ ??= .55; const st = document.documentElement.style; st.setProperty('--hx', `${Math.round(sobra * op.hudJ)}px`); st.setProperty('--hz', (op.hudT * clamp(al / 900, .7, 2)).toFixed(3)); st.setProperty('--mz', clamp(Math.min(al / 900, an / 1500), .72, 1.9).toFixed(3)); }
// Lo que se siente en el volante
function sentir(dt) {
  if (!Mando.nativo) return;
  if (sintiendo > 0 && !$('mando').hidden) { sintiendo -= dt; if (sintiendo <= 0) pintarMando(); return Mando.fuerza(0, 0, 0, .8 * clamp((12 - sintiendo) / 2, 0, 1)); }
  if ((estado !== 'carrera' && estado !== 'largada') || yo.fin) { empujon = 0; return Mando.fuerza(0); }
  const v = Math.abs(yo.vel), en = yo.aire < .06, gr = Mando.giroCrudo() || 0; empujon *= Math.exp(-13 * dt);
  const tope = Math.abs(gr) > 1 ? -Math.sign(gr) * Math.min(1, (Math.abs(gr) - 1) * 4) : 0;
  // Dureza: el volante siempre pesa, y más cuanto más rápido vas. En el barro y en el aire afloja un poco.
  // En Medio y Suelto el centro se corre hacia el contravolante cuando el auto se cruza; en Fácil las ruedas ya lo hacen solas
  const pesado = yo.medio === 'barro' ? 1 - Math.min(.3, yo.hund * 1.2) : 1, pat = yo.patina || 0, cruce = v > 4 && yo.vel > 0 ? Math.atan2(yo.lado, yo.vel) : 0;
  const dureza = (.4 + .4 * clamp(v / 15, 0, 1)) * pesado * (en ? 1 : .6);
  // La trompa que se va de punta aliviana el volante; cada rueda que pisa un pozo tira para su lado; cada piso raspa distinto
  const punta = 1 - .28 * suave(.55, .95, yo.satD || 0), [gA, gH, piso] = pisoDe(yo), bache = en ? clamp((yo.bacheV || 0) * .045, -.22, .22) * (Mando.ffb.det ?? .6) / .6 : 0;
  if (piso !== pisoAnt) { if (v > 3 && piso !== 'aire' && pisoAnt !== 'aire') Mando.toque({ barro: .20, agua: .16, madera: .24, tierra: .10 }[piso] || 0, piso === 'madera' ? 22 : 9, .06); pisoAnt = piso; }
  // Rueda rota: tira siempre para su lado y golpetea una vez por vuelta
  let tira = 0, cojo = 0; if (AV.on && yo.rotas && en) { const q = yo.rotas.map(x => suave(.3, 1, x)), k = clamp(v / 9, 0, 1); tira = (q[0] - q[1] + (q[2] - q[3]) * .35) * .24 * k; cojo = Math.max(q[0], q[1], q[2] * .6, q[3] * .6) * k; }
  if (cojo > .1) return Mando.fuerza(yo.auto * .3 * pesado + empujon + tope + bache + tira, .3 + cojo * .6, clamp(v / .55 / 6.28, 2, 16), dureza * punta * (1 - .25 * cojo), 0, gA, gH);
  Mando.fuerza(yo.auto * .3 * pesado + empujon + tope + bache, en ? yo.derrape * .28 + pat * .26 + (yo.ctl.mano > .3 && v > 5 ? .25 : 0) : 0, yo.medio === 'barro' ? 8 + v * .7 + pat * 8 : 15 + v + pat * 12, dureza * punta, clamp(cruce / yo.F.dobla, -.9, .9) * (yo.facil ? .15 : .8), gA, gH);
}

// Golpes: quedan anotados para la repetición y pueden aflojar o arrancar una pieza
function romper(a) {
  if (AV.on && a === yo) AV.danio(a);
  if (a === yo && !a.fin) { if (a.golpe > 2) Mando.toque(clamp(Math.sign(a.gx * Math.cos(a.ang) - a.gz * Math.sin(a.ang) || 1) * a.golpe * .05, -.5, .5), 11, .09); if (a.aterriza > 2) Mando.toque(clamp(a.aterriza * .04, 0, .45), 17, .07); }
  const n = autos.indexOf(a), t = cinta ? cinta.t : 0; if (a.golpe > 2) cinta?.ev.push({ t, a: n, f: a.golpe }); if (a.aterriza > 4) cinta?.ev.push({ t, a: n, f: a.aterriza * .7, c: true }); if (!op.roturas || estado === 'largada') return;
  const p = a.golpe ? Roturas.golpear(a, a.golpe, false, a.gx || 0, a.gz || 0) : Roturas.golpear(a, a.aterriza, true); if (!p) return;
  Roturas.sacar(a, p, op.roturas === 2); if (a === yo && AV.on) (autoSel().sin ||= []).push(p.nombre); if (a === yo) { Est.suma('piezas'); Relator.decir('pieza', 2, 40); } cinta?.ev.push({ t, a: n, p: a.modelo.piezas.indexOf(p) }); if (a === yo) cartel(`Perdiste ${PIEZA[p.nombre]}`, 1.8, 'aviso');
}

let antes = 0, lentos = 0, cuadros = 0;
// Si la placa no llega, baja un poco la nitidez. Cuando vuelve a sobrar, la recupera: antes quedaba baja para siempre.
// Los tirones de la carga no cuentan, y si un escalón no aguantó no lo vuelve a intentar enseguida.
const Nitidez = { bien: 0, espera: 8, desde: 0 };
// Cuánto puede bajar según lo elegido: en Ultra nunca baja, así la imagen no queda borrosa sin que nadie lo haya pedido.
const PISO_NIT = [.6, .7, .85, 1];
const nitMax = () => op.liv ? .85 * Math.min(devicePixelRatio || 1, 1) : Math.min(devicePixelRatio || 1, op.cal > 1 ? 2 : op.cal ? 1.25 : 1);
function nitidez(dr) {
  const max = nitMax(), N = Nitidez; if (dr > .2 || document.hidden) { cuadros = lentos = 0; return; } cuadros++; if (dr > Math.max(.021, Ritmo.paso * 1.35)) lentos++; if (cuadros <= 150) return;
  if (lentos > 90) { N.bien = 0; const pi = op.liv ? max * .8 : max * PISO_NIT[op.cal]; if (calidad > pi + .01) { if (N.desde && performance.now() - N.desde < 2e4) N.espera = Math.min(80, N.espera * 2); N.desde = 0; calidad = Math.max(pi, calidad * .82); medida(); } }
  else if (lentos < 12) { if (calidad < max - .01 && ++N.bien >= N.espera) { N.bien = 0; N.desde = performance.now(); calidad = Math.min(max, calidad / .82); medida(); } } else N.bien = 0;
  cuadros = lentos = 0;
}
// LÍMITE DE CUADROS: la placa descansa entre uno y otro. Se dibuja uno de cada tantos refrescos del monitor, siempre parejo:
// repartir 60 cuadros en un monitor de 144 deja unos más largos que otros, y eso se ve como tironcitos.
const LIMITES = [[60, 'Unos 60 por segundo'], [90, 'Unos 90 por segundo'], [120, 'Unos 120 por segundo'], [0, 'Sin límite']];
const Ritmo = {
  n: 1, k: 0, ult: 0, L: [], hz: 60, paso: 0, td: 0,
  // ¿este refresco se saltea?
  salta(ahora) {
    const d = ahora - this.ult; this.ult = ahora; if (d > 1 && d < 100) this.L.push(d);
    if (this.L.length >= 90) { this.hz = 1000 / this.L.sort((a, b) => a - b)[18]; this.L = []; }
    const l = estado === 'pausa' ? 30 : op.lim ?? 60; this.n = l ? Math.max(1, Math.round(this.hz / l)) : 1; this.paso = this.n / this.hz; if (++this.k < this.n) return true; this.k = 0; return false;
  },
  // con otra ventana adelante se sigue jugando la sala, pero se dibuja apenas
  dibuja(ahora) { if (document.hasFocus() || ahora - this.td > 100) { this.td = ahora; return true; } return false; }
};
function cuadro(ahora) {
  requestAnimationFrame(cuadro); if (Ritmo.salta(ahora)) return;
  const dr = (ahora - antes) / 1000; antes = ahora; const dt = clamp(dr, .001, .05);
  nitidez(dr);
  avanzar(dt); if (Ritmo.dibuja(ahora)) pintar();
}
let ultDt = .016;
function pintar() {
  if (estado === 'menu' || estado === 'local' && AV.adentro) { ren.info.reset(); cam.updateMatrixWorld(); return Garage.dibujar(); }
  ren.info.reset(); cam.updateMatrixWorld(); const q = estado === 'repe' ? rep.a : yo, cq = estado === 'repe' ? (rep.cam ? rep.cam - 1 : 2) : op.cam, d = Avi.on ? 12 : Pie.on ? 3.4 : Math.hypot(cam.position.x - q.x, cam.position.y - q.y - .6, cam.position.z - q.z), menu = estado === 'menu';
  // cuánto se desenfoca el fondo: mucho en el menú y desde la tarima (parece una maqueta), nada manejando, a bordo ni a pie
  post.dibujar(mundo.esc, cam, U.uSolDir.value, { fx: Efectos, auto: q.modelo.grupo.matrixWorld, caja: q.clase.caja, dt: ultDt, obt: menu || estado === 'pausa' || Pie.on && !Avi.on ? 0 : .6, foco: menu ? d - .5 : d, dof: Avi.on ? 0 : menu ? 4.5 : cq === 2 && !Pie.on ? d * .45 : 0 });
}
function avanzar(dt) {
  const dtR = ultDt = dt; Amigos.paso(dt);
  Mando.vel = yo ? Math.abs(yo.vel || 0) : 0; const m = Mando.leer(dt); if (Pie.on || Moch.abierta) { m.giro = m.gas = m.freno = 0; m.turbo = m.camara = m.volver = m.obra = false; if (Moch.abierta && m.pausa) { m.pausa = false; Moch.cerrar(); } } if (estado === 'local') return AV.pasoLocal(dt, m);
  if (m.pausa) { if (estado === 'repe') salirRep(); else if (!$('mando').hidden) cerrarMando(); else if (['taller', 'opciones', 'pintura', 'garage', 'logros', 'editor', 'teclado'].some(q => !$(q).hidden)) { mostrar('menu'); pintarMenu(); } else if (estado === 'pausa') pausar(false); else if (estado === 'carrera' || estado === 'largada') pausar(true); }
  if (estado === 'menu') {
    Menu.paso(dt, m); Sonido.motor(yo, false, [], dt); sentir(dt); return;
  }
  if (estado === 'pausa') { Sonido.motor(yo, false, [], dt); sentir(dt); return; }
  if (estado === 'repe') return pasoRep(dt, m);
  if (!yo.fin) { Object.assign(yo.ctl, { giro: m.giro, gas: m.gas, freno: m.freno, mano: m.mano, turbo: m.turbo }); yo.directo = m.directo; yo.facil = op.manejo === 0; yo.estab = op.manejo < 2 ? 1 : .3; if (desa && (desa.quieto || estado === 'fin')) Object.assign(yo.ctl, { giro: 0, gas: 0, freno: yo.vel > 1 ? .7 : 0, mano: yo.vel > 1 ? 0 : 1, turbo: false }); if (AV.on) AV.ordenar(); } else { yo.directo = false; yo.facil = false; yo.estab = 1; }
  if (m.camara) { op.cam = (op.cam + 1) % 3; $('oCam').value = op.cam; guardar(); ponerCam(dt, true); cartel(pista.abierto && op.cam === 2 ? 'Dron' : CAMS[op.cam], 1); }
  if (estado === 'carrera' && !yo.fin && yo.empantanado > .8 && reloj - avisoBarro > 9) { avisoBarro = reloj; cartel(AV.on && !yo.des ? '¡Encajado! Salí con poco gas, o pará y desinflá las ruedas desde la pausa' : '¡Encajado! Soltá el gas y salí suave, o hamacalo marcha atrás', 3.6, 'aviso'); }
  if (m.volver && estado === 'carrera' && !(desa?.quieto) && !AV.quieto) { yo.volver(); if (pista.abierto) { Explora.vuelo = null; if (!AV.on) Roturas.arreglar([yo], mundo.esc); } }
  if (estado === 'largada') {
    semaforo -= dt; const n = semaforo > 3 ? 0 : semaforo > 2 ? 1 : semaforo > 1 ? 2 : semaforo > 0 ? 3 : 4;
    if (n !== luces) { luces = n; document.querySelectorAll('#semaforo b').forEach((b, i) => { b.className = n === 4 ? 'v' : i < n ? 'r' : ''; }); if (n) Sonido.luz(n === 4); }
    if (semaforo <= 0) { estado = 'carrera'; cartel('¡Dale!', 1); Relator.decir('largan', 2, 0); setTimeout(() => { $('semaforo').className = ''; }, 900); }
  } else reloj += dt;
  if (ses.clima === 3 && (proxClima -= dt) < 0) { const i = ['nublado', 'lluvia', 'despejado'], q = i[(i.indexOf(mundo.clima) + 1) % 3]; mundo.fijar(q); proxClima = AV.on ? (q === 'lluvia' ? 55 : 110) : q === 'lluvia' ? 60 : 32; if (q === 'lluvia') cartel('Se viene la lluvia', 2); }
  dt = ultDt = Fut.on ? dt : Choque.tiempo(dt); const n = Math.max(1, Math.round(dt * 240)); for (let i = 0; i < n; i++) { pasoCarrera(dt / n); if (Cable.f === 'atado') Cable.tirar(dt / n); } if (Pie.on && AV.on) Pie.paso(Math.min(dt, .05));
  if (estado !== 'largada' && cinta) cinta.grabar(autos, dt);
  if (op.modo === 1 && estado === 'carrera') Fantasma.mostrar(yo.vuelta ? reloj - yo.inicioVuelta : -1, dt, pista);
  if (estado === 'carrera' && !yo.fin) { Relator.paso(dt, { yo, orden: pista.abierto || op.modo === 1 || desa || loco ? null : orden(), reloj, ultimaV: op.modo !== 1 && !loco && yo.vuelta === ses.vueltas && ses.vueltas > 1, loco }); progresar(dt); }
  if (desa && estado === 'carrera') { desa.paso(dt); if (desa.aviso) cartel(...desa.aviso); if (desa.d.id === 'salto' && desa.quieto && !desa.fin) desa.volvio = true; else if (desa.volvio) { desa.volvio = false; camAng = yo.ang; ponerCam(1, true); } marcar3d(); if (desa.fin) terminarDesafio(); }
  for (const a of autos) {
    const cerca = a === yo ? 1 : clamp(1 - Math.hypot(a.x - yo.x, a.z - yo.z) / 26, 0, 1);
    if (a.golpe) Choque.golpe(a, cerca); Choque.paso(a, dt, cerca); if (a.golpe || a.aterriza) romper(a);
    if (a.golpe) { mundo.estallar(a.x, a.y, a.z, Math.min(8, a.golpe), 4); if (a.golpe > 5) mundo.part.chispas(a.x + Math.cos(a.ang) * Math.sign(a.lat) * .8, a.y + .45, a.z - Math.sin(a.ang) * Math.sign(a.lat) * .8, Math.min(40, a.golpe * 2.5), a.vx, a.vz); if (cerca) Sonido.golpe(a.golpe * cerca); if (a === yo) { sacude = Math.min(5, a.golpe * .5); empujon = clamp(empujon - Math.sign(a.lat) * a.golpe * .09, -.8, .8); } a.golpe = 0; }
    if (a.aterriza) { if (a.aterriza > 3) mundo.estallar(a.x, a.y, a.z, Math.min(14, a.aterriza * 1.3), 4); if (cerca) Sonido.golpe(a.aterriza * .7 * cerca, true); if (a === yo) { sacude = Math.max(sacude, a.aterriza * .25); empujon = clamp(empujon + (Math.random() > .5 ? 1 : -1) * a.aterriza * .03, -.6, .6); } a.aterriza = 0; }
    a.dibujar(dt); mundo.marcar(a, dt);
  }
  for (const a of autos) if (a.rencor?.nuevo) { a.rencor.nuevo = false; if (a.rencor.o === yo && reloj - (a.avisoR ?? -99) > 25) { a.avisoR = reloj; cartel(`${a.nombre} se enojó con vos`, 1.6, 'aviso'); Relator.decir('bronca_' + a.nombre, 2, 40); } }
  if (estado === 'carrera') { const mo = SUELO.mojado, f = mundo.est.lluvia > .3 && mo > .35 ? 1 : mo < .25 ? 0 : avisoPista === 1 && mundo.est.lluvia < .1 && mo < .85 ? 2 : avisoPista; if (f !== avisoPista) { if (f) cartel(f === 1 ? 'La pista se está embarrando' : 'Dejó de llover: buscá la huella seca', 2.4); avisoPista = f; } }
  gente?.paso(dt, quien(), AV.on ? Amigos.on ? [...AV.vivos, ...Amigos.autos()] : AV.vivos : autos, !AV.act || AV.act.d.t !== 'carrera'); trafico?.paso(dt, quien(), AV.on ? [...AV.vivos, ...(Pie.on ? [Pie] : []), ...Amigos.pies(), ...Amigos.autos()] : autos, !AV.act || AV.act.d.t === 'entrega' || AV.act.d.t === 'juntar');
  if (pista.abierto && !desa && !loco && !AV.act) Explora.paso(dt); if (AV.on && estado === 'carrera') { AV.paso(dt, m); if (estado === 'local') return; } if (loco) dibujarLoco(dt);
  Golpe.suelto = op.vuelcos !== 1; if (pista.abierto) Tierra.paso(dt); Rotos.paso(dt); Roturas.paso(autos, dt, pista); Sueltos.paso(dt, yo, autos, trafico?.V, mundo.bosque); if (Sueltos.golpe > 3) { Sonido.golpe(Math.min(6, Sueltos.golpe * .35), true); if (Sueltos.golpe > 9) sacude = Math.max(sacude, .5); Sueltos.golpe = 0; } if (Sueltos.bums) { const k = clamp(1 - Math.hypot(Sueltos.bx - yo.x, Sueltos.bz - yo.z) / 60, 0, 1); Sonido.explosion(k); sacude = Math.max(sacude, k * 3); Sueltos.bums = 0; } Efectos.paso(dt, autos, yo);
  post.u.uLente.value = lerp(post.u.uLente.value, op.cam === 2 ? 0 : U.uLluvia.value * .8, .05); post.u.uFrio.value = mundo.est.gris; post.u.uExp.value = (1.22 + .26 * mundo.est.gris) * (pista.abierto ? 1 + .45 * mundo.nk : 1); { const b = post.u.uBar, en = op.cam < 2 && yo.medio === 'barro' ? yo.hund * (Math.abs(yo.vel) * .16 + yo.patina * 1.2) * (op.cam === 1 ? 1 : .3) : 0; b.value = clamp(b.value + en * dt * .55 - dt * (.13 + U.uLluvia.value * .15), 0, op.cam === 1 ? .55 : .2); post.u.uColB.value.set(PISTAS[ses.pista].barro); } ponerCam(dt); mundo.paso(dt, Pie.on ? Pie.g.position : yo.modelo.grupo.position, cam, post.h); Tablero.paso(dt); hud(); Sonido.motor(yo, true, [...autos.filter(a => a !== yo), ...Amigos.autos()], dt); sentir(dtR);
  if (estado === 'fin' && !$('final').hidden && (avanzar.t = (avanzar.t || 0) + dt) > .5) { avanzar.t = 0; pintarFinal(); }
}

// ---------- Menú
const grupo = (id, items, clave, alElegir) => {
  $(id).innerHTML = items.map((t, i) => `<button type="button" data-v="${i}">${t}</button>`).join('');
  $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; op[clave] = +b.dataset.v; guardar(); pintarMenu(); alElegir?.(); };
};
function pintarMenu() {
  if (estado === 'menu') Menu.ver();
  armarSesion(); const crono = op.modo === 1, liga = op.modo === 2;
  for (const [id, v] of [['oModo', op.modo], ['oVeh', op.veh], ['oMezcla', op.mezcla], ['oAuto', op.auto], ['oPista', op.pista], ['oNivel', op.nivel], ['oEstab', op.manejo], ['oVueltas', [3, 5, 10, VUELTAS_BOX].indexOf(op.vueltas)], ['oClima', op.clima], ['oCopa', camp.copa], ['oRot', op.roturas], ['oMapa', op.mapaFijo || 0], ['oVuelcos', op.vuelcos || 0], ['oLenta', op.lenta || 0]]) document.querySelectorAll(`#${id} button`).forEach((b, i) => b.setAttribute('aria-pressed', i === v));
  { const l = PISTAS.map((p, i) => [p, i]).filter(q => q[0].mia); $('oMias').hidden = !l.length; $('oMias').replaceChildren(...l.map(([p, i]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.corto; b.dataset.i = i; b.setAttribute('aria-pressed', i === op.pista); return b; })); $('editarPista').hidden = !PISTAS[op.pista].mia; }
  document.querySelectorAll('#oAuto button').forEach((b, i) => { b.disabled = !tieneAuto(i); b.title = tieneAuto(i) ? AUTOS[i].nombre : `${AUTOS[i].nombre}: se gana en la ${COPAS.find(c => c.premio === i).nombre}`; });
  document.querySelectorAll('#oVeh button').forEach((b, i) => { const c = CLASES[i]; b.hidden = !tieneExo(c); });
  $('oNoche').setAttribute('aria-pressed', !!op.noche); $('dNivel').textContent = Object.entries(PERSONAS).map(([n, p]) => `${n}: ${p.es}`).join('. ') + '.'; const libre = op.modo === 3, reto = op.modo === 4, prof = op.modo === 5, lk = op.modo === 6; $('bLoco').hidden = !lk; if (lk) { $('dLoco').textContent = LOCOS[op.loco].texto + marcaLoco(); document.querySelectorAll('#oLoco button').forEach((b, i) => b.setAttribute('aria-pressed', i === op.loco)); } const hh = AV.on; $('bHist').hidden = !hh; if (hh) AV.menu(); $('bClima').hidden = liga || reto || prof || hh; $('bProfe').hidden = !prof; if (prof) pintarProfe(); $('bDesa').hidden = !reto; $('bVeh').hidden = reto || prof || hh; $('oAuto').parentElement.hidden = hh; if (reto) pintarDesafios(); $('bPista').hidden = liga || libre || reto || prof || hh || lk && op.loco > 0; $('bRivales').hidden = $('bEstilos').hidden = crono || liga || reto || prof || hh; $('bVueltas').hidden = crono || liga || libre || reto || prof || lk || hh; $('bLibre').hidden = !libre; $('dLibre').textContent = `Montañas, lagos, médanos, un cerro nevado, un cañadón, un pueblo en miniatura y 21 rampas. Llevás ${Explora.tiene} de 50 banderines${Explora.d.salto ? ` y tu mejor salto es de ${Explora.d.salto.toFixed(1).replace('.', ',')} metros` : ''}.`; $('bCopa').hidden = !liga;
  const r = records[PISTAS[op.pista].id], g = crono && Guardado.leer('f.' + Fantasma.clave(PISTAS[op.pista], CLASES[op.veh], op.clima), {}).t; $('dPista').textContent = PISTAS[op.pista].detalle + (crono ? '' : r ? `. Tu récord: ${tiempo(r)}` : ''); $('dCrono').hidden = !crono; $('dCrono').textContent = g ? `Tu mejor vuelta con este vehículo: ${tiempo(g)}. Corrés contra ese fantasma.` : 'Todavía no tenés tiempo acá con este vehículo. La primera vuelta crea tu fantasma.';
  $('dManejo').textContent = ['Fácil: derrapa, pero no se va de más y casi no hace trompos.', 'Medio: ayuda un poco; la cola se va si te pasás.', 'Suelto: sin ayudas, como un RC de verdad.'][op.manejo];
  $('dVeh').textContent = CLASES[op.veh].detalle + (AUTOS[op.auto].premio ? '. Motor especial' : ''); const pu = Object.values(taller[CLASES[op.veh].id] || {}).some(v => v); $('abrirTaller').textContent = pu ? 'Puesta a punto (cambiada)' : 'Puesta a punto';
  if (liga) {
    const c = copa(), f = Math.min(camp.fecha, c.fechas.length - 1), np = i => PISTAS.find(q => q.id === c.fechas[i][0]).nombre, t = tablaCopa();
    $('fechas').innerHTML = c.fechas.map((q, i) => `<li class="${i < camp.fecha ? 'hecha' : i === f ? 'toca' : ''}">${np(i)}<span>${TIEMPOS[q[1]][0]}${q[2] ? ', de noche' : ''}</span></li>`).join(''); $('tCopa').innerHTML = t.length ? t.map((q, i) => `<tr class="${q[0] === 'Vos' ? 'yo' : ''}"><td>${i + 1}</td><td>${q[0]}</td><td>${q[1]}</td></tr>`).join('') : '';
    $('dCopa').textContent = `${c.vueltas} vueltas por fecha, rivales en ${NIVELES[c.nivel].n}. ${camp.ganados.includes(c.premio) ? `Ya ganaste la edición ${AUTOS[c.premio].nombre}.` : `Terminá entre los tres primeros y desbloqueás la edición ${AUTOS[c.premio].nombre}.`}`; $('correr').textContent = `Correr fecha ${f + 1}`; $('otraCopa').hidden = !camp.puntos;
  } else $('correr').textContent = Crea.on ? 'Entrar' : hh ? (hist.empezo ? 'Seguir la historia' : 'Empezar la historia') : lk ? ['Empezar', 'Salir a la cancha', 'Salir a buscarlos'][op.loco] : reto ? 'Empezar el desafío' : prof ? 'Correr la fecha' : libre ? 'Salir a explorar' : crono ? 'Salir a pista' : 'Correr';
  const d = Mando.dispVolante(), hay = Mando.disp.filter(Boolean);
  $('eMando').textContent = d ? `${d.nombre} listo${d.ffb ? (Mando.ffb.signo ? ', con fuerza' : ', falta probar la fuerza') : ''}` : hay.length ? `Detecté ${hay[0].nombre}. Falta configurarlo.` : 'No veo ningún volante. Podés jugar con teclado.';
  $('abrirMando').classList.toggle('falta', !!hay.length && (!d || (d.ffb && !Mando.ffb.signo)));
}
const Tardo = { // cuánto llevó cada parte de la carga en esta PC (se ve en Opciones)
  mat: 0, ver() { const d = Guardado.leer('tardo', {}), s = v => (v / 1000).toFixed(1).replace('.', ',') + ' s', e = $('oTardo'); if (e) e.textContent = [d.ab && `Abrir el juego: ${s(d.ab[0])} (archivos ${s(d.ab[1])}, mundo ${s(d.ab[2])}, materiales ${s(d.ab[3])})`, d.pa && `Entrar a la última partida: ${s(d.pa[0])} (materiales ${s(d.pa[1])})`, this.placa()].filter(Boolean).join('. '); },
  placa() { const g = ren.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), n = (x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '').replace(/^ANGLE \([^,]*, /, '').replace(/ ?(\(0x|Direct3D|vs_).*$/, '').trim(); return `${n ? `Placa de video: ${n}. ` : ''}Monitor: ${Math.round(Ritmo.hz)} Hz, el juego dibuja ${Math.round(Ritmo.hz / Ritmo.n)} cuadros por segundo`; },
  anota(k, v) { const d = Guardado.leer('tardo', {}); d[k] = v.map(Math.round); Guardado.escribir('tardo', d); this.ver(); }
};
const cargando = (f) => { $('carga').hidden = false; requestAnimationFrame(() => setTimeout(() => { const t = performance.now(); Tardo.mat = 0; f(); Tardo.anota('pa', [performance.now() - t, Tardo.mat]); $('carga').hidden = true; }, 60)); };
grupo('oAuto', AUTOS.map(a => `<i title="${a.nombre}" style="background:linear-gradient(115deg,${a.a} 62%,${a.b} 62%)"></i>`), 'auto', Menu.cambio);
grupo('oModo', ['Carrera', 'Contrarreloj', 'Campeonato', 'Mundo abierto', 'Desafíos', 'Mi carrera', 'Modos locos', 'Historia', 'Creativo'], 'modo', Menu.cambio);
$('oDesa').onclick = e => { const b = e.target.closest('button'); if (!b) return; op.desa = +b.dataset.v; guardar(); pintarMenu(); Menu.cambio(); };
$('oMias').onclick = e => { const b = e.target.closest('button'); if (!b) return; op.pista = +b.dataset.i; guardar(); pintarMenu(); Menu.cambio(); };
const abrirEditor = m => { $('edDesde').innerHTML = '<option value="">Elegí una pista para copiar</option><option value="ovalo">Un óvalo simple</option>' + PISTAS.filter(p => !p.abierto && !p.cancha && !p.mia).map(p => `<option value="${p.id}">${p.nombre}</option>`).join(''); mostrar('editor'); Editor.abrir(m); };
const cerrarEditor = () => { mostrar('menu'); pintarMenu(); };
$('crearPista').onclick = () => abrirEditor(null); $('editarPista').onclick = () => abrirEditor(misPistas.find(m => m.n === PISTAS[op.pista].mia));
$('edSalir').onclick = cerrarEditor; $('edDeshacer').onclick = () => Editor.deshacer(); $('edBorrarP').onclick = () => Editor.borrarSel(); $('edSentido').onclick = () => Editor.invertir(); $('edLargada').onclick = () => Editor.largada();
$('edLugar').onclick = e => { const b = e.target.closest('button'); if (b) { Editor.guardarPaso(); Editor.m.lugar = b.dataset.v; Editor.pintarLados(); Editor.cambio(); } }; $('edElem').onclick = e => { const b = e.target.closest('button'); if (b) { Editor.pone = Editor.pone === b.dataset.v ? null : b.dataset.v; Editor.pintarLados(); } };
$('edDesde').onchange = e => { const v = e.target.value; if (!v) return; Editor.guardarPaso(); Object.assign(Editor.m, plantillaE(v)); if (v !== 'ovalo') Editor.m.lugar = v; Editor.sel = null; e.target.value = ''; Editor.pintarLados(); Editor.cambio(); };
$('edCorrer').onclick = () => { if (!Editor.r.ok) return; op.pista = Editor.guardar(); if (op.modo > 1 && !(op.modo === 6 && op.loco === 0)) op.modo = 0; guardar(); cerrarEditor(); cargando(() => { cargarPista(); largar(); }); };
$('edEliminar').onclick = () => { if (!Editor.seguro) { Editor.seguro = true; $('edEliminar').textContent = 'Tocá otra vez para eliminar'; setTimeout(() => { Editor.seguro = false; $('edEliminar').textContent = 'Eliminar pista'; }, 3000); return; } Editor.eliminar(); op.pista = 0; guardar(); cerrarEditor(); Menu.cambio(); };
{ const c = $('edPlano'); c.onpointerdown = e => { c.setPointerCapture(e.pointerId); Editor.bajar(e); }; c.onpointermove = e => Editor.mover(e); c.onpointerup = c.onpointercancel = () => Editor.soltar(); addEventListener('resize', () => { if (!$('editor').hidden) Editor.dibujar(); }); addEventListener('keydown', e => { if ($('editor').hidden || e.target.tagName === 'INPUT') return; if (e.key === 'Delete' || e.key === 'Backspace') { Editor.borrarSel(); e.preventDefault(); } else if (e.key.toLowerCase() === 'z' && e.ctrlKey) Editor.deshacer(); }); }
grupo('oLoco', LOCOS.map(l => l.nombre), 'loco', Menu.cambio);
$('eventos').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; profe.sel = +b.dataset.i; guardarProfe(); pintarMenu(); Menu.cambio(); };
$('abrirGarage').onclick = () => { pintarGarage(); mostrar('garage'); }; $('gAutos').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const id = b.dataset.v; if (profe.autos.includes(id)) { profe.veh = id; guardarProfe(); } else { if (!comprarAuto(id)) return; Est.d.garage = profe.autos.length; logro(Est.revisar()); } Menu.cambio(); pintarGarage(); };
$('gMejoras').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (comprarMejora(profe.veh, b.dataset.m)) { aplicarTaller(); pintarGarage(); } };
$('abrirPintura').onclick = $('abrirPintura2').onclick = () => { pintarPintura(); mostrar('pintura'); }; $('abrirTaller2').onclick = () => { pintarTaller(); mostrar('taller'); };
for (const [id, k] of [['pA', 'a'], ['pB', 'b'], ['pC', 'c'], ['pLl', 'll']]) { $(id).onclick = e => { const b = e.target.closest('button'); if (b) cambiarPintura(k, b.dataset.c); }; $(id).onchange = e => cambiarPintura(k, e.target.value); }
$('pAc').onclick = e => { const b = e.target.closest('button'); if (b) cambiarPintura('ac', +b.dataset.v); }; $('pCal').onclick = e => { const b = e.target.closest('button'); if (b) cambiarPintura('cal', +b.dataset.v); }; $('pNumA').onchange = e => cambiarPintura('num', clamp(Math.round(+e.target.value) || 1, 1, 999));
$('pOrig').onclick = () => { delete pintura[claseMia().id]; Guardado.escribir('pintura', pintura); Menu.cambio(); pintarPintura(); }; $('abrirLogros').onclick = () => { pintarLogros(); mostrar('logros'); };
$('cerrarPintura').onclick = $('cerrarGarage').onclick = $('cerrarLogros').onclick = () => { mostrar('menu'); pintarMenu(); };
grupo('oRot', ['No', 'Se ven', 'Afectan'], 'roturas'); grupo('oVuelcos', ['Sí', 'No'], 'vuelcos'); grupo('oLenta', ['Sí', 'No'], 'lenta'); grupo('oMapa', ['Gira con el auto', 'Norte arriba'], 'mapaFijo'); for (const [id, k] of [['oHudT', 'hudT'], ['oHudJ', 'hudJ']]) $(id).oninput = e => { op[k] = +e.target.value; guardar(); acomodarHud(); };
$('oNoche').onclick = () => { op.noche = op.noche ? 0 : 1; Guardado.escribir('op', op); pintarMenu(); Menu.cambio(); };
$('oCopa').innerHTML = COPAS.map((c, i) => `<button type="button" data-v="${i}">${c.nombre}</button>`).join(''); $('oCopa').onclick = e => { const b = e.target.closest('button'); if (!b || +b.dataset.v === camp.copa) return; empezarCopa(+b.dataset.v); pintarMenu(); Menu.cambio(); };
$('otraCopa').onclick = () => { empezarCopa(camp.copa); pintarMenu(); Menu.cambio(); }; $('siguiente').onclick = siguienteFecha;
// Teclado: se toca un casillero y después la tecla nueva. Si estaba en otra acción, se intercambian
function pintarTeclas() { $('lTec').innerHTML = Object.entries(ACCION).map(([k, n]) => `<div class="lin"><span>${n}</span>${[0, 1].map(i => `<button type="button" class="suave" data-t="${k}:${i}">${nomTecla(Mando.tec[k][i])}</button>`).join('')}</div>`).join(''); }
$('lTec').onclick = e => { const b = e.target.closest('button'); if (!b) return; pintarTeclas(); const [k, i] = b.dataset.t.split(':'), q = $('lTec').querySelector(`[data-t="${k}:${i}"]`); q.textContent = 'Apretá una tecla'; q.classList.add('falta'); Mando.cazar = c => { Mando.cazar = null; const T = Mando.tec, v = T[k][i]; if (c === 'Backspace' || c === 'Delete') { if (T[k][1 - i]) T[k][i] = ''; } else if (c !== 'Escape' || k === 'pausa') { for (const o in T) T[o] = T[o].map((x, j) => x === c && !(o === k && j === +i) ? (o === k ? '' : v) : x); T[k][i] = c; for (const o in T) if (!T[o][0] && !T[o][1]) T[o] = [...TECLAS0[o]].map(x => Object.values(T).flat().includes(x) ? '' : x); } Guardado.escribir('teclas', T); pintarTeclas(); $('lTec').querySelector(`[data-t="${k}:${i}"]`)?.focus(); }; };
// las teclas de a pie y con amigos no se cambian: se muestran para que no haya que adivinarlas
const FIJAS = { 'A pie': [['E', 'Bajarse, subirse y usar lo que tenés cerca'], ['Shift', 'Correr'], ['Espacio', 'Saltar'], ['1 a 6', 'Elegir lo que llevás en la mano'], ['Clic', 'Golpear, tirar con el arco o usar la herramienta'], ['I', 'Mochila'], ['B', 'Construir en tu terreno']], 'Con amigos': [['T', 'Escribir en el chat'], ['Y', 'Aceptar una carrera'], ['N', 'Rechazarla'], ['G', 'Enganchar la soga para remolcar']], 'En el avión': [['Mouse', 'Apuntar hacia dónde va'], ['W y S', 'Más o menos motor'], ['Clic', 'Tirar bolitas de pintura'], ['E dos veces', 'Saltar en paracaídas']] };
$('lFijas').innerHTML = Object.entries(FIJAS).map(([t, l]) => `<h2>${t}</h2>${l.map(([k, n]) => `<div class="lin"><span>${n}</span><kbd>${k}</kbd></div>`).join('')}`).join('');
$('abrirTeclas').onclick = () => { pintarTeclas(); mostrar('teclado'); }; $('cerrarTeclas').onclick = () => { Mando.cazar = null; mostrar('opciones'); }; $('teclas0').onclick = () => { Mando.cazar = null; Mando.tec = JSON.parse(JSON.stringify(TECLAS0)); Guardado.escribir('teclas', Mando.tec); pintarTeclas(); };
$('abrirOpciones').onclick = () => { Tardo.ver(); $('oHudT').value = op.hudT; $('oHudJ').value = op.hudJ; mostrar('opciones'); $('cerrarOpciones').focus(); }; $('cerrarOpciones').onclick = $('cerrarTaller').onclick = () => { mostrar('menu'); pintarMenu(); };
$('verRepe').onclick = $('verRepe2').onclick = verRepeticion; $('rSalir').onclick = salirRep; $('rPausa').onclick = () => { if (rep.t >= cinta.dura) saltarRep(0); rep.pausa = !rep.pausa; pintarRepe(); }; $('rLento').onclick = () => { rep.lento = !rep.lento; pintarRepe(); }; $('rCam').onclick = () => { rep.cam = (rep.cam + 1) % 3; pintarRepe(); }; $('rAtras').onclick = () => saltarRep(rep.t - 5); $('rAdel').onclick = () => saltarRep(rep.t + 5); $('rAuto').onclick = () => { rep.a = autos[(autos.indexOf(rep.a) + 1) % autos.length]; rep.iTv = -1; pintarRepe(); }; $('rBarra').oninput = e => saltarRep(+e.target.value * cinta.dura);
function pintarTaller() {
  const c = claseMia(), t = taller[c.id] ||= {}; $('tTaller').textContent = c.nombre; $('perillas').innerHTML = PERILLAS.map(p => { const no = p.solo4 && !c.fis.trac4, v = no ? 0 : t[p.id] || 0; return `<div class="campo"><p>${p.nombre}</p><div class="per"><span>${p.menos}</span><input type="range" min="-2" max="2" step="1" value="${v}" data-p="${p.id}" ${no ? 'disabled' : ''} aria-label="${p.nombre}"><span>${p.mas}</span></div><small>${no ? 'El KartCross tiene tracción solo atrás.' : p.texto[Math.sign(v) + 1]}</small></div>`; }).join('');
}
$('perillas').oninput = e => { const c = claseMia(), p = PERILLAS.find(q => q.id === e.target.dataset.p), v = +e.target.value; taller[c.id][p.id] = v; e.target.closest('.campo').querySelector('small').textContent = p.texto[Math.sign(v) + 1]; Guardado.escribir('taller', taller); aplicarTaller(); };
function aplicarTaller() { yo.F = { ...FISICA, ...yo.clase.fis, ...ajusteMio() }; yo.F0 = { ...yo.F }; }
$('deFabrica').onclick = () => { taller[claseMia().id] = {}; Guardado.escribir('taller', taller); aplicarTaller(); pintarTaller(); };
$('abrirTaller').onclick = () => { pintarTaller(); mostrar('taller'); $('cerrarTaller').focus(); };
grupo('oVeh', CLASES.map(c => c.corto || c.nombre), 'veh', Menu.cambio); grupo('oMezcla', ['Iguales', 'Mezclados'], 'mezcla', Menu.cambio);
grupo('oPista', PISTAS.filter(p => !p.abierto && !p.cancha && !p.mia).map(p => p.corto || p.nombre), 'pista', Menu.cambio);
grupo('oNivel', NIVELES.map(n => n.n), 'nivel'); grupo('oEstab', ['Fácil', 'Medio', 'Suelto'], 'manejo'); grupo('oClima', TIEMPOS.map(t => t[0]), 'clima', Menu.cambio);
for (const [id, k, l] of [['oCam', 'cam', CAMS]]) { $(id).innerHTML = l.map((t, i) => `<option value="${i}">${t}</option>`).join(''); $(id).value = op[k]; $(id).onchange = e => { op[k] = +e.target.value; guardar(); }; }
$('oCal').innerHTML = [[0, 'Bajos'], ['L', 'Livianos'], [1, 'Medios'], [2, 'Altos'], [3, 'Ultra']].map(([v, t]) => `<option value="${v}">${t}</option>`).join(''); $('oCal').value = op.liv ? 'L' : op.cal; $('oCal').onchange = e => { const v = e.target.value; op.liv = v === 'L' ? 1 : 0; op.cal = op.liv ? 1 : +v; guardar(); cargando(() => location.reload()); };
$('oLim').innerHTML = LIMITES.map(([v, t]) => `<option value="${v}">${t}</option>`).join(''); $('oLim').value = op.lim ?? 60; $('oLim').onchange = e => { op.lim = +e.target.value; guardar(); setTimeout(() => Tardo.ver(), 1500); };
function armarPost() { post?.borrar(); post = new Post(ren, op.cal); calidad = nitMax(); medida(); }
$('oVueltas').innerHTML = [3, 5, 10, VUELTAS_BOX].map(n => `<button type="button" data-v="${n}" ${n === VUELTAS_BOX ? 'title="La batería se gasta: hay que parar en boxes"' : ''}>${n === VUELTAS_BOX ? n + ' con boxes' : n}</button>`).join(''); $('oVueltas').onclick = e => { const b = e.target.closest('button'); if (b) { op.vueltas = +b.dataset.v; guardar(); pintarMenu(); } };
$('mAnt').onclick = () => Menu.otro(-1); $('mSig').onclick = () => Menu.otro(1); $('correr').onclick = Menu.salir; $('revancha').onclick = largar; $('reiniciar').onclick = () => AV.on ? AV.abandonar() : largar(); $('aMenu').onclick = $('aMenu2').onclick = irMenu; $('seguir').onclick = () => pausar(false);
$('salir').onclick = () => window.nativo ? window.nativo.salir() : 0;
$('vol').value = op.vol; Sonido.vol = op.vol; $('volM').value = op.volMotor; Sonido.volMotor = op.volMotor; $('volM').oninput = e => { op.volMotor = +e.target.value; Sonido.volumenMotor(op.volMotor); guardar(); };
op.volMus ??= .35; op.tema ??= 0; Musica.vol = op.volMus; Musica.elegido = op.tema; $('volMu').value = op.volMus; $('oTema').innerHTML = TEMAS.map((t, i) => `<option value="${i}">${t[0]}</option>`).join(''); $('oTema').value = op.tema;
const ponerMusica = () => estado === 'menu' ? Musica.para('menu') : Musica.para(pista.def.lugar === 'cancha' || pista.def.cancha ? 'cancha' : pista.def.id === 'colorada' ? 'colorada' : pista.def.lugar || 'patio', ses.noche);
$('volMu').oninput = e => { op.volMus = +e.target.value; Sonido.iniciar(); Musica.volumen(op.volMus); ponerMusica(); guardar(); }; $('oTema').onchange = e => { op.tema = Musica.elegido = +e.target.value; Sonido.iniciar(); ponerMusica(); guardar(); };
addEventListener('pointerdown', () => { if (!Sonido.ctx && Sonido.crudo) { Sonido.iniciar(); ponerMusica(); } });
$('vol').oninput = e => { op.vol = +e.target.value; Sonido.volumen(op.vol); guardar(); };

// ---------- Pantalla del volante
let asist = null, desdePausa = false;
const PASOS = [
  { t: 'Dejá todo suelto', d: 'Pisá cada pedal una vez y soltalo, tirá y soltá el freno de mano, y dejá el volante derecho. Después tocá Seguir.', base: true },
  { t: 'Girá a la izquierda', d: 'Hasta donde quieras que sea el tope de dirección (un cuarto o media vuelta es cómodo). Después volvé al centro.', k: 'i' },
  { t: 'Girá a la derecha', d: 'Hasta el mismo punto del otro lado, y volvé al centro.', k: 'd' },
  { t: 'Pisá el acelerador', d: 'A fondo, y soltalo.', k: 'gas' }, { t: 'Pisá el freno', d: 'A fondo, y soltalo.', k: 'freno', opc: true },
  { t: 'Tirá del freno de mano', d: 'A fondo, y soltalo. Si no tenés, podés usar un botón del volante.', k: 'mano', opc: true },
  { t: 'Botón de turbo', d: 'Apretá el botón o la leva que quieras.', k: 'turbo', opc: true }, { t: 'Botón de cámara', d: 'Cambia entre detrás, a bordo y tarima.', k: 'camara', opc: true },
  { t: 'Botón para volver a la pista', d: 'Por si quedás trabado.', k: 'volver', opc: true }, { t: 'Botón de pausa', d: '', k: 'pausa', opc: true }, { t: 'Botón para las máquinas', d: 'Baja el balde de la pala, saca el brazo de la excavadora o levanta la caja del camión.', k: 'obra', opc: true }, { t: 'Botón para marcar una rampa', d: 'Con la pala, la topadora o la retro.', k: 'rampa', opc: true }, { t: 'Botón para subir el filo', d: 'Sube la pala o la rampa de a 5 centímetros.', k: 'palaS', opc: true }, { t: 'Botón para bajar el filo', d: '', k: 'palaB', opc: true }, { t: 'Botón para más inclinación', d: '', k: 'incS', opc: true }, { t: 'Botón para menos inclinación', d: '', k: 'incB', opc: true }
];
function abrirMando() { sintiendo = 0; desdePausa = estado === 'pausa'; mostrar('mando'); asist = null; pintarMando(); Mando.nativo?.enviar('R'); }
function cerrarMando() { asist = null; mostrar(desdePausa ? 'pausa' : 'menu'); pintarMenu(); }
$('abrirMando').onclick = $('abrirMando2').onclick = abrirMando; $('listoMando').onclick = cerrarMando;
function paso(n) { sintiendo = 0;
  if (n >= PASOS.length) { Mando.mapa = asist.m; Guardado.escribir('mapa', Mando.mapa); if (!asist.solo) { Mando.ffb.signo = 0; Mando.guardarFfb(); } Mando.elegir(); asist = null; pintarMando(); return; }
  const p = PASOS[n]; asist.n = n; if (!p.base) asist.cap = Mando.capturar(asist.base = Mando.foto(), { minimo: p.k === 'i' || p.k === 'd' ? .05 : .3, soloEje: p.k === 'i' || p.k === 'd', sin: p.k === 'd' ? null : asist.m.giro }); pintarMando();
}
const SOLO = PASOS.findIndex(p => p.k === 'turbo');
$('soloBotones').onclick = () => { asist = { n: SOLO, m: { ...Mando.mapa }, solo: true }; paso(SOLO); };
$('configurar').onclick = () => { asist = { n: 0, m: {} }; paso(0); };
$('seguirPaso').onclick = () => { if (PASOS[asist.n].base) paso(1); else if (PASOS[asist.n].opc) paso(asist.n + 1); }; $('cancelarPaso').onclick = () => { asist = null; pintarMando(); };
function mirarAsistente() {
  if (!asist || PASOS[asist.n].base || !asist.cap) return;
  const p = PASOS[asist.n], r = asist.cap.paso(); $('avance').style.transform = `scaleX(${r.avance || 0})`; if (!r.listo) return; const c = r.listo, m = asist.m;
  if (p.k === 'i') m.giro = { g: c.g, eje: c.eje, c: c.r, i: c.x };
  else if (p.k === 'd') { if (c.g !== m.giro.g || c.eje !== m.giro.eje || Math.sign(c.x - m.giro.c) === Math.sign(m.giro.i - m.giro.c)) { cartel('Ese giro fue para el mismo lado. Probá de nuevo.', 2.5); return paso(asist.n); } m.giro.d = c.x; }
  else m[p.k] = c.boton != null ? { g: c.g, boton: c.boton } : { g: c.g, eje: c.eje, r: c.r, x: c.x };
  paso(asist.n + 1);
}
function pintarMando() {
  const hay = Mando.disp.filter(Boolean), d = Mando.dispVolante(); $('asistente').hidden = !asist; $('resumen').hidden = !!asist;
  $('dispositivos').textContent = hay.length ? hay.map(x => x.nombre + (x.ffb ? ' (con fuerza)' : '')).join(' · ') : 'No encontré ningún volante. Prendé la base, revisá que MOZA Pit House la vea, y tocá Buscar de nuevo.';
  $('configurar').disabled = !hay.length; $('configurar').textContent = Mando.mapa.giro ? 'Configurar de nuevo' : 'Configurar volante y pedales';
  if (asist) { const p = PASOS[asist.n]; $('pTitulo').textContent = p.t; $('pTexto').textContent = p.d; $('pNum').textContent = asist.solo ? `Paso ${asist.n + 1 - SOLO} de ${PASOS.length - SOLO}` : `Paso ${asist.n + 1} de ${PASOS.length}`; $('seguirPaso').hidden = !(p.base || p.opc); $('seguirPaso').textContent = p.base ? 'Seguir' : 'Omitir'; }
  $('soloBotones').hidden = !Mando.mapa.giro; $('rsens').value = op.sens; $('nsens').textContent = Math.round(op.sens * 100) + ' %';
  const f = Mando.tieneFuerza(); $('probar').disabled = !f || Mando.probando;
  $('eFuerza').textContent = !d ? 'Primero configurá el volante.' : !f ? 'Windows no me deja mandarle fuerza a este volante. Cerrá otros juegos y tocá Buscar de nuevo.' : Mando.ffb.signo ? 'Fuerza activada. La dirección ya está probada.' : 'Apagada hasta hacer la prueba: el volante se va a mover apenas, solo. Sacá las manos.';
  $('sentir').hidden = !d || !f || !Mando.ffb.signo; $('sentir').textContent = sintiendo > 0 ? 'Cortar la fuerza' : 'Sentir la dureza';
  for (const k of ['fuerza', 'amort', 'vib', 'det']) { Mando.ffb[k] ??= .6; $('r' + k).value = Mando.ffb[k]; $('n' + k).textContent = Math.round(Mando.ffb[k] * 100) + ' %'; }
}
for (const k of ['fuerza', 'amort', 'vib', 'det']) $('r' + k).oninput = e => { Mando.ffb[k] = +e.target.value; $('n' + k).textContent = Math.round(Mando.ffb[k] * 100) + ' %'; Mando.guardarFfb(); };
DIRECCION.sens = op.sens; $('rsens').oninput = e => { op.sens = DIRECCION.sens = +e.target.value; $('nsens').textContent = Math.round(op.sens * 100) + ' %'; guardar(); };
$('rebuscar').onclick = () => Mando.nativo?.enviar('R');
$('sentir').onclick = () => { sintiendo = sintiendo > 0 ? 0 : 12; pintarMando(); };
$('probar').onclick = async () => { sintiendo = 0; $('probar').disabled = true; $('eFuerza').textContent = 'Probando…'; const r = await Mando.probar(); pintarMando(); if (r !== 'ok') $('eFuerza').textContent = 'El volante no se movió. Subí la fuerza general en MOZA Pit House y probá de nuevo.'; };
setInterval(() => {
  if ($('mando').hidden) return; mirarAsistente(); { const l = Mando.apretados(), t = l.length ? 'Recibo: ' + l.slice(0, 6).join(', ') : Mando.disp.filter(Boolean).length ? 'Apretá cualquier botón del volante: acá tiene que aparecer.' : ''; if ($('recibo').textContent !== t) $('recibo').textContent = t; } const g = Mando.giroCrudo() || 0; $('vGiro').style.transform = `translateX(${clamp(-g, -1, 1) * 100}%)`;
  for (const k of ['gas', 'freno', 'mano']) $('v' + k).style.transform = `scaleX(${Mando.pedal(Mando.mapa[k])})`;
}, 16);
Mando.alCambiar = () => { pintarMenu(); if (!$('mando').hidden) pintarMando(); };

$('version').textContent = $('versionCarga').textContent = `Versión ${VERSION}`;
if (venia) { $('novedad').hidden = false; $('novedad').textContent = `Primera vez con la ${VERSION}: ${NOVEDADES}. Conservé tus opciones y tu volante${fzNueva ? ', con la fuerza en 35 %: subila de a poco' : ''}.`; }
addEventListener('resize', () => { medida(); acomodarHud(); }); acomodarHud(); addEventListener('blur', () => { if (estado === 'carrera' || estado === 'largada') pausar(true); });
document.fonts.load('italic 800 90px "Barlow Condensed"').catch(() => 0).then(() => cargarRecursos(a => { $('pCarga').style.transform = `scaleX(${a})`; }, [1024, 2048, 4096, 4096][op.cal])).then(() => Sueltos.cargar()).then(() => Efectos.cargar(ren)).then(() => Sonido.cargar()).then(() => { const tA = performance.now(); armarPost(); post.preparar(); const tB = performance.now(); cargarPista(); medida(); pintarMenu(); ren.setRenderTarget(post.sc); ren.compile(Garage.esc, cam); ren.setRenderTarget(null); const tC = performance.now(); Tardo.anota('ab', [tC, tA, tC - tB - Tardo.mat, Tardo.mat + tB - tA]); Mando.iniciar(); $('carga').hidden = true; $('correr').focus({ preventScroll: true }); requestAnimationFrame(t => { antes = t; cuadro(t); }); }).catch(e => { console.error(e); $('carga').firstChild.textContent = 'No pude cargar el juego: ' + e.message; });

// ---------- Actualizaciones
const Actual = {
  async buscar(aMano) {
    if (!window.nativo?.buscarAct) return; $('aEstado').textContent = 'Buscando…'; const r = await nativo.buscarAct(); $('aEstado').textContent = r.error ? 'No pude buscar. Revisá la conexión.' : r.hay ? `Hay una versión nueva: ${r.version}.` : `Tenés la última versión, la ${VERSION}.`; if (!r.hay) return;
    $('actual').hidden = false; $('aTit').textContent = `Salió la versión ${r.version}`; $('aTxt').textContent = r.notas.replace(/\.$/, '') + '.' + (r.mano ? ' Esta vez hay que bajarla a mano.' : ' Tu progreso y tu volante quedan como están.'); $('aBoton').hidden = !!r.mano; if (aMano) { mostrar('menu'); pintarMenu(); $('menu').scrollTop = 0; $('aBoton').focus(); }
  },
  async bajar() {
    const b = $('aBoton'); b.disabled = true; b.textContent = 'Bajando…'; $('aTubo').hidden = false; $('aBarra').style.transform = 'scaleX(0)'; const r = await nativo.bajarAct(); if (r.ok) { b.textContent = 'Reiniciando…'; $('aBarra').style.transform = 'scaleX(1)'; guardarHist(); setTimeout(() => nativo.reiniciarAct(), 600); return; } b.disabled = false; b.textContent = 'Probar de nuevo'; $('aTxt').textContent = r.error;
  }
};
$('aBoton').onclick = () => Actual.bajar(); $('aBuscar').onclick = () => Actual.buscar(true); $('aBuscar').parentElement.hidden = !window.nativo?.buscarAct;
window.nativo?.avanceAct?.((a, t) => { $('aBarra').style.transform = `scaleX(${a})`; $('aBoton').textContent = `Bajando ${Math.round(a * 100)} % de ${(t / 1048576).toFixed(t < 1e7 ? 1 : 0).replace('.', ',')} MB`; }); setTimeout(() => Actual.buscar(false), 1500);
