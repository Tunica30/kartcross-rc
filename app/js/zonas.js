// ZONAS: barro y agua con física propia. Cada zona es una grilla fina que los autos deforman.
// Barro: fluido con umbral (Bingham). La rueda corta un surco, el material se corre a los costados
// y vuelve a cerrarse despacio solo donde la pared del surco queda demasiado empinada.
// Agua: ecuación de ondas; las ruedas empujan y dejan estela.
class Zona {
  constructor(pista, z) {
    Object.assign(this, { pista, tipo: z.tipo, i: z.i, largo: z.largo, hondo: z.hondo });
    this.c = .25; this.u0 = -3; this.nu = Math.round((z.largo + 6) * pista.ds / this.c) + 1; this.nl = Math.round((ANCHO + .5) / this.c) + 1; this.l0 = -(this.nl - 1) * this.c / 2;
    const n = this.n = this.nu * this.nl; this.X = new Float32Array(n); this.Z = new Float32Array(n); this.F = new Float32Array(n); this.d = new Float32Array(n); this.v = new Float32Array(n); this.o = new Float32Array(n);
    let borde = 0; for (const u of [-3.4, z.largo + 3.4]) for (const l of [-3, 0, 3]) { const p = pista.punto(z.i + u, l); borde += pista.altura(p.x, p.z) / 6; }
    this.nivel = borde - (z.tipo === 'agua' ? .1 : .05);
    for (let a = 0; a < this.nu; a++) for (let b = 0; b < this.nl; b++) {
      const k = a * this.nl + b, p = pista.punto(z.i + this.u0 + a * this.c / pista.ds, this.l0 + b * this.c); this.X[k] = p.x; this.Z[k] = p.z; this.F[k] = pista.altura(p.x, p.z);
      const gr = .05 * Math.sin(p.x * 1.3 + 1) * Math.sin(p.z * 1.7) + .025 * Math.sin(p.x * 3.1 + p.z * 2.2);
      this.d[k] = z.tipo === 'barro' ? Math.max(0, this.nivel - this.F[k] + gr) : 0;
    }
    this.inicial = this.d.slice(); this.activa = 1;
  }
  reiniciar() { this.d.set(this.inicial); this.v.fill(0); this.activa = 1; }
  // mundo -> grilla
  local(x, z) {
    const P = this.pista; let mi = 0, md = 1e9; for (let i = this.i - 5; i <= this.i + this.largo + 5; i++) { const p = P.en(i), q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < md) { md = q; mi = i; } }
    const p = P.en(mi), dx = x - p.x, dz = z - p.z; this.a = ((mi - this.i - this.u0) * P.ds + dx * p.tx + dz * p.tz) / this.c; this.b = (dx * p.tz - dz * p.tx - this.l0) / this.c;
    return this.a >= 0 && this.b >= 0 && this.a < this.nu - 1 && this.b < this.nl - 1;
  }
  bil(g) { const a = this.a | 0, b = this.b | 0, f = this.a - a, h = this.b - b, k = a * this.nl + b, L = this.nl; return (g[k] * (1 - h) + g[k + 1] * h) * (1 - f) + (g[k + L] * (1 - h) + g[k + L + 1] * h) * f; }
  apoyo(x, z) { return this.tipo === 'barro' && this.local(x, z) ? this.bil(this.d) * .3 : 0; }
  pisar(auto, vf, dt) {
    const sn = Math.sin(auto.ang), cs = Math.cos(auto.ang), v = Math.abs(vf), R = { hund: 0, h: [0, 0, 0, 0], d: 0 }; let suma = 0;
    for (let i = 0; i < 4; i++) {
      const [rx, , rz, , an] = auto.ruedas[i];
      const x = auto.x + cs * rx + sn * rz, z = auto.z - sn * rx + cs * rz; if (!this.local(x, z)) continue;
      let h;
      if (this.tipo === 'barro') {
        const d = this.bil(this.d); h = d * .7 + (d > .05 ? auto.cava * .8 : 0); R.d += d / 4; if (d > .02) this.surcar(an, cs, sn, Math.min(1, (v * 1.6 + .6 + (auto.patina || 0) * (rz < 0 ? 3 : 0)) * dt));
      } else {
        h = Math.max(0, this.nivel - this.bil(this.F)); if (h > .02) { const a = Math.round(this.a), b = Math.round(this.b), k = a * this.nl + b; const f = Math.min(9, v) * dt * 1.5; this.v[k] -= f * 6; if (b > 1) this.v[k - 2] += f * 3; if (b < this.nl - 2) this.v[k + 2] += f * 3; this.activa = 3; }
      }
      suma += h / 4; R.h[i] = h;
    }
    R.hund = suma;
    return R;
  }
  surcar(ancho, cs, sn, f) {
    const L = this.nl, a0 = Math.round(this.a), b0 = Math.round(this.b), m = Math.max(1, Math.round(ancho * .5 / this.c)); let sacado = 0;
    for (let a = a0 - 1; a <= a0 + 1; a++) for (let b = b0 - m; b <= b0 + m; b++) { if (a < 1 || b < 1 || a >= this.nu - 1 || b >= L - 1) continue; const k = a * L + b, q = Math.max(0, this.d[k] - .045) * f * .55; this.d[k] -= q; sacado += q; }
    const dest = []; for (let a = a0 - 1; a <= a0 + 1; a++) for (const s of [-1, 1]) for (const e of [1, 2]) { const b = b0 + s * (m + e); if (a > 0 && a < this.nu - 1 && b > 0 && b < L - 1 && this.inicial[a * L + b] > .01) dest.push(a * L + b); }
    for (const k of dest) this.d[k] += sacado * .93 / dest.length; // un poco vuela en las salpicaduras
    this.activa = 4; this.toco = 1;
  }
  paso(dt, lluvia) {
    const L = this.nl, N = this.nu, d = this.d; if (this.tipo === 'agua' && lluvia > .2) { for (let i = 0; i < 3; i++) this.v[(L + 1 + Math.random() * (this.n - 2 * L - 2)) | 0] -= .5 * lluvia; this.activa = 2; }
    if (this.activa <= 0) return false; this.activa -= dt;
    if (this.tipo === 'barro') { if ((this.ac = (this.ac || 0) + dt) < .045) return !!this.toco && !(this.toco = 0); dt = this.ac; this.ac = 0;
      const k = Math.min(.2, dt * 3.2), umbral = .085;
      for (let a = 1; a < N - 1; a++) for (let b = 1; b < L - 1; b++) { const i = a * L + b, h = this.F[i] + d[i]; for (const j of [i + 1, i + L]) { const g = h - this.F[j] - d[j], e = Math.abs(g) - umbral; if (e > 0) { const q = Math.min(e * k, (g > 0 ? d[i] : d[j]) * .25); if (g > 0) { d[i] -= q; d[j] += q; } else { d[i] += q; d[j] -= q; } } } if (d[i] < this.inicial[i]) d[i] += (this.inicial[i] - d[i]) * dt * .002; }
    } else {
      const sub = dt > .02 ? 2 : 1, c = 62, h = dt / sub; for (let s = 0; s < sub; s++) {
        for (let a = 1; a < N - 1; a++) for (let b = 1; b < L - 1; b++) { const i = a * L + b; if (this.nivel - this.F[i] < .01) { this.v[i] = 0; continue; } this.v[i] += (d[i - 1] + d[i + 1] + d[i - L] + d[i + L] - 4 * d[i]) * c * h; this.v[i] *= 1 - 1.5 * h; }
        for (let i = 0; i < this.n; i++) d[i] = clamp(d[i] + this.v[i] * h, -.13, .16);
      }
    }
    return true;
  }
  superficie(k) { return this.tipo === 'barro' ? this.F[k] + this.d[k] - (this.d[k] < .02 ? .05 : 0) : this.nivel + this.d[k]; }
}
