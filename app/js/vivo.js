// SUELO VIVO: la pista cambia con las pasadas y con el clima. Huella compactada en seco, barro batido con lluvia y surco que se seca primero.
class SueloVivo {
  constructor(pista) { this.p = pista; const n = pista.nx * pista.nz; this.l = new Float32Array(n); this.b = new Float32Array(n); this.s = new Float32Array(n); this.pix = new Uint8Array(n * 4); this.t = 0; this.sucio = true; this.en = []; for (let i = 0; i < n; i++) if (pista.dist[i] < ANCHO / 2 + 2) this.en.push(i); this.reiniciar(0); }
  reiniciar(mojado) {
    const { p } = this, { W, H, celda } = MUNDO; this.l.fill(0); this.b.fill(0); this.s.fill(0);
    for (let k = 0; k < p.N * 2; k++) { const i = (k >> 1) % p.N; for (let u = -3; u <= 3; u++) { const q = p.punto(k / 2, clamp(p.L[i] + u * .45, -LIM, LIM)), a = 1 - Math.abs(u) / 4, o = Math.round((q.z + H / 2) / celda) * p.nx + Math.round((q.x + W / 2) / celda); this.l[o] = Math.max(this.l[o], .38 * a * (1 - mojado)); this.b[o] = Math.max(this.b[o], .30 * a * mojado); } }
    this.pintar();
  }
  idx(x, z) { const { W, H, celda } = MUNDO; return clamp(Math.round((z + H / 2) / celda), 1, this.p.nz - 2) * this.p.nx + clamp(Math.round((x + W / 2) / celda), 1, this.p.nx - 2); }
  // paso de una rueda: d = distancia recorrida, pat = cuánto patina
  pisar(x, z, d, pat, mo, llu) {
    const o = this.idx(x, z), nx = this.p.nx, k = Math.min(.3, d * .05 * (1 + pat)), seco = 1 - suave(.12, .5, mo);
    for (const [q, w] of [[o, 1], [o + 1, .4], [o - 1, .4], [o + nx, .4], [o - nx, .4]]) {
      if (seco > .05) this.l[q] += (1 - this.l[q]) * k * w * seco * .55; else this.l[q] *= 1 - k * w * .5;
      if (mo > .3) this.b[q] += (1 - this.b[q]) * k * w * mo * .8; else this.b[q] *= 1 - k * w * .6;
      if (mo > .15 && llu < .3) this.s[q] += (1 - this.s[q]) * k * w * 1.3; }
  }
  paso(dt, mo, llu) {
    this.t += dt; if (this.t < .25) return; const d = this.t, a = Math.exp(-d * llu / 45), b = Math.exp(-d * (1 - mo) / 50), c = Math.exp(-d * llu / 9); this.t = 0;
    for (const i of this.en) { this.l[i] *= a; this.b[i] *= b; this.s[i] *= c; } this.pintar();
  }
  pintar() { const { l, b, s, pix } = this; for (const i of this.en) { const o = i * 4; pix[o] = l[i] * 255; pix[o + 1] = b[i] * 255; pix[o + 2] = s[i] * 255; } this.sucio = true; }
  // cuánto cambia el agarre en este lugar. La huella seca agarra más; el barro batido, menos
  agarre(x, z, mo) { const i = this.idx(x, z); return 1 + (this.l[i] * .075 - .02) * (1 - mo) + mo * (this.s[i] * .10 - this.b[i] * .09 * (1 - this.s[i])); }
  barro(x, z, mo) { const i = this.idx(x, z); return this.b[i] * mo * (1 - this.s[i] * .7); }
}

// Cómo se siente cada piso en el volante: A = fuerza del grano, hz = qué tan rápido raspa según la velocidad
const PISOS = { patio: [.05, 1.5, 14], colorada: [.045, 1.4, 14], cantera: [.11, 2.3, 20], bosque: [.055, 1.2, 10], playa: [.03, .7, 6], obra: [.08, 1.8, 16], skate: [.012, 2.6, 24], casa: [.014, 1.6, 12] };
function pisoDe(a) {
  const v = Math.abs(a.vel), k = suave(.4, 5, v), id = a.pista.def?.lugar || a.pista.def?.id || 'patio'; if (a.aire > .05) return [0, 0, 'aire'];
  if (a.medio === 'barro') return [k * (.05 + a.hund * .35), 5 + v * .35, 'barro']; if (a.medio === 'agua') return [k * .035, 7 + v * .3, 'agua'];
  const i = ((Math.floor(a.s) % a.pista.N) + a.pista.N) % a.pista.N; if (!a.enA) for (const r of a.pista.maderas || a.pista.rampas) if (i >= r.i && i <= r.i + r.largo) return [k * .16, Math.max(4, v / (.5 / a.pista.ds)), 'madera'];
  const [A, m, b] = a.pista.piso ? a.pista.piso(a) : PISOS[id] || PISOS.patio, mo = SUELO.mojado, liso = a.pista.vivo ? a.pista.vivo.l[a.pista.vivo.idx(a.x, a.z)] : 0, br = a.pista.vivo ? a.pista.vivo.barro(a.x, a.z, mo) : 0;
  return [k * A * (1 - .55 * liso) * (1 - .45 * mo) * (.6 + v / 40) + br * .05 * k, lerp(b + v * m, 7 + v * .5, br), 'tierra'];
}

// RIVALES: cada uno corre distinto. gana = apuro, choca = cuánto entra al contacto, tapa = defiende el lugar, pifia = errores por curva
const PERSONAS = {
  Colo: { corta: .55, es: 'va al choque', choca: 1, tapa: .7, pifia: .05, c: 1, rencor: 1 },
  Rulo: { corta: .1, es: 'prolijo, casi no se equivoca', choca: 0, tapa: .15, pifia: 0, c: 1.015, rencor: .1 },
  Tati: { corta: .7, es: 'velocidad pura y muchas pifias', choca: .35, tapa: .3, pifia: .16, c: 1.05, rencor: .5 },
  Pancho: { es: 'se guarda para la última vuelta', choca: .3, tapa: .4, pifia: .04, c: .965, final: 1.07, rencor: .6 },
  Mecha: { es: 'cruza el auto y tapa todo', choca: .5, tapa: 1, pifia: .06, c: .99, cruza: 1, rencor: .8 }
};
const PERSONA0 = { choca: .3, tapa: 0, pifia: 0, c: 1, rencor: 0 };
