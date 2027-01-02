// MODOS LOCOS: eliminación, fútbol con autos y persecución. La lógica no dibuja nada, así se puede probar sola.
const CANCHA = { A: 48, B: 31, r: 9, G: 6.6, H: 4.4, fondo: 5 };
const bordeCancha = (x, z) => { // distancia al borde (adentro negativa) y dirección hacia afuera
  const C = CANCHA, qx = Math.abs(x) - (C.A - C.r), qz = Math.abs(z) - (C.B - C.r), sx = Math.sign(x) || 1, sz = Math.sign(z) || 1;
  if (qx > 0 && qz > 0) { const l = Math.hypot(qx, qz); return { d: l - C.r, nx: qx / l * sx, nz: qz / l * sz }; } return qx > qz ? { d: qx - C.r, nx: sx, nz: 0 } : { d: qz - C.r, nx: 0, nz: sz };
};
const anilloCancha = () => { const { A, B, r } = CANCHA, m = ANCHO / 2, a = A - m, b = B - m, R = Math.max(2.5, r - m), P = []; for (const [cx, cz, t0] of [[-a + R, b - R, 1], [a - R, b - R, 0], [a - R, -b + R, -1], [-a + R, -b + R, -2]]) for (let k = 0; k <= 4; k++) { const t = (t0 - k / 4) * Math.PI / 2 + (Math.PI / 2); P.push([cx + Math.cos(t) * R, cz + Math.sin(t) * R]); } return P; };
PISTAS.push({ id: 'cancha', cancha: true, nombre: 'El potrero', corto: 'Potrero', detalle: '', tierra: '#a97a4c', huella: '#8a6038', pasto: ['#55803a', '#6d9440', '#436b30'], barro: '#5e3f22', agua: '#5d4a33', solPos: [40, 62, 30], hora: 'dia', puntos: anilloCancha(), saltos: [], zonas: [], pozos: [] });
function limitesCancha(a) { // pared inflable: se puede entrar al arco
  const C = CANCHA, R = a.clase.radio, top = (nx, nz, ex) => { a.x -= nx * ex; a.z -= nz * ex; const vn = a.vx * nx + a.vz * nz; if (vn > 0) { a.vx -= nx * vn * 1.4; a.vz -= nz * vn * 1.4; if (vn > 2.5) { if (vn > a.golpe) { a.gx = nx; a.gz = nz; } a.golpe = Math.max(a.golpe, vn); } } };
  const boca = C.G - R - .1; if (Math.abs(a.x) > C.A - R && Math.abs(a.z) < boca + 1.2) { const s = Math.sign(a.x), ex = Math.abs(a.x) - (C.A + C.fondo - R); if (Math.abs(a.x) > C.A && Math.abs(a.z) > boca) top(0, Math.sign(a.z), Math.abs(a.z) - boca); if (Math.abs(a.z) <= boca) { if (ex > 0) top(s, 0, ex); return; } }
  const q = bordeCancha(a.x, a.z); if (q.d > -R) top(q.nx, q.nz, q.d + R);
}
const LOCOS = [
  { id: 'elim', nombre: 'Eliminación', texto: 'Cada 20 segundos queda afuera el que va último. Gana el que queda solo. Se corre en la pista y con el vehículo que elijas.' },
  { id: 'futbol', nombre: 'Fútbol', texto: 'Tres contra tres en el potrero del patio, con una pelota gigante. Dos minutos y medio, y el que mete más goles gana. Si van empatados, gana el próximo gol.' },
  { id: 'caza', nombre: 'Persecución', texto: 'Sos el patrullero del mundo abierto. Tenés dos minutos y medio para alcanzar y tocar a los cinco que se escapan por la ruta.' }
];
class Eliminacion {
  constructor(yo, autos, pista) { Object.assign(this, { id: 'elim', yo, autos, pista, t: 24, fin: false, aviso: null, fuera: [], gano: false }); }
  vivos() { return this.autos.filter(a => !a.fuera).sort((a, b) => b.s - a.s); }
  orden() { return [...this.vivos(), ...[...this.fuera].reverse()]; }
  paso(dt) {
    this.aviso = null; if (this.fin) return; this.t -= dt; const v = this.vivos(), u = v[v.length - 1]; this.ultimo = u;
    if (this.t > 0) { const n = Math.ceil(this.t); if (u === this.yo && n <= 5 && n !== this.n) { this.n = n; this.aviso = [`Vas último: ${n}`, .9, 'aviso']; } return; }
    this.t = 20; this.n = 0; u.fuera = true; this.fuera.push(u); this.salio = u; const q = v.length - 1; this.aviso = u === this.yo ? ['Quedaste afuera', 2, 'aviso'] : [`Afuera ${u.nombre}. ${q > 1 ? `Quedan ${q}` : '¡Ganaste!'}`, 1.8, 'bien'];
    if (u === this.yo || q === 1) { this.fin = true; this.gano = u !== this.yo; this.puesto = u === this.yo ? q + 1 : 1; }
  }
}
// Manejo simple hacia un punto: gira, frena si viene de frente a la pared y da marcha atrás si quedó trabado
function irHacia(a, x, z, v, dt) {
  const er = envolver(Math.atan2(x - a.x, z - a.z) - a.ang), c = a.ctl; c.mano = 0; c.turbo = false; c.freno = 0; a.desvio = 0;
  if (a.reversa > 0) { a.reversa -= dt; c.gas = 0; c.freno = .8; c.giro = -Math.sign(er) || 1; return er; }
  if (Math.abs(a.vel) < 1.2) { if ((a.quieto = (a.quieto || 0) + dt) > .9) { a.reversa = .9; a.quieto = 0; } } else a.quieto = 0;
  c.giro = clamp(er * 1.9 - a.w * .05, -1, 1); const vo = v * (1 - .6 * Math.min(1, Math.abs(er) / 1.5)); c.gas = a.vel < vo ? 1 : 0; c.freno = a.vel > vo + 2 ? clamp((a.vel - vo) / 8, 0, .8) : 0; return er;
}
class Futbol {
  constructor(yo, autos, pista) {
    Object.assign(this, { id: 'futbol', yo, autos, pista, t: 150, goles: [0, 0], mios: 0, fin: false, aviso: null, espera: 0, oro: false }); this.b = { x: 0, y: 1.4, z: 0, vx: 0, vy: 0, vz: 0, R: 1.4, golpe: 0, ult: null };
    const r = autos.filter(a => a !== yo); [yo, ...r].forEach((a, i) => { a.eq = i < 3 ? 0 : 1; a.pue = i % 3; }); this.saque();
  }
  suelo(x, z) { return this.pista.altura(clamp(x, -52, 52), z); }
  saque() {
    const b = this.b; Object.assign(b, { x: 0, z: 0, y: 1.5 + this.suelo(0, 0), vx: 0, vy: 7, vz: (Math.random() - .5) * 9, ult: null });
    for (const a of this.autos) { a.ubicarEn(this.pista, 0, 0); const s = a.eq ? 1 : -1, [x, z] = [[17, 0], [27, 13], [40, 0], [27, -13]][a.pue]; a.x = s * x; a.z = s * z; a.ang = a.eq ? -Math.PI / 2 : Math.PI / 2; a.y = this.suelo(a.x, a.z); a.turbo = .5; a.reversa = 0; a.gana = .82 + Math.random() * .3; a.err = 0; }
    this.quieto = 1.2; this.saco = true;
  }
  pensar(a, nivel, dt) {
    if (this.quieto > 0) { Object.assign(a.ctl, { gas: 0, freno: 0, giro: 0, mano: 1, turbo: false }); a.quieto = 0; return; }
    const b = this.b, C = CANCHA, s = a.eq ? -1 : 1, gx = s * C.A, vm = (15 + 9 * nivel.v ** 2) * (a.gana || 1), d = Math.hypot(b.x - a.x, b.z - a.z), T = Math.min(.9, d / 26), px = clamp(b.x + b.vx * T, -C.A + 1, C.A - 1), pz = clamp(b.z + b.vz * T, -C.B + 1, C.B - 1);
    const lado = this.autos.filter(o => o.eq === a.eq && !o.humano), ord = lado.sort((p, q) => Math.hypot(b.x - p.x, b.z - p.z) + (b.x - p.x) * -s * .6 - Math.hypot(b.x - q.x, b.z - q.z) - (b.x - q.x) * -s * .6), i = ord.indexOf(a), ataca = i < (this.nAt?.[a.eq] ?? (a.eq ? 2 : 1));
    if (!ataca || a.eq && i === 1 && s * b.x < -6 && false) { // el que cuida el arco se mueve entre la pelota y el centro del arco
      if (d < 9 && s * (b.x - a.x) > 0) return irHacia(a, px, pz, vm, dt); const x = -gx + s * 6, z = clamp(b.z * .4, -C.G, C.G); if (Math.hypot(a.x - x, a.z - z) < 3) { a.ctl.gas = 0; a.ctl.freno = a.vel > 1 ? .6 : 0; a.ctl.mano = a.vel > 1 ? 0 : 1; a.ctl.giro = 0; a.quieto = 0; return; } return irHacia(a, x, z, 13, dt);
    }
    if (i === 1 && d > 14) return irHacia(a, clamp(b.x - s * 15, -C.A + 6, C.A - 6), clamp(b.z * .5 + 6 * Math.sign(a.z || 1), -C.B + 6, C.B - 6), 14, dt);
    if ((a.tErr = (a.tErr || 0) - dt) < 0) { a.tErr = .8 + Math.random(); a.err = (Math.random() - .5) * (2.1 - nivel.v * 1.2) * 13; } // no todos apuntan perfecto
    const gz = a.err || 0, l = Math.hypot(gx - px, gz - pz) || 1, ux = (gx - px) / l, uz = (gz - pz) / l, al = ((px - a.x) * ux + (pz - a.z) * uz) / (Math.hypot(px - a.x, pz - a.z) || 1);
    if (al > .72) return irHacia(a, px - ux * .6, pz - uz * .6, vm, dt); // bien parado: a pegarle hacia el arco
    let tx = px - ux * 7.5, tz = pz - uz * 7.5; if (al < 0) { const k = Math.sign((a.x - px) * -uz + (a.z - pz) * ux) || 1; tx += -uz * 5.5 * k; tz += ux * 5.5 * k; } // si quedó del lado malo, la rodea
    return irHacia(a, clamp(tx, -C.A + 1.5, C.A - 1.5), clamp(tz, -C.B + 1.5, C.B - 1.5), vm * .85, dt);
  }
  paso(dt) { this.tiempo(dt); this.bola(dt, this.autos); this.arco(); }
  tiempo(dt) {
    if (this.quieto > 0) this.quieto -= dt;
    if (this.espera > 0) { if ((this.espera -= dt) <= 0 && !this.fin) this.saque(); } else if (!this.fin && this.quieto <= 0) { this.t -= dt; if (this.t <= 0 && !this.oro) { if (this.goles[0] !== this.goles[1]) this.cerrar(); else { this.oro = true; this.aviso = ['Empatados: gana el próximo gol', 2.4, 'aviso']; } } }
  }
  bola(dt, patean, toca) {
    const b = this.b, C = CANCHA; b.vy -= 21 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const h = this.suelo(b.x, b.z) + b.R, f = Math.exp(-dt * (b.y < h + .05 ? .42 : .06)); b.vx *= f; b.vz *= f;
    if (b.y < h) { b.y = h; if (b.vy < -2.2) { b.golpe = Math.max(b.golpe, -b.vy * .4); b.vy *= -.56; } else b.vy = 0; }
    const reb = (nx, nz, ex, e = .72) => { b.x -= nx * ex; b.z -= nz * ex; const vn = b.vx * nx + b.vz * nz; if (vn > 0) { b.vx -= nx * vn * (1 + e); b.vz -= nz * vn * (1 + e); b.golpe = Math.max(b.golpe, vn); } };
    const enBoca = Math.abs(b.z) < C.G - b.R * .55 && b.y - h + b.R < C.H, dentro = Math.abs(b.x) > C.A - b.R && enBoca;
    if (dentro || this.adentro) { this.adentro = Math.abs(b.x) > C.A - b.R; const s = Math.sign(b.x); if (this.adentro) { if (Math.abs(b.x) > C.A + C.fondo - b.R) reb(s, 0, Math.abs(b.x) - (C.A + C.fondo - b.R), .2); if (Math.abs(b.x) > C.A && Math.abs(b.z) > C.G - b.R) reb(0, Math.sign(b.z), Math.abs(b.z) - (C.G - b.R), .2); if (Math.abs(b.x) > C.A && b.y > this.suelo(b.x, b.z) + C.H - b.R) { b.y = this.suelo(b.x, b.z) + C.H - b.R; b.vy = Math.min(0, b.vy); } } }
    else { const q = bordeCancha(b.x, b.z); if (q.d > -b.R) reb(q.nx, q.nz, q.d + b.R); }
    for (const a of patean) for (const u of [.75, -.75]) {
      const ax = a.x + Math.sin(a.ang) * u, az = a.z + Math.cos(a.ang) * u, dy = b.y - (a.y + .55), R = b.R + a.clase.radio * .92; let dx = b.x - ax, dz = b.z - az; const d = Math.hypot(dx, dz, dy); if (d >= R || !d) continue; const p = Math.hypot(dx, dz) || .01; dx /= p; dz /= p; b.x += dx * (R - d); b.z += dz * (R - d);
      const vr = (a.vx - b.vx) * dx + (a.vz - b.vz) * dz; if (vr > 0) { const k = vr * 1.42; b.vx += dx * k; b.vz += dz * k; b.vy += Math.min(7, vr * .27); const m = Math.hypot(b.vx, b.vz); if (m > 42) { b.vx *= 42 / m; b.vz *= 42 / m; } a.vx -= dx * vr * .12 / a.clase.masa; a.vz -= dz * vr * .12 / a.clase.masa; b.golpe = Math.max(b.golpe, vr); b.ult = a; toca?.(a); }
    }
  }
  arco() { const b = this.b, C = CANCHA; if (!this.fin && this.espera <= 0 && Math.abs(b.x) > C.A + b.R * .6 && Math.abs(b.z) < C.G) this.anoto(b.x > 0 ? 0 : 1, b.ult); }
  anoto(e, u) {
    this.goles[e]++; const mio = e === 0 && u === this.yo; if (mio) this.mios++; this.gol = { e, mio }; this.aviso = [mio ? '¡Golazo tuyo!' : e === 0 ? u && u.eq === 0 ? `¡Gol de ${u.nombre}!` : '¡Gol en contra, sirve igual!' : u && u.eq === 0 ? 'Gol en contra' : `Gol de ${u ? u.nombre : 'ellos'}`, 2.2, e ? 'aviso' : 'bien']; this.espera = 2.6; if (this.oro) this.cerrar();
  }
  cerrar() { this.fin = true; this.gano = this.goles[0] > this.goles[1]; }
}
class Persecucion {
  constructor(yo, autos, pista) {
    Object.assign(this, { id: 'caza', yo, autos, pista, t: 150, usado: 0, fin: false, aviso: null, presos: [] }); this.r = autos.filter(a => a !== yo); yo.ubicarEn(pista, -3, 0);
    this.r.forEach((a, i) => { a.ubicarEn(pista, 45 + i * 85, i % 2 ? 2 : -2); a.preso = false; a.per = null; });
  }
  pensar(a, nivel, dt) { if (a.preso) { Object.assign(a.ctl, { gas: 0, freno: a.vel > 1 ? .8 : 0, mano: a.vel > 1 ? 0 : 1, giro: a.vel > 1 ? .25 : 0, turbo: false }); return; } a.pensar(this.r, nivel, null, dt); const d = Math.hypot(a.x - this.yo.x, a.z - this.yo.z); a.ayuda = nivel.v * (d < 45 ? .80 : .70); }
  paso(dt) {
    this.aviso = null; if (this.fin) return; this.t -= dt; this.usado += dt; const { yo } = this;
    for (const a of this.r) if (!a.preso && Math.hypot(a.x - yo.x, a.z - yo.z) < a.clase.radio + yo.clase.radio + 1.1 && Math.abs(a.y - yo.y) < 1.6) { a.preso = true; this.presos.push(a); const q = this.r.length - this.presos.length; this.t = Math.min(this.t + 5, 150); this.aviso = [q ? `¡Agarraste a ${a.nombre}! Quedan ${q}` : '¡Los agarraste a todos!', 1.8, 'bien']; this.agarro = true; }
    if (this.presos.length === this.r.length) { this.fin = true; this.gano = true; } else if (this.t <= 0) { this.t = 0; this.fin = true; this.gano = false; this.aviso = ['Se escaparon', 2, 'aviso']; }
  }
  cerca() { let m = null, d = 1e9; for (const a of this.r) if (!a.preso) { const q = Math.hypot(a.x - this.yo.x, a.z - this.yo.z); if (q < d) { d = q; m = a; } } return m; }
}
