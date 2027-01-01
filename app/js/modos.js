// MODOS: contrarreloj con fantasma, puesta a punto, campeonato, repetición y roturas.

// ---------- Puesta a punto: cada perilla va de -2 a 2 y cambia números de la física
const PERILLAS = [
  { id: 'susp', nombre: 'Suspensión', menos: 'Blanda', mas: 'Dura', texto: ['Copia los pozos y no rebota, pero se inclina al doblar.', 'Equilibrada.', 'Responde rápido en lo liso y salta más en los pozos.'], f: (F, v) => ({ dureza: F.dureza * (1 + v * .22), balanceo: F.balanceo * (1 - v * .20), bache: .6 + v * .16, alto: F.alto * (1 - v * .07) }) },
  { id: 'goma', nombre: 'Gomas', menos: 'Lisas', mas: 'Con tacos', texto: ['Más agarre en lo seco, patinan en el barro.', 'Sirven para todo.', 'Se hunden menos y traccionan en el barro, con algo menos de agarre en lo seco.'], f: (F, v) => ({ mu: F.mu * (1 - v * .018), hunde: F.hunde * (1 - v * .17) }) },
  { id: 'trac', nombre: 'Reparto de tracción', menos: 'Atrás', mas: 'Adelante', solo4: true, texto: ['Más fuerza atrás: derrapa más.', 'Repartida.', 'Más fuerza adelante: sale derecho de las curvas.'], f: (F, v) => F.trac4 ? { trac4: F.trac4 + v * .08 } : {} },
  { id: 'cola', nombre: 'Balance', menos: 'Firme', mas: 'Cola suelta', texto: ['La cola se queda en su lugar.', 'Equilibrado.', 'Entra más a la curva y se cruza antes.'], f: (F, v) => ({ trompa: F.trompa * (1 + v * .032) }) },
  { id: 'rel', nombre: 'Relación', menos: 'Pique', mas: 'Velocidad', texto: ['Sale más fuerte de las curvas y llega a menos velocidad.', 'Equilibrada.', 'Más velocidad en las rectas y sale más lento.'], f: (F, v) => ({ empuje: F.empuje * (1 - v * .055), velMax: F.velMax * (1 + v * .035) }) },
  { id: 'freno', nombre: 'Reparto de freno', menos: 'Atrás', mas: 'Adelante', texto: ['Ayuda a meter la trompa, puede cruzarse.', 'Equilibrado.', 'Frena derecho, dobla menos mientras frena.'], f: (F, v) => ({ frenoD: .46 + v * .075 }) }
];
const taller = Guardado.leer('taller', {});
function ajusteDe(clase, d) {
  const F = { ...FISICA, ...clase.fis }, t = taller[clase.id] || {}, o = {}; for (const p of PERILLAS) if (t[p.id]) Object.assign(o, p.f({ ...F, ...o }, t[p.id]));
  if (d?.premio) { o.empuje = (o.empuje || F.empuje) * 1.05; o.velMax = (o.velMax || F.velMax) * 1.03; } return o;
}

// ---------- Campeonato
const COPAS = [
  { id: 'barro', nombre: 'Copa Barro', nivel: 0, vueltas: 3, premio: 6, fechas: [['patio', 0], ['bosque', 1], ['colorada', 2]] },
  { id: 'rc', nombre: 'Copa RC', nivel: 1, vueltas: 3, premio: 7, fechas: [['playa', 0], ['cantera', 1], ['patio', 2, 1], ['bosque', 0]] },
  { id: 'gran', nombre: 'Gran Copa', nivel: 2, vueltas: 4, premio: 8, fechas: [['cantera', 0], ['colorada', 3, 1], ['playa', 1], ['bosque', 2, 1], ['patio', 0, 1]] },
  { id: 'urbana', nombre: 'Copa Urbana', nivel: 1, vueltas: 3, premio: 9, fechas: [['obra', 0], ['skate', 0, 1], ['casa', 0], ['obra', 2]] }
];
const PUNTOS = [10, 7, 5, 3, 2, 1];
AUTOS.push({ nombre: 'Carbono', num: 1, a: '#24262c', b: '#d9a21f', premio: 1, pint: { map: 'carbono', metalness: .35, roughness: .34 } }, { nombre: 'Cromo', num: 1, a: '#e6ebf2', b: '#d3202b', premio: 2, pint: { metalness: 1, roughness: .1 } }, { nombre: 'Oro', num: 1, a: '#e0a526', b: '#15171c', premio: 3, pint: { metalness: 1, roughness: .2 } }, { nombre: 'Neón', num: 1, a: '#37e07a', b: '#24123f', premio: 4, pint: { metalness: .7, roughness: .18 } });
const camp = Guardado.leer('campeonato', { copa: 0, fecha: 0, puntos: null, ganados: [], copas: {} });
const guardarCamp = () => Guardado.escribir('campeonato', camp);
const tieneAuto = i => i < 6 || camp.ganados.includes(i);
const copa = () => COPAS[camp.copa] || COPAS[0];
function empezarCopa(i) { Object.assign(camp, { copa: i, fecha: 0, puntos: null }); guardarCamp(); }
// orden: nombres del primero al último. Devuelve lo que cambió
function sumarFecha(orden) {
  camp.puntos ||= {}; orden.forEach((n, i) => { camp.puntos[n] = (camp.puntos[n] || 0) + (PUNTOS[i] || 0); }); camp.fecha++; const r = { termino: camp.fecha >= copa().fechas.length };
  if (r.termino) { r.puesto = tablaCopa().findIndex(q => q[0] === 'Vos') + 1; const c = copa(); if (r.puesto <= 3) { if (!camp.ganados.includes(c.premio)) { camp.ganados.push(c.premio); r.premio = AUTOS[c.premio]; } } camp.copas[c.id] = Math.min(camp.copas[c.id] || 9, r.puesto); }
  guardarCamp(); return r;
}
const tablaCopa = () => Object.entries(camp.puntos || {}).sort((a, b) => b[1] - a[1] || (a[0] === 'Vos' ? -1 : b[0] === 'Vos' ? 1 : 0));

// ---------- Fantasma: tu mejor vuelta en cada pista con cada vehículo
const Fantasma = {
  CAD: 20, C: ['x', 'y', 'z', 'ang', 'cab', 'rol', 'delta', 'vel', 's'], rec: null, dato: null, auto: null, t: 0, i: 0,
  clave: (pista, clase, clima) => `${pista.id}8.${clase.id}${clima === 2 ? '.lluvia' : clima === 3 ? '.cambiante' : ''}`,
  cargar(k) { this.k = k; const d = Guardado.leer('f.' + k, {}); this.dato = d.t && d.m ? d : null; this.auto = null; },
  empezar(base) { this.rec = []; this.prox = 0; this.base = base; this.i = 0; },
  grabar(a, t) { if (!this.rec || t < this.prox) return; this.prox += 1 / this.CAD; for (const c of this.C) this.rec.push(+(c === 's' ? a.s - this.base : a[c]).toFixed(c === 'ang' || c === 'cab' || c === 'rol' || c === 'delta' ? 4 : 2)); },
  cerrar(a, t, color) { const m = this.rec; this.rec = null; if (!m || m.length < this.C.length * 40 || (this.dato && t >= this.dato.t)) return false; this.dato = { t, m, d: color }; Guardado.escribir('f.' + this.k, this.dato); return true; },
  en(t) { const n = this.C.length, m = this.dato.m, q = Math.max(0, t * this.CAD), i = Math.min(m.length / n - 2, Math.floor(q)), f = Math.min(1, q - i), o = {}; this.C.forEach((c, k) => { const a = m[i * n + k], b = m[(i + 1) * n + k]; o[c] = c === 'ang' ? a + envolver(b - a) * f : a + (b - a) * f; }); return o; },
  // cuánto le ganás (-) o perdés (+) en este punto de la pista
  dif(s, t) { if (!this.dato) return null; const n = this.C.length, m = this.dato.m, L = m.length / n, v = i => m[i * n + 8]; if (this.i > 1 && v(this.i) > s + 3) this.i = 0; while (this.i < L - 2 && v(this.i + 1) < s) this.i++; const a = v(this.i), b = v(this.i + 1); return t - (this.i + clamp((s - a) / Math.max(.01, b - a), 0, 1)) / this.CAD; },
  mostrar(t, dt, pista) { if (!this.auto) return; const v = !!this.dato && t >= 0 && t < this.dato.t; this.auto.modelo.grupo.visible = v; if (!v) return; const a = this.auto; Object.assign(a, this.en(t), { piso: true, aire: 0 }); a.giraT = a.giraD = a.vel; a.pista = pista; a.dibujar(dt); }
};
function volverTransparente(modelo) { modelo.grupo.traverse(o => { if (o.isMesh) { o.castShadow = false; const m = o.material; if (!m.userData.fan) { m.userData.fan = 1; transparente(m); m.depthWrite = true; m.opacity = .38; } } }); }

// ---------- Cinta: guarda toda la carrera para la repetición
const CINTA = ['x', 'y', 'z', 'ang', 'cab', 'rol', 'delta', 'vel', 'lado', 'giraT', 'giraD', 'derrape', 'patina', 'hund', 'hundV', 'vx', 'vz', 's', 'aire', 'w', 'tumA'];
class Cinta {
  constructor(n) { this.n = n; this.K = CINTA.length + 7; this.tr = []; this.L = 0; this.t = 0; this.prox = 0; this.ev = []; this.CAD = 30; this.TR = 600; }
  grabar(autos, dt) {
    if (this.t >= this.prox && this.L < this.CAD * 1500) {
      this.prox += 1 / this.CAD; const fi = this.L % this.TR; if (!fi) this.tr.push(new Float32Array(this.TR * this.n * this.K)); const b = this.tr[this.tr.length - 1]; let o = fi * this.n * this.K;
      for (const a of autos) { for (const c of CINTA) b[o++] = a[c] || 0; b[o++] = a.sp.y; b[o++] = a.sp.p; b[o++] = a.sp.r; b[o++] = a.medio === 'barro' ? 1 : a.medio === 'agua' ? 2 : 0; b[o++] = a.ctl.gas; b[o++] = Math.max(a.ctl.freno, +a.ctl.mano || 0); b[o++] = a.modelo.uSucio.value; } this.L++;
    } this.t += dt;
  }
  get dura() { return Math.max(0, (this.L - 1) / this.CAD); }
  poner(autos, t) {
    const q = clamp(t, 0, this.dura) * this.CAD, i = Math.min(Math.max(0, this.L - 2), Math.floor(q)), f = clamp(q - i, 0, 1), F = k => [this.tr[Math.floor(k / this.TR)], (k % this.TR) * this.n * this.K], [A, a0] = F(i), [B, b0] = F(Math.min(this.L - 1, i + 1)), nc = CINTA.length;
    autos.forEach((a, n) => {
      const p = a0 + n * this.K, r = b0 + n * this.K, salto = Math.hypot(A[p] - B[r], A[p + 2] - B[r + 2]) > 4 ? 1 : 0; // lo levantaron: no se interpola
      CINTA.forEach((c, k) => { const u = A[p + k], v = B[r + k]; a[c] = salto ? (f < .5 ? u : v) : c === 'tumA' && Math.abs(v - u) > 3 ? v : c === 'ang' || c === 'rol' ? u + envolver(v - u) * f : u + (v - u) * f; });
      a.sp.y = A[p + nc]; a.sp.p = A[p + nc + 1]; a.sp.r = A[p + nc + 2]; a.medio = ['', 'barro', 'agua'][A[p + nc + 3]]; a.ctl.gas = A[p + nc + 4]; a.ctl.freno = A[p + nc + 5]; a.ctl.mano = 0; a.modelo.uSucio.value = A[p + nc + 6]; a.piso = a.aire < .05; a.zona = pista.zonaEn(a.s); a.golpe = a.aterriza = 0;
    });
  }
}

// ---------- Roturas
const LADO = { paragolpe: 'frente', faros: 'frente', cola: 'atras', aleron: 'atras', techo: 'arriba', arco: 'arriba', trompetas: 'arriba', compresor: 'frente', focos: 'frente', motor: 'atras', puertaI: 'arriba', puertaD: 'arriba', trompa: 'frente', culata: 'atras', techoD: 'arriba', ladoI: 'arriba', ladoD: 'arriba' };
const PIEZA = { paragolpe: 'el paragolpes', faros: 'los faros', cola: 'la defensa trasera', aleron: 'el alerón', techo: 'el techo', arco: 'el arco con las luces', trompetas: 'las trompetas del motor', trompa: 'la trompa', culata: 'la cola', techoD: 'el techo', ladoI: 'el lateral izquierdo', ladoD: 'el lateral derecho' };
const Roturas = {
  sueltos: [],
  arreglar(autos, esc) { for (const s of this.sueltos) s.g.removeFromParent(); this.sueltos = []; Sueltos.olvidar(); for (const a of autos) { a.F = { ...a.F0 }; Abolla.poner(a.modelo); a.tum = null; a.tumA = 0; for (const p of a.modelo.piezas) { p.dano = 0; p.fuera = false; p.g.position.copy(p.c); p.g.rotation.set(0, 0, 0); p.g.visible = true; a.modelo.chasis.add(p.g); } } },
  // f: fuerza del golpe; dx, dz: hacia dónde pegó, en el mundo
  golpear(a, f, caida, dx = 0, dz = 0) {
    const lista = a.modelo.piezas.filter(p => !p.fuera); if (!lista.length || f < (caida ? 9 : 3.5)) return null;
    const fr = dx * Math.sin(a.ang) + dz * Math.cos(a.ang), z = caida ? null : fr > .35 ? 'frente' : fr < -.35 ? 'atras' : null, posibles = z ? lista.filter(p => LADO[p.nombre] === z) : lista; if (!posibles.length) return null;
    const p = posibles[Math.floor(Math.random() * posibles.length)]; p.dano += (caida ? (f - 8) * .07 : (f - 2.5) * .12) * (.6 + Math.random() * .8); return p.dano >= 1 ? p : null;
  },
  sacar(a, p, afecta) {
    if (p.fuera) return; p.fuera = true; const g = p.g, esc = a.modelo.grupo.parent; if (!esc) return; a.modelo.grupo.updateMatrixWorld(true); esc.attach(g);
    this.sueltos.push({ g, a, p, vx: a.vx * .7 + (Math.random() - .5) * 3, vy: 3.5 + Math.random() * 3, vz: a.vz * .7 + (Math.random() - .5) * 3, gx: (Math.random() - .5) * 14, gz: (Math.random() - .5) * 14, q: 0 }); const s = this.sueltos[this.sueltos.length - 1]; s.fis = Sueltos.pieza(s);
    if (afecta) { if (p.nombre === 'aleron') a.F.trompa *= 1.05; else a.F.velMax *= .985; }
  },
  paso(autos, dt, pista) {
    for (const a of autos) for (const p of a.modelo.piezas) if (!p.fuera) { const d = clamp((p.dano - .4) / .6, 0, 1); if (d) { const v = clamp(Math.abs(a.vel) / 14, .1, 1), t = U.uT.value; p.g.rotation.set(Math.sin(t * 31 + p.c.z * 9) * .05 * d * v + d * .05, Math.sin(t * 23) * .03 * d * v, Math.sin(t * 27 + p.c.x) * .06 * d * v + d * .06); p.g.position.y = p.c.y - d * .03; } else if (p.g.rotation.x) { p.g.rotation.set(0, 0, 0); p.g.position.copy(p.c); } }
    for (const s of this.sueltos) { if (s.fis || s.q > 1.2) continue; s.vy -= 26 * dt; const o = s.g.position; o.x += s.vx * dt; o.y += s.vy * dt; o.z += s.vz * dt; s.g.rotation.x += s.gx * dt; s.g.rotation.z += s.gz * dt; const y = pista.altura(o.x, o.z) + .12; if (o.y < y) { o.y = y; s.vy = Math.abs(s.vy) * .32; s.vx *= .55; s.vz *= .55; s.gx *= .5; s.gz *= .5; if (s.vy < 1) { s.vy = 0; s.q += dt * 4; } } }
  }
};
