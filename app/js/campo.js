// MUNDO ABIERTO: terreno libre de 1440 x 1440 (unos 240 metros de lado para un auto RC). Montañas, lagos, médanos, pantano, cañadón, cantera, aeródromo y un pueblo en miniatura.
// Ofrece lo mismo que una pista (altura, punto, ubicar, zonas) para que la física, los rivales y la cámara funcionen igual.
PISTAS.push({
  id: 'campo', lugar: 'campo', abierto: true, nombre: 'Mundo abierto', corto: 'Abierto', detalle: 'Un campo enorme para andar libre',
  tierra: '#9c7248', huella: '#6f4c2e', pasto: ['#5b7a34', '#77893f', '#4a6529'], arena: '#d8ba86', roca: '#8d8578', barro: '#4e3420', agua: '#33504a', solPos: [60, 58, 44], hora: 'dia', zonas: [], saltos: [], pozos: [],
  ruta: [[0,-20],[70,-30],[140,-52],[205,-78],[262,-118],[290,-180],[262,-248],[196,-288],[128,-268],[92,-206],[58,-160],[0,-140],[-56,-176],[-116,-232],[-190,-272],[-266,-240],[-292,-170],[-262,-104],[-288,-34],[-262,34],[-292,108],[-276,186],[-216,232],[-176,292],[-90,312],[0,300],[66,280],[112,226],[182,262],[252,284],[300,226],[282,152],[222,112],[196,60],[136,66],[76,96],[24,92],[-34,48],[-46,2]]
});
// Lagos: centro, radio, profundidad, y qué tan irregular es la orilla. Barriales: hondo va de charco a pantano
const LAGOS = [{ n: 'La laguna', x: -58, z: 212, r: 74, h: 5.5, isla: 15 }, { n: 'El espejo', x: 146, z: 142, r: 34, h: 2.6 }, { n: 'La ollita', x: 176, z: -196, r: 17, h: 1.5 }, { n: 'El bañado', x: -150, z: -40, r: 30, h: .62 },
  { n: 'El embalse', x: -478, z: 486, r: 104, h: 7, isla: 17 }, { n: 'Laguna verde', x: 268, z: -430, r: 38, h: 3 }, { n: 'El ojito', x: 392, z: 262, r: 22, h: 1.4 }, { n: 'La salina', x: -420, z: 40, r: 44, h: .5 }];
const BARRIALES = [{ x: -196, z: 36, r: 15, h: .14 }, { x: -222, z: 74, r: 16, h: .26 }, { x: -190, z: 98, r: 15, h: .38 }, { x: -228, z: 128, r: 16, h: .52 }, { x: -190, z: 148, r: 14, h: .72 }, { x: 40, z: 168, r: 12, h: .30 }, { x: -20, z: -84, r: 13, h: .24 }, { x: 252, z: 30, r: 14, h: .44 },
  { x: -330, z: 268, r: 16, h: .40 }, { x: -300, z: 470, r: 17, h: .62 }, { x: -400, z: -420, r: 16, h: .35 }, { x: -470, z: -500, r: 15, h: .55 }, { x: 170, z: -440, r: 14, h: .30 }, { x: 640, z: 60, r: 15, h: .5 }, { x: 330, z: 440, r: 14, h: .28 }, { x: 30, z: 440, r: 15, h: .46 }, { x: -60, z: 640, r: 18, h: .8 }];
const SALTOS = [ // rumbo en grados; largo de la subida, alto, meseta y caída
  { x: -8, z: 34, a: 90, s: 9, h: 2.2, m: 0, c: 0 }, { x: 34, z: 30, a: 90, s: 8, h: 1.5, m: 8, c: 12 }, { x: 40, z: 58, a: -90, s: 10, h: 3, m: 0, c: 0 }, { x: 82, z: 48, a: -90, s: 7, h: 1.2, m: 6, c: 9 }, { x: 96, z: 6, a: 20, s: 12, h: 4, m: 0, c: 0 }, { x: -140, z: 96, a: 60, s: 12, h: 3.4, m: 0, c: 0 },
  { x: 232, z: -30, a: 190, s: 11, h: 3.2, m: 0, c: 0 }, { x: 60, z: -96, a: 150, s: 9, h: 2.4, m: 10, c: 12 }, { x: -250, z: -20, a: 0, s: 9, h: 2.2, m: 0, c: 0 }, { x: 120, z: 296, a: 200, s: 10, h: 2.8, m: 0, c: 0 }, { x: 292, z: -20, a: 180, s: 10, h: 2.6, m: 7, c: 14 },
  { x: -120, z: 592, a: 90, s: 11, h: 3.2, m: 0, c: 0 }, { x: 60, z: 600, a: 90, s: 9, h: 2.2, m: 9, c: 12 }, { x: 170, z: 604, a: 90, s: 13, h: 4.6, m: 0, c: 0 }, { x: -400, z: 236, a: 200, s: 10, h: 2.8, m: 0, c: 0 }, { x: -660, z: 210, a: 0, s: 10, h: 3, m: 7, c: 12 },
  { x: -350, z: -330, a: 45, s: 10, h: 2.8, m: 0, c: 0 }, { x: 380, z: -640, a: 270, s: 11, h: 3.4, m: 0, c: 0 }, { x: 660, z: -500, a: 0, s: 10, h: 2.8, m: 8, c: 12 }, { x: 400, z: 180, a: 150, s: 10, h: 2.6, m: 0, c: 0 }, { x: -290, z: -650, a: 80, s: 10, h: 3, m: 0, c: 0 }
];
// Caminos nuevos. Cada uno nace y muere sobre otro ya trazado (o en un lugar). El 0 es la ruta original
const espiral = (x, z, r0, r1, a0, vueltas, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = (a0 + vueltas * 360 * t) * Math.PI / 180, r = r0 + (r1 - r0) * t; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
const NEVADO = { x: 466, z: 34 }, CANTERA = { x: 486, z: -452 }, PISTA_AVION = { x: 100, z: 540, a: 175 };
const CAMINOS = [
  { n: 'Entrada este', p: [[128, -268], [116, -322], [104, -376], [100, -424]] },
  { n: 'Entrada oeste', p: [[-190, -272], [-190, -320], [-184, -374], [-180, -424]] },
  ...CIUDAD.X.map((x, i) => ({ n: 'Calle ' + (i + 1), calle: true, p: [[x, -580], [x, -528], [x, -476], [x, -424]] })), ...CIUDAD.Z.map((z, i) => ({ n: 'Avenida ' + 'ABCD'[i], calle: true, p: [[-180, z], [-90, z], [10, z], [100, z]] })),
  { n: 'Camino a la cantera', p: [[100, -528], [170, -548], [260, -572], [350, -560], [430, -556], [520, -560], [592, -520], [622, -440], [606, -350], [560, -280], [480, -230], [390, -196], [330, -186], [290, -180]] },
  { n: 'Bajada a la cantera', p: [[578, -452], ...espiral(486, -452, 66, 14, 0, 1.25)], pozo: true },
  { n: 'Ruta de la cordillera', p: [[560, -280], [626, -220], [660, -130], [652, -30], [660, 70], [640, 170], [600, 250], [590, 330], [604, 410], [570, 500], [490, 560], [400, 572], [320, 552], [270, 540]] },
  { n: 'Subida al nevado', p: [[652, -30], [628, 10], ...espiral(466, 34, 142, 13, 0, 2.1, 44)] },
  { n: 'Camino de los médanos', p: [[252, 284], [318, 330], [392, 356], [452, 420], [470, 500], [490, 560]] },
  { n: 'Pista de aterrizaje', p: [[270, 540], [185, 540], [100, 540], [15, 540], [-60, 540]] },
  { n: 'Camino del aeródromo', p: [[-60, 540], [-128, 520], [-176, 466], [-170, 390], [-130, 340], [-90, 312]] },
  { n: 'Costanera', p: [[-176, 466], [-240, 410], [-320, 372], [-420, 344], [-520, 340], [-614, 392], [-650, 486], [-612, 590], [-510, 636], [-400, 632], [-310, 584], [-220, 556], [-128, 520]] },
  { n: 'Camino del cañadón', p: [[-520, 340], [-570, 276], [-610, 196], [-592, 110], [-548, 40], [-572, -40], [-622, -110], [-606, -190], [-540, -238], [-450, -240], [-370, -206], [-292, -170]] },
  { n: 'Atajo de la salina', p: [[-292, 108], [-350, 124], [-420, 110], [-490, 84], [-548, 40]] },
  { n: 'Camino del pinar', p: [[-540, -238], [-590, -310], [-626, -400], [-612, -500], [-546, -580], [-450, -616], [-350, -600], [-270, -562], [-222, -536], [-180, -528]] },
  { n: 'Picada del monte', p: [[-350, -600], [-372, -520], [-430, -450], [-462, -370], [-430, -290], [-370, -206]] }
];
const COMARCAS = [{ n: 'El Morro', x: 180, z: -190, r: 105 }, { n: 'La sierra chica', x: -235, z: -205, r: 85 }, { n: 'El pedregal', x: -120, z: -160, r: 62 }, { n: 'El pantano', x: -208, z: 92, r: 78 }, { n: 'La laguna', x: -58, z: 212, r: 92 }, { n: 'Los médanos', x: 232, z: 206, r: 98 }, { n: 'El monte', x: -240, z: 252, r: 85 }, { n: 'Los saltos', x: 20, z: 46, r: 62 },
  { n: 'Villa Barro', x: -40, z: -502, r: 158 }, { n: 'La cantera vieja', x: 490, z: -452, r: 100 }, { n: 'Cerro Nevado', x: 466, z: 34, r: 160 }, { n: 'El gran arenal', x: 560, z: 420, r: 150 }, { n: 'El aeródromo', x: 100, z: 556, r: 165 }, { n: 'El embalse', x: -478, z: 486, r: 160 }, { n: 'El cañadón colorado', x: -580, z: 0, r: 170 }, { n: 'La salina', x: -420, z: 40, r: 60 }, { n: 'El pinar', x: -480, z: -450, r: 170 }];
RELIEVE.campo = (x, z, o) => o; LUGARES.campo = { pasto: 0, seco: 0, niebla: .75, flores: 0, hojas: true };
PISOS.pasto = [.035, 1.1, 9]; PISOS.arena = [.03, .6, 6]; PISOS.roca = [.12, 2.2, 18]; PISOS.ruta = [.05, 1.5, 14]; PISOS.asfalto = [.012, 2.4, 22]; PISOS.nieve = [.02, .5, 5];

function ruido2(sem) { const T = new Float32Array(65536), r = azar(sem); for (let i = 0; i < 65536; i++) T[i] = r() * 2 - 1; return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, q) => T[((q & 255) << 8) | (p & 255)]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }; }

class Barrial extends Zona { // zona de barro redonda en cualquier parte del campo
  constructor(p, b) {
    const n = Math.round(b.r * 2 / .34) + 1, falsa = { i: 0, largo: 1, tipo: 'barro', hondo: b.h }; super({ ds: 1, punto: () => ({ x: b.x, z: b.z }), altura: () => 0, en: () => ({ x: 0, z: 0 }) }, falsa);
    Object.assign(this, { pista: p, c: b.r * 2 / (n - 1), nu: n, nl: n, n: n * n, x: b.x, z: b.z, r: b.r }); for (const k of ['X', 'Z', 'F', 'd', 'v', 'o']) this[k] = new Float32Array(n * n); this.nivel = b.nivel;
    for (let a = 0; a < n; a++) for (let q = 0; q < n; q++) { const k = a * n + q, x = this.X[k] = b.x - b.r + q * this.c, z = this.Z[k] = b.z - b.r + a * this.c, f = this.F[k] = p.altura(x, z), gr = .05 * Math.sin(x * 1.3 + 1) * Math.sin(z * 1.7) + .025 * Math.sin(x * 3.1 + z * 2.2), R = Math.hypot(x - b.x, z - b.z) / b.r; this.d[k] = R > .97 ? 0 : Math.max(0, b.nivel - f + gr * Math.min(1, b.h * 4)); }
    this.inicial = this.d.slice(); this.activa = 1;
  }
  local(x, z) { this.b = (x - this.x + this.r) / this.c; this.a = (z - this.z + this.r) / this.c; return this.a >= 1 && this.b >= 1 && this.a < this.nu - 2 && this.b < this.nl - 2; }
  surcar(ancho, cs, sn, f) { // el surco sigue el rumbo del auto y el barro se corre a los costados
    const L = this.nl, m = Math.max(1, Math.round(ancho * .5 / this.c)); let sacado = 0; const en = (u, l) => { const b = Math.round(this.b + (cs * l + sn * u)), a = Math.round(this.a + (-sn * l + cs * u)); return a > 0 && b > 0 && a < this.nu - 1 && b < L - 1 ? a * L + b : -1; };
    for (let u = -1; u <= 1; u++) for (let l = -m; l <= m; l++) { const k = en(u, l); if (k < 0) continue; const q = Math.max(0, this.d[k] - Math.max(.045, this.inicial[k] * .66)) * f * .55; this.d[k] -= q; sacado += q; }
    const de = []; for (let u = -1; u <= 1; u++) for (const s of [-1, 1]) for (const e of [1, 2]) { const k = en(u, s * (m + e)); if (k >= 0 && this.inicial[k] > .01) de.push(k); } for (const k of de) this.d[k] += sacado * .93 / de.length; this.activa = 4;
  }
}
class Lago { // agua quieta: la profundidad sale del relieve
  constructor(p, l) {
    const c = 1.5, n = Math.ceil(l.r * 2.9 / c); Object.assign(this, { def: l, pista: p, tipo: 'agua', nombre: l.n, x: l.x, z: l.z, r: l.r * 1.45, nivel: l.nivel, nu: n, nl: n, n: n * n }); for (const k of ['X', 'Z', 'F', 'd']) this[k] = new Float32Array(n * n);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const k = a * n + b, x = this.X[k] = l.x + (b - (n - 1) / 2) * c, z = this.Z[k] = l.z + (a - (n - 1) / 2) * c; this.F[k] = p.orilla(l, x, z) > 1.25 ? l.nivel + 1 : p.altura(x, z); }
  }
  local(x, z) { return Math.abs(x - this.x) < this.r && Math.abs(z - this.z) < this.r && this.pista.altura(x, z) < this.nivel - .02 && this.pista.orilla(this.def, x, z) < 1.25; }
  reiniciar() {} paso() { return false; } apoyo() { return 0; } superficie() { return this.nivel; }
  pisar(a) { const sn = Math.sin(a.ang), cs = Math.cos(a.ang), R = { hund: 0, h: [0, 0, 0, 0], d: 0 }; for (let i = 0; i < 4; i++) { const [rx, , rz] = a.ruedas[i], h = Math.max(0, this.nivel - this.pista.altura(a.x + cs * rx + sn * rz, a.z - sn * rx + cs * rz)); R.h[i] = Math.min(1.4, h); R.hund += R.h[i] / 4; } return R; }
}

// Una línea para correr (la ruta entera o el recorrido de una carrera): puntos cada una unidad, con dirección, curva y velocidad
function linea(P, cerrado) {
  const N = P.length, en = cerrado ? i => P[((i % N) + N) % N] : i => P[clamp(i, 0, N - 1)]; let largo = 0; for (let i = 0; i < N - (cerrado ? 0 : 1); i++) largo += Math.hypot(en(i + 1).x - P[i].x, en(i + 1).z - P[i].z); const ds = largo / (cerrado ? N : N - 1);
  P.forEach((p, i) => { const a = en(i - 1), b = en(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.ang = Math.atan2(p.tx, p.tz); }); P.forEach((p, i) => { p.ks = p.k = envolver(en(i + 4).ang - en(i - 4).ang) / (8 * ds); });
  return { P, N, ds, largo, en, cerrado,
    ubicar(x, z, desde) { let mi = desde, md = 1e9; for (let k = -8; k <= 8; k++) { const p = en(desde + k), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < md) { md = d; mi = desde + k; } } if (!cerrado) mi = clamp(mi, 0, N - 1); const p = en(mi), dx = x - p.x, dz = z - p.z; return { i: mi, s: mi + (dx * p.tx + dz * p.tz) / ds, lat: dx * p.tz - dz * p.tx, p }; },
    punto(s, lat) { const i = Math.floor(s), a = en(i), b = en(i + 1), f = s - i; if (!cerrado && (s < 0 || s > N - 1)) { const q = s < 0 ? P[0] : P[N - 1], d = (s < 0 ? s : s - N + 1) * ds; return { x: q.x + q.tx * d + q.tz * lat, z: q.z + q.tz * d - q.tx * lat, ang: q.ang }; } return { x: lerp(a.x, b.x, f) + a.tz * lat, z: lerp(a.z, b.z, f) - a.tx * lat, ang: a.ang }; } };
}
function velocidades({ N, en, P, ds }) { const L = new Float32Array(N), V = new Float32Array(N); for (let i = 0; i < N; i++) { const s = (en(i + 6).h - en(i).h) / 6; V[i] = Math.min(30, Math.sqrt(24 / Math.max(.012, Math.abs(P[i].ks)))) * (1 - clamp(-s * 1.2, 0, .3)); } for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[(i + 1) % N] ** 2 + 2 * 16 * ds)); return { L, V }; }
let CAMPO_HECHO = null; // el terreno es siempre el mismo: se arma una vez y se reusa
function crearCampo(def) { if (!CAMPO_HECHO) CAMPO_HECHO = armarCampo(def); const c = CAMPO_HECHO; c.zonas.forEach(z => z.reiniciar?.()); return c; }

function armarCampo(def) {
  const W = 1440, H = 1440, borde = W / 2 - 19, celda = .75, nx = W / celda + 1, nz = nx, rnd = azar(4411), t0c = performance.now(), n1 = ruido2(3), n2 = ruido2(17), n3 = ruido2(29);
  // Ruta de tierra: une todos los lugares; por ahí andan los rivales
  const trazar = (pts, cerrado) => {
    const cur = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), cerrado, 'centripetal'); cur.arcLengthDivisions = 3000; const largo = cur.getLength(), N = Math.round(largo);
    return cur.getSpacedPoints(N).slice(0, cerrado ? N : N + 1).map(v => ({ x: v.x, z: v.z, h: 0 }));
  };
  const P = trazar(def.ruta, true), base = linea(P, true), { N, ds, largo, en } = base;
  const caminos = [{ n: 'La vuelta grande', P }, ...CAMINOS.map(c => ({ n: c.n, pozo: c.pozo, calle: c.calle, P: trazar(c.p, false) }))];
  // distancia gruesa a los caminos nuevos: el cañadón y los médanos les dejan lugar
  const gC = 8, nC = W / gC + 1, lejos = new Float32Array(nC * nC).fill(64); for (const c of caminos) for (let k = 0; k < c.P.length; k += 3) { const p = c.P[k], ci = Math.round((p.x + W / 2) / gC), cj = Math.round((p.z + H / 2) / gC); for (let b = Math.max(0, cj - 8); b <= Math.min(nC - 1, cj + 8); b++) for (let a = Math.max(0, ci - 8); a <= Math.min(nC - 1, ci + 8); a++) { const d = Math.hypot(a * gC - W / 2 - p.x, b * gC - H / 2 - p.z), o = b * nC + a; if (d < lejos[o]) lejos[o] = d; } }
  const dCam = (x, z) => { const u = clamp((x + W / 2) / gC, 0, nC - 1.001), v = clamp((z + H / 2) / gC, 0, nC - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * nC + i; return (lejos[o] * (1 - a) + lejos[o + 1] * a) * (1 - b) + (lejos[o + nC] * (1 - a) + lejos[o + nC + 1] * a) * b; };
  const fb = (n, x, z, o) => { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += n(x, z) * a; t += a; a *= .5; x = x * 2.03 + 7.1; z = z * 2.03 + 3.7; } return s / t; };
  const cresta = (x, z, f) => { let s = 0, a = 1, t = 0; for (let i = 0; i < 4; i++) { const v = 1 - Math.abs(n2(x * f, z * f)); s += v * v * a; t += a; a *= .48; f *= 2.1; } return s / t; };
  const orilla = (l, x, z) => Math.hypot(x - l.x, z - l.z) / (l.r * (1 + .22 * n1((x - l.x) / l.r * 1.6 + l.x, (z - l.z) / l.r * 1.6 + l.z)));
  const arenal = (x, z) => Math.max(1 - suave(78, 112, Math.hypot((x - 236) * .95, z - 212) + 14 * n1(x * .03, z * .03)), x > 380 && z > 200 ? 1 - suave(122, 168, Math.hypot(x - 566, z - 432) + 22 * n1(x * .02, z * .02)) : 0);
  const colorado = (x, z) => x > -380 || z < -260 || z > 260 ? 0 : 1 - suave(120, 178, Math.hypot((x + 600) * .92, z - 0) + 24 * n1(x * .02 + 5, z * .02));
  // nivel del suelo sin ruta
  const crudo = (x, z) => {
    let y = 2.6 * fb(n1, x * .0085, z * .0085, 3) + .55 * n2(x * .045, z * .045);
    const m = Math.hypot(x - 184, z + 188), M = 1 - suave(18, 122, m + 16 * n1(x * .02, z * .02)); if (M > 0) y += M ** 1.25 * (27 + 19 * cresta(x, z, .017)) ;
    const q = Math.hypot((x + 238) * 1.05, z + 206), Q = 1 - suave(10, 92, q + 12 * n1(x * .025 + 9, z * .025)); if (Q > 0) y += Q * (12 + 13 * cresta(x + 50, z, .022));
    const pd = 1 - suave(38, 66, Math.hypot(x + 120, z + 160)); if (pd > 0) y += pd * (.9 * Math.max(0, n3(x * .16, z * .16)) + .38 * Math.abs(n2(x * .42, z * .42)));
    const ar = arenal(x, z); if (ar > 0) { const G = x > 380 ? 1.75 : 1; const f = (x * .8 + z * .55) * .062 + 1.1 * n1(x * .014, z * .014), u = f - Math.floor(f); y = lerp(y, 1.4 + 3.9 * G * (u < .72 ? suave(0, .72, u) : 1 - suave(.72, 1, u)) * (.65 + .5 * n3(x * .013, z * .013)) + .10 * Math.sin(x * 1.1 + z * 1.9 + 2 * n1(x * .1, z * .1)), ar); }
    // lomadas de las tierras nuevas
    const af = suave(335, 430, Math.max(Math.abs(x), Math.abs(z))); if (af > 0) y += af * (9 * Math.max(0, n2(x * .0105 + 4, z * .0105)) + 1.6 * n3(x * .03, z * .03));
    // cerro nevado
    const c = Math.hypot(x - NEVADO.x, z - NEVADO.z); if (c < 205) { const w = c + 14 * n1(x * .018 + 3, z * .018), C = 1 - suave(6, 186, w); y += C ** 1.15 * (56 + 16 * cresta(x + 90, z, .015) * suave(8, 60, c)); }
    // cañadón: mesetas coloradas con paredones en escalones; el camino corre por el fondo
    const co = colorado(x, z); if (co > 0) { const f = fb(n3, x * .0125 + 20, z * .0125, 3) * 1.9 + .42, e = k => suave(k, k + .045, f + .02 * n2(x * .2, z * .2)); y += co * suave(11, 34, dCam(x, z)) * (6.5 * e(.12) + 6 * e(.42) + 6 * e(.74)); }
    // cantera: tajo en escalones
    const k = Math.hypot(x - CANTERA.x, (z - CANTERA.z) * 1.05); if (k < 100) { const w = k + 4 * n1(x * .05, z * .05); y = lerp(y, 3.5, 1 - suave(78, 100, k)); for (const q of [74, 54, 34]) y -= 5.2 * (1 - suave(q - 3.5, q, w)); }
    // llanos: pueblo y pista de aterrizaje
    const u = Math.max(Math.abs(x - CIUDAD.x) - CIUDAD.a, Math.abs(z - CIUDAD.z) - CIUDAD.b); if (u < 55) y = lerp(CIUDAD.h, y, suave(6, 55, u)); const v = Math.max((Math.abs(x - PISTA_AVION.x) - PISTA_AVION.a) / 40, (Math.abs(z - PISTA_AVION.z - 4) - 26) / 30); if (v < 1) y = lerp(2.4, y, suave(0, 1, v));
    const b = Math.max(Math.abs(x), Math.abs(z)) + 9 * n1(x * .03, z * .03); y += suave(W / 2 - 42, W / 2 - 4, b) * (18 + 18 * cresta(x, z, .02)); return y;
  };
  const lagos = LAGOS.map(l => { let s = 0; for (let k = 0; k < 12; k++) s += crudo(l.x + Math.cos(k * .524) * l.r * 1.1, l.z + Math.sin(k * .524) * l.r * 1.1); return { ...l, nivel: s / 12 - .55 }; });
  const conLagos = (x, z) => { let y = crudo(x, z); for (const l of lagos) { if (Math.abs(x - l.x) > l.r * 2 || Math.abs(z - l.z) > l.r * 2) continue; const o = orilla(l, x, z); if (o > 1.7) continue; y = lerp(l.nivel + .35, y, suave(1.02, 1.6, o)); if (o >= 1.02) y = Math.max(y, l.nivel + .35 - 6 * suave(1.32, 1.7, o)); if (o < 1.05) y = l.nivel + .32 - (l.h + .32) * suave(1.05, .35, o) * (1 + .12 * n2(x * .12, z * .12)); if (l.isla) { const i = Math.hypot(x - l.x, z - l.z); y = Math.max(y, l.nivel + 2.6 - 8 * suave(l.isla * .3, l.isla * 1.5, i)); if (z < l.z) { const dx = Math.abs(x - l.x + 5 * Math.sin((z - l.z) * .09)); if (dx < 9) y = Math.max(y, l.nivel - .24 - 5.5 * suave(3.6, 9, dx)); } } } return y; };
  // altura de cada camino: suavizada, y las puntas agarran la altura del camino donde empalman
  caminos.forEach((c, q) => {
    const L = c.P, n = L.length, cer = !q, e = i => cer ? L[((i % n) + n) % n] : L[clamp(i, 0, n - 1)]; L.forEach(p => { p.c = conLagos(p.x, p.z); }); const plano = c.n === 'Pista de aterrizaje'; for (let r = 0; r < 60; r++) { const h = L.map((_, i) => (e(i - 2).c + e(i + 2).c + L[i].c * 2) / 4); L.forEach((p, i) => { p.c = h[i]; }); }
    L.forEach((p, i) => { p.h = plano ? 2.4 : c.calle ? CIUDAD.h : p.c + .12 * Math.sin(i * .31) * Math.max(0, n1(i * .02, 5 + q * 3)) * 2; });
    if (q && !c.calle) for (const pu of [0, n - 1]) { let m = null, d = 9; for (const o of caminos.slice(0, q)) for (const w of o.P) { const l = Math.hypot(w.x - L[pu].x, w.z - L[pu].z); if (l < d) { d = l; m = w; } } if (m) { const f = m.h - L[pu].h; L.forEach((p, i) => { p.h += f * (1 - suave(6, 60, Math.abs(i - pu))); }); } }
  });
  const alt = new Float32Array(nx * nz), rut = new Float32Array(nx * nz).fill(99), rh = new Float32Array(nx * nz), sup = new Uint8Array(nx * nz * 4), idx = (x, z) => clamp(Math.round((z + H / 2) / celda), 0, nz - 1) * nx + clamp(Math.round((x + W / 2) / celda), 0, nx - 1);
  const hecho = window.CAMPO_BIN?.nx === nx ? window.CAMPO_BIN : null; if (hecho) { alt.set(hecho.alt); rut.set(hecho.rut); sup.set(hecho.sup); }
  if (!hecho) for (const c of caminos) c.P.forEach(p => { const m = 24, ci = Math.round((p.x + W / 2) / celda), cj = Math.round((p.z + H / 2) / celda); for (let j = Math.max(0, cj - m); j <= Math.min(nz - 1, cj + m); j++) for (let i = Math.max(0, ci - m); i <= Math.min(nx - 1, ci + m); i++) { const d = Math.hypot(i * celda - W / 2 - p.x, j * celda - H / 2 - p.z), o = j * nx + i; if (d < rut[o]) { rut[o] = d; rh[o] = p.h; } } });
  const barr = BARRIALES.map(b => { let s = 0; for (let k = 0; k < 12; k++) s += conLagos(b.x + Math.cos(k * .524) * b.r, b.z + Math.sin(k * .524) * b.r); return { ...b, nivel: s / 12 }; });
  const salt = SALTOS.map(s => { const a = s.a * Math.PI / 180, L = s.s + s.m + s.c; let b = 0; for (let k = 0; k <= 6; k++) b += conLagos(s.x + Math.sin(a) * k / 6 * L, s.z + Math.cos(a) * k / 6 * L) / 7; return { ...s, sn: Math.sin(a), cs: Math.cos(a), base: b, L }; });
  if (!hecho) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const o = j * nx + i, x = i * celda - W / 2, z = j * celda - H / 2; let y = conLagos(x, z), mud = 0; const rd = rut[o];
    if (rd < 17) y = lerp(rh[o] + .02 * Math.sin(x * 1.7 + z), y, suave(5.2, 16, rd));
    for (const b of barr) { const R = Math.hypot(x - b.x, z - b.z) / b.r; if (R < 1.7) { y = lerp(b.nivel + .1, y, suave(1.05, 1.65, R)); if (R < 1.02) y = b.nivel + .1 - (b.h + .1) * suave(1.02, .55, R); mud = Math.max(mud, 1 - suave(.85, 1.35, R)); } }
    for (const s of salt) { const dx = x - s.x, dz = z - s.z, u = dx * s.sn + dz * s.cs, l = Math.abs(dx * s.cs - dz * s.sn); if (u < -22 || u > s.L + 30 || l > 13) continue; const an = 1 - suave(4.2, 5, l), pl = suave(-22, -6, u) * (1 - suave(s.L + 14, s.L + 30, u)) * (1 - suave(7, 13, l)); y = lerp(y, s.base, pl * .92); const h = u < 0 ? 0 : u <= s.s ? Math.pow(u / s.s, 1.35) : u < s.s + s.m ? 1 : s.c ? 1 - suave(s.s + s.m, s.L, u) : u < s.s + 1.1 ? 1 - (u - s.s) / 1.1 : 0; y += s.h * h * an; if (h > 0 && an > .3) sup[o * 4] = 255; }
    alt[o] = y; sup[o * 4] = Math.max(sup[o * 4], 255 * (1 - suave(3.2, 6, rd + 1.3 * n2(x * .3, z * .3)))); sup[o * 4 + 1] = 255 * arenal(x, z); let hu = mud; for (const l of lagos) if (Math.abs(x - l.x) < l.r * 2 && Math.abs(z - l.z) < l.r * 2) { const oo = orilla(l, x, z), ce = 1 - suave(1.12, 1.5, oo); hu = Math.max(hu, (1 - suave(l.nivel + .1, l.nivel + 1.1, y)) * ce); sup[o * 4 + 1] = Math.max(sup[o * 4 + 1], 190 * (1 - suave(l.nivel + .3, l.nivel + 1.6, y)) * ce); } sup[o * 4 + 2] = 255 * hu; sup[o * 4 + 3] = 255 * colorado(x, z);
    if (enCiudad(x, z, 3)) { const c = calleEn(x, z); alt[o] = lerp(CIUDAD.h + .12 * suave(5.1, 5.7, c), y, suave(0, 3, Math.max(Math.abs(x - CIUDAD.x) - CIUDAD.a, Math.abs(z - CIUDAD.z) - CIUDAD.b))); sup[o * 4] = cesped(x, z) ? 0 : 255; sup[o * 4 + 1] = sup[o * 4 + 2] = 0; } else if (enPistaAvion(x, z)) { alt[o] = 2.42; sup[o * 4] = 255; }
  }
  if (window.CAMPO_GUARDA) window.CAMPO_GUARDA({ nx, alt, rut, sup });
  const muestra = (g, x, z) => { const u = clamp((x + W / 2) / celda, 0, nx - 1.001), v = clamp((z + H / 2) / celda, 0, nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * nx + i; return (g[o] * (1 - a) + g[o + 1] * a) * (1 - b) + (g[o + nx] * (1 - a) + g[o + nx + 1] * a) * b; };
  const altura = (x, z) => muestra(alt, x, z), pendiente = (x, z) => Math.hypot(altura(x + .7, z) - altura(x - .7, z), altura(x, z + .7) - altura(x, z - .7)) / 1.4;
  // Piedras: las medianas se trepan (son parte del relieve); las grandes y los árboles frenan de golpe
  const piedras = [], fijos = new Map(), clave = (i, j) => i * 1000 + j, fijar = f => { const k = clave(Math.floor(f.x / 16), Math.floor(f.z / 16)); (fijos.get(k) || fijos.set(k, []).get(k)).push(f); };
  const libre = (x, z, r) => !enCiudad(x, z, 6 + r) && !(Math.abs(z - 553) < 32 && x > -72 && x < 200) && rut[idx(x, z)] > 8 + r && !barr.some(b => Math.hypot(x - b.x, z - b.z) < b.r + r + 2) && !salt.some(s => { const u = (x - s.x) * s.sn + (z - s.z) * s.cs, l = Math.abs((x - s.x) * s.cs - (z - s.z) * s.sn); return u > -30 && u < s.L + 42 && l < 9 + r; }) && Math.hypot(x, z + 20) > 14, seco = (x, z) => !lagos.some(l => orilla(l, x, z) < 1.12);
  const pone = (cx, cz, R, n, e0, e1) => { for (let k = 0; k < n; k++) { const a = rnd() * 6.3, d = Math.sqrt(rnd()) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, e = e0 + rnd() ** 2.2 * (e1 - e0); if (Math.max(Math.abs(x), Math.abs(z)) > borde - 3 || !libre(x, z, e) || !seco(x, z) || piedras.some(p => Math.hypot(p.x - x, p.z - z) < (p.e + e) * .9)) continue; piedras.push({ x, z, e, r: rnd() * 6.3, t: rnd() }); } };
  pone(-120, -160, 62, 260, .5, 3.6); pone(184, -188, 125, 190, .6, 4.6); pone(-238, -206, 95, 120, .6, 4); pone(0, 0, 420, 170, .5, 3); pone(466, 34, 190, 260, .6, 4.4); pone(-590, 0, 170, 170, .5, 3.4); pone(486, -452, 74, 60, .5, 1.45); pone(0, 0, 960, 420, .5, 3.2);
  for (const p of piedras) { p.y = altura(p.x, p.z); if (p.e < 1.5) { const m = Math.ceil(p.e * 1.5 / celda), ci = Math.round((p.x + W / 2) / celda), cj = Math.round((p.z + H / 2) / celda); for (let j = cj - m; j <= cj + m; j++) for (let i = ci - m; i <= ci + m; i++) if (i > 0 && j > 0 && i < nx && j < nz) { const q = Math.hypot(i * celda - W / 2 - p.x, j * celda - H / 2 - p.z) / (p.e * 1.25); if (q < 1) alt[j * nx + i] += p.e * .42 * (1 - q * q); } } else fijar({ x: p.x, z: p.z, r: p.e * .82, y: p.y + p.e * .9 }); }
  // Árboles
  const arboles = [], cajon = new Map(), kA = (x, z) => Math.floor(x / 5) * 1000 + Math.floor(z / 5), junto = (x, z) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of cajon.get(kA(x + a * 5, z + b * 5)) || []) if (Math.hypot(q.x - x, q.z - z) < 4.6) return true; return false; }, pinar = (x, z) => 1 - suave(120, 185, Math.hypot(x + 490, z + 440) + 26 * n1(x * .02, z * .02)), monte = (x, z) => (colorado(x, z) > .3 ? -.4 : .10) + .9 * pinar(x, z) + .9 * (1 - suave(50, 95, Math.hypot(x + 240, z - 252))) + .35 * (1 - suave(20, 60, Math.hypot(x + 60, z + 60))) + .3 * suave(.25, .6, n3(x * .012, z * .012));
  for (let k = 0; k < 24000 && arboles.length < 2500; k++) { const x = (rnd() - .5) * (W - 48), z = (rnd() - .5) * (W - 48); if (rnd() > monte(x, z) || !libre(x, z, 1.5) || !seco(x, z) || arenal(x, z) > .3 || pendiente(x, z) > .42 || junto(x, z) || altura(x, z) > 40) continue; const mt = Math.hypot(x + 240, z - 252) < 95 || altura(x, z) > 9 || pinar(x, z) > .25 && rnd() < .85; { const q = kA(x, z); (cajon.get(q) || cajon.set(q, []).get(q)).push({ x, z }); } arboles.push({ x, z, y: altura(x, z), t: mt || rnd() < .25 ? 'pino' : 'arbol', k: 1 + (rnd() * 3 | 0), e: mt ? .55 + rnd() * .45 : .5 + rnd() * .35, r: rnd() * 6.3 }); }
  for (let k = 0; k < 150; k++) { const a = rnd() * 6.3, l = lagos[[0, 1, 4, 5, 6][k % 5]], d = l.r * (1.12 + rnd() * .3), x = l.x + Math.cos(a) * d, z = l.z + Math.sin(a) * d; if (l !== lagos[0] && libre(x, z, 2) && orilla(l, x, z) > 1.1) arboles.push({ x, z, y: altura(x, z), t: 'palmera', k: 1 + k % 2, e: .6 + rnd() * .3, r: rnd() * 6.3 }); }
  for (const a of arboles) fijar(a.f = { x: a.x, z: a.z, r: .30 * a.e + .10, y: 1e3, fuerza: fuerzaArbol(a.e), arbol: 1, e: a.e });
  const ciudad = armarCiudad(azar(909)); paredesCiudad(ciudad.L, fijar, altura);
  const lagoEn = (x, z) => { for (const l of vis) if (Math.abs(x - l.x) < l.r && Math.abs(z - l.z) < l.r && altura(x, z) < l.nivel - .02 && orilla(l.def, x, z) < 1.25) return l; return null; };
  Object.assign(base, velocidades(base)); const { L, V } = base;
  // un golpe contra algo que cede: el árbol chico se quiebra y el grande tiembla; el poste se dobla y si el golpe es fuerte, cae
  const roturas = [], ceder = (f, nx, nz, J, vn, M) => {
    if (vn < 1.5 || f.roto) return; if (f.poste) { const p = J / f.fuerza; if (p < .3) return; f.dob = Math.min(1.45, (f.dob || 0) + p * p * .55); if (p > .97 || f.dob > .75) f.roto = true; else f.fuerza *= 1 - .35 * p; } else { f.dano = (f.dano || 0) + J / f.fuerza * .45; if (J >= f.fuerza * .98 || f.dano > 1.6 && f.e < .8) f.roto = true; }
    roturas.push({ f, nx, nz, J, vn });
  };
  const pista = { roturas, def, abierto: true, W, H, celda, nx, nz, alt, sup, rut, P, N, ds, largo, L, V, en, altura, pendiente, piedras, arboles, saltos: salt, labios: [], rampas: [], pozos: [], zonas: [], orilla, dist: rut, aPista: (x, z) => muestra(rut, x, z), charco: () => 0,
    ubicar: base.ubicar, punto: base.punto, caminos, ciudad, borde, fijar, colorado, libre, fijos, nevado: 42,
    zonaEn(s, a) { if (!a) return null; for (const b of barriales) if (Math.abs(a.x - b.x) < b.r + 1 && Math.abs(a.z - b.z) < b.r + 1) return b; return lagoEn(a.x, a.z); },
    // qué se pisa: 0 pasto, 1 ruta, 2 arena, 3 roca, 4 asfalto, 5 nieve
    suelo(x, z) { if (enCiudad(x, z) ? !cesped(x, z) : enPistaAvion(x, z)) return 4; if (Math.abs(x - NEVADO.x) < 210 && Math.abs(z - NEVADO.z) < 210 && altura(x, z) > 43 && pendiente(x, z) < 1) return 5; const o = idx(x, z) * 4; return sup[o] > 120 ? 1 : sup[o + 1] > 110 ? 2 : pendiente(x, z) > .62 ? 3 : 0; },
    piso(a) { return PISOS[['pasto', 'ruta', 'arena', 'roca', 'asfalto', 'nieve'][this.suelo(a.x, a.z)]]; },
    comarca(x, z) { let m = null, q = 1; for (const c of COMARCAS) { const d = Math.hypot(x - c.x, z - c.z) / c.r; if (d < q) { q = d; m = c; } } return m ? m.n : 'El campo'; },
    // Bordes del mundo, piedras grandes, árboles y agua profunda
    limites(a, dt) {
      const topar = (nx, nz, ex) => { a.x -= nx * ex; a.z -= nz * ex; Golpe.contra(a, nx, nz, nx, nz); };
      const T = borde; if (Math.abs(a.x) > T) topar(Math.sign(a.x), 0, Math.abs(a.x) - T); if (Math.abs(a.z) > T) topar(0, Math.sign(a.z), Math.abs(a.z) - T);
      const ci = Math.floor(a.x / 16), cj = Math.floor(a.z / 16); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const l = fijos.get(clave(i, j)); if (l) for (const f of l) if (a.y <= f.y && !f.roto) Golpe.circulo(a, f, ceder); } if (!enCiudad(a.x, a.z)) Golpe.pared(a);
      const h = a.zona?.tipo === 'agua' ? a.zona.nivel - altura(a.x, a.z) : 0, tope = a.clase.techo * .72; a.agua = h > tope ? (a.agua || 0) + dt : 0; if (a.agua > .9) { a.ahogado = true; a.volver(); }
      a.tSeg = (a.tSeg || 0) + dt; if (a.tSeg > .7 && a.piso && !a.zona && pendiente(a.x, a.z) < .5) { a.tSeg = 0; (a.seguro ||= []).push({ x: a.x, z: a.z, ang: a.ang }); if (a.seguro.length > 5) a.seguro.shift(); }
    },
    rescate(a) { if (!a.humano) { const h = a.nombre.charCodeAt(0) + a.nombre.length; return this.punto(a.s + (h % 4) * 1.5, (h % 3 - 1) * 1.7); } const q = a.seguro?.length ? a.seguro[0] : { x: P[0].x, z: P[0].z, ang: P[0].ang }; a.seguro = [q]; return q; }
  };
  const vis = lagos.map(l => new Lago(pista, l)), barriales = barr.map(b => new Barrial(pista, b)); pista.zonas = [...barriales, ...vis]; pista.lagos = lagos;
  // el suelo no cambia con las pasadas, pero cada superficie agarra y frena distinto
  const AG = [.93, 1, .84, 1.03, 1.1, .95], FR = [1.1, 0, 3.4, 0, 0, .8]; pista.vivo = { l: new Float32Array(1), pix: null, sucio: false, idx: () => 0, agarre: (x, z) => AG[pista.suelo(x, z)], barro: (x, z, mo) => FR[pista.suelo(x, z)] + sup[idx(x, z) * 4 + 2] / 255 * mo, pisar() {}, paso() {}, reiniciar() {} };
  // Banderines para encontrar: en cimas, islas y lugares difíciles
  const B = [[184, -190], [-238, -206], [-58, 212], [150, -14], [146, 178], [236, 212], [-240, 252], [-190, 148], [-120, -160], [300, -300], [-310, -310], [-315, 315], [318, 318], [96, 22], [232, -140], [-150, -40], [40, 168], [252, 30], [-20, -84], [60, -240], [310, 60], [-60, 100], [-320, 30], [200, 310], [-130, 300], [120, -120], [270, -60], [-60, -300], [-170, -100], [20, 240],
    [466, 34], [486, -452], [-478, 486], [-660, 660], [660, 660], [660, -660], [-660, -660], [-40, -552], [100, 600], [600, 470], [530, 360], [-560, -90], [-640, 60], [-520, 130], [-560, -480], [-430, -530], [-420, 40], [268, -388], [420, -640], [690, 0]];
  pista.banderas = B.map(([x, z], i) => { for (let k = 0; k < 60 && fijosCerca(x, z); k++) { x += (rnd() - .5) * 6; z += (rnd() - .5) * 6; } return { i, x: clamp(x, -borde + 7, borde - 7), z: clamp(z, -borde + 7, borde - 7) }; });
  function fijosCerca(x, z) { for (const l of fijos.values()) for (const f of l) if (Math.hypot(f.x - x, f.z - z) < f.r + 2.4) return true; const q = lagoEn(x, z); return !!q && q.nivel - altura(x, z) > .9; }
  pista.banderas.forEach(b => { b.y = Math.max(altura(b.x, b.z), lagoEn(b.x, b.z)?.nivel ?? -99); }); return pista;
}

// ---------- Dibujo del terreno: baldosas con más o menos detalle según la distancia
function mundoCampo(pista, c) {
  const { esc, bosque, d, cal, ondas, pst, mHoja, mAguja, mPalma, tonos, mPasto, rnd } = c, { W, H, celda, nx, nz, alt, sup } = pista, LOD = [1, 2, 4, 8], Q = 48, nb = (nx - 1) / Q;
  for (const f of [...pista.arboles, ...pista.ciudad.L].map(p => p.f)) if (f) { f.f0 ??= f.fuerza; Object.assign(f, { ver: [], roto: false, dob: 0, dano: 0, T: null, fuerza: f.f0 }); } pista.roturas.length = 0; // mundo nuevo: todo en pie
  const mask = new THREE.DataTexture(sup, nx, nz); mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.needsUpdate = true;
  const mt = parche(parche(new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1 }), SURCO_GLSL), { clave: 'campo', u: { tT: { value: R.tex.tierra_d }, tN: { value: R.tex.tierra_n }, tCe: { value: R.tex.cesped_d }, tCn: { value: R.tex.cesped_n }, tE: { value: R.tex.escamas_n }, tM: { value: mask }, tRuido: U.tRuido, tAg: { value: R.tex.agua_n }, uMojado: U.uMojado, uLluvia: U.uLluvia, uT: U.uT, p0: { value: pst[0] }, p1: { value: pst[1] }, p2: { value: pst[2] }, cTi: { value: new THREE.Color(d.tierra) }, cAr: { value: new THREE.Color(d.arena) }, cRo: { value: new THREE.Color(d.roca) }, cBa: { value: new THREE.Color(d.barro) } },
    vp: 'varying vec3 vW,vNw;', v: 'vW=position;vNw=normal;', fp: `#define REFLEJO\nvarying vec3 vW,vNw;uniform sampler2D tT,tN,tCe,tCn,tM,tRuido,tAg;uniform float uMojado,uLluvia,uT;uniform vec3 p0,p1,p2,cTi,cAr,cRo,cBa;float reflejo=0.,chr=0.,ruG=.95,nev=0.;vec3 nT=vec3(0.,0.,1.),nG;${CIUDAD_GLSL.fp}${ondas}`,
    color: `vec2 w=vW.xz;nG=normalize(vNw);vec4 mk=texture2D(tM,(w+${(W / 2 + celda / 2).toFixed(4)})/${(W + celda).toFixed(4)}),r0=texture2D(tRuido,w*.0047),r1=texture2D(tRuido,w*.021),r2=texture2D(tRuido,w*.13);float pd=1.-nG.y,li=length(vViewPosition);
      float kR=smoothstep(.36,.62,mk.r+(r2.g-.5)*.7),kA=smoothstep(.34,.6,mk.g+(r2.g-.5)*.5)*(1.-kR*.6),kP=smoothstep(.13,.24,pd+(r2.r-.5)*.09+(r1.g-.5)*.07)*(1.-kA*.85)*(1.-kR*.7),kH=smoothstep(.3,.8,mk.b+(r2.g-.5)*.4);
      vec3 b=pow(abs(nG),vec3(5.));b/=b.x+b.y+b.z;vec2 u1=w*.115,u2=mat2(.8,-.6,.6,.8)*w*.047;vec3 t=mix(texture2D(tT,u1).rgb,texture2D(tT,u2).rgb,smoothstep(.35,.65,r1.g)*.55);
      vec3 tr=texture2D(tT,vW.zy*.06).rgb*b.x+texture2D(tT,w*.06).rgb*b.y+texture2D(tT,vW.xy*.06).rgb*b.z,tr2=texture2D(tT,vW.zy*.013).rgb*b.x+texture2D(tT,w*.013).rgb*b.y+texture2D(tT,vW.xy*.013).rgb*b.z;
      float ce=mix(texture2D(tCe,w*.2).r,texture2D(tCe,w*.037).r,smoothstep(20.,90.,li));vec3 cP=mix(mix(p2,p0,r1.r),p1,clamp(r0.g*1.3-.2,0.,1.))*mix(.30+ce*.85,.75+r2.r*.4,smoothstep(60.,200.,li)*.6);cP=mix(cP,cTi*(.4+t.r*.9),smoothstep(.62,.78,r1.g+r2.r*.25)*.55);float kC=smoothstep(.3,.7,mk.a+(r1.g-.5)*.4);cP=mix(cP,vec3(.50,.17,.07)*(.45+t.r*.85),kC*.92);
      vec3 cT=cTi*(.18+t.r*1.36)*(.80+r1.r*.42),cS=cAr*(.62+t.r*.35+r1.r*.22),cK=cRo*(.22+tr.r*.75+tr2.r*.62)*(.78+.3*sin(vW.y*1.7+r1.r*9.)*.35+r1.g*.25);diffuseColor.rgb=mix(mix(mix(cP,cK,kP),cS,kA),cT,kR);{float es=fract(vW.y*.42+r1.r*.7);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.56,.20,.09),vec3(.74,.40,.20),smoothstep(.3,.5,es)*smoothstep(.95,.7,es))*(.35+tr.r*.8+tr2.r*.3),kC*mix(kP,.25*kR,kR));float kN=smoothstep(37.,47.,vW.y+(r1.g-.5)*13.+(r2.r-.5)*4.)*(1.-smoothstep(.34,.52,pd))*(1.-kR*.22);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.96)*(.86+r2.r*.16),kN);nev=kN;}diffuseColor.rgb=mix(diffuseColor.rgb,cBa*(.5+t.r*.9),kH*mix(.85,.35,kA));
      vec3 n1=texture2D(tN,u1).xyz*2.-1.,nr=vec3((texture2D(tN,vW.zy*.06).xy*2.-1.)*b.x+(texture2D(tN,w*.06).xy*2.-1.)*b.y+(texture2D(tN,vW.xy*.06).xy*2.-1.)*b.z,1.);vec2 on=vec2(0.);nT=mix(mix(texture2D(tCn,w*.2).xyz*2.-1.,nr*vec3(2.1,2.1,1.),kP),n1,max(kR,kA*.8));nT.xy*=mix(1.,.35,smoothstep(40.,160.,li))*mix(1.,.6,kA);
      if(kA>.05){float o=sin(w.x*3.4+w.y*5.2+r1.r*14.)*(1.-smoothstep(25.,60.,li));nT.xy+=vec2(.18,.28)*o*kA;}
      float hu=max(uMojado*(.75+.25*r2.r),kH*.8);chr=smoothstep(.62,.72,r2.g*.55+r1.r*.45+uMojado*.18-pd*4.)*step(.05,uMojado)*(1.-kP);diffuseColor.rgb*=1.-.48*hu;${CIUDAD_GLSL.color}ruG=mix(mix(.93,.82,kP),.42,hu);aS=max(kA*(1.-kR),nev);nT.xy*=1.-nev*.6;`,
    rug: 'roughnessFactor=mix(ruG,.05,chr);reflejo=max(chr,kH*.22);', normal: `{vec2 e=nT.xy*1.4;e=mix(e,(texture2D(tAg,vW.xz*.12+uT*.02).xy-.5)*.1+gotear(vW.xz,uT)*uLluvia*.33,chr);vec3 nw=normalize(mix(nG,vec3(0.,1.,0.),chr*.9)+vec3(e.x,0.,e.y));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}` });
  const N3 = new Float32Array(nx * nz * 3); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i, a = (alt[o - (i ? 1 : 0)] - alt[o + (i < nx - 1 ? 1 : 0)]) / (2 * celda), b = (alt[o - (j ? nx : 0)] - alt[o + (j < nz - 1 ? nx : 0)]) / (2 * celda), l = 1 / Math.hypot(a, 1, b); N3[o * 3] = a * l; N3[o * 3 + 1] = l; N3[o * 3 + 2] = b * l; }
  const indices = LOD.map(q => { const n = Q / q + 1, id = [], v = (i, j) => j * n + i, M = n * n; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) id.push(v(i, j), v(i, j + 1), v(i + 1, j), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1)); const bor = [...Array(n).keys()], lad = [bor.map(i => v(i, 0)), bor.map(i => v(n - 1, i)), bor.map(i => v(n - 1 - i, n - 1)), bor.map(i => v(0, n - 1 - i))]; let s = M; for (const l of lad) { for (let i = 0; i < n - 1; i++) id.push(l[i], l[i + 1], s + i, l[i + 1], s + i + 1, s + i); s += n; } return new THREE.Uint16BufferAttribute(id, 1); });
  const geo = (bi, bj, li) => { const q = LOD[li], n = Q / q + 1, p = new Float32Array((n * n + 4 * n) * 3), no = new Float32Array(p.length); let k = 0; const mete = (i, j, baja) => { const gi = bi * Q + i * q, gj = bj * Q + j * q, o = gj * nx + gi; p[k] = gi * celda - W / 2; p[k + 1] = alt[o] - baja; p[k + 2] = gj * celda - H / 2; no[k] = N3[o * 3]; no[k + 1] = N3[o * 3 + 1]; no[k + 2] = N3[o * 3 + 2]; k += 3; }; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) mete(i, j, 0); const f = q * .8 + .2; for (let i = 0; i < n; i++) mete(i, 0, f); for (let i = 0; i < n; i++) mete(n - 1, i, f); for (let i = 0; i < n; i++) mete(n - 1 - i, n - 1, f); for (let i = 0; i < n; i++) mete(0, n - 1 - i, f); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setIndex(indices[li]); g.computeBoundingSphere(); return g; };
  const bald = []; for (let bj = 0; bj < nb; bj++) for (let bi = 0; bi < nb; bi++) { const m = new THREE.Mesh(geo(bi, bj, 3), mt); m.receiveShadow = m.castShadow = true; m.matrixAutoUpdate = false; esc.add(m); bald.push({ m, bi, bj, x: (bi + .5) * Q * celda - W / 2, z: (bj + .5) * Q * celda - H / 2, l: 3, g: { 3: m.geometry } }); }
  // lejos, las baldosas se dibujan de a 16 en una sola llamada
  const gru = {}, G4 = 4; for (const b of bald) (gru[(b.bj / G4 | 0) * 1000 + (b.bi / G4 | 0)] ||= []).push(b);
  const grupos = Object.values(gru).map(l => { const v = l[0].g[3].attributes.position.count, ix = indices[3].array, p = new Float32Array(v * 3 * l.length), n = new Float32Array(p.length), id = new Uint16Array(ix.length * l.length); l.forEach((b, i) => { const a = b.g[3].attributes; p.set(a.position.array, i * v * 3); n.set(a.normal.array, i * v * 3); for (let k = 0; k < ix.length; k++) id[i * ix.length + k] = ix[k] + i * v; }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(new THREE.BufferAttribute(id, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mt); m.receiveShadow = m.castShadow = true; m.matrixAutoUpdate = false; m.visible = false; esc.add(m); return { m, l, junto: false }; });
  const RL = [[34, 80, 170], [46, 110, 220], [62, 140, 280], [80, 180, 340]][cal];
  // árboles y piedras por sectores
  const S = 90, vR = [170, 240, 320, 420][cal], por = (l, f) => { const m = {}; for (const p of l) { const k = Math.floor(p.x / S) + ',' + Math.floor(p.z / S); (m[k] ||= []).push(p); } for (const k in m) { const [a, b] = k.split(',').map(Number); f(m[k], { tope: vR + 64, cx: (a + .5) * S, cz: (b + .5) * S }); } }, verde = () => '#' + new THREE.Color().setHSL(.25 + rnd() * .07, .16, .62 + rnd() * .3).getHexString();
  const mA = m => m === 'agujas' ? mAguja : m === 'hojas' ? mHoja : m === 'palma' ? mPalma : material(m === 'corteza' ? 'corteza' : m), tin = m => m === 'agujas' ? verde() : m === 'hojas' ? tonos() : m === 'palma' ? verde() : '#fff';
  for (const [t, ks, p2] of [['pino', [1, 2, 3], 'agujas'], ['arbol', [1, 2, 3], 'hojas'], ['palmera', [1, 2], 'hojas']]) for (const k of ks) for (const p of ['tronco', p2]) por(pista.arboles.filter(a => a.t === t && a.k === k).map(a => ({ ...a, y: a.y - .35 })), (l, z) => { const b = bosque.sumar(`${t}${k}_${p}`, l, { mat: mA, tinte: tin, lejos: p === 'hojas' && t === 'arbol' ? 'hojas' : null, ...z }); l.forEach((a, i) => (a.f.ver ||= []).push({ t: b.t, i: b.i + i, tr: b.tr })); });
  const T0 = new THREE.Color(d.roca); for (let k = 0; k < 4; k++) por(pista.piedras.filter((_, i) => i % 4 === k).map(p => ({ ...p, y: p.y + p.e * (p.e < 1.5 ? .02 : .2) })), (l, z) => bosque.sumar('roca' + k, l, { lejos: 'piedra', ...z, tinte: (m, i, p) => '#' + T0.clone().multiplyScalar(.75 + p.t * .5).getHexString() }));
  const suelta = (n, cant, dm, cond, f) => { const l = []; for (let i = 0; i < cant * 12 && l.length < cant; i++) { const x = (rnd() - .5) * (W - 60), z = (rnd() - .5) * (W - 60); if (pista.aPista(x, z) > dm && cond(x, z)) l.push({ x, z, y: pista.altura(x, z), r: rnd() * 6.3, e: .7 + rnd() * .6, ...f?.() }); } por(l, (q, z) => { for (const nn of [].concat(n)) bosque.sumar(nn, q, { mat: mA, tinte: tin, ...z }); }); }, seco = (x, z) => pista.suelo(x, z) === 0 && !pista.zonaEn(0, { x, z });
  suelta(['arbusto_tronco', 'arbusto_hojas'], 800, 7, (x, z) => seco(x, z) && !pista.saltos.some(s => Math.hypot(s.x - x, s.z - z) < 26), () => ({ e: .3 + rnd() * .35 })); suelta('helecho', 0, 7, seco); suelta('tronco', 80, 9, seco); for (let j = 0; j < 3; j++) suelta('piedra' + j, 850, 4.5, (x, z) => !pista.zonaEn(0, { x, z }), () => ({ es: [.4 + rnd() ** 3 * 1.8, .4 + rnd() ** 3 * 1.3, .4 + rnd() ** 3 * 1.8] }));
  suelta('caracol', 90, 5, (x, z) => pista.suelo(x, z) === 2); Sueltos.limpiar(); const suelto = (n, p, o = {}) => { const { t, i, tr } = bosque.sumar(n, [p], { clave: 'S', mat: mA, tinte: (m, _, q) => m === 'tambor' ? ['#c4551f', '#2f5fa0', '#d0a01e'][(q.tin || 0) * 3 | 0] : '#fff', tope: 200, cx: p.x, cz: p.z, ...o }); Sueltos.sumar(n, t, i, tr, p); };
  for (const [n, cant] of [['cubiertas', 34], ['tambor', 30]]) for (let i = 0, k = 0; i < cant * 12 && k < cant; i++) { const x = (rnd() - .5) * (W - 60), z = (rnd() - .5) * (W - 60); if (pista.aPista(x, z) > 6.5 && seco(x, z)) { k++; suelto(n, { x, z, y: pista.altura(x, z), r: rnd() * 6.3, e: (.7 + rnd() * .6) * .55, tin: rnd() }); } } for (const p of sembrarSueltos(pista, azar(515))) suelto(p.n, p);
  // rampas marcadas con conos y cubiertas a los costados
  const co = []; for (const s of pista.saltos) for (const l of [-5.6, 5.6]) for (const u of [0, s.s]) { const x = s.x + s.sn * u + s.cs * l, z = s.z + s.cs * u - s.sn * l; co.push({ x, z, y: pista.altura(x, z), r: rnd() * 6 }); } for (const p of co) suelto('cono', { ...p, e: .8 });
  dibujarCiudad(pista, { esc, bosque, mHoja, mAguja, tonos });
  // banderines
  const gB = new THREE.Group(), pal = new THREE.CylinderGeometry(.035, .05, 3.4, 8).translate(0, 1.7, 0), tel = new THREE.PlaneGeometry(1.25, .8, 12, 4).translate(.66, 2.95, 0), mPal = new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: .5 }), mTe = parche(new THREE.MeshStandardMaterial({ color: '#ffc815', emissive: '#ff9a00', emissiveIntensity: .35, side: 2, roughness: .7 }), { clave: 'tela', u: { uT: U.uT }, vp: 'uniform float uT;', v: 'transformed.z+=sin(position.x*5.-uT*7.+modelMatrix[3][0])*.13*position.x;' });
  const ban = pista.banderas.map(b => { const g = new THREE.Group(); const a = new THREE.Mesh(pal, mPal), t = new THREE.Mesh(tel, mTe); a.castShadow = t.castShadow = true; g.add(a, t); g.position.set(b.x, b.y - .1, b.z); gB.add(g); g.traverse(q => { q.matrixAutoUpdate = false; q.updateMatrix(); }); return g; }); esc.add(gB);
  // pasto que acompaña a la cámara: baldosas que se vuelven a sembrar al moverse
  const y0 = o => alt[o]; const TP = 12, RG = [2, 3, 4, 5][cal], den = [140, 260, 420, 620][cal], O = new THREE.Object3D(), col = new THREE.Color(), tmp = new THREE.Color('#a8a052'), mP = mPasto(), pas = []; for (let a = -RG; a <= RG; a++) for (let b = -RG; b <= RG; b++) { const cer = Math.max(Math.abs(a), Math.abs(b)) < 2; const m = new THREE.InstancedMesh(R.mod[pas.length % 2 ? 'pastoB' : 'pastoA'][0].geo, mP, den), ml = new THREE.InstancedMesh(R.mod.pastoLejos[0].geo, mP, den); ml.instanceMatrix = m.instanceMatrix; m.instanceColor = ml.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(den * 3), 3); for (const q of [m, ml]) { q.receiveShadow = true; q.frustumCulled = true; q.boundingSphere = new THREE.Sphere(new THREE.Vector3(), TP); esc.add(q); } void cer; pas.push({ m, ml, k: null }); }
  const L2 = 2 * RG + 1, sembrar = (p, i, j) => { const r = azar(((i * 7919 + j * 104729) % 100003 + 100003) % 100003 + 11); let n = 0, ym = 0; for (let q = 0; q < den; q++) { const x = (i + r()) * TP, z = (j + r()) * TP, t = r(), e = (.34 + r() * .5) * (1 + .7 * suave(.1, .5, Math.sin(x * .11 + 2 * Math.sin(z * .07)))), a = r() * 6.3, o = (clamp(Math.round((z + H / 2) / celda), 0, nz - 1) * nx + clamp(Math.round((x + W / 2) / celda), 0, nx - 1)); if (sup[o * 4] > 60 || sup[o * 4 + 1] > 70 + t * 60 || sup[o * 4 + 2] > 120 || N3[o * 3 + 1] < .84 + t * .05 || Math.abs(x) > W / 2 - 10 || Math.abs(z) > W / 2 - 10 || y0(o) > 40) continue; const y = pista.altura(x, z); O.position.set(x, y - .05, z); O.rotation.set(0, a, 0); O.scale.set(e, e, e); O.updateMatrix(); p.m.setMatrixAt(n, O.matrix); col.copy(pst[(t * 3) | 0]).lerp(tmp, t > .85 ? .6 : t * .2).multiplyScalar(1.05 + t * .5); p.m.setColorAt(n, col); n++; ym += y; }
    p.m.count = p.ml.count = n; p.n = n; p.x = (i + .5) * TP; p.z = (j + .5) * TP; p.m.instanceMatrix.needsUpdate = p.m.instanceColor.needsUpdate = true; for (const q of [p.m, p.ml]) q.boundingSphere.set(new THREE.Vector3(p.x, n ? ym / n : 0, p.z), TP); };
  return {
    ban, mask,
    paso(cam, foco) {
      const X = cam.position.x, Z = cam.position.z; let hechas = 0; if (this.todo || this.falta || Math.hypot(X - this.ux, Z - this.uz) > 1.5) { this.ux = X; this.uz = Z; this.falta = false;
      for (const b of bald) b.d = Math.hypot(b.x - X, b.z - Z); this.o ||= [...bald]; this.o.sort((p, q) => p.d - q.d); for (const b of this.o) { const d = b.d; let l = d < RL[0] ? 0 : d < RL[1] ? 1 : d < RL[2] ? 2 : 3; if (l === b.l) continue; if (!b.g[l]) { if (hechas > 2 && !this.todo) { this.falta = true; continue; } b.g[l] = geo(b.bi, b.bj, l); hechas++; } b.l = l; b.m.geometry = b.g[l]; if (d > RL[1] * 1.6 && b.g[0]) { b.g[0].dispose(); delete b.g[0]; } }
      for (const g of grupos) { const j = g.l.every(b => b.l === 3); if (j !== g.junto) { g.junto = g.m.visible = j; for (const b of g.l) b.m.visible = !j; } } }
      const ci = Math.floor(X / TP), cj = Math.floor(Z / TP); let sem = 0; for (let j = cj - RG; j <= cj + RG; j++) for (let i = ci - RG; i <= ci + RG; i++) { const p = pas[(((j % L2) + L2) % L2) * L2 + ((i % L2) + L2) % L2], k = i * 5000 + j; if (p.k !== k) { if (sem > 5 && !this.todo) { p.m.visible = p.ml.visible = false; continue; } p.k = k; sembrar(p, i, j); sem++; } const d = Math.hypot(p.x - X, p.z - Z), ce = d < TP * 1.9; p.m.visible = p.n > 0 && ce; p.ml.visible = p.n > 0 && !ce; }
      this.todo = false;
    },
    todo: true
  };
}
