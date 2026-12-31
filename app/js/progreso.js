// PROGRESO: taller de pintura, "Mi carrera" con plata y mejoras, estadísticas y logros.

// ---------- Pintura: una por vehículo
const ACABADOS = [['Brillante', {}], ['Mate', { metalness: 0, roughness: .75, mate: 1 }], ['Metalizado', { metalness: .85, roughness: .26 }], ['Carbono', { map: 'carbono', metalness: .35, roughness: .34 }], ['Cromado', { metalness: 1, roughness: .1 }]];
const CALCOS = ['Ninguno', 'Franjas', 'Llamas', 'Damero', 'Camuflado', 'Rayo'];
const COLORES = ['#ff5a1f', '#d3202b', '#e3127e', '#7a3fd0', '#1d3fae', '#3db4ec', '#13a08a', '#37a23c', '#a8d820', '#ffcb1f', '#f7f3ea', '#8f959e', '#22252b'];
const LLANTAS = ['#e9e9e4', '#1b1c20', '#d9a21f', '#c3252d', '#2f6fd0', '#f2f28a'];
const pintura = Guardado.leer('pintura', {});
function pintar_(d, clase) { // mezcla el auto elegido con lo que cambiaste en el taller
  const p = { ...EXO_PINTA[clase.id], ...pintura[clase.id] }; if (!clase.exo && !pintura[clase.id]) return d; const o = { ...d }; if (p.a) o.a = p.a; if (p.b) o.b = p.b; if (p.num) o.num = p.num; if (p.ll) o.ll = p.ll; if (p.ac != null) o.pint = ACABADOS[p.ac][1]; if (p.cal) { o.cal = p.cal; o.c = p.c || p.b || o.b; } return o;
}
// dibujo de los calcos sobre la carrocería, en coordenadas del auto
const CALCO_GLSL = [null,
  'ck=step(abs(abs(vOb.x)-.17),.075)*step(.3,vN.y+.35);',
  'float lu=abs(vN.y)>.6?vOb.x:vOb.y,lp=lu*5.5+.35*sin(vOb.z*7.+lu*4.),lk=1.-abs(fract(lp)*2.-1.),lh=.45+.55*fract(sin(floor(lp)*12.99)*43.7),lt=fract((1.25-vOb.z)*.85);ck=smoothstep(0.,.03,.22+lk*lh*.62-lt);',
  'vec2 dq=floor(vec2(vOb.z,abs(vN.y)>.6?vOb.x:vOb.y)*5.2);ck=mod(dq.x+dq.y,2.)*step(vOb.z,.35);',
  'float cm=texture2D(tRuido,vOb.zy*.62+vOb.x*.47).r+texture2D(tRuido,vOb.xz*.8+.4+vOb.y*.3).r;ck=smoothstep(1.0,1.03,cm);',
  'float ry=vOb.y-.78+.16*(abs(fract(vOb.z*1.15+.2)*2.-1.)*2.-1.);ck=smoothstep(.075,.06,abs(ry))*step(.35,abs(vN.x)+.12);'
];

// ---------- Mi carrera
const PRECIOS = { kart: 0, rally: 2600, buggy: 3400, truggy: 4200, drift: 4800, monster: 5600, camion: 7200 };
const MEJORAS = [
  { id: 'motor', nombre: 'Motor', que: 'Más fuerza y velocidad final', f: (F, n) => ({ empuje: F.empuje * (1 + n * .035), velMax: F.velMax * (1 + n * .022) }) },
  { id: 'gomas', nombre: 'Gomas', que: 'Más agarre en todo terreno', f: (F, n) => ({ mu: F.mu * (1 + n * .016), hunde: F.hunde * (1 - n * .06) }) },
  { id: 'turbo', nombre: 'Turbo', que: 'Empuja más y dura más', f: (F, n) => ({ turboEmpuje: F.turboEmpuje * (1 + n * .12), turboGasto: F.turboGasto * (1 - n * .10) }) },
  { id: 'freno', nombre: 'Frenos y suspensión', que: 'Frena antes y copia mejor los pozos', f: (F, n) => ({ freno: F.freno * (1 + n * .07), bache: F.bache * (1 - n * .12) }) }
];
const COSTO_MEJORA = [500, 1000, 1900], TOPE_MEJORA = 3;
// nivel puede ir entre dos dificultades. solo: vehículo obligatorio
const EVENTOS = [
  { n: 'Debut en el patio', pista: 'patio', v: 3, niv: 0, clima: 0, premio: 500 },
  { n: 'Tierra y sudor', pista: 'colorada', v: 3, niv: .3, clima: 0, premio: 650 },
  { n: 'Bosque embarrado', pista: 'bosque', v: 3, niv: .5, clima: 2, premio: 800 },
  { n: 'Asado en la obra', pista: 'obra', v: 3, niv: .7, clima: 1, premio: 950 },
  { n: 'Noche en el patio', pista: 'patio', v: 4, niv: .9, clima: 0, noche: 1, premio: 1100 },
  { n: 'Viento de playa', pista: 'playa', v: 4, niv: 1, clima: 1, premio: 1300 },
  { n: 'El living prohibido', pista: 'casa', v: 4, niv: 1.2, clima: 0, premio: 1500 },
  { n: 'Resistencia de la cantera', pista: 'cantera', v: VUELTAS_BOX, niv: 1.2, clima: 0, box: 1, premio: 2600 },
  { n: 'Rampas al atardecer', pista: 'skate', v: 4, niv: 1.5, clima: 0, premio: 1900 },
  { n: 'Tormenta colorada', pista: 'colorada', v: 5, niv: 1.6, clima: 2, premio: 2200 },
  { n: 'Resistencia bajo la luna', pista: 'obra', v: VUELTAS_BOX, niv: 1.7, clima: 3, noche: 1, box: 1, premio: 3400 },
  { n: 'La final', pista: 'cantera', v: 6, niv: 2, clima: 3, premio: 6000 }
];
const REPARTO = [1, .7, .5, .3, .2, .12];
const profe = Guardado.leer('profe', { plata: 0, autos: ['kart'], mej: {}, ev: {}, sel: 0, veh: 'kart' });
const guardarProfe = () => Guardado.escribir('profe', profe);
const abierto = i => i === 0 || (profe.ev[i - 1] || 9) <= 3;
const ultimoAbierto = () => { let u = 0; EVENTOS.forEach((_, i) => { if (abierto(i)) u = i; }); return u; };
function mejorasDe(clase, F) { const m = profe.mej[clase.id] || {}, o = {}; for (const q of MEJORAS) if (m[q.id]) Object.assign(o, q.f({ ...F, ...o }, m[q.id])); return o; }
function comprarAuto(id) { const p = PRECIOS[id]; if (profe.autos.includes(id) || profe.plata < p) return false; profe.plata -= p; profe.autos.push(id); profe.veh = id; guardarProfe(); return true; }
function comprarMejora(veh, id) { const m = profe.mej[veh] ||= {}, n = m[id] || 0; if (n >= TOPE_MEJORA || profe.plata < COSTO_MEJORA[n]) return false; profe.plata -= COSTO_MEJORA[n]; m[id] = n + 1; guardarProfe(); return true; }
function cobrar(i, puesto) { // repetir una fecha ya ganada paga la mitad
  const e = EVENTOS[i], ya = (profe.ev[i] || 9) <= puesto, antes = ultimoAbierto(), g = Math.round(e.premio * REPARTO[puesto - 1] * (ya ? .5 : 1) / 10) * 10; profe.plata += g; profe.ganado = (profe.ganado || 0) + g; profe.ev[i] = Math.min(profe.ev[i] || 9, puesto); const des = ultimoAbierto(); guardarProfe();
  return { gana: g, abre: des > antes ? EVENTOS[des].n : null, sig: des > antes ? des : i + 1 < EVENTOS.length && abierto(i + 1) ? i + 1 : -1, fin: i === EVENTOS.length - 1 && puesto === 1 };
}
const nivelMezcla = v => { const a = Math.floor(Math.min(v, 1.999)), t = v - a, p = NIVELES[a], q = NIVELES[a + 1], o = { n: '', turbo: t > .4 ? q.turbo : p.turbo }; for (const k of ['malo', 'v', 'c', 'goma', 'pifia']) o[k] = lerp(p[k] ?? 1, q[k] ?? 1, t); return o; };
const pesos = v => '$ ' + Math.round(v).toLocaleString('es-AR');

// ---------- Estadísticas y logros
const Est = {
  d: Guardado.leer('est', {}), t: 0, en: null,
  suma(k, v = 1) { this.d[k] = (this.d[k] || 0) + v; }, max(k, v) { if (v > (this.d[k] || 0)) this.d[k] = v; }, uno(k, id) { const l = this.d[k] ||= []; if (!l.includes(id)) l.push(id); },
  guardar() { Guardado.escribir('est', this.d); },
  // una vez por cuadro mientras se corre
  paso(a, dt) {
    const v = Math.hypot(a.vx, a.vz), b = Math.abs(Math.atan2(a.lado || 0, Math.max(.5, a.vel))); this.suma('seg', dt); this.suma('metros', v * dt / 6); this.max('vel', Math.abs(a.vel) * 2.1);
    if (b > .2 && v > 6 && a.piso && a.vel > 0) { this.suma('derrape', v * dt / 6); this.dd = (this.dd || 0) + dt; this.max('derrapeLargo', this.dd); } else if (b < .12) this.dd = 0;
    if (b > 1.75 && v > 5) { if (!this.tr) { this.tr = 1; this.suma('trompos'); } } else if (b < .3) this.tr = 0;
    if (a.aire > .1) { this.vu ||= { x: a.x, z: a.z }; this.ai = a.aire; } else if (this.vu && a.piso) { const l = Math.hypot(a.x - this.vu.x, a.z - this.vu.z) / 6; if (this.ai > .35 && l < 12) { this.suma('saltos'); this.max('salto', l); } this.vu = null; }
    if (a.medio === 'barro') this.suma('barro', dt); if (a.enA && !this.at) this.suma('atajos'); this.at = a.enA; if (a.golpe > 3) this.suma('golpes');
    if ((this.t += dt) > 1) { this.t = 0; return this.revisar(); } return null;
  },
  revisar() { const n = this.d.log ||= {}, l = LOGROS.filter(q => !n[q.id] && q.si(this.d)); if (l.length) { l.forEach(q => { n[q.id] = 1; }); this.guardar(); } else if ((this.g = (this.g || 0) + 1) > 8) { this.g = 0; this.guardar(); } return l[0] || null; }
};
const LOGROS = [
  ['estreno', 'Primera vuelta de llave', 'Terminá una carrera', d => d.carreras >= 1], ['gana', 'Arriba del podio', 'Ganá una carrera', d => d.ganadas >= 1], ['gana10', 'Costumbre', 'Ganá 10 carreras', d => d.ganadas >= 10], ['picante', 'Bien picante', 'Ganá con rivales en Picante', d => d.picante >= 1],
  ['sinToque', 'Ni un raspón', 'Ganá sin golpes fuertes', d => d.limpias >= 1], ['remonta', 'De atrás para adelante', 'Ganá después de ir último', d => d.remontadas >= 1], ['noche', 'Lechuza', 'Ganá una carrera de noche', d => d.noches >= 1], ['lluvia', 'Pato', 'Ganá una carrera con lluvia', d => d.lluvias >= 1],
  ['pistas', 'Conocedor', 'Corré en las ocho pistas', d => (d.pistas || []).length >= 8], ['autos', 'Coleccionista', 'Corré con los siete vehículos', d => (d.autos || []).length >= 7], ['km', 'Maratón', 'Recorré 42 kilómetros', d => d.metros >= 42000], ['hora', 'Se fue la tarde', 'Jugá tres horas', d => d.seg >= 10800],
  ['derrapa', 'De costado', 'Derrapá un kilómetro en total', d => d.derrape >= 1000], ['derrapeL', 'Eterno', 'Sostené un derrape cinco segundos', d => d.derrapeLargo >= 5], ['trompo', 'Calesita', 'Hacé 25 trompos', d => d.trompos >= 25], ['vuela', 'Con alas', 'Saltá más de cuatro metros', d => d.salto >= 4], ['cien', 'Canguro', 'Hacé 100 saltos', d => d.saltos >= 100],
  ['chancho', 'Chancho feliz', 'Pasá cinco minutos en el barro', d => d.barro >= 300], ['atajo', 'Baqueano', 'Usá 20 veces un atajo', d => d.atajos >= 20], ['box', 'Buen equipo', 'Ganá una carrera con parada en boxes', d => d.boxes >= 1], ['rompe', 'Chatarrero', 'Perdé 20 piezas', d => d.piezas >= 20],
  ['bander', 'Explorador', 'Encontrá los 50 banderines del mundo abierto', d => d.banderines >= 50], ['oro', 'Todo oro', 'Ganá las tres medallas de oro', d => (d.oros || []).length >= 3], ['copa', 'Vitrina', 'Ganá una copa', d => d.copas >= 1], ['garage', 'Garage lleno', 'Comprá todos los vehículos en Mi carrera', d => d.garage >= 7], ['campeon', 'Leyenda del RC', 'Ganá la final de Mi carrera', d => d.final >= 1], ['gol', 'Goleador', 'Meté diez goles jugando al fútbol', d => d.goles >= 10], ['cana', 'Comisario', 'Atrapá a 25 en la persecución', d => d.presos >= 25], ['loco', 'De remate', 'Ganá en los tres modos locos', d => (d.locos || []).length >= 3], ['obrero', 'Pistero', 'Corré en una pista hecha por vos', d => d.propias >= 1], ['pintor', 'Chapa y pintura', 'Pintá un vehículo a tu gusto', d => d.pintados >= 1]
].map(([id, n, t, si]) => ({ id, n, t, si }));
const hhmm = s => s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min`;
