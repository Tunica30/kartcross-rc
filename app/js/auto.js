// AUTO: modelo 3D del KartCross, física con derrape y manejo de los rivales.
const AUTOS = [
  { nombre: 'Naranja', num: 7, a: '#ff5a1f', b: '#f7f3ea' }, { nombre: 'Celeste', num: 10, a: '#3db4ec', b: '#ffffff' },
  { nombre: 'Lima', num: 22, a: '#a8d820', b: '#22252b' }, { nombre: 'Magenta', num: 4, a: '#e3127e', b: '#ffd9ec' },
  { nombre: 'Amarillo', num: 31, a: '#ffcb1f', b: '#1d3fae' }, { nombre: 'Rojo', num: 18, a: '#d3202b', b: '#ffffff' }
];
const DIRECCION = { sens: .4 }; // sensibilidad con volante: 0 muy tranquila, 1 directa y sin filtro (como era en la 0.3)
// Manejo "Fácil": el auto se cruza cuando se lo pedís, pero hasta un ángulo y no más (radianes)
const FACIL = { agarre: 1.10, cola: 1.10, resbala: .93, normal: .10, gas: .34, mano: .42, firme: 160, barro: .7 };
let SUELO = { agarre: 1, mojado: 0 }; // lo cambia el clima
const PILOTOS = ['Rulo', 'Tati', 'Colo', 'Mecha', 'Pancho'];

// Números para tocar si querés cambiar cómo se siente el auto
const FISICA = {
  velMax: 30, empuje: 23, freno: 24, reversa: 9, gravedad: 33,
  mu: 0.93,            // agarre de la tierra
  picoY: 0.15,         // ángulo (radianes) en que la goma da su máximo de costado
  picoX: 0.13,         // patinaje en que da su máximo empujando
  resbala: 0.80,       // agarre que queda cuando ya patina del todo
  ejeDel: 0.92, ejeTra: 0.82, medioAncho: 0.8, inercia: 1.0, pesoDel: 0.46,
  alto: 0.40,          // altura del peso: más alto, más se carga atrás al acelerar y adelante al frenar
  masaRueda: 0.16,     // cuánto tarda el eje trasero en tomar vueltas
  trompa: 1.05,         // agarre extra adelante: más alto, dobla más y la cola se va antes
  trac4: 0, centro: 6,  // parte del motor que va adelante, y cuánto se atan los dos ejes
  bache: .6,            // cuánto se carga y se aliviana en los pozos
  hunde: 1, despeje: .12, balanceo: 1, dureza: 1,
  dobla: 0.60,         // ángulo máximo de las ruedas delanteras (radianes)
  turboEmpuje: 12, turboVel: 1.3, turboGasto: 0.42, turboCarga: 0.3
};
// Curva de la goma: sube hasta 1 en el pico y después cae de a poco, como la tierra suelta
const goma = (q, rs = FISICA.resbala) => q < 1 ? q * (1.5 - .5 * q * q) : rs + (1 - rs) / (1 + (q - 1) * (q - 1) * .9);

// Tipos de vehículo. fis pisa los números de FISICA; trac4 es la parte del motor que va adelante (0: tracción trasera)
const rds = (x, y, z, a, x2 = x, y2 = y, z2, a2 = a) => [[x, y, z, y, a], [-x, y, z, y, a], [x2, y2, z2, y2, a2], [-x2, y2, z2, y2, a2]]; // x, y, z, radio, ancho
const CLASES = [
  { id: 'kart', nombre: 'KartCross', detalle: 'Tracción trasera: el que más derrapa', pre: '', motor: 'kart', ruedas: rds(.8, .39, .92, .32, .82, .45, -.82, .44), fis: {}, cam: [1.18, -.1, .72], caja: [1.2, 1.75, 1.45], lejos: 1, masa: 1, radio: .86, antena: [.24, .97, -1], techo: 1.5, faros: [.14, .665, 1.24] },
  { id: 'monster', nombre: 'Monster truck', corto: 'Monster', detalle: 'Ruedas enormes: pasa el barro como si nada, pero se bambolea', pre: 'monster_', motor: 'monster', ruedas: rds(1, .72, 1.02, .6, 1, .72, -1), lejos: 1.28, masa: 1.8, radio: 1.02, cam: [2.32, .02, 1.75], caja: [1.45, 2.5, 1.85], antena: [.5, 2.1, -.5], techo: 2.2, faros: [.44, 1.46, 1.4], llanta: '#d8dade',
    fis: { ejeDel: 1.02, ejeTra: 1, medioAncho: 1, inercia: 1.35, pesoDel: .5, alto: .60, mu: .90, empuje: 25, velMax: 27.5, freno: 21, masaRueda: .34, dobla: .60, trompa: 1.26, trac4: .38, centro: 2.5, hunde: .45, despeje: .3, balanceo: 1.9, dureza: .55 } },
  { id: 'rally', nombre: 'Rally 4x4', corto: 'Rally 4x4', detalle: 'Tracción en las cuatro: el más firme, corre y perdona', pre: 'rally_', motor: 'rally', ruedas: rds(.74, .38, .95, .27, .74, .38, -.85), lejos: 1.02, masa: 1.1, radio: .88, cam: [1.06, .60, .86], caja: [1.05, 1.6, 1.6], antena: null, techo: 1.29, faros: [.56, .56, 1.3], llanta: '#e8e2cf',
    fis: { ejeDel: .95, ejeTra: .85, medioAncho: .74, inercia: 1.12, pesoDel: .52, alto: .30, mu: .97, empuje: 24, velMax: 31.5, picoY: .14, resbala: .82, trompa: 1.13, trac4: .33, centro: 3, hunde: 1.15, despeje: .09, balanceo: .7, dureza: 1.4 } },
  { id: 'buggy', nombre: 'Buggy 4x4', detalle: 'Liviano y nervioso: el más rápido y el que mejor salta', pre: 'buggy_', motor: 'buggy', ruedas: rds(.88, .43, 1.06, .34, .88, .43, -.96, .36), lejos: 1.02, masa: .85, radio: .92, cam: [1.26, -.02, .8], caja: [1.2, 1.55, 1.6], antena: [-.13, .8, -.3], techo: 1.14, faros: [.13, .60, 1.25], llanta: '#f2f28a',
    fis: { ejeDel: 1.06, ejeTra: .96, medioAncho: .88, inercia: 1.02, pesoDel: .47, alto: .27, mu: .95, empuje: 27, velMax: 32, freno: 25, masaRueda: .14, trompa: 1.20, trac4: .28, centro: 2, salta: 1.2, hunde: .95, despeje: .13, balanceo: .9, dureza: 1.1 } },
  { id: 'truggy', nombre: 'Truggy', detalle: 'Mezcla de buggy y monster: aguanta barro, saltos y piedras sin perder velocidad', pre: 'truggy_', motor: 'buggy', ruedas: rds(.96, .52, 1.10, .42, .96, .52, -1.02), lejos: 1.12, masa: 1.05, radio: .98, cam: [1.46, 0, .8], caja: [1.3, 1.75, 1.75], antena: [-.2, .95, -.3], techo: 1.35, faros: [.24, .74, 1.4], llanta: '#f4f4f0',
    fis: { ejeDel: 1.10, ejeTra: 1.02, medioAncho: .96, inercia: 1.14, pesoDel: .48, alto: .34, mu: .94, empuje: 26, velMax: 30.5, freno: 24, masaRueda: .2, trompa: 1.20, trac4: .32, centro: 2.2, salta: 1.16, hunde: .62, despeje: .2, balanceo: 1.15, dureza: .9 } },
  { id: 'camion', nombre: 'Camión de carreras', corto: 'Camión', detalle: 'Pesado y con mucha fuerza: cuesta frenarlo, pero el que lo choca pierde', pre: 'camion_', motor: 'monster', ruedas: rds(.86, .50, 1.05, .36, .86, .50, -.95, .52), lejos: 1.3, masa: 2.6, radio: 1.0, cam: [1.86, 0, 1.12], caja: [1.2, 2.4, 1.8], antena: null, techo: 2.1, faros: [.62, .53, 1.7], llanta: '#e4e6ea',
    fis: { ejeDel: 1.05, ejeTra: .95, medioAncho: .86, inercia: 1.5, pesoDel: .54, alto: .46, mu: .92, empuje: 23, velMax: 28.5, freno: 19, masaRueda: .32, dobla: .58, trompa: 1.22, trac4: .22, centro: 2, trepa: .5, hunde: .85, despeje: .2, balanceo: 1.5, dureza: .8 } },
  { id: 'drift', nombre: 'Auto de drift', corto: 'Drift', detalle: 'Gomas lisas y mucha dirección: se cruza enseguida y se sostiene cruzado', pre: 'drift_', motor: 'rally', ruedas: rds(.78, .35, 1.02, .27, .78, .35, -.92, .31), lejos: 1.04, masa: 1, radio: .9, cam: [.93, .55, .78], caja: [1.05, 1.4, 1.65], antena: null, techo: 1.15, faros: [.5, .44, 1.5], llanta: '#d9b64a',
    fis: { ejeDel: 1.02, ejeTra: .92, medioAncho: .78, inercia: 1.0, pesoDel: .52, alto: .26, mu: .91, empuje: 29, velMax: 30, dobla: .72, picoY: .18, resbala: .94, trompa: 1.24, hunde: 1.35, despeje: .07, balanceo: .6, dureza: 1.6, deriva: 1.2, sigue: 13 } }
];

const VT = new THREE.Vector3();

class Auto {
  constructor(d, nombre, humano, clase = CLASES[0], ajuste = null) {
    this.clase = clase; this.ruedas = clase.ruedas; this.F = { ...FISICA, ...clase.fis, ...(ajuste || {}) }; this.F0 = { ...this.F };
    Object.assign(this, { d, nombre, humano, modelo: modeloAuto(d, clase), ctl: { giro: 0, gas: 0, freno: 0, mano: false, turbo: false } });
  }
  ubicarEn(pista, s, lat) {
    const p = pista.punto(s, lat);
    Object.assign(this, {
      pista, x: p.x, z: p.z, y: pista.altura(p.x, p.z), vx: 0, vy: 0, vz: 0, ang: p.ang, w: 0, idx: Math.round(s), s, lat, aire: 0, piso: true,
      turbo: 0.35, usando: false, derrape: 0, vuelta: 0, mejor: Infinity, inicioVuelta: 0, fin: 0, vel: 0, lado: 0, giroR: 0, trabado: 0, giraT: 0, giraD: 0, patina: 0, acel: 0, acelL: 0, carga: 1, vsA: 0, cava: 0, hoyo: 0, hundV: 0, empantanado: 0,
      sp: { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0, a: 0, va: 0, b: 0, vb: 0 }, cab: 0, rol: 0, desvio: 0, seguro: null, agua: 0, cuesta: null, golpe: 0, aterriza: 0, maxS: s, enA: false, quiereA: null, bat: 1, pot: 1, cargando: false, paro: false, quiereB: false
    });
    this.dibujar(0);
  }
  volver() { // la mano que levanta el autito y lo vuelve a poner
    if (!this.humano) { const t = Math.abs(this.s - (this.reS ?? -99)) < 12; this.reK = t ? (this.reK || 0) + 1 : 0; this.reS = this.s; this.s += this.reK * 6; } // si se traba siempre en el mismo lugar, lo dejan más adelante
    this.tum = null; this.tumA = 0; this.cab = this.rol = 0;
    const m = this.maxS, v = this.vuelta, p = this.pista.rescate ? this.pista.rescate(this) : this.enA ? this.pista.atajo.punto(this.kA || 0) : this.pista.punto(this.s, clamp(this.lat, -2, 2));
    Object.assign(this, { x: p.x, z: p.z, ang: p.ang, vx: 0, vz: 0, vy: 0, w: 0, giraT: 0, giraD: 0, cava: 0, hoyo: 0, empantanado: 0, y: this.pista.altura(p.x, p.z) + 1.4, trabado: 0, maxS: m, vuelta: v });
  }
  bordes(dt, facil) {
    // Borde de la pista: caño de drenaje, rebota y raspa. En el mundo abierto no hay borde: piedras, árboles y agua honda
    if (this.pista.abierto) { if (!this.remolque) this.pista.limites(this, dt); } else if (this.pista.def.cancha) limitesCancha(this);
    if (!this.pista.abierto || !this.humano) { const u = this.pista.situar ? this.pista.situar(this) : this.pista.ubicar(this.x, this.z, this.idx), n = u.p, LM = u.lim || LIM; this.kA = u.k; if (this.pista.subeBaja) this.pista.subeBaja.paso(this, dt);
    this.idx = u.i; this.s = u.s; this.lat = u.lat; this.maxS = Math.max(this.maxS, this.s);
    if (Math.abs(u.lat) > LM && !this.pista.abierto && !this.pista.def.cancha) {
      const sg = Math.sign(u.lat), nx = n.tz * sg, nz = -n.tx * sg, ex = Math.abs(u.lat) - LM;
      this.x -= nx * ex; this.z -= nz * ex; this.lat = sg * LM;
      const vn = this.vx * nx + this.vz * nz;
      if (vn > 0) {
        const m = Golpe.medidas(this), s = Math.sin(this.ang), c = Math.cos(this.ang), la = nx * c - nz * s, ad = nx * s + nz * c, lx = clamp(la * 6, -1, 1) * m.hw, lz = clamp(ad * 6, -1, 1) * m.hl, k = vn > 6 ? 1 : .25; // de refilón no lo hace girar
        Golpe.contra(this, nx, nz, (lx * c + lz * s) * k, (lz * c - lx * s) * k, .2);
        if (vn > 2.5) this.sp.vr += sg * Math.min(vn, 8) * 0.25;
      }
      const dif = envolver(n.ang - this.ang);
      if (Math.abs(dif) < 1.7) this.ang += dif * (facil ? 4 : 2.2) * dt;
    } }
  }
  paso(dt, correr) {
    if (this.tum) { Golpe.paso(this, dt); this.zona = this.pista.zonaEn(this.s, this); this.bordes(dt, false); return; }
    const F = this.F, c = this.ctl, sn = Math.sin(this.ang), cs = Math.cos(this.ang);
    let vf = this.vx * sn + this.vz * cs, vl = this.vx * cs - this.vz * sn; // adelante / izquierda
    const vf0 = vf, vl0 = vl, ayuda = this.ayuda || 1, est = this.estab == null ? 1 : this.estab, facil = this.humano && !!this.facil;
    if (this.conBat && correr) pasoBateria(this, dt);
    this.usando = c.turbo && this.turbo > 0.01 && c.gas > 0 && correr;
    if (this.usando) this.turbo = Math.max(0, this.turbo - F.turboGasto * dt);
    const vm = F.velMax * (this.pot ?? 1) * ayuda * (this.usando ? F.turboVel : 1);
    const pegado = this.piso || this.aire < 0.05, largo = F.ejeDel + F.ejeTra, D4 = F.trac4 > 0, av = Math.abs(vf);
    const tab = this.tab = this.pista.abierto && Obr.n ? Obr.bajo(this) : null; if (tab && pegado && this.y - Obr.h < .3) Obr.carga(this, tab, dt); const zona = this.zona = tab ? null : this.pista.zonaEn(this.s, this), pisa = zona && pegado ? zona.pisar(this, vf, dt) : null, hund = pisa ? pisa.hund * F.hunde * (facil ? FACIL.barro : 1) : 0, barro = !!pisa && zona.tipo === 'barro';
    const bl = this.bl = !zona && !tab && pegado && this.pista.abierto && Tierra.on ? Tierra.tipo(this.x, this.z) : 0, des = this.des || 0; // material blando, y cuánto se desinflaron las ruedas (0 a 1)
    this.hund = hund; this.medio = pisa && hund > 0.015 ? zona.tipo : '';
    // Charcos de la lluvia: a velocidad la goma flota
    const ch = !zona && pegado && SUELO.mojado > .3 && this.pista.charco ? clamp((this.pista.charco(this.x, this.z) + SUELO.mojado - 1.1) * 3, 0, 1) : 0; if (ch) vf -= vf * ch * .22 * dt;
    // Con teclado (y para los rivales) la dirección se limita sola según la velocidad; con volante es directa
    let delta = c.giro * F.dobla;
    if (this.directo) {
      // A más velocidad hace falta menos ángulo: el recorrido del volante se reparte sobre lo que la goma puede usar.
      // Para contravolantear en un derrape queda siempre todo el ángulo disponible
      const s = DIRECCION.sens, e = .5 * (1 - s), x = c.giro * (1 - e) + c.giro ** 3 * e, usa = Math.atan(largo * F.mu * F.gravedad * SUELO.agarre / Math.max(9, vf * vf)) + F.picoY * 1.15, b = av > 4 ? Math.atan2(vl, vf) : 0;
      let top = lerp(Math.min(F.dobla, usa), F.dobla, s ** 1.6); if (b * x > 0) top = lerp(top, F.dobla, suave(.07, .28, Math.abs(b)));
      delta = x * top;
      // En Fácil las ruedas contravolantean solas: con sostener el volante alcanza
      if (facil) delta = clamp(delta + clamp(b, -.6, .6) * .8, -F.dobla, F.dobla);
    } else {
      const top = Math.min(F.dobla, Math.atan(largo * F.mu * F.gravedad * SUELO.agarre / Math.max(9, vf * vf)) + 0.16), der = vf > 4 ? Math.atan2(vl, vf) : 0;
      delta = clamp(c.giro * top + clamp(der, -0.6, 0.6) * 0.85, -F.dobla, F.dobla);
    }
    // rueda rota: el auto tira para ese lado y la dirección queda floja
    const rot = this.rotas; if (rot) { const ti = (rot[0] - rot[1]) * .055 + (rot[2] - rot[3]) * .025; if (ti || rot[0] + rot[1] > .5) { this.giraRota = (this.giraRota || 0) + vf * dt / .4; delta = clamp(delta * (1 - .16 * Math.max(rot[0], rot[1])) + (ti + Math.sin(this.giraRota) * .012 * (rot[0] + rot[1])) * suave(.5, 6, av), -F.dobla, F.dobla); } }
    // ruedas desinfladas en piso firme: la goma se retuerce, el auto contesta tarde y se pasa de largo, como flotando
    const fl = this.floja = des && pegado && !bl && !barro ? des * (this.pisoDuro ?? .6) : 0; if (fl && dt > 0) { const w = lerp(16, 8.5, fl); this.gomV = (this.gomV || 0) + ((delta - (this.gomD ??= delta)) * w * w - (this.gomV || 0) * 2 * lerp(.6, .24, fl) * w) * dt; this.gomD += this.gomV * dt; delta = clamp(lerp(delta, this.gomD, Math.min(1, fl * 1.3) * suave(1, 7, av)), -F.dobla, F.dobla); } else { this.gomD = delta; this.gomV = 0; }
    this.delta = delta; this.auto = 0; if (this.humano && dt > 0) { const e = F.ejeDel, w = F.medioAncho, hx = this.x + sn * e, hz = this.z + cs * e, dh = this.piso && !this.tab ? this.pista.altura(hx + cs * w, hz - sn * w) - this.pista.altura(hx - cs * w, hz + sn * w) : 0; this.bacheV = (this.bacheV || 0) + (clamp((dh - (this.dhA ?? dh)) / dt, -6, 6) - (this.bacheV || 0)) * Math.min(1, 60 * dt); this.dhA = dh; }
    let mano = c.mano === true ? 1 : +c.mano || 0, gas = correr ? c.gas : 0, fre = correr ? c.freno : 0; const tira = mano;
    if (this.humano) mano *= facil ? .5 : est > .5 ? .75 : 1; // el freno de mano cruza de a poco
    // En Fácil, si venís demasiado rápido para la curva, el auto afloja el gas y frena apenas
    if (facil && pegado && this.pista.V && !this.pista.abierto && !this.pista.def.cancha) { const N = this.pista.N, i = ((Math.floor(this.s + av * .22) % N) + N) % N, sobra = av - (this.enA ? this.pista.atajo.v : this.pista.V[i]) * Math.sqrt(SUELO.agarre * F.mu / .93) * .97; if (sobra > 0) { gas *= 1 - clamp(sobra * .22, 0, .85); fre = Math.max(fre, clamp((sobra - 1) * .10, 0, .45)); } }
    // Motor eléctrico: la fuerza depende de lo que giran las ruedas traseras, no de lo que avanza el auto.
    // Al soltar el gas retiene un poco, y eso descarga la cola en plena curva
    const gt = this.giraT, gd = this.giraD; let motor = 0, frT = 0, frD = 0, atras = false;
    if (gas > 0) motor = gas * (F.empuje * (this.pot ?? 1) * ayuda + (this.usando ? F.turboEmpuje : 0)) * clamp(1.15 * (1 - Math.sign(gt) * (gt / vm) ** 2), -0.4, 1);
    if (this.bultos) { if (motor > 0) motor *= 1 - .25 * this.bultos; } // cargado acelera menos
    if (this.dura && motor > 0) motor *= 1 + .75 * this.dura * clamp(1 - av / 14, 0, 1); // en primera: menos velocidad, más fuerza para trepar
    if (fre > 0) { if (vf > 0.6) { frT += F.freno * (1 - (F.frenoD || .46)) * fre; frD += F.freno * (F.frenoD || .46) * fre; } else if (gas < .1) { atras = true; motor = gt > -F.reversa ? -13 * fre : 0; } }
    if (this.enA) frT += 2.4; // el atajo es de tierra suelta: se ahorra camino pero se frena algo
    if (gas < .1 && !atras) frT += 1.6 + Math.min(2.2, Math.abs(gt) * .12);
    if (mano > 0.03) { motor *= 1 - mano; frT += 34 * mano; }
    // Ayuda de tracción: total para los rivales, a medias con "Con ayuda", nada en "Suelto"
    const tc = this.humano ? (facil ? .8 : est > .5 ? .6 : .3) : .85;
    if (tc && motor > 0) { const q = (gt - Math.max(0, vf)) / Math.max(av, 3) / F.picoX, cola = this.humano ? 0 : Math.abs(Math.atan2(vl, Math.max(4, av))) * .9; motor *= 1 - tc * clamp((q - (this.humano ? 1.6 : .9)) * .7 + cola, 0, .92); }
    if (pegado) {
      // Peso en cada rueda: se va atrás al acelerar, adelante al frenar y afuera al doblar; en las lomas el auto se aliviana
      // En una cuesta fuerte la goma apoya menos y el peso se va a las ruedas de abajo: por eso trepar depende de la tracción, la cubierta y el motor
      const cu = this.pista.abierto && this.cuesta, cL = cu ? cu[0] * sn + cu[1] * cs : 0, cT = cu ? cu[0] * cs - cu[1] * sn : 0, cQ = Math.hypot(cL, cT), dura = this.humano ? suave(.34, .75, cQ) : 0, cosQ = 1 / Math.sqrt(1 + cQ * cQ), cosL = lerp(1, 1 / Math.sqrt(1 + cL * cL), dura); this.dura = dura;
      const G = F.gravedad * this.carga * lerp(1, cosQ, dura), tl = clamp((this.acel + F.gravedad * cL * cosQ * dura) * F.alto / largo, -.30 * G, .30 * G), tt = clamp(this.acelL * F.alto / (2 * F.medioAncho), -.21 * G, .21 * G);
      const sD = Math.sin(delta), cD = Math.cos(delta), mu0 = F.mu * lerp(1, (F.trepa || 1) * (D4 ? 1.62 : 1.5), dura) * (this.garra ? 1 + .9 * suave(.2, .6, cQ) : 1) * SUELO.agarre * (1 - ch * .25) * (!zona && this.pista.vivo ? this.pista.vivo.agarre(this.x, this.z, SUELO.mojado) : 1) * (facil ? FACIL.agarre : 1) * (des ? 1 + des * (bl || barro ? .15 : -.09) : 1), resb0 = facil ? FACIL.resbala : F.resbala, v0 = 2.6;
      let X = 0, Y = 0, M = 0, FT = 0, KT = 0, FD = 0, KD = 0, tor = 0, capD = .01, adhT = 0, capT = .01, satD = 0;
      for (let i = 0; i < 4; i++) {
        const del = i < 2, izq = i % 2 === 0, f = del ? F.ejeDel : -F.ejeTra, l = izq ? F.medioAncho : -F.medioAncho;
        const N = Math.max(.02 * G, (del ? G * F.pesoDel - tl : G * (1 - F.pesoDel) + tl) / 2 + (izq ? -tt : tt) * (del ? .56 : .44));
        // El barro tapa los tacos: menos agarre cuanto más se hunde. El agua levanta la goma a alta velocidad
        const h = pisa ? pisa.h[i] * F.hunde * (facil ? FACIL.barro : 1) : 0, kS = !h ? 1 : barro ? lerp(1, lerp(.47, .62, des), suave(0, .2, h)) : lerp(1, .6, suave(0, .3, h) * suave(4, 20, av)), kC = bl && (!del || D4) ? lerp(1, .34, suave(.04, .15, this.cava)) : 1;
        const cap = mu0 * kS * kC * N * (del ? F.trompa : facil ? FACIL.cola * (1 - .3 * Math.min(1, tira * 1.3)) : 1) * (rot ? 1 - .42 * rot[i] : 1) * (this.dibG ? this.dibG[i] : 1) * (1.07 - .07 * N * 4 / G); // una rueda muy cargada rinde algo menos
        const ro_ = rot ? rot[i] : 0; const wx = vf - this.w * l, wy = vl + this.w * f; let ax, ay;
        if (del) { ax = wx * cD + wy * sD; ay = wy * cD - wx * sD; } else { ax = wx; ay = wy; }
        const ref = Math.max(Math.abs(ax), v0); let sx = 0; const sy = -ay / ref / F.picoY;
        const om = del ? gd : gt, ro = Math.max(ref, Math.abs(om) * .5); if (!del || D4) sx = (om - ax) / ro / F.picoX;
        const q = Math.hypot(sx, sy), gq = goma(q, resb0), k = q > 1e-4 ? gq / q : 1.5; let fx = cap * k * sx, fy = cap * k * sy;
        if (del) { // freno delantero: si pide más de lo que hay, la rueda se bloquea y deja de doblar
          if (D4) { FD += fx; KD += cap * (q < 1 ? 1.5 : k) / ro / F.picoX; }
          const pide = D4 ? 0 : frD / 2, fb = Math.min(pide, cap * .97); if (fb > 0) { fx = -Math.sign(ax) * fb; const r = Math.sqrt(1 - (fb / cap) ** 2); fy *= pide > cap ? Math.min(r, .22) : r; }
          // rastro neumático: el volante empuja fuerte con agarre y se aliviana justo cuando la trompa empieza a irse
          satD += Math.min(2, Math.abs(sy)) / 2; tor += -fy * (.34 + .66 * Math.exp(-Math.pow(Math.abs(sy) * .62, 2))); capD += cap;
        } else { FT += fx; KT += cap * (q < 1 ? 1.5 : k) / ro / F.picoX; adhT += cap * gq; capT += cap; }
        // resistencia del material en cada rueda: si una se hunde más, el auto tira para ese lado
        if (h > 0) { const fr = (barro ? h * (17 + 5.2 * av) : h * (2.0 * av + .16 * av * av)) / 4; fx -= Math.sign(ax) * Math.min(fr, Math.abs(ax) / 4 / dt * .5); fy -= ay * h * (barro ? 2.6 : 1.1); }
        if (ro_ > .05) fx -= Math.sign(ax) * Math.min(ro_ * (1.1 + .09 * av), Math.abs(ax) / 4 / dt * .5);
        if (!del && mano > .3 && Math.abs(gt) < av * .5) fx *= 1 - .35 * mano; // bloqueada desliza y se va cruzando, sin clavarse
        const gx = del ? fx * cD - fy * sD : fx, gy = del ? fx * sD + fy * cD : fy;
        X += gx; Y += gy; M += f * gy - l * gx;
      }
      if (this.rt && !dura) { const kH = F.gravedad * .30 * (facil ? .75 : 1) * suave(.3, 3, av), tD = -this.rt.t[0] * kH, tT = -this.rt.t[1] * kH; Y += tD + tT; M += tD * F.ejeDel - tT * F.ejeTra; tor += this.rt.t[0] * F.gravedad * .22; } // la pared del huellón empuja la rueda y tira del volante
      X *= cosL; if (dura && cL * vf > 0) X -= vf * dura * Math.min(1.4, Math.abs(cL)) * .75; X -= vf * .16 + Math.sign(vf) * Math.min(av * 2, .8); if (!zona && this.pista.vivo) X -= vf * .10 * this.pista.vivo.barro(this.x, this.z, SUELO.mojado) * (bl ? 1 - .3 * des : 1 + 1.6 * des);
      // En el campo las cuestas pesan: hacia abajo empuja, hacia arriba frena
      if (this.pista.abierto && this.cuesta) { const gl = this.cuesta[0] * sn + this.cuesta[1] * cs, gt2 = this.cuesta[0] * cs - this.cuesta[1] * sn, q = Math.hypot(gl, gt2), k = F.gravedad * lerp(.55, .97 * cosL, dura) * suave(.05, .16, q) / Math.sqrt(1 + q * q); X -= gl * k; Y -= gt2 * k * .6; }
      if (F.sigue && this.derrape && gas > .5) { const v2 = Math.hypot(vf, vl) || 1, k = F.sigue * gas * clamp(1.5 - v2 / 16, 0, 1); X += k * vf / v2; Y += k * vl / v2; } // el auto de drift no pierde velocidad cruzado
      // Eje trasero: motor contra piso. Si el motor puede más, patina (y si clavás el freno de mano, se bloquea)
      // En los 4x4 un acople une los dos ejes; el freno de mano lo suelta y bloquea solo atrás
      const mr = F.masaRueda, eje = (g, mot, fuerza, K, fr) => { const b = 1 + dt * K / mr, n = g + dt * (mot - fuerza) / mr / b, f = dt * fr / mr / b; return Math.abs(n) > f ? n - Math.sign(n) * f : 0; }, une = D4 && mano < .1 ? clamp((gt - gd) * F.centro, -14, 14) : 0;
      this.giraT = clamp(eje(gt, motor * (1 - F.trac4) - une, FT, KT + (une ? F.centro : 0), frT), -F.reversa * 1.3, vm * 1.08);
      this.giraD = D4 ? clamp(eje(gd, motor * F.trac4 + une, FD, KD + (une ? F.centro : 0), frD), -F.reversa * 1.3, vm * 1.08) : vf;
      const resb = this.giraT - vf; this.patinaD = D4 ? clamp((Math.abs(this.giraD - vf) - .16 * av - .8) / 9, 0, 1) : 0; this.patina = clamp((Math.abs(resb) - .16 * av - .8) / 9, 0, 1) * (Math.abs(this.giraT) > Math.abs(vf) ? 1 : .35);
      // Empantanarse: patinar casi parado cava un pozo debajo de las ruedas. Para salir hay que hamacarlo:
      // el pozo es una cuesta de los dos lados y cada pasada lo aplana. Si las ruedas paran, el barro vuelve de a poco
      let pozo = 0;
      if (bl && this.humano) { // en la arena, el acelerón de golpe cava: más gas, más hondo. Se sale con poco gas o desinflando
        const cz = [0, .19, .17, .09][bl] * Math.min(1.15, .55 + F.hunde * .5) * (1 - .55 * des); this.hoyo = 0;
        this.cava = clamp(this.cava + (suave(.7, 1, gas) * suave(9, 3, av) * .3 * (D4 ? .7 : 1) * (1 - .8 * des) + (gas > .7 ? Math.max(0, Math.abs(resb) - 5) * suave(9, 3, av) * .03 : 0)) * dt * cz / .19 * 1.0, 0, Math.max(cz, this.cava)); this.cava = Math.max(0, this.cava - this.cava * ((gas > .7 ? .05 : .32) + av * .22 + suave(3, 9, av) * 4) * dt);
        pozo = this.cava; X -= clamp(vf * 5, -1, 1) * Math.max(0, pozo - F.despeje * .12) * 60;
      } else if (barro && pisa.d > .06) {
        const R = .62, lento = suave(6, 1.8, av); this.hoyo += vf * dt;
        this.cava = Math.min(Math.min(.18, pisa.d * .85) * Math.min(1.1, F.hunde + .1) * (1 - .5 * des), this.cava + Math.max(0, Math.abs(resb) - 2.2) * lento * .022 * F.hunde * dt * (1 + pisa.d * 2) * (1 - .75 * des));
        this.cava = Math.max(0, this.cava - this.cava * (.06 + .5 * (1 - Math.min(1, Math.abs(resb) / 4)) + av * 2.6 + suave(2.5, 7, av) * 5) * dt);
        if (Math.abs(this.hoyo) > R) { this.cava *= Math.exp(-9 * dt); if (this.cava < .02) this.hoyo = 0; else this.hoyo = clamp(this.hoyo, -R * 1.6, R * 1.6); }
        if (lento < .05) this.hoyo = 0;
        pozo = this.cava * suave(R * 1.7, R * .9, Math.abs(this.hoyo));
        X -= pozo * 33 * clamp(this.hoyo / R, -1, 1); // la cuesta del pozo
        X -= Math.sign(vf) * Math.min(av * 6, Math.max(0, pozo - F.despeje) * 30); // la panza apoya en el barro
      } else { this.cava *= Math.exp(-4 * dt); this.hoyo = 0; }
      this.empantanado = (barro || bl) && av < 1.4 && pozo > .07 ? this.empantanado + dt : 0;
      vf += X * dt; vl += Y * dt; this.w += M / F.inercia * dt;
      // Firme al ir derecho o a medio gas; si pedís cruzarlo (mucho gas y volante), la cola queda más libre
      const pide = suave(est > .5 ? .8 : .65, 1, gas) * suave(.22, .55, Math.abs(c.giro));
      this.w -= this.w * (this.directo ? est > .5 ? lerp(2.9, 1.3, pide) : lerp(1.9, 1.1, pide) : .35 + 1.5 * est) * dt;
      // Con ayuda, frena el trompo recién cuando la cola pasa de cierto ángulo
      const beta = av > 4 ? Math.atan2(vl, av) : 0;
      if (facil && av > 4) {
        // Cuánto se puede cruzar: casi nada por accidente, un buen derrape con gas a fondo y volante, algo más con freno de mano
        const G = Math.abs(c.giro), top = Math.max(FACIL.normal, lerp(FACIL.normal, FACIL.gas * (F.deriva || 1), suave(.6, 1, c.gas) * suave(.2, .7, G)), lerp(FACIL.normal, FACIL.mano * (F.deriva || 1), suave(.15, .7, tira) * suave(.08, .35, G)));
        this.tope = lerp(this.tope ?? top, top, 1 - Math.exp(-(top > (this.tope ?? 0) ? 9 : 3.2) * dt)); const sobra = Math.abs(beta) - this.tope;
        // la cola sale con ganas hasta el tope: ahí la frena, sin tirón
        const pideCola = Math.max(suave(.7, 1, c.gas) * suave(.25, .7, G) * 6, suave(.2, .7, tira) * suave(.08, .35, G) * 11); const sg = Math.sign(c.giro), falta = clamp((this.tope + beta * sg) / .2, 0, 1); if (pideCola) this.w += sg * pideCola * falta * dt;
        // pasado el tope, el auto gira junto con su trayectoria y vuelve de a poco a la línea
        if (sobra > 0) { const obj = clamp(this.acelL / av, -2.5, 2.5) + Math.sign(beta) * Math.min(sobra, .6) * 7; this.w += (obj - this.w) * (1 - Math.exp(-Math.min(sobra * FACIL.firme, 32) * dt)); vl -= vl * Math.min(sobra * 5, 2.5) * dt; }
      } else if (est > .5 && Math.abs(beta) > .42 && Math.sign(this.w) !== Math.sign(beta)) this.w *= Math.exp(-(Math.abs(beta) - .42) * 16 * dt);
      // A paso de hombre y sin patinar gira como un auto estacionando
      if (av < 3 && this.patina < .5) { const t = (1 - av / 3) * (1 - this.patina * 2), k = 1 - Math.exp(-14 * t * dt); this.w += (vf * Math.tan(delta) / largo - this.w) * k; vl -= vl * k; }
      const desl = av > 4 ? Math.abs(beta) : 0;
      this.derrape = desl > 0.15 || (mano > 0.4 && av > 6) ? Math.max(desl, 0.18) : 0;
      if (this.derrape && correr) this.turbo = Math.min(1, this.turbo + F.turboCarga * Math.min(1.4, desl * 2.5) * dt);
      // Torque que las gomas delanteras le devuelven al volante (+ = tira a la izquierda)
      this.satD = satD; this.auto = clamp(tor / (F.mu * F.gravedad * F.pesoDel) * 1.25, -1.2, 1.2) * suave(.5, 9, av) * (vf < -.5 ? -1 : 1);
    } else { // en el aire: las ruedas giran libres y el gas o el freno mueven la trompa
      this.giraT = clamp(gt + motor * 1.6 * dt - Math.sign(gt) * Math.min(Math.abs(gt), frT * 2 * dt), -F.reversa * 1.3, vm * 1.08);
      this.giraD = D4 ? this.giraT : this.giraD; this.w *= Math.exp(-(facil ? 5 : .5) * dt); if (facil && av > 4) this.ang += envolver(Math.atan2(this.vx, this.vz) - this.ang) * 3 * dt; this.derrape = 0; this.patina = 0;
    }
    this.hundV += ((bl ? 0 : this.cava) - this.hundV) * Math.min(1, 6 * dt);
    this.acelL = lerp(this.acelL, clamp((vl - vl0) / dt, -40, 40), Math.min(1, 14 * dt));
    this.acel = lerp(this.acel || 0, (vf - vf0) / dt, Math.min(1, 14 * dt));
    this.vx = vf * sn + vl * cs; this.vz = vf * cs - vl * sn;
    this.ang += this.w * dt;
    this.x += this.vx * dt; this.z += this.vz * dt;

    this.bordes(dt, facil);
    // Vertical: sigue el piso y despega cuando el piso cae más rápido que la gravedad
    const AS = (x, z) => this.pista.altura(x, z) + (this.zona ? this.zona.apoyo(x, z) : 0) - this.hundV, puT = this.pista.abierto && Obr.n && (this.tab || Obr.cercanos(this.x, this.z).length) ? Obr.bajo(this) : null, AL = this.AL = puT || Obr.n && this.pista.abierto && Obr.cercanos(this.x, this.z).length ? Obr.suelo(this, puT, AS) : AS;
    this.pasoN = (this.pasoN || 0) + 1; if (this.bl && this.piso && (this.humano || this.cercaT !== false)) this.marcarTierra(dt);
    const RT = !puT && this.pista.abierto && Tierra.n && (this.bl || Tierra.tocada(this.x, this.z)) ? this.apoyar(dt) : null, e = 0.35, g = RT ? RT.y : AL(this.x, this.z); this.rt = RT;
    const gx = RT ? RT.gx : (AL(this.x + e, this.z) - AL(this.x - e, this.z)) / (2 * e), gz = RT ? RT.gz : (AL(this.x, this.z + e) - AL(this.x, this.z - e)) / (2 * e);
    let vs = gx * this.vx + gz * this.vz; if (this.pista.abierto) (this.cuesta ||= [0, 0]), this.cuesta[0] = gx, this.cuesta[1] = gz;
    // El piso que sube carga las ruedas y el que cae las alivia
    this.carga = lerp(this.carga, pegado ? clamp(1 + (vs - this.vsA) / dt / F.gravedad * F.bache, .25, 1.8) : 1, Math.min(1, 18 * dt)); this.vsA = vs;
    const vyA = this.vy; this.vy -= F.gravedad * (this.piso ? 1 : .8) * dt; this.y += this.vy * dt;
    if (this.y <= g) {
      const imp = vs - this.vy; this.y = g;
      if (!this.piso && this.aire > 0.12) { this.aterriza = Math.max(this.aterriza, imp); this.sp.vy -= Math.min(5, imp * 0.45); }
      // el piso empuja en su propia dirección: una loma tendida te lanza, una barranca te frena
      if (this.pista.abierto && vs > vyA && Math.hypot(gx, gz) > .12) { const k = (vs - vyA) / (1 + gx * gx + gz * gz); this.vx -= gx * k; this.vz -= gz * k; vs = gx * this.vx + gz * this.vz; }
      this.vy = Math.max(vs, Math.min(this.vy, vyA) * (this.humano || !this.pista.abierto ? 1 : .5)) + (imp > 6 && this.aire > 0.1 ? imp * 0.16 : 0); this.piso = true; this.aire = 0;
    } else { if (this.piso && this.vy > 3.2 && this.y - g >= .07) this.vy *= F.salta || 1.08; // la suspensión se estira y empuja en el labio de la rampa
      this.piso = this.y - g < 0.07 && this.vy - vs < 2.4; this.aire = this.piso ? 0 : this.aire + dt; }

    // Suspensión rueda por rueda: cada una lee su pedazo de piso, y la carrocería, colgada de los resortes, llega después
    const SU = this.sus ||= { o: [0, 0, 0, 0], y: 0, p: 0, r: 0, vy: 0, cab: this.cab, rol: this.rol, on: false }; if (this.humano || this.cercaT !== false) {
      if (this.piso && !this.tumA) {
        if (!(this.pasoN & 1)) { const tp = Math.tan(this.cab), tr = Math.tan(this.rol); for (let i = 0; i < 4; i++) { const f = i < 2 ? F.ejeDel : -F.ejeTra, l = i % 2 ? -F.medioAncho : F.medioAncho; SU.o[i] = clamp(AL(this.x + sn * f + cs * l, this.z + cs * f - sn * l) - (this.y - tp * f + tr * l), -.22, .22); }
          const [a, b, c2, d] = SU.o; SU.y = (a + b + c2 + d) / 4; SU.p = -(a + b - c2 - d) / 2 / (F.ejeDel + F.ejeTra); SU.r = (a + c2 - b - d) / 4 / F.medioAncho; }
        if (SU.on) { this.sp.vy -= clamp(this.vy - SU.vy, -.5, .5) * .32; this.sp.vp -= clamp(this.cab - SU.cab, -.03, .03) * .55; this.sp.vr -= clamp(this.rol - SU.rol, -.03, .03) * .55; } SU.on = true;
      } else { SU.on = false; SU.y = SU.p = SU.r = 0; } SU.vy = this.vy; SU.cab = this.cab; SU.rol = this.rol; }
    const S = this.sp, res = (k, v, obj, rig, am) => { S[v] += ((obj - S[k]) * rig - S[v] * am) * dt; S[k] += S[v] * dt; };
    const af = clamp(this.acel, -40, 40), al = this.w * vf;
    const qF = 1 - .62 * (this.floja || 0), bF = 1 + 1.05 * (this.floja || 0), aF = 1 - .55 * (this.floja || 0);
    res('y', 'vy', SU.y * .8, 260 * F.dureza, 15 * Math.sqrt(F.dureza)); S.y = clamp(S.y, -0.2, 0.2);
    res('p', 'vp', pegado ? SU.p * .8 - af * 0.0052 * F.balanceo * bF : 0, 170 * F.dureza * qF, 13 * Math.sqrt(F.dureza) * aF); res('r', 'vr', pegado ? SU.r * .8 + al * 0.0048 * F.balanceo * bF : 0, 150 * F.dureza * qF, 11 * Math.sqrt(F.dureza) * aF);
    S.p = clamp(S.p, -.24, .24); S.r = clamp(S.r, -.24, .24);
    res('a', 'va', -af * 0.012 - S.vy * 0.05, 130, 3.4); res('b', 'vb', al * 0.008, 130, 3.4);
    this.vel = vf; this.lado = vl;
    if (correr && Math.abs(vf) < 1.5 && c.gas > 0.5) this.trabado += dt; else this.trabado = 0;
    // orientación del modelo
    const alt = (dx, dz) => AL(this.x + dx, this.z + dz);
    if (this.y - g < 0.15) {
      const p = RT ? Math.atan(-RT.a) : Math.atan2(alt(-sn * F.ejeTra, -cs * F.ejeTra) - alt(sn * F.ejeDel, cs * F.ejeDel), F.ejeDel + F.ejeTra), r = RT ? Math.atan(RT.l) : Math.atan2(alt(cs * F.medioAncho, -sn * F.medioAncho) - alt(-cs * F.medioAncho, sn * F.medioAncho), 2 * F.medioAncho);
      this.cab += (clamp(p, -1.15, 1.15) - this.cab) * Math.min(1, 22 * dt); this.rol += (clamp(r, -.8, .8) - this.rol) * Math.min(1, 22 * dt);
    } else { // en el aire: la trompa acompaña la caída, y con el gas o el freno la subís o la bajás
      const vh = Math.max(6, Math.hypot(this.vx, this.vz)); this.cab += (clamp(-Math.atan2(this.vy, vh) * .75 - (c.gas - c.freno) * .10, -.5, .5) - this.cab) * Math.min(1, 2.6 * dt); this.rol *= 1 - 1.4 * dt; }
  }
  // Terreno roto: el auto se apoya en sus cuatro ruedas. Las que caen en un huellón lo inclinan y la pared de la huella lo empuja
  apoyar(dt) {
    const F = this.F, sn = Math.sin(this.ang), cs = Math.cos(this.ang), A = this.AL, an = (this.modelo?.anR || this.anR || .2), h = this.hR ||= [0, 0, 0, 0], R = this.rtO ||= { y: 0, gx: 0, gz: 0, a: 0, l: 0, t: [0, 0], n: 0 }; let q = 0;
    for (let i = 0; i < 4; i++) { const f = i < 2 ? F.ejeDel : -F.ejeTra, l = i % 2 ? -F.medioAncho : F.medioAncho, x = this.x + sn * f + cs * l, z = this.z + cs * f - sn * l, a = A(x + cs * an * .8, z - sn * an * .8), b = A(x - cs * an * .8, z + sn * an * .8), c = A(x, z); h[i] = Math.max(c, (a + b + c) / 3); (this.lR ||= [0, 0, 0, 0])[i] = (A(x + cs * an * 1.7, z - sn * an * 1.7) - A(x - cs * an * 1.7, z + sn * an * 1.7)) / (an * 3.4); }
    const y = (h[0] + h[1] + h[2] + h[3]) / 4, a = (h[0] + h[1] - h[2] - h[3]) / 2 / (F.ejeDel + F.ejeTra), l = (h[0] + h[2] - h[1] - h[3]) / 2 / (2 * F.medioAncho), k = Math.min(1, 26 * dt), nuevo = R.n !== this.pasoN - 1; 
    if (nuevo) { R.a = a; R.l = l; } else { R.a += (a - R.a) * k; R.l += (l - R.l) * k; } R.n = this.pasoN; R.y = y; R.gx = R.a * sn + R.l * cs; R.gz = R.a * cs - R.l * sn;
    for (const e of [0, 1]) { const t = (this.lR[e * 2] + this.lR[e * 2 + 1]) / 2 - l; R.t[e] += (clamp(t, -.9, .9) - R.t[e]) * Math.min(1, 40 * dt); } return R;
  }
  // cada rueda marca el suelo blando
  marcarTierra(dt) {
    const F = this.F, sn = Math.sin(this.ang), cs = Math.cos(this.ang), m = this.mT ||= [0, 0, 0, 0].map(() => ({ x: this.x, z: this.z, p: 0 })), an = this.modelo?.anR || this.anR || .2, peso = this.pesoT ||= clamp(this.clase.masa || 1, .8, 3.2), D4 = F.trac4 > 0;
    for (let i = 0; i < 4; i++) {
      const del = i < 2, f = del ? F.ejeDel : -F.ejeTra, l = i % 2 ? -F.medioAncho : F.medioAncho, x = this.x + sn * f + cs * l, z = this.z + cs * f - sn * l, q = m[i], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), s = del ? D4 ? this.giraD - this.vel : 0 : this.giraT - this.vel; q.p += Math.abs(s) > 1.5 ? s * dt : 0;
      if (d > 3) { q.x = x; q.z = z; q.p = 0; continue; } if (d < .11 && Math.abs(q.p) < .16) continue; const t = Tierra.tipo(x, z); if (t) { const des = this.des || 0, ux = d > .06 ? dx / d : sn, uz = d > .06 ? dz / d : cs, sg = d > .06 ? Math.sign(ux * sn + uz * cs) || 1 : 1; Tierra.rueda(x, z, ux, uz, an * (1 + .25 * des), d, q.p * sg * (1 - .6 * des), peso * (1 - .35 * des), t); } q.x = x; q.z = z; q.p = 0;
    }
  }
  dibujar(dt) {
    const m = this.modelo, S = this.sp, enAire = !this.piso && this.aire > 0.05 || !!this.tumA;
    m.grupo.position.set(this.x, this.y, this.z); m.grupo.rotation.set(this.cab, this.ang, this.rol, 'YXZ'); if (this.tumA) Golpe.poner(this, m.grupo);
    m.chasis.position.y = S.y + (enAire ? 0.07 : 0); m.chasis.rotation.set(S.p, 0, S.r);
    if (m.antena) m.antena.rotation.set(clamp(S.a, -.7, .7), 0, clamp(S.b, -.7, .7));
    this.giroR += ((this.delta || 0) - this.giroR) * Math.min(1, 30 * dt);
    if (m.volante) m.volante.rotation.z = Math.PI + this.giroR * 3.2;
    m.grupo.updateMatrixWorld(); const inv = 1 / Math.max(.6, Math.cos(this.cab) * Math.cos(this.rol));
    const F4 = this.F.trac4 > 0; m.ruedas.forEach(({ eje, m: malla, r }, i) => {
      if (i < 2) eje.rotation.y = this.giroR; const ro = this.rotas ? suave(.3, 1, this.rotas[i]) : 0; if (ro) { const g = malla.rotation.x; eje.rotation.z = (i % 2 ? -1 : 1) * ro * (.30 + .10 * Math.sin(g)); malla.rotation.z = ro * .16 * Math.sin(g * .5); } else if (eje.rotation.z) eje.rotation.z = malla.rotation.z = 0;
      malla.rotation.x += (i > 1 ? this.giraT : F4 ? this.giraD : this.vel) * dt / r[3];
      let obj = -0.1; // rueda colgando en el aire
      if (!enAire) { const v = VT.set(r[0], 0, r[2]).applyMatrix4(m.grupo.matrixWorld); obj = clamp(((this.AL || this.pista.altura)(v.x, v.z) - v.y) * inv, -.13, .15); }
      const ds = this.des || 0; eje.scale.set(1 + .16 * ds, 1 - .09 * ds, 1 + .03 * ds); eje.position.y += (r[1] + obj - r[3] * .09 * ds - eje.position.y) * Math.min(1, 28 * dt + (dt ? 0 : 1));
    });
  }
  // Rival: apunta a un punto adelante sobre la línea ideal y respeta la velocidad de cada curva
  pensar(autos, nivel, jugador, dt) {
    const P = this.pista, lim = P.lim || LIM, N = P.N, v = Math.max(0, this.vel), mira = 4.5 + v * 0.34, per = this.per || PERSONA0, malo = nivel.malo ?? 0;
    let esq = 0, frena = 1, cerca = 1e9; if (this.rencor && (this.rencor.t -= dt) <= 0) this.rencor = null; if (this.pifia > 0) this.pifia -= dt;
    for (const o of autos) if (o !== this) {
      const ad = (o.s - this.s) * P.ds, lt = o.lat - this.lat;
      // cuanto más rápido se le acerca, antes lo mira. Elige el lado con más lugar y que no tenga otro auto
      const cie = v - o.vel, al = clamp(5 + cie * 1.0, 5, 20); if (ad > 0 && ad < al && cie > -1.5 && Math.abs(lt) < 2.1 && ad < cerca) {
        cerca = ad; const libre = l => { let q = lim - 1.1 - Math.abs(o.lat + l * 2.3); for (const r of autos) if (r !== this && r !== o) { const d = (r.s - this.s) * P.ds; if (d > -2.2 && d < ad + 5 && Math.abs(r.lat - o.lat - l * 2.5) < 1.7) q -= 2.2; } return q; }, i = libre(1) + (lt < 0 ? .7 : 0) + (this.ladoE === 1 ? .5 : 0), d = libre(-1) + (lt > 0 ? .7 : 0) + (this.ladoE === -1 ? .5 : 0), l = i > d ? 1 : -1; this.ladoE = l;
        esq = clamp(o.lat + l * 2.3, -lim + 1, lim - 1) - P.L[((Math.floor(this.s) % N) + N) % N]; if (Math.max(i, d) < -.6 || ad < 3) frena = lerp(Math.max(i, d) < -.6 && cie > 0 ? clamp(o.vel / Math.max(4, v), .5, .95) : .9, 1, per.choca * malo); }
      // el que tiene bronca se le tira encima; el que defiende se corre a tapar al que viene atrás
      if (this.rencor?.o === o && ad > -1.5 && ad < 10 && Math.abs(lt) < 4.5) { esq = lerp(esq, clamp(lt, -2, 2), .75 * malo); frena = 1.03; }
      else if (per.tapa && ad < -1 && ad > -8 && o.vel > v - .5 && Math.abs(lt) < 3.4 && !esq) esq = clamp(lt, -1.5, 1.5) * per.tapa * malo;
    }
    this.desvio += (esq - this.desvio) * Math.min(1, 3.5 * dt);
    const st = this.s + mira / P.ds, it = ((Math.floor(st) % N) + N) % N;
    // Algunos rivales se animan al atajo
    const At = P.atajo; let pa = null; if (At) { const m = ((this.s % N) + N) % N; if (m > At.i - 30 && m < At.i - 6) this.quiereA ??= Math.random() < (per.corta ?? .3); else if (!this.enA && (m > At.i + 14 || m < At.i - 30)) this.quiereA = null; const k = this.enA ? this.kA + mira : (m - At.i) * P.ds + mira; if ((this.enA || this.quiereA) && k > 0 && k < At.n) pa = At.punto(k, clamp(this.desvio, -1.2, 1.2)); else if (this.enA) pa = P.punto(At.j + (k - At.n) / P.ds, 0); }
    const p = pa || P.punto(st, clamp(P.L[it] + this.desvio + (this.mania || 0) + (this.pifia > 0 ? this.pifiaL : 0), -lim + 0.6, lim - 0.6));
    const er = envolver(Math.atan2(p.x - this.x, p.z - this.z) - this.ang);
    const F = this.F, c = this.ctl, largo = F.ejeDel + F.ejeTra;
    const top = Math.min(F.dobla, Math.atan(largo * F.mu * F.gravedad / Math.max(9, v * v)) + 0.16);
    c.giro = clamp((Math.atan(2 * largo * Math.sin(er) / mira) * 1.25 - this.w * 0.03) / top, -1, 1);
    const difj = jugador && jugador !== this ? (jugador.s - this.s) * P.ds : 0;
    this.ayuda = nivel.v * (1 + clamp(difj / 60, -1, 1) * nivel.goma);
    const vo = Math.sqrt(SUELO.agarre * F.mu / .93) * (this.enA ? P.atajo.v : P.V[(((Math.round(this.s) + 2) % N) + N) % N]) * nivel.c * frena * (per.final && this.ultima ? per.final : per.c) * (this.pifia > 0 ? 1.2 : 1);
    // pifia: en alguna curva fuerte se pasa de frenada y abre la línea
    const ip = ((Math.round(this.s) + 16) % N + N) % N, fuerte = P.V[ip] < 19; if (fuerte && !this.enCurva && per.pifia && Math.random() < per.pifia * (nivel.pifia ?? 1)) { this.pifia = 1.1; this.pifiaL = -Math.sign(P.P[ip].ks || 1) * 2.6; } this.enCurva = fuerte;
    const bx = this.conBat ? rivalBoxes(this, this.totalV || 99) : null;
    if (bx) { if (bx.lat != null) { const q = P.punto(this.s + 5 / P.ds, bx.lat), e2 = envolver(Math.atan2(q.x - this.x, q.z - this.z) - this.ang); c.giro = clamp(e2 * 2.2 / top * .5, -1, 1); } const t = Math.min(vo, bx.tope); c.gas = v < t - .3 ? .6 : 0; c.freno = v > t + .4 ? clamp((v - t) / 5, .15, 1) : 0; if (!bx.tope) { c.freno = 0; c.mano = 1; c.gas = 0; } else c.mano = false; c.turbo = false; return; }
    c.gas = v < vo ? 1 : 0; c.freno = v > vo + 1.5 ? clamp((v - vo) / 6, 0, 1) : 0; c.mano = per.cruza && v > 13 && Math.abs(c.giro) > .55 && Math.abs(Math.atan2(this.lado || 0, v)) < .12 ? .4 : false;
    const recta = P.V[(((Math.round(this.s) + 22) % N) + N) % N];
    if (this.turbo > 0.55 && recta > 30) this.quiere = true; if (this.turbo < 0.08 || recta < 24) this.quiere = false;
    c.turbo = !!this.quiere && nivel.turbo;
    if (this.trabado > 1.4) this.volver();
  }
}

function chocarAutos(autos) {
  for (let i = 0; i < autos.length; i++) for (let j = i + 1; j < autos.length; j++) {
    const a = autos[i], b = autos[j]; if (Math.abs(a.y - b.y) > 1.1) continue;
    // cada auto son dos círculos: trompa y cola
    for (const u of [0.7, -0.7]) for (const w of [0.7, -0.7]) {
      const ax = Math.sin(a.ang) * u, az = Math.cos(a.ang) * u, bx = Math.sin(b.ang) * w, bz = Math.cos(b.ang) * w;
      let dx = b.x + bx - a.x - ax, dz = b.z + bz - a.z - az; const d = Math.hypot(dx, dz) || 0.01;
      const sep = a.clase.radio + b.clase.radio, pa = b.clase.masa / (a.clase.masa + b.clase.masa) * 2, pb = 2 - pa; if (d >= sep) continue;
      dx /= d; dz /= d; const m = (sep - d) / 2;
      a.x -= dx * m * pa; a.z -= dz * m * pa; b.x += dx * m * pb; b.z += dz * m * pb;
      const R = a.clase.radio, qx = a.x + ax + dx * R, qz = a.z + az + dz * R, r1x = qx - a.x, r1z = qz - a.z, r2x = qx - b.x, r2z = qz - b.z, vr = (a.vx + a.w * r1z - b.vx - b.w * r2z) * dx + (a.vz - a.w * r1x - b.vz + b.w * r2x) * dz;
      if (vr > 0) {
        const Ma = a.clase.masa, Mb = b.clase.masa, Ia = Golpe.medidas(a).iy * Ma, Ib = Golpe.medidas(b).iy * Mb, ba = r1z * dx - r1x * dz, bb = r2z * dx - r2x * dz, j = 1.18 * vr / (1 / Ma + 1 / Mb + ba * ba / Ia + bb * bb / Ib), alto = (a.ruedas[0][3] + b.ruedas[0][3]) / 2 + .14, k = vr > 5 ? 1 : .35; // los toquecitos no cruzan a nadie
        Golpe.empuje(a, -dx * j / Ma, -dz * j / Ma, r1x * k, r1z * k, alto, vr); Golpe.empuje(b, dx * j / Mb, dz * j / Mb, r2x * k, r2z * k, alto, vr);
        if (vr > 2) { if (vr > 2.6) { const va = a.vx * dx + a.vz * dz, vb = -(b.vx * dx + b.vz * dz), [q, w] = va > vb ? [a, b] : [b, a]; if (w.per && !w.humano && Math.random() < w.per.rencor * Math.min(1, vr / 5)) w.rencor = { o: q, t: 9, nuevo: true }; } }
      }
    }
  }
}
