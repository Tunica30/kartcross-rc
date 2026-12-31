// MÚSICA: temas propios con su volumen. El juego no tiene voces.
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
// Nadie habla: los avisos de la carrera salen solo como carteles
const Relator = { decir: () => false, callar() {}, empezar() {}, paso() {} };
