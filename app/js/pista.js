// PISTA: trazado, relieve (saltos, lomadas, peraltes) y línea ideal de los rivales.
// 1 unidad = unos 17 cm reales: un auto RC de 40 cm mide 2,4 unidades.
const MUNDO = { W: 200, H: 140, celda: 0.5 };
const ANCHO = 10.5;                 // ancho de pista
const LIM = ANCHO / 2 - 0.75;       // hasta dónde llega el centro del auto

// saltos: s = lugar en la vuelta (0 a 1). tipos: mesa, rampa (madera, con caída), doble, lomadas
// zonas: tramos hundidos con barro o agua. pozos: baches sueltos
const PISTAS = [
  {
    id: 'patio', nombre: 'El patio', corto: 'Patio', detalle: 'Rampa de madera, vado con agua, dos barriales y pozos',
    tierra: '#a97a4c', huella: '#7a5232', pasto: ['#55803a', '#6d9440', '#436b30'], barro: '#5e3f22', agua: '#5d4a33',
    solPos: [40, 62, 30], hora: 'dia',
    puntos: [[-52,46],[-20,48],[24,48],[62,44],[80,24],[66,5],[42,4],[22,20],[-2,22],[-16,6],[2,-10],[34,-15],[66,-20],[78,-40],[56,-54],[14,-46],[-26,-54],[-64,-50],[-80,-28],[-62,-12],[-44,2],[-54,18],[-76,26],[-74,42]],
    atajo: [556, 653], puente: 88, subeBaja: 326,
    saltos: [{ s: 0.082, tipo: 'rampa', alto: 1.7 }, { s: 0.672, tipo: 'mesa', alto: 2.0 }, { s: 0.355, tipo: 'lomadas', alto: 0.42 }],
    zonas: [{ s: 0.44, largo: 17, tipo: 'agua', hondo: 0.42 }, { s: 0.608, largo: 18, tipo: 'barro', hondo: 0.36 }, { s: 0.829, largo: 20, tipo: 'barro', hondo: 0.30 }],
    pozos: [[0.028, 0.062, 7], [0.2, 0.24, 6], [0.71, 0.75, 8], [0.93, 0.955, 4]]
  },
  {
    id: 'colorada', nombre: 'Tierra colorada', corto: 'Colorada', detalle: 'Atardecer, salto doble, rampa y mucho barro',
    tierra: '#a8613f', huella: '#74381f', pasto: ['#5d7a30', '#75893a', '#486428'], barro: '#642b12', agua: '#6b3a22',
    solPos: [-52, 44, 26], hora: 'tarde',
    puntos: [[-40,-50],[0,-52],[44,-50],[76,-42],[80,-18],[56,-10],[32,-22],[8,-22],[-2,-4],[18,8],[50,12],[80,20],[76,46],[46,52],[24,34],[0,30],[-18,48],[-46,52],[-76,46],[-78,20],[-52,14],[-34,0],[-48,-16],[-74,-20],[-74,-44]],
    atajo: [560, 655], subeBaja: 20,
    saltos: [{ s: 0.062, tipo: 'doble', alto: 1.6 }, { s: 0.386, tipo: 'rampa', alto: 1.5 }, { s: 0.555, tipo: 'lomadas', alto: 0.38 }],
    zonas: [{ s: 0.118, largo: 17, tipo: 'barro', hondo: 0.34 }, { s: 0.424, largo: 14, tipo: 'agua', hondo: 0.40 }, { s: 0.677, largo: 23, tipo: 'barro', hondo: 0.38 }],
    pozos: [[0.24, 0.29, 7], [0.78, 0.82, 7], [0.92, 0.95, 4]]
  },
  {
    id: 'cantera', lugar: 'cantera', nombre: 'La cantera', corto: 'Cantera', detalle: 'Rápida, entre paredones: los saltos más altos y pocos charcos',
    tierra: '#a89a86', huella: '#766a5a', pasto: ['#8f8270', '#a29480', '#7d705f'], roca: '#a39684', barro: '#6a5c4a', agua: '#5f6458',
    solPos: [46, 58, 34], hora: 'dia',
    puntos: [[-60,46],[-20,50],[20,44],[52,50],[80,38],[78,12],[56,0],[30,8],[4,16],[-14,2],[4,-14],[36,-18],[70,-22],[80,-44],[54,-54],[18,-42],[-16,-52],[-50,-48],[-80,-46],[-78,-16],[-50,-16],[-38,6],[-58,20],[-82,32]],
    atajo: [596, 696], puente: 89, subeBaja: 474,
    saltos: [{ s: 0.055, tipo: 'mesa', alto: 2.7 }, { s: 0.43, tipo: 'rampa', alto: 2.0 }, { s: 0.698, tipo: 'doble', alto: 2.2 }, { s: 0.29, tipo: 'lomadas', alto: 0.5 }],
    zonas: [{ s: 0.157, largo: 15, tipo: 'agua', hondo: 0.40 }, { s: 0.60, largo: 17, tipo: 'barro', hondo: 0.32 }],
    pozos: [[0.5, 0.54, 7], [0.76, 0.8, 7], [0.915, 0.945, 6]]
  },
  {
    id: 'bosque', lugar: 'bosque', nombre: 'El bosque', corto: 'Bosque', detalle: 'Trabada y húmeda, entre pinos: cuatro barriales para empantanarse',
    tierra: '#6e5237', huella: '#46321f', pasto: ['#4d5a2c', '#6a5a34', '#3c4a26'], roca: '#7f8276', barro: '#3f2b18', agua: '#3e3a28',
    solPos: [26, 74, 40], hora: 'dia',
    puntos: [[-66,50],[-36,46],[-30,24],[-8,20],[6,40],[36,50],[70,48],[80,26],[58,16],[34,18],[24,0],[46,-10],[76,-8],[80,-34],[60,-50],[34,-40],[12,-52],[-14,-44],[-10,-20],[-34,-10],[-44,-32],[-66,-50],[-80,-32],[-70,-8],[-54,8],[-78,24],[-82,42]],
    atajo: [584, 682], puente: 114,
    saltos: [{ s: 0.188, tipo: 'mesa', alto: 1.7 }, { s: 0.392, tipo: 'rampa', alto: 1.4 }, { s: 0.742, tipo: 'lomadas', alto: 0.45 }],
    zonas: [{ s: 0.082, largo: 16, tipo: 'barro', hondo: 0.34 }, { s: 0.29, largo: 20, tipo: 'barro', hondo: 0.37 }, { s: 0.545, largo: 14, tipo: 'agua', hondo: 0.42 }, { s: 0.66, largo: 18, tipo: 'barro', hondo: 0.38 }, { s: 0.845, largo: 21, tipo: 'barro', hondo: 0.38 }],
    pozos: [[0.02, 0.045, 5], [0.245, 0.27, 5], [0.50, 0.53, 6], [0.92, 0.945, 5]]
  },
  {
    id: 'playa', lugar: 'playa', nombre: 'La playa', corto: 'Playa', detalle: 'Arena suelta y veloz: el auto se cruza más, con el mar al lado', agarre: .93,
    tierra: '#d9bd8c', huella: '#a98a5c', pasto: ['#dcc296', '#e8d2a8', '#cbb184'], roca: '#8a8378', barro: '#8e7148', agua: '#5a7f7a',
    solPos: [-44, 52, -36], hora: 'dia',
    puntos: [[-50,48],[-10,50],[34,46],[70,50],[82,30],[66,14],[36,20],[10,26],[-6,10],[16,-4],[50,-6],[80,-10],[80,-34],[50,-42],[14,-34],[-22,-42],[-60,-40],[-82,-26],[-66,-8],[-38,-12],[-26,8],[-46,22],[-76,20],[-80,40]],
    atajo: [496, 588], puente: 296, subeBaja: 474,
    saltos: [{ s: 0.075, tipo: 'doble', alto: 1.7 }, { s: 0.252, tipo: 'mesa', alto: 1.9 }, { s: 0.61, tipo: 'lomadas', alto: 0.55 }, { s: 0.69, tipo: 'rampa', alto: 1.6 }],
    zonas: [{ s: 0.375, largo: 18, tipo: 'agua', hondo: 0.44 }, { s: 0.533, largo: 17, tipo: 'barro', hondo: 0.32 }, { s: 0.905, largo: 16, tipo: 'barro', hondo: 0.34 }],
    pozos: [[0.125, 0.15, 5], [0.655, 0.68, 5], [0.84, 0.87, 5]]
  },
  {
    id: 'obra', lugar: 'obra', nombre: 'La obra', corto: 'Obra', detalle: 'Entre andamios, ladrillos y montañas de arena, con barro de hormigonera',
    tierra: '#9c8468', huella: '#6b5843', pasto: ['#a08c70', '#b09c7e', '#8d7a60'], roca: '#b9a27c', barro: '#77706a', agua: '#6e6a5c',
    solPos: [50, 60, 28], hora: 'dia',
    puntos: [[-58,48],[-20,50],[16,46],[34,30],[58,30],[80,44],[84,20],[66,6],[36,8],[12,18],[-10,30],[-34,28],[-40,10],[-14,2],[10,-10],[44,-14],[78,-16],[82,-42],[54,-52],[30,-36],[4,-34],[-14,-52],[-50,-52],[-80,-44],[-78,-18],[-58,-14],[-60,10],[-82,28]],
    atajo: [664, 763], puente: 245, subeBaja: 214,
    saltos: [{ s: .057, tipo: 'mesa', alto: 2.1 }, { s: .461, tipo: 'doble', alto: 1.9 }, { s: .771, tipo: 'rampa', alto: 1.7 }, { s: .15, tipo: 'lomadas', alto: .45 }],
    zonas: [{ s: .20, largo: 13, tipo: 'barro', hondo: .36 }, { s: .53, largo: 15, tipo: 'agua', hondo: .4 }, { s: .60, largo: 20, tipo: 'barro', hondo: .36 }, { s: .885, largo: 16, tipo: 'barro', hondo: .34 }],
    pozos: [[.35, .39, 6], [.70, .73, 5], [.10, .13, 6]]
  },
  {
    id: 'skate', lugar: 'skate', nombre: 'El skatepark', corto: 'Skatepark', detalle: 'Cemento liso y rápido, con rampas por todos lados', agarre: 1.05, duro: 'cemento',
    tierra: '#a9a8a4', huella: '#6f6e6c', pasto: ['#8f8e8a', '#9b9a96', '#85847f'], roca: '#9a9994', barro: '#5b4a38', agua: '#5d6a70',
    solPos: [-40, 58, 36], hora: 'tarde',
    puntos: [[-50,50],[0,50],[50,50],[80,36],[66,16],[30,24],[-6,30],[-34,20],[-20,2],[20,4],[56,-6],[82,-22],[70,-48],[36,-52],[14,-32],[-14,-24],[-30,-48],[-64,-52],[-82,-30],[-60,-16],[-54,6],[-80,20],[-80,42]],
    atajo: [616, 705], puente: 440, subeBaja: 225,
    saltos: [{ s: .053, tipo: 'rampa', alto: 1.7 }, { s: .115, tipo: 'doble', alto: 1.8 }, { s: .239, tipo: 'mesa', alto: 2.1 }, { s: .4055, tipo: 'rampa', alto: 1.9 }, { s: .452, tipo: 'lomadas', alto: .5 }],
    zonas: [{ s: .64, largo: 14, tipo: 'agua', hondo: .34 }, { s: .87, largo: 14, tipo: 'agua', hondo: .32 }], pozos: []
  },
  {
    id: 'casa', lugar: 'casa', nombre: 'Adentro de casa', corto: 'Casa', detalle: 'Por el living, entre muebles gigantes y con chocolate volcado', agarre: 1.02, duro: 'parquet', techo: true,
    tierra: '#b98a58', huella: '#6d4a2b', pasto: ['#a87a4a', '#b58654', '#9a6e42'], roca: '#c9b28c', barro: '#4a2a17', agua: '#e9e4d8',
    solPos: [34, 62, 40], hora: 'dia',
    puntos: [[-56,46],[-16,50],[10,34],[36,50],[72,48],[82,22],[56,10],[24,14],[-4,8],[-24,24],[-50,20],[-48,-2],[-18,-12],[20,-10],[54,-14],[80,-24],[74,-50],[38,-48],[10,-34],[-20,-38],[-44,-52],[-78,-46],[-80,-16],[-70,8],[-82,30]],
    atajo: [596, 714], puente: 512, subeBaja: 428,
    saltos: [{ s: .04, tipo: 'rampa', alto: 1.6 }, { s: .462, tipo: 'mesa', alto: 1.8 }, { s: .505, tipo: 'rampa', alto: 1.6 }],
    zonas: [{ s: .20, largo: 18, tipo: 'barro', hondo: .30 }, { s: .32, largo: 15, tipo: 'agua', hondo: .30 }, { s: .82, largo: 17, tipo: 'barro', hondo: .30 }], pozos: []
  }
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const suave = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const envolver = a => Math.atan2(Math.sin(a), Math.cos(a));
function azar(semilla) { let s = semilla; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

function crearPista(def) {
  const curva = new THREE.CatmullRomCurve3(def.puntos.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
  curva.arcLengthDivisions = 2000;
  const largo = curva.getLength(), N = Math.round(largo), ds = largo / N;
  const P = curva.getSpacedPoints(N).slice(0, N).map(v => ({ x: v.x, z: v.z }));
  const en = i => P[((i % N) + N) % N];
  P.forEach((p, i) => {
    const a = en(i - 1), b = en(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z);
    p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.ang = Math.atan2(p.tx, p.tz);
  });
  P.forEach((p, i) => { p.k = envolver(en(i + 2).ang - en(i - 2).ang) / (4 * ds); }); // + dobla a la izquierda
  P.forEach((p, i) => { let s = 0; for (let j = -6; j <= 6; j++) s += en(i + j).k; p.ks = s / 13; });

  // Perfil de altura a lo largo de la pista
  P.forEach(p => { p.h = 0; p.zona = null; });
  const labios = [], rampas = [], rnd = azar(def.id.length * 991 + 7);
  for (const j of def.saltos) {
    const c = Math.round(j.s * N), LS = { mesa: 25, lomadas: 28, rampa: 9, doble: 27 }[j.tipo];
    for (let u = 0; u <= LS; u++) {
      let h;
      if (j.tipo === 'mesa') h = u < 7 ? Math.pow(u / 7, 1.25) : u < 15 ? 1 : 1 - suave(15, 25, u);
      else if (j.tipo === 'rampa') h = u <= 7 ? Math.pow(u / 7, 1.2) : Math.max(0, 1 - (u - 7) * 0.62);
      else if (j.tipo === 'doble') h = u <= 6 ? Math.pow(u / 6, 1.2) : u < 8 ? 1 - suave(6, 9.5, u) * .75 : u < 12 ? .3 : u < 16 ? .3 + .7 * suave(12, 16, u) : 1 - suave(17, 27, u);
      else h = 0.5 - 0.5 * Math.cos(u / 7 * Math.PI * 2);
      en(c + u).h = h * j.alto;
    }
    if (j.tipo === 'rampa') rampas.push({ i: c, largo: 7 }); else if (j.tipo !== 'lomadas') labios.push(c + (j.tipo === 'mesa' ? 7 : 6));
  }
  const puente = def.puente ? { i: def.puente, largo: PUENTE, medio: en(def.puente + PUENTE / 2) } : null; if (puente) for (let u = 0; u <= PUENTE; u++) en(def.puente + u).h = 1.2 * Math.sin(u / PUENTE * Math.PI);
  const atajo = def.atajo ? crearAtajo({ en }, def.atajo) : null, subeBaja = def.subeBaja ? new SubeBaja({ en }, def.subeBaja) : null;
  for (const z of def.zonas) { const c = Math.round(z.s * N); for (let u = -3; u <= z.largo + 3; u++) { const p = en(c + u); p.h -= z.hondo * suave(-3, 1.5, u) * (1 - suave(z.largo - 1.5, z.largo + 3, u)); p.zona = z; } z.i = c; }
  const pozos = [];
  for (const [a, b, n] of def.pozos) for (let k = 0; k < n; k++) { const s = lerp(a, b, (k + rnd() * .8) / n) * N, p = en(Math.floor(s)), lat = (rnd() - .5) * (ANCHO - 2.6); pozos.push({ x: p.x + p.tz * lat, z: p.z - p.tx * lat, r: .8 + rnd() * .75, d: .16 + rnd() * .17 }); }

  const relieve = RELIEVE[def.lugar || 'patio'];
  // Grilla de relieve: la misma para dibujar y para la física
  const { W, H, celda } = MUNDO, nx = Math.round(W / celda) + 1, nz = Math.round(H / celda) + 1;
  const alt = new Float32Array(nx * nz), dist = new Float32Array(nx * nz), ver = puente ? new Float32Array(nx * nz) : null, liso = def.duro ? 0 : 1;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = i * celda - W / 2, z = j * celda - H / 2;
    let md = 1e9, mi = 0;
    for (let k = 0; k < N; k++) { const d = (P[k].x - x) ** 2 + (P[k].z - z) ** 2; if (d < md) { md = d; mi = k; } }
    const p = P[mi], dx = x - p.x, dz = z - p.z, lon = dx * p.tx + dz * p.tz, lat = dx * p.tz - dz * p.tx;
    const d = Math.sqrt(md), q = en(mi + (lon > 0 ? 1 : -1)), f = Math.min(1, Math.abs(lon) / ds);
    const base = lerp(p.h, q.h, f) - (p.zona ? 0 : clamp(p.ks * 1.5, -0.12, 0.12)) * clamp(lat, -6, 6) + (liso && d < ANCHO / 2 + 1 ? 0.028 * Math.sin(x * 1.7 + z * .6) * Math.sin(z * 1.9 - x * .4) + 0.02 * Math.sin(x * 3.9 - z * 2.3) : 0);
    const ondas = 0.5 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.13) + 0.18 * Math.sin(x * 0.4 + z * 0.3) + 0.25;
    const t = suave(ANCHO / 2 + 0.8, ANCHO / 2 + 4.2, d);
    let y = lerp(base, relieve(x, z, ondas), t), dd = d;
    if (atajo && d > 3) { const q = atajo.cerca(x, z); if (q.d < 14) { const h = atajo.alto(q.k) + (liso && q.d < 5 ? .05 * Math.sin(x * 1.3 + z * 2.1) * Math.sin(z * 1.1 - x * 1.7) : 0); y = lerp(y, lerp(h, y, suave(MED_A + .8, MED_A + 3.6, q.d)), suave(ANCHO / 2 - .9, ANCHO / 2 + 1.4, d)); dd = Math.min(d, q.d + ANCHO / 2 - MED_A); } }
    if (def.cancha) { const q = bordeCancha(x, z).d; y = lerp(.02 * Math.sin(x * 1.7 + z * .6) * Math.sin(z * 1.9 - x * .4), relieve(x, z, ondas), Math.abs(z) < CANCHA.G + 2 && Math.abs(x) < CANCHA.A + 9 ? 0 : suave(.8, 4.4, q)); dd = q <= 0 ? 0 : q + ANCHO / 2 - (Math.abs(z) < CANCHA.G + .5 && Math.abs(x) < CANCHA.A + CANCHA.fondo ? 5 : 0); }
    // zanja que cruza por abajo del puente: el dibujo la muestra entera, el auto pisa las tablas
    if (ver) { const m = puente.medio, lo = Math.abs((x - m.x) * m.tx + (z - m.z) * m.tz), la = Math.abs((x - m.x) * m.tz - (z - m.z) * m.tx), zj = -1.75 * (1 - suave(2.6, 5.6, lo + .5 * Math.sin(la * .5))) * (1 - suave(9, 13.5, la)); ver[j * nx + i] = la < 14 && lo < 8 ? lerp(Math.min(y, .15), y, suave(5.4, 7.4, Math.max(lo, la - 6))) + zj : y; if (la > ANCHO / 2 + .9 && la < 14) y = ver[j * nx + i]; }
    alt[j * nx + i] = y; dist[j * nx + i] = dd;
  }
  for (const o of pozos) { const m = Math.ceil(o.r * 1.7 / celda); const ci = Math.round((o.x + W / 2) / celda), cj = Math.round((o.z + H / 2) / celda);
    for (let j = cj - m; j <= cj + m; j++) for (let i = ci - m; i <= ci + m; i++) { if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const r = Math.hypot(i * celda - W / 2 - o.x, j * celda - H / 2 - o.z) / o.r; alt[j * nx + i] += r < 1 ? -o.d * (1 - r * r) ** 1.2 : r < 1.6 ? o.d * .22 * Math.sin((r - 1) / .6 * Math.PI) : 0; } }
  const muestra = (g, x, z) => {
    const u = clamp((x + W / 2) / celda, 0, nx - 1.001), v = clamp((z + H / 2) / celda, 0, nz - 1.001);
    const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * nx + i;
    return (g[o] * (1 - a) + g[o + 1] * a) * (1 - b) + (g[o + nx] * (1 - a) + g[o + nx + 1] * a) * b;
  };

  // Línea ideal: una banda elástica que se tensa dentro de la pista
  const L = new Float32Array(N), tope = ANCHO / 2 - 1.8;
  const px = i => { const n = ((i % N) + N) % N, p = P[n]; return [p.x + p.tz * L[n], p.z - p.tx * L[n]]; };
  for (const paso of [12, 6, 3]) for (let r = 0; r < 220; r++) for (let i = 0; i < N; i++) {
    const a = px(i - paso), b = px(i + paso), p = P[i];
    const obj = ((a[0] + b[0]) / 2 - p.x) * p.tz - ((a[1] + b[1]) / 2 - p.z) * p.tx;
    L[i] = clamp(lerp(L[i], obj, 0.5), -tope, tope);
  }
  // Velocidad posible en cada punto, mirando hacia atrás para frenar a tiempo
  const V = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = px(i - 4), b = px(i), c = px(i + 4);
    const g = Math.abs(envolver(Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1])));
    const radio = Math.hypot(c[0] - a[0], c[1] - a[1]) / 2 / Math.max(g, 0.001);
    V[i] = Math.min(40, Math.sqrt(27 * radio));
  }
  if (subeBaja) for (let u = -4; u <= 12; u++) { const i = (subeBaja.i + u + N) % N; V[i] = Math.min(V[i], 15); } if (puente) for (let u = -2; u < PUENTE; u++) { const i = (puente.i + u + N) % N; V[i] = Math.min(V[i], 25); }
  for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[(i + 1) % N] ** 2 + 2 * 20 * ds));

  const pista = {
    def, P, N, ds, largo, L, V, labios, rampas, pozos, nx, nz, alt, dist, en, zonas: [], ver, puente, atajo, subeBaja, maderas: [...rampas, ...(puente ? [puente] : []), ...(subeBaja ? [{ i: subeBaja.i, largo: 12 }] : [])],
    altura: subeBaja ? (x, z) => Math.max(muestra(alt, x, z), subeBaja.altura(x, z)) : (x, z) => muestra(alt, x, z), alturaVer: (x, z) => muestra(ver || alt, x, z), aPista: (x, z) => muestra(dist, x, z),
    // Posición sobre la pista buscando solo cerca del último punto: no se puede cortar camino
    ubicar(x, z, desde) {
      let mi = desde, md = 1e9;
      for (let k = -8; k <= 8; k++) { const p = en(desde + k), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < md) { md = d; mi = desde + k; } }
      const p = en(mi), dx = x - p.x, dz = z - p.z;
      return { i: mi, s: mi + (dx * p.tx + dz * p.tz) / ds, lat: dx * p.tz - dz * p.tx, p };
    },
    punto(s, lat) { const i = Math.floor(s), f = s - i, a = en(i), b = en(i + 1); return { x: lerp(a.x, b.x, f) + a.tz * lat, z: lerp(a.z, b.z, f) - a.tx * lat, ang: a.ang }; }
  };
  pista.zonas = def.zonas.map(z => new Zona(pista, z));
  pista.situar = a => situar(pista, a);
  pista.zonaEn = (s, a) => { if (a?.enA) return null; const i = ((s % N) + N) % N; for (const z of pista.zonas) if (i > z.i - 4 && i < z.i + z.largo + 4) return z; return null; };
  pista.boxes = typeof ubicarBoxes === 'undefined' ? null : ubicarBoxes(pista, def);
  pista.vivo = typeof SueloVivo === 'undefined' ? null : new SueloVivo(pista);
  return pista;
}
