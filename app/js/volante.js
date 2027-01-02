// MANDO: volante, pedales, freno de mano (de cualquier marca, en uno o varios USB) y teclado.
const Guardado = {
  leer(k, def) { try { return { ...def, ...JSON.parse(localStorage.getItem('kc.' + k) || '{}') }; } catch { return { ...def }; } },
  escribir(k, v) { try { localStorage.setItem('kc.' + k, JSON.stringify(v)); } catch {} }
};
// Teclas elegidas por el jugador: dos por acción
const TECLAS0 = { izq: ['ArrowLeft', 'KeyA'], der: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], freno: ['ArrowDown', 'KeyS'], mano: ['Space', ''], turbo: ['ShiftLeft', 'KeyX'], camara: ['KeyC', ''], volver: ['KeyR', ''], pausa: ['Escape', 'KeyP'], obra: ['KeyF', ''], palaS: ['PageUp', ''], palaB: ['PageDown', ''], incS: ['Home', ''], incB: ['End', ''], rampa: ['KeyQ', ''] };
const ACCION = { gas: 'Acelerar', freno: 'Frenar y marcha atrás', izq: 'Doblar a la izquierda', der: 'Doblar a la derecha', mano: 'Freno de mano', turbo: 'Turbo y aceptar', camara: 'Cambiar la cámara', volver: 'Volver a la pista', pausa: 'Pausa y mapa', obra: 'Máquinas: balde, brazo o caja', palaS: 'Máquinas: subir el filo', palaB: 'Máquinas: bajar el filo', incS: 'Máquinas: más inclinación', incB: 'Máquinas: menos inclinación', rampa: 'Máquinas: marcar o quitar una rampa' };
const nomTecla = c => !c ? 'Agregar' : ({ ArrowLeft: 'Flecha izquierda', ArrowRight: 'Flecha derecha', ArrowUp: 'Flecha arriba', ArrowDown: 'Flecha abajo', Space: 'Espacio', ShiftLeft: 'Shift izquierdo', ShiftRight: 'Shift derecho', ControlLeft: 'Ctrl izquierdo', ControlRight: 'Ctrl derecho', AltLeft: 'Alt', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backspace: 'Borrar' })[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');
const Mando = {
  disp: [], est: {}, mapa: Guardado.leer('mapa', {}), ffb: Guardado.leer('ffb', { fuerza: 0.35, amort: 0.35, vib: 0.6, signo: 0 }),
  teclas: {}, tGiro: 0, tGas: 0, tFreno: 0, tec: { ...JSON.parse(JSON.stringify(TECLAS0)), ...Guardado.leer('teclas', {}) }, antes: {}, nota: '', alCambiar: () => {}, probando: false,
  nativo: window.nativo || null,

  iniciar() {
    addEventListener('keydown', e => { if (this.cazar) { e.preventDefault(); e.stopPropagation(); this.cazar(e.code); return; } if (/^(Arrow|Space|Tab|Alt)/.test(e.code) && document.body.classList.contains('corriendo') || /^(Arrow|Space)/.test(e.code) && !/^(INPUT|SELECT|BUTTON)$/.test(e.target.tagName)) e.preventDefault(); if (!e.repeat) { this.teclas[e.code] = true; this.pulsada?.(e.code); } });
    addEventListener('keyup', e => { this.teclas[e.code] = false; });
    addEventListener('blur', () => { this.teclas = {}; });
    this.nativo?.alRecibir(l => this.linea(l));
    this.nativo?.enviar('R');
  },
  linea(l) {
    const p = l.trim().split(' ');
    if (p[0] === 'D') { this.disp = []; this.est = {}; this.nota = ''; if (p[1] === '0') this.alCambiar(); }
    else if (p[0] === 'd') { this.disp[+p[1]] = { id: p[2], ffb: p[3] === '1', ejes: +p[4], botones: +p[5], nombre: p.slice(6).join(' ') }; this.elegir(); this.alCambiar(); }
    else if (p[0] === 'S') { const d = this.disp[+p[1]]; if (d) this.est[d.id] = { e: p.slice(2, 10).map(v => v / 10000), b: p.slice(10, 14).map(v => parseInt(v, 16)), pov: +p[14] }; }
    else if (p[0] === 'I') { this.nota = p.slice(1).join(' '); this.alCambiar(); }
  },
  eje(m) { const s = m && this.est[m.g]; return s ? s.e[m.eje] : null; },
  // botones 0 a 127 y, desde el 128, la cruceta: arriba, derecha, abajo, izquierda
  boton(m) { const s = m && m.boton != null && this.est[m.g]; if (s && m.boton > 127) return this.cruz(s) === m.boton - 128; return !!s && !!((s.b[m.boton >> 5] >>> (m.boton & 31)) & 1); },
  cruz: s => s.pov >= 0 ? Math.round(s.pov / 9000) % 4 : -1,
  apretados() { const l = []; this.disp.forEach(d => { const s = d && this.est[d.id]; if (!s) return; for (let i = 0; i < 128; i++) if ((s.b[i >> 5] >>> (i & 31)) & 1) l.push(`botón ${i + 1}`); const c = this.cruz(s); if (c >= 0) l.push('cruceta ' + ['arriba', 'derecha', 'abajo', 'izquierda'][c]); }); return l; },
  pedal(m) {
    if (!m) return 0; if (m.boton != null) return this.boton(m) ? 1 : 0;
    const v = this.eje(m); if (v == null) return 0;
    return clamp(((v - m.r) / (m.x - m.r) - 0.03) / 0.94, 0, 1);
  },
  giroCrudo() { // + = izquierda; pasa de 1 si te vas más allá del tope elegido
    const m = this.mapa.giro, v = this.eje(m); if (v == null) return null;
    const u = (v - m.c) / (m.i - m.c), w = (v - m.c) / (m.d - m.c); return u >= 0 ? u : -w;
  },
  volanteListo() { return this.giroCrudo() != null; },
  dispVolante() { return this.disp.find(d => d && d.id === this.mapa.giro?.g); },
  tieneFuerza() { return !!this.dispVolante()?.ffb && !/no|error/.test(this.nota); },

  leer(dt) {
    const T = this.teclas, k = a => this.tec[a].some(x => x && T[x]) ? 1 : 0, M = this.mapa, crudo = this.giroCrudo();
    // Con teclas, el giro entra de a poco y más suave cuanto más rápido vas: un toque corrige, mantener apretado dobla a fondo
    const v = this.vel || 0, obj = k('izq') - k('der'), cambia = obj && obj * this.tGiro < 0, ri = !obj ? 5 + v * .12 : cambia ? 9 : (4.6 - Math.min(2.2, v * .075)) * (1.25 - .55 * Math.abs(this.tGiro)); this.tGiro += clamp(obj - this.tGiro, -ri * dt, ri * dt);
    const pie = (n, o, s, b) => this[n] += clamp(o - this[n], -b * dt, s * dt); pie('tGas', k('gas'), 5.5, 9); pie('tFreno', k('freno'), 6, 12);
    const directo = crudo != null && !obj && Math.abs(this.tGiro) < 0.02, r = {
      directo, giro: directo ? clamp(crudo, -1, 1) : this.tGiro,
      gas: Math.max(this.tGas, this.pedal(M.gas)), freno: Math.max(this.tFreno, this.pedal(M.freno)),
      mano: Math.max(k('mano'), this.pedal(M.mano)), turbo: !!k('turbo') || this.pedal(M.turbo) > .5
    };
    for (const n of ['camara', 'volver', 'pausa', 'obra']) { const v = !!k(n) || this.pedal(M[n]) > .5; r[n] = v && !this.antes[n]; this.antes[n] = v; }
    return r;
  },

  // ---- Fuerza en el volante. f: + tira a la izquierda, -1..1
  elegir() { const m = this.mapa.giro; if (m && this.nativo) this.nativo.enviar(`V ${m.g} ${m.eje} ${this.ffb.signo || 1}`); },
  // f: empuje directo (izquierda +). dureza: resorte al centro (0 a 1), que calcula volante.exe 500 veces por segundo. centro: dónde quiere quedar, en giro (-1 a 1)
  fuerza(f, vib = 0, hz = 0, dureza = 0, centro = 0, grano = 0, granoHz = 20) {
    if (!this.nativo || this.probando) return;
    if (!this.ffb.signo || !this.mapa.giro) return; // sin la prueba de dirección hecha no se manda fuerza nunca
    const m = this.mapa.giro, izq = m.i > m.c ? 1 : -1, g = this.ffb.fuerza, rango = Math.min(Math.abs(m.i - m.c), Math.abs((m.d ?? 2 * m.c - m.i) - m.c)), ce = clamp(m.c + centro * rango * izq, -1, 1);
    // El amortiguado tiene un piso: con el resorte fuerte y sin nada de amortiguado, el volante suelto se pondría a oscilar
    this.nativo.enviar(`F ${(clamp(f, -1, 1) * izq * g).toFixed(4)} ${(vib * this.ffb.vib * Math.sqrt(g) * .4).toFixed(4)} ${hz.toFixed(1)} ${((dureza ? .24 + this.ffb.amort * .26 : this.ffb.amort * .3) * Math.sqrt(g)).toFixed(4)} ${(clamp(dureza, 0, 1) * g).toFixed(4)} ${ce.toFixed(4)} ${Math.max(.055, rango * .25).toFixed(4)} ${(grano * (this.ffb.det ?? .6) / .6 * Math.sqrt(g) * .75).toFixed(4)} ${granoHz.toFixed(1)}`);
  },
  // golpe corto (izquierda +): m fuerza, hz cuánto tiembla, dur cuánto tarda en apagarse
  toque(m, hz, dur) { const q = this.mapa.giro; if (this.nativo && !this.probando && this.ffb.signo && q) this.nativo.enviar(`G ${(m * (q.i > q.c ? 1 : -1) * (this.ffb.det ?? .6) / .6 * Math.sqrt(this.ffb.fuerza) * .8).toFixed(4)} ${hz.toFixed(1)} ${dur.toFixed(3)}`); },
  guardarFfb() { Guardado.escribir('ffb', this.ffb); },
  // Empuja muy suave y mira para dónde se movió, así la fuerza nunca queda al revés
  async probar() {
    const m = this.mapa.giro; if (!this.tieneFuerza() || this.probando) return 'sin';
    this.probando = true; this.ffb.signo = 0; this.nativo.enviar(`V ${m.g} ${m.eje} 1`);
    const v0 = this.eje(m), t0 = performance.now(); let res = 'quieto';
    while (performance.now() - t0 < 1600) {
      const t = (performance.now() - t0) / 1600; this.nativo.enviar(`F ${(0.03 + t * 0.15).toFixed(4)} 0 0 0`);
      await new Promise(r => setTimeout(r, 12));
      const dx = this.eje(m) - v0; if (Math.abs(dx) > 0.012) { this.ffb.signo = dx > 0 ? 1 : -1; res = 'ok'; break; }
    }
    this.nativo.enviar('F 0 0 0 0'); this.probando = false; this.guardarFfb(); this.elegir(); return res;
  },

  // ---- Asistente: mira qué eje o botón se movió más y lo asigna al soltarlo
  foto() { const f = {}; for (const [g, s] of Object.entries(this.est)) f[g] = { e: [...s.e], b: [...s.b], c: this.cruz(s) }; return f; },
  capturar(base, { minimo, soloEje, sin }) {
    let mejor = null, listo = null, quieto = performance.now(), ant = this.foto(), t0 = quieto, asienta = true;
    return { paso: () => {
      if (listo) return { listo }; const t = performance.now();
      // Un pedal o el freno de mano pueden estar volviendo todavía del paso anterior: el reposo se toma cuando todo quedó quieto
      let mueve = false; for (const [g, s] of Object.entries(this.est)) s.e.forEach((v, i) => { if (!(sin && sin.g === g && sin.eje === i) && Math.abs(v - (ant[g]?.e[i] ?? v)) > .01) mueve = true; }); if (mueve) quieto = t; ant = this.foto();
      if (asienta && (soloEje || t - t0 > 1500 || t - quieto > 250)) asienta = false;
      // Si un eje se corrió y quedó ahí, no puede tapar a los demás: se toma como el nuevo reposo
      const clavado = mejor && !soloEje && t - quieto > 1500;
      if (asienta || clavado) { for (const [g, s] of Object.entries(this.est)) if (base[g]) base[g].e = [...s.e]; mejor = null; }
      for (const [g, s] of Object.entries(this.est)) {
        const b = base[g]; if (!b) { base[g] = this.foto()[g]; continue; }
        if (!soloEje) { // los botones mandan siempre, aunque haya un eje movido
          s.b.forEach((v, i) => { const n = (v & ~b.b[i]) >>> 0; if (n) listo = { g, boton: i * 32 + 31 - Math.clz32(n) }; b.b[i] = (b.b[i] & v) >>> 0; });
          const c = this.cruz(s); if (c >= 0 && c !== b.c) listo = { g, boton: 128 + c }; if (c < 0) b.c = -1;
        }
        if (!asienta) s.e.forEach((v, eje) => { if (sin && sin.g === g && sin.eje === eje) return; const d = v - b.e[eje]; if (Math.abs(d) > (mejor ? Math.abs(mejor.d) : minimo)) mejor = { g, eje, d, r: b.e[eje], x: v }; });
      }
      if (!listo && mejor) { const v = this.est[mejor.g]?.e[mejor.eje]; if (v != null && Math.abs(v - mejor.r) < Math.abs(mejor.d) * .3) listo = { g: mejor.g, eje: mejor.eje, r: mejor.r, x: mejor.x }; }
      return { avance: mejor ? clamp(Math.abs((this.est[mejor.g]?.e[mejor.eje] ?? mejor.r) - mejor.r) / Math.abs(mejor.d), 0, 1) : 0, listo };
    } };
  }
};
