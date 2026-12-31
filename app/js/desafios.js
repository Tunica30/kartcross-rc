// DESAFÍOS CORTOS: derrapes, salto más largo y escape del barro. Cada uno guarda tu mejor marca y la medalla.
const coma = (n, d = 1) => n.toFixed(d).replace('.', ',');
const DESAFIOS = [
  { id: 'derrape', nombre: 'Derrapes', pista: 'colorada', texto: 'Un minuto en Tierra colorada. Sumás puntos mientras el auto va cruzado, y se multiplican si no cortás el derrape. Un golpe fuerte te hace perder lo que venías juntando.', veh: 'drift', metas: [8000, 22000, 40000], mas: true, fmt: v => `${Math.round(v).toLocaleString('es-AR')} puntos` },
  { id: 'salto', nombre: 'Salto más largo', pista: 'campo', texto: 'Tres intentos en la rampa más alta del mundo abierto, con un solo tanque de turbo en cada uno: elegí bien cuándo usarlo. Vale el mejor.', veh: 'buggy', metas: [4.6, 5.8, 6.8], mas: true, fmt: v => `${coma(v)} metros` },
  { id: 'barro', nombre: 'Escape del barro', pista: 'campo', texto: 'Arrancás hundido en lo más hondo del pantano y tenés que pasar por los cinco barriales, siguiendo la flecha. Sin turbo.', veh: 'kart', metas: [27, 22, 18.5], mas: false, fmt: v => `${coma(v)} segundos` }
];
const MEDALLAS = ['bronce', 'plata', 'oro'], RAMPA_D = 4, BARRO_D = [4, 3, 2, 1, 0];
const medallaDe = (d, v) => { let m = -1; if (v != null) d.metas.forEach((q, i) => { if (d.mas ? v >= q : v <= q) m = i; }); return m; };
class Desafio {
  constructor(i, yo, pista) { Object.assign(this, { i, d: DESAFIOS[i], yo, pista, t: 0, total: 0, combo: 0, dura: 0, corte: 0, mult: 1, intento: 0, saltos: [], fin: false, espera: 0, aviso: null, va: 1 }); this.ubicar(); }
  ubicar() {
    const { yo } = this; yo.turbo = 1; this.vuelo = null;
    if (this.d.id === 'derrape') return; const p = this.d.id === 'salto' ? Desafio.salida() : { ...BARRIALES[4], a: Math.atan2(BARRIALES[3].x - BARRIALES[4].x, BARRIALES[3].z - BARRIALES[4].z) };
    yo.ubicarEn(this.pista, 0, 0); Object.assign(yo, { x: p.x, z: p.z, ang: p.a, y: this.pista.altura(p.x, p.z), seguro: null, turbo: 1 }); this.quieto = false;
  }
  get meta() { return this.d.id === 'barro' ? BARRIALES[BARRO_D[Math.min(4, this.va)]] : null; }
  static salida() { const s = SALTOS[RAMPA_D], a = s.a * Math.PI / 180, D = 52; return { x: s.x - Math.sin(a) * D, z: s.z - Math.cos(a) * D, a }; }
  // devuelve un aviso para mostrar, si hay
  paso(dt) {
    this.aviso = null; if (this.fin) return; const { yo } = this; this.t += dt; if (this.d.id === 'barro') yo.turbo = 0;
    if (this.d.id === 'derrape') {
      const b = Math.abs(Math.atan2(yo.lado, Math.max(.1, yo.vel))) * 57.3, v = Math.hypot(yo.vel, yo.lado), va = yo.piso && v > 5 && b > 8 && yo.vel > 0 && b < 80;
      if (yo.golpe > 3 && this.combo > 60) { this.aviso = [`Golpe: perdiste ${Math.round(this.combo * this.mult)}`, 1.4, 'aviso']; this.combo = 0; this.dura = 0; this.mult = 1; this.corte = 0; }
      if (va) { this.corte = 0; this.dura += dt; this.mult = Math.min(4, 1 + Math.floor(this.dura / 1.3)); this.combo += Math.min(1.5, b / 26) * v * dt * 25; }
      else if (this.combo && (this.corte += dt) > .75) this.cerrar();
      if (this.t >= 60 && !va) { this.cerrar(); this.fin = true; } else if (this.t > 66) { this.cerrar(); this.fin = true; }
    } else if (this.d.id === 'salto') {
      if (this.quieto) { if ((this.espera -= dt) < 0) { if (this.intento >= 3) { this.fin = true; this.total = Math.max(0, ...this.saltos); } else this.ubicar(); } return; }
      if (yo.aire > .1) { this.vuelo ||= { x: yo.x, z: yo.z, t: 0 }; this.vuelo.t = yo.aire; }
      else if (this.vuelo && yo.piso) { const l = Math.hypot(yo.x - this.vuelo.x, yo.z - this.vuelo.z) / 6, q = this.vuelo.t; this.vuelo = null; if (q > .4 && l > 1.2) { this.intento++; this.saltos.push(l); this.quieto = true; this.espera = 2.4; this.aviso = [`Intento ${this.intento}: ${coma(l)} metros`, 2.2, l >= Math.max(...this.saltos) ? 'bien' : '']; } }
      if (this.t > 150) { this.fin = true; this.total = Math.max(0, ...this.saltos); }
    } else { const b = this.meta; if (Math.hypot(yo.x - b.x, yo.z - b.z) < 7) { this.va++; if (this.va > 4) { this.fin = true; this.total = this.t; } else this.aviso = [`${this.va} de 5`, 1, 'bien']; } else if (this.t > 120) { this.fin = true; this.total = null; } }
  }
  cerrar() { const g = this.combo * this.mult; if (g > 40) { this.total += g; if (g > 250) this.aviso = [`+${Math.round(g)}${this.mult > 1 ? `  (x${this.mult})` : ''}`, 1.2, 'bien']; } this.combo = 0; this.dura = 0; this.mult = 1; this.corte = 0; }
}
