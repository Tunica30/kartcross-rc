// PASO DEL DÍA: en el mundo abierto el sol se mueve. Un día entero dura 20 minutos y la noche es más corta.
const HORAS_DIA = [ // hora, cénit, horizonte, color del sol, fuerza, disco, escala de luz, noche (0 a 1)
  [0, [.010, .016, .040], [.030, .040, .072], [.62, .74, 1], .75, .10, .05, 1], [4.9, [.010, .016, .040], [.030, .040, .072], [.62, .74, 1], .75, .10, .05, 1], [5.5, [.035, .055, .14], [.22, .15, .17], [.9, .6, .5], .02, .3, .20, .85], [6.1, [.07, .12, .30], [.72, .42, .32], [1, .52, .30], 1.5, 1, .55, .35], [7.4, [.12, .24, .56], [.82, .66, .54], [1, .74, .48], 3.6, 1, .9, 0], [9.5, [.11, .29, .72], [.52, .70, .90], [1, .90, .74], 4.4, 1, 1, 0], [16, [.11, .29, .72], [.54, .70, .88], [1, .88, .70], 4.4, 1, 1, 0],
  [18.4, [.13, .20, .46], [.98, .56, .30], [1, .62, .32], 4.0, 1, 1, 0], [19.6, [.08, .10, .27], [.86, .34, .20], [1, .40, .16], 2.2, 1, .7, .25], [20.3, [.04, .055, .15], [.36, .17, .17], [.9, .45, .35], .02, .3, .28, .8], [21, [.010, .016, .040], [.030, .040, .072], [.62, .74, 1], .75, .10, .05, 1], [24, [.010, .016, .040], [.030, .040, .072], [.62, .74, 1], .75, .10, .05, 1]
];
const Dia = window.Dia = {
  h: 9, n: 0, on: false, nk: 0, salto: 0,
  get noche() { return this.on ? this.nk > .6 : false; },
  iniciar() { const g = AV.on ? hist : Guardado.leer('dia', {}); this.h = g.h ?? 9; this.n = g.dia || 0; this.on = true; },
  guardar() { if (AV.on) { hist.h = this.h; hist.dia = this.n; } else Guardado.escribir('dia', { h: this.h, dia: this.n }); },
  // avanza el reloj; de noche corre un poco más rápido
  paso(dt) { const v = this.h > 20.5 || this.h < 5 ? .031 : .0172; this.h += dt * v; if (this.h >= 24) { this.h -= 24; this.n++; } },
  // colores de la hora actual, mezclando los dos momentos más cercanos
  hora(o = {}) { let i = 0; while (this.h >= HORAS_DIA[i + 1][0]) i++; const a = HORAS_DIA[i], b = HORAS_DIA[i + 1], t = (this.h - a[0]) / (b[0] - a[0]), m = (p, q) => p.map((v, k) => lerp(v, q[k], t)); o.cenit = m(a[1], b[1]); o.hor = m(a[2], b[2]); o.sol = m(a[3], b[3]); o.fuerza = lerp(a[4], b[4], t); o.disco = lerp(a[5], b[5], t); o.esc = lerp(a[6], b[6], t); this.nk = lerp(a[7], b[7], t); return o; },
  // dónde está el sol, o la luna de noche
  sol(v) { const d = this.h > 5.5 && this.h < 20.3, t = d ? (this.h - 5.5) / 14.8 : ((this.h + 24 - 20.3) % 24) / 9.2, el = d ? .10 + Math.sin(t * Math.PI) * .92 : .55 + Math.sin(t * Math.PI) * .35, az = d ? -.35 + t * (Math.PI + .7) : .9 + t * 1.3; return v.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * .8 + .12).normalize(); },
  texto() { const m = Math.floor(this.h * 60 / 5) * 5; return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`; }
};
