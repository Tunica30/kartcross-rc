// SONIDO: muestras calculadas (sonidos/sonidos.py) que se mezclan según lo que pasa en la pista.
const MOTOR = { // tonos de cada capa (Hz), tono en ralentí y a fondo, y cantidad de marchas
  kart: { f: [46, 82, 135, 205], min: 44, max: 215, marchas: 4, vol: 1 }, monster: { f: [30, 52, 86, 132], min: 28, max: 128, marchas: 3, vol: 1.25 },
  rally: { f: [38, 70, 116, 178], min: 36, max: 182, marchas: 5, vol: 1, turbo: true }, buggy: { f: [70, 125, 205, 320], min: 60, max: 330, marchas: 1, vol: .6 }
};
class Voz { // un motor: cuatro capas grabadas a distintas vueltas, una se funde con la otra
  constructor(S, tipo, propio) {
    const c = S.ctx; this.S = S; this.m = MOTOR[tipo]; this.tipo = tipo; this.propio = propio; this.sal = c.createGain(); this.sal.gain.value = 0; this.fil = c.createBiquadFilter(); this.fil.type = 'lowpass'; this.fil.Q.value = .4; this.fil.connect(this.sal);
    this.pan = c.createStereoPanner(); this.sal.connect(this.pan).connect(S.gMot); this.rev = 0; this.marcha = 0; this.corte = 0; this.carga = 0;
    this.capas = this.m.f.map((f, i) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = S.buf[`motor_${tipo}_${i}`]; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.fil); s.start(0, Math.random()); return { f, s, g }; });
  }
  paso(a, vivo, dt, dist = 0, lado = 0) {
    const m = this.m, t = this.S.ctx.currentTime, x = clamp(Math.abs(a.giraT || 0) / (a.F?.velMax || 30), 0, 1.25), gas = a.ctl.gas || 0;
    // Caja de cambios: cada marcha recorre las vueltas y al pasar a la siguiente caen de golpe
    let obj; if (m.marchas > 1) {
      const n = m.marchas, sube = k => (k + 1) / n * .92, g0 = this.marcha; if (this.corte <= 0) { if (x > sube(g0) && g0 < n - 1) { this.marcha++; this.corte = .11; if (m.turbo && this.propio && vivo && gas > .5) this.S.tocar('valvula', .16); } else if (g0 > 0 && x < sube(g0 - 1) * .74) { this.marcha--; this.corte = .07; } }
      const de = this.marcha ? sube(this.marcha - 1) * .52 : 0, hasta = sube(this.marcha) * 1.03; obj = clamp((x - de) / (hasta - de), 0, 1.06); obj = Math.max(obj, a.aire > .08 ? gas * .9 : gas * .22);
    } else obj = Math.max(x, a.aire > .08 ? gas * .8 : 0);
    this.corte -= dt; this.rev += (obj - this.rev) * Math.min(1, dt * (this.corte > 0 ? 26 : 15)); this.carga += ((this.corte > 0 ? .1 : gas) - this.carga) * Math.min(1, dt * 11);
    const f = lerp(m.min, m.max, this.rev) * (a.clase?.tono || 1) * (a.usando ? 1.06 : 1) * (1 + .006 * Math.sin(t * 5.1) + .004 * Math.sin(t * 8.3)); let i = 0; while (i < 2 && f > m.f[i + 1]) i++;
    const k = clamp(Math.log(f / m.f[i]) / Math.log(m.f[i + 1] / m.f[i]), 0, 1); this.capas.forEach((q, j) => { q.s.playbackRate.setTargetAtTime(clamp(f / q.f, .4, 2.2), t, .025); q.g.gain.setTargetAtTime(j === i ? Math.cos(k * 1.5708) : j === i + 1 ? Math.sin(k * 1.5708) : 0, t, .03); });
    const lej = 1 / (1 + (dist / 5) ** 2); this.fil.frequency.setTargetAtTime((420 + this.carga * 1500 + this.rev * 700) * (.35 + .65 * lej), t, .06);
    this.sal.gain.setTargetAtTime(vivo ? m.vol * (.20 + .34 * this.carga + .10 * this.rev) * (this.propio ? 1 : .55 * lej) : 0, t, .07); this.pan.pan.setTargetAtTime(clamp(lado, -1, 1) * .7, t, .08);
  }
  borrar() { this.sal.gain.setTargetAtTime(0, this.S.ctx.currentTime, .05); setTimeout(() => { this.capas.forEach(q => q.s.stop()); this.pan.disconnect(); }, 400); }
}
const Sonido = {
  ctx: null, vol: .7, volMotor: .6, buf: {}, voces: [], crudo: null, lugar: 'patio',
  // Las muestras se leen al cargar el juego; el audio arranca recién con el primer clic
  async cargar(avance) {
    const n = ['tierra', 'derrape', 'barro', 'agua', 'lluvia', 'viento', 'amb_patio', 'amb_cantera', 'amb_bosque', 'amb_playa', 'amb_obra', 'amb_skate', 'amb_casa', 'golpe_0', 'golpe_1', 'golpe_2', 'caida_0', 'caida_1', 'chapuzon_0', 'chapuzon_1', 'trueno_0', 'trueno_1', 'valvula', 'luz', 'verde', 'meta', ...Object.keys(MOTOR).flatMap(k => [0, 1, 2, 3].map(i => `motor_${k}_${i}`))];
    this.crudo = await Promise.all(n.map(async k => [k, await (await fetch(`sonidos/${k}.wav`)).arrayBuffer()])); avance?.();
  },
  iniciar() {
    if (this.ctx) return this.ctx.resume(); if (!this.crudo) return;
    const c = this.ctx = new AudioContext(), g = v => { const x = c.createGain(); x.gain.value = v; return x; }; this.master = g(this.vol ** 1.6);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 3; comp.knee.value = 12; comp.attack.value = .008; comp.release.value = .22;
    const dulce = c.createBiquadFilter(); dulce.type = 'highshelf'; dulce.frequency.value = 3200; dulce.gain.value = -5; // saca filo a los agudos
    this.master.connect(dulce).connect(comp).connect(c.destination); this.gMot = g(this.volMotor ** 1.4); this.gMot.connect(this.master); this.gEf = g(1); this.gEf.connect(this.master);
    for (const [k, d] of this.crudo) { const v = new DataView(d), n = (d.byteLength - 44) >> 1, b = c.createBuffer(1, n, 44100), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = v.getInt16(44 + i * 2, true) / 32768; this.buf[k] = b; }
    const bucle = (k, f) => { const s = c.createBufferSource(), a = g(0), q = c.createBiquadFilter(); s.buffer = this.buf[k]; s.loop = true; q.type = 'lowpass'; q.frequency.value = f; q.Q.value = .3; s.connect(q).connect(a).connect(this.gEf); s.start(0, Math.random() * 3); return { s, a: a.gain, q: q.frequency, r: s.playbackRate }; };
    this.b = { tierra: bucle('tierra', 2000), derrape: bucle('derrape', 2600), barro: bucle('barro', 2200), agua: bucle('agua', 3000), lluvia: bucle('lluvia', 4000), viento: bucle('viento', 900) };
    this.bucle = bucle; this.ambiente(this.lugar); Musica.iniciar();
  },
  ambiente(l) { this.lugar = l; if (!this.ctx) return; if (this.amb) { const a = this.amb; a.a.setTargetAtTime(0, this.ctx.currentTime, .4); setTimeout(() => a.s.stop(), 2500); } this.amb = this.bucle('amb_' + (this.buf['amb_' + l] ? l : 'patio'), 5000); },
  volumen(v) { this.vol = v; if (this.ctx) this.master.gain.setTargetAtTime(v ** 1.6, this.ctx.currentTime, .03); },
  volumenMotor(v) { this.volMotor = v; if (this.ctx) this.gMot.gain.setTargetAtTime(v ** 1.4, this.ctx.currentTime, .03); },
  // a: auto propio; otros: rivales, de los que suenan los dos más cercanos
  motor(a, vivo, otros = [], dt = .016) {
    if (!this.ctx) return; const t = this.ctx.currentTime, v = Math.abs(a.vel), p = (n, vol, r, q, k = .06) => { const b = this.b[n]; b.a.setTargetAtTime(vol, t, k); b.r.setTargetAtTime(r, t, .08); if (q) b.q.setTargetAtTime(q, t, .06); };
    const cerca = otros.map(o => [Math.hypot(o.x - a.x, o.z - a.z), o]).sort((x, y) => x[0] - y[0]).slice(0, 2), quiere = [a, ...cerca.map(q => q[1])];
    this.voces = this.voces.filter(z => { if (quiere.includes(z.a) && z.voz.tipo === z.a.clase.motor) return true; z.voz.borrar(); return false; });
    quiere.forEach((o, i) => { let z = this.voces.find(q => q.a === o); if (!z) this.voces.push(z = { a: o, voz: new Voz(this, o.clase.motor, o === a) }); const d = i ? cerca[i - 1][0] : 0, ang = i ? envolver(Math.atan2(o.x - a.x, o.z - a.z) - a.ang) : 0; z.voz.paso(o, vivo, dt, d, -Math.sin(ang)); });
    const suelo = vivo && a.aire < .06, m = a.medio, pat = a.patina || 0, der = clamp(a.derrape * 1.5 + pat * .7, 0, 1), moj = U.uMojado.value;
    p('tierra', suelo && !m ? clamp(v / 26, 0, 1) ** 1.2 * .34 : 0, .75 + v * .014, 900 + v * 60); p('derrape', suelo && !m ? der * clamp(v / 9 + pat, 0, 1) * .42 * (1 - moj * .45) : 0, .8 + v * .010, 1200 + der * 1700);
    p('barro', suelo && m === 'barro' ? clamp(.12 + a.hund * v * .28 + pat * .5, 0, .75) * clamp(v + pat * 6, 0, 1) : 0, .8 + v * .018 + pat * .25, 900 + v * 60 + pat * 700); p('agua', suelo && (m === 'agua' || moj > .5) ? clamp((m === 'agua' ? a.hund * v * .3 : v * .009 * moj), 0, .6) : 0, .8 + v * .014, 1500 + v * 70);
    p('lluvia', U.uLluvia.value * (vivo ? .30 : .16), 1, 0, .4); p('viento', vivo ? clamp(v / 32, 0, 1) ** 2 * .16 + (a.aire > .15 ? .1 : 0) : 0, .8 + v * .012, 500 + v * 22);
    this.amb?.a.setTargetAtTime((vivo ? .22 : .42) * (1 - U.uLluvia.value * .7), t, .5); if (m === 'agua' && this.antes !== 'agua' && v > 6 && vivo) this.tocar('chapuzon_' + (Math.random() * 2 | 0), Math.min(.7, v * .035)); this.antes = m;
  },
  tocar(n, vol, r = 1) { if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[n]; s.playbackRate.value = r; g.gain.value = vol; s.connect(g).connect(this.gEf); s.start(); },
  // choques: varias muestras y tonos distintos, y nunca dos encimados
  golpe(f, caida) { if (!this.ctx) return; const t = this.ctx.currentTime; if (t - (this.ulG ?? -1) < .09 || f < .8) return; this.ulG = t; this.tocar(caida ? 'caida_' + (Math.random() * 2 | 0) : 'golpe_' + (Math.random() * 3 | 0), Math.min(.75, .06 + f * .05), .88 + Math.random() * .24); },
  bocina(r = 1, vol = .7) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 * vol, t + .015); g.gain.setValueAtTime(.16 * vol, t + .28); g.gain.linearRampToValueAtTime(0, t + .34); f.connect(g).connect(this.gEf); for (const h of [408, 512]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h * r; o.connect(f); o.start(t); o.stop(t + .36); } },
  quiebre(k) { // madera que se parte: varios chasquidos seguidos
    if (!this.ctx) return; if (!this.bRu) this.explosion(.021); const c = this.ctx, t = c.currentTime; for (let i = 0; i < 7; i++) { const s = t + i * i * .012 + Math.random() * .03, n = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); n.buffer = this.bRu; n.playbackRate.value = 1.2 + Math.random(); f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.value = 500 + Math.random() * 1500; e.gain.setValueAtTime(.9 * k * (1 - i * .09), s); e.gain.exponentialRampToValueAtTime(.001, s + .05 + Math.random() * .07); n.connect(f).connect(e).connect(this.gEf); n.start(s, Math.random()); n.stop(s + .14); }
  },
  chapa(k) { // poste de metal: campanazo corto y apagado
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; [212, 371, 588, 917].forEach((h, i) => { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = h * (.96 + Math.random() * .08); e.gain.setValueAtTime(.16 * k / (1 + i * .6), t); e.gain.exponentialRampToValueAtTime(.0008, t + .7 - i * .12); o.connect(e).connect(this.gEf); o.start(t); o.stop(t + .72); });
  },
  explosion(k) { // golpe grave y un soplido que se va apagando; k: 1 al lado, 0 lejos
    if (!this.ctx || k <= .02) return; const c = this.ctx, t = c.currentTime, g = c.createGain(); g.gain.value = .75 * k * k; g.connect(this.gEf); if (!this.bRu) { const b = this.bRu = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), x = b.getChannelData(0); let v = 0; for (let i = 0; i < x.length; i++) { v = v * .86 + (Math.random() * 2 - 1) * .5; x[i] = v; } }
    const n = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); n.buffer = this.bRu; n.playbackRate.value = .8 + Math.random() * .3; f.type = 'lowpass'; f.frequency.setValueAtTime(3800, t); f.frequency.exponentialRampToValueAtTime(130, t + 1.3); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + .008); e.gain.exponentialRampToValueAtTime(.001, t + 1.7); n.connect(f).connect(e).connect(g); n.start(t); n.stop(t + 1.75);
    const o = c.createOscillator(), q = c.createGain(); o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(28, t + .5); q.gain.setValueAtTime(.9, t); q.gain.exponentialRampToValueAtTime(.001, t + .6); o.connect(q).connect(g); o.start(t); o.stop(t + .62);
  },
  trueno() { this.tocar('trueno_' + (Math.random() * 2 | 0), .8, .85 + Math.random() * .3); },
  luz(verde) { this.tocar(verde ? 'verde' : 'luz', .3); }, meta() { this.tocar('meta', .3); setTimeout(() => this.tocar('meta', .3, 1.26), 180); setTimeout(() => this.tocar('meta', .32, 1.5), 360); }
};
