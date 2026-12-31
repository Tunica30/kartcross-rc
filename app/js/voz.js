// RELATOR Y MÚSICA: frases grabadas y temas propios, cada uno con su volumen. La música baja cuando habla el relator.
const TEMAS = [['Automática', null], ['Cumbia', 'cumbia'], ['Rock', 'rock'], ['Sintetizador', 'noche'], ['Funk', 'funk'], ['Sin música', '']];
const Musica = {
  vol: .35, elegido: 0, n: null, crudo: {}, fuente: null, quiere: null,
  iniciar() { const c = Sonido.ctx; if (!c || this.g) return; this.g = c.createGain(); this.g.gain.value = this.vol ** 1.6; this.baja = c.createGain(); this.baja.connect(this.g).connect(Sonido.master); if (this.quiere) this.poner(this.quiere); },
  volumen(v) { this.vol = v; this.g?.gain.setTargetAtTime(v ** 1.6, Sonido.ctx.currentTime, .05); this.seguir(); },
  // lugar: 'menu', 'noche' o el nombre de la pista
  para(lugar, noche) { const e = TEMAS[this.elegido] || TEMAS[0], auto = lugar === 'menu' ? 'funk' : noche ? 'noche' : ['cantera', 'obra', 'skate', 'colorada', 'cancha'].includes(lugar) ? 'rock' : 'cumbia'; this.poner(e[1] === null ? auto : e[1]); },
  poner(k) { this.quiere = k; this.seguir(); },
  async seguir() {
    const c = Sonido.ctx, k = this.vol > 0 ? this.quiere : ''; if (!c || !this.g || this.n === k) return; this.n = k; const a = this.fuente; this.fuente = null; if (a) { a.g.gain.setTargetAtTime(0, c.currentTime, .35); setTimeout(() => { a.s.stop(); a.g.disconnect(); }, 2000); } if (!k) return;
    try { const b = await (this.crudo[k] ||= fetch(`musica/${k}.ogg`).then(r => r.arrayBuffer()).then(d => c.decodeAudioData(d))); if (this.n !== k || this.fuente) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, c.currentTime, .5); s.connect(g).connect(this.baja); s.start(); this.fuente = { s, g }; } catch (e) { this.crudo[k] = null; }
  }
};
const Relator = {
  vol: .8, ind: null, cache: {}, hasta: 0, ultima: {}, usada: {}, prio: 0, cola: null, dichas: [],
  async cargar() { try { this.ind = await (await fetch('voces/indice.json')).json(); } catch { this.ind = {}; } },
  volumen(v) { this.vol = v; this.g?.gain.setTargetAtTime(v ** 1.4 * 1.5, Sonido.ctx.currentTime, .03); },
  // prio 3 corta lo que esté diciendo; 2 espera su turno un momento; 1 solo si hay silencio. cada: segundos mínimos entre dos del mismo tipo
  decir(k, prio = 1, cada = 20) {
    const c = Sonido.ctx, n = this.ind?.[k]; if (!c || !n || this.vol <= 0) return false; const t = c.currentTime; if (t - (this.ultima[k] ?? -1e9) < cada) return false;
    if (t < this.hasta + (prio === 1 ? 3.2 : 0) && !(prio === 3 && this.prio < 3)) { if (prio > 1) this.cola = { k, prio, t }; return false; }
    this.ultima[k] = t; let i = Math.floor(Math.random() * n); if (n > 1 && i === this.usada[k]) i = (i + 1) % n; this.usada[k] = i; this.prio = prio; this.hasta = t + 1.6; this.dichas.push(k); this.sonar(`${k}_${i}`); return true;
  },
  async sonar(f) {
    const c = Sonido.ctx; if (!this.g) { this.g = c.createGain(); this.g.gain.value = this.vol ** 1.4 * 1.5; this.g.connect(Sonido.master); }
    try { const b = await (this.cache[f] ||= fetch(`voces/${f}.ogg`).then(r => r.arrayBuffer()).then(d => c.decodeAudioData(d))); this.actual?.stop(); const s = c.createBufferSource(); s.buffer = b; s.connect(this.g); s.start(); this.actual = s; const t = c.currentTime; this.hasta = t + b.duration; const q = Musica.baja?.gain; if (q) { q.cancelScheduledValues(t); q.setTargetAtTime(.4, t, .08); q.setTargetAtTime(1, t + b.duration, .4); } } catch { this.cache[f] = null; }
  },
  callar() { this.cola = null; try { this.actual?.stop(); } catch { } this.hasta = 0; },
  empezar(modo) { Object.assign(this, { pos: null, posT: 0, posN: null, lider: null, deT: 0, tr: 0, lluv: false, empT: 0, callado: modo === 1 }); this.ultima = {}; this.cola = null; },
  // mira la carrera una vez por cuadro
  paso(dt, { yo, orden, reloj, ultimaV, loco }) {
    const c = Sonido.ctx; if (!c) return; if (this.cola && c.currentTime > this.hasta + .15) { const q = this.cola; this.cola = null; if (c.currentTime - q.t < 2.6) { this.ultima[q.k] = -1e9; this.decir(q.k, q.prio, 0); } }
    const v = Math.hypot(yo.vx, yo.vz), b = Math.abs(Math.atan2(yo.lado || 0, Math.max(.5, yo.vel)));
    if (yo.golpe > 7) this.decir('golpe', 1, 26); if (yo.aire > .1) this.vuelo = yo.aire; else if (this.vuelo) { if (this.vuelo > .85) this.decir('salto', 1, 32); this.vuelo = 0; }
    if (b > .24 && v > 9 && yo.piso && yo.vel > 0) { if ((this.deT += dt) > 1.9) { this.deT = -4; this.decir('derrape', 1, 36); } } else if (this.deT > 0) this.deT = Math.max(0, this.deT - dt * 3); else this.deT = Math.min(0, this.deT + dt);
    if (b > 1.9 && v > 5) { if (!this.tr) { this.tr = 1; this.decir('trompo', 1, 30); } } else if (b < .3) this.tr = 0;
    if (yo.empantanado > .8) { if ((this.empT += dt) > .5) this.decir('barro', 1, 40); } else this.empT = 0;
    if (U.uLluvia.value > .4) { if (!this.lluv && reloj > 5) this.decir('lluvia', 2, 60); this.lluv = true; } else if (U.uLluvia.value < .1) this.lluv = false;
    if (yo.conBat && yo.bat < .3 && !yo.cargando) this.decir('bateria', 2, 45);
    if (!orden || orden.length < 2 || loco) return; const p = orden.indexOf(yo) + 1, l = orden[0]; if (reloj < 7) { this.pos = p; this.lider = l; return; }
    if (p !== this.posN) { this.posN = p; this.posT = 0; } else if ((this.posT += dt) > 1.1 && p !== this.pos) { const sube = p < this.pos; this.pos = p; if (sube) this.decir(p === 1 ? 'primero' : 'gano', 2, p === 1 ? 25 : 14); else this.decir(p === orden.length ? 'ultimo' : 'pierdo', 2, 16); this.lider = l; }
    if (l !== this.lider && l !== yo && this.posT > 2) { this.lider = l; this.decir('punta_' + l.nombre, 1, 40); }
    if (ultimaV) this.decir('vuelta', 3, 9999);
  }
};
