// EFECTOS: fuego del turbo, explosiones y motor en llamas. Los dibuja Effekseer adentro de la misma imagen del juego,
// así reciben el brillo, el desenfoque y el color de todo lo demás. Los cuadros del fuego y del humo salen de una simulación de gases.
const Efectos = {
  hollin: new THREE.Color(.05, .05, .055), x: null, E: {}, T: [], F: new Map(), pend: [], P: new Float32Array(16),
  async cargar(ren) {
    if (!window.effekseer || op.cal === 0) return; const base = (window.BASE || '') + 'efectos/', urls = {}, blob = async (u, tipo) => { const r = await fetch(base + u); if (!r.ok && r.status) throw new Error(u); return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: tipo })); };
    try {
      const im = ['Particle_Hard.png', 'Particle_Soft.png', 'bola_f.webp', 'bola_h.webp', 'fuego_f.webp', 'chorro_f.webp']; const [w] = await Promise.all([blob('effekseer.wasm', 'application/wasm'), ...im.map(async n => { urls[n.replace('webp', 'png')] = await blob('Texture/' + n, n.endsWith('png') ? 'image/png' : 'image/webp'); })]);
      await new Promise((si, no) => effekseer.initRuntime(w, si, no)); const x = effekseer.createContext(); x.init(ren.getContext(), { instanceMaxCount: 4000, squareMaxCount: 8000 }); x.setRestorationOfStatesFlag(false);
      for (const n of ['humo', 'explosion', 'fuego', 'chorro']) { const b = await (await fetch(base + n + '.efk')).arrayBuffer(); await new Promise((si, no) => { this.E[n] = x.loadEffect(b, 1, si, (m, p) => no(new Error(m + ' ' + p)), p => { const k = Object.keys(urls).find(q => p.endsWith(q)); return k ? urls[k] + '#.png' : p; }); }); }
      this.x = x; this.ren = ren;
    } catch (e) { console.warn('sin efectos', e.message); }
  },
  explotar(x, y, z, e = 1) {
    if (!this.x) return; const l = Math.round(255 * (.05 + .38 * (1 - (Dia.on ? Dia.nk : pista.noche ? 1 : 0)))); for (const n of ['humo', 'explosion']) { const h = this.x.play(this.E[n], x, y - .5 * e, z); if (!h) continue; const k = 9 * e; h.setScale(k, k, k); if (n === 'humo') h.setAllColor(l, l, l, 255); else h.setAllColor(255, 150, 70, 255); }
    this.vivo = 4.5;
  },
  limpiar() { if (this.x) this.x.stopAll(); this.F.clear(); this.vivo = 0; },
  // fuego pegado a un auto: se prende y se apaga solo según haga falta
  llama(a, clave, on, x, y, z, e, atras) {
    const k = a.nombre + clave; let h = this.F.get(k), nuevo = 0; if (!on) { if (h) { h.h.stop(); this.F.delete(k); } return; }
    if (!h) { const q = this.x.play(this.E[atras ? 'chorro' : 'fuego'], 0, 0, 0); if (!q) return; if (atras && a.azul) q.setAllColor(70, 150, 255, 255); else q.setAllColor(255, 150, 70, 255); this.F.set(k, h = { h: q }); nuevo = Math.random() * 60 | 0; }
    const M = this.M ||= new THREE.Matrix4(), S = this.S ||= new THREE.Matrix4(); a.modelo.grupo.updateWorldMatrix(true, false); M.copy(a.modelo.grupo.matrixWorld).multiply(S.makeRotationX(atras ? -1.45 : 0).setPosition(x, y, z)).multiply(S.makeScale(e, e, e)); this.P.set(M.elements); h.h.setMatrix(this.P); if (nuevo) h.h.setFrame(nuevo); this.vivo = 2;
  },
  paso(dt, autos, yo) {
    if (!this.x || dt <= 0) return; this.dt = dt; for (const a of autos) {
      const c = a.clase.caja, cerca = Math.hypot(a.x - yo.x, a.z - yo.z) < 60 && a.modelo.grupo.visible, fuego = cerca && a.usando && esNafta(a.clase.id); for (const l of [-1, 1]) this.llama(a, 'T' + l, fuego, l * .2, c[1] * .3, -c[2] * .98, 1.5, true);
      const rotas = a.modelo.piezas.reduce((n, p) => n + (p.fuera ? 1 : 0), 0), mal = cerca && a.modelo.piezas.length > 2 && rotas >= a.modelo.piezas.length - 1; this.llama(a, 'M', mal && a.arde > 0, 0, c[1] * .7, c[2] * .55, 1.8);
      if (mal && !a.ardio) { a.ardio = true; a.arde = 7; } if (!rotas) a.ardio = false; if (a.arde > 0) a.arde -= dt; if (mal && Math.random() < dt * 14) mundo.part.nube(a.x + Math.sin(a.ang) * c[2] * .55, a.y + c[1], a.z + Math.cos(a.ang) * c[2] * .55, a.vx * .5, 1.8, a.vz * .5, .5, .3, 1.6, this.hollin);
    }
    this.vivo = (this.vivo || 0) - dt; if (this.vivo > 0) this.x.update(Math.min(3, dt * 60));
  },
  dibujar(cam) {
    if (!this.x || !(this.vivo > 0)) return; const r = this.ren, g = r.getContext(); this.x.setProjectionMatrix(cam.projectionMatrix.elements); this.x.setCameraMatrix(cam.matrixWorldInverse.elements); g.colorMask(true, true, true, false); this.x.draw(); const t = r.getRenderTarget(); r.resetState(); r.setRenderTarget(t); // un dibujo vacío, para que el suavizado de bordes tome también los efectos
    const ac = r.autoClear; r.autoClear = false; r.render(this.nada ||= new THREE.Scene(), cam); r.autoClear = ac;
  }
};
