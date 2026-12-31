// EFECTOS: fuego del turbo, explosiones y motor en llamas. Los dibuja Effekseer adentro de la misma imagen del juego,
// así reciben el brillo, el desenfoque y el color de todo lo demás.
const Efectos = {
  hollin: new THREE.Color(.05, .05, .055), x: null, E: {}, T: [], F: new Map(), pend: [], P: new Float32Array(16),
  async cargar(ren) {
    if (!window.effekseer || op.cal === 0) return; const base = (window.BASE || '') + 'efectos/', urls = {}, blob = async (u, tipo) => { const r = await fetch(base + u); if (!r.ok && r.status) throw new Error(u); return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: tipo })); };
    try {
      const im = ['Fire_Blur', 'Particle_Hard', 'Particle_Soft', 'Smoke', 'Star']; const [w] = await Promise.all([blob('effekseer.wasm', 'application/wasm'), ...im.map(async n => { urls[`Texture/${n}.png`] = await blob(`Texture/${n}.png`, 'image/png'); })]);
      await new Promise((si, no) => effekseer.initRuntime(w, si, no)); const x = effekseer.createContext(); x.init(ren.getContext(), { instanceMaxCount: 4000, squareMaxCount: 8000 }); x.setRestorationOfStatesFlag(false);
      for (const n of ['explosion', 'fuego']) { const b = await (await fetch(base + n + '.efk')).arrayBuffer(); await new Promise((si, no) => { this.E[n] = x.loadEffect(b, 1, si, (m, p) => no(new Error(m + ' ' + p)), p => { const k = Object.keys(urls).find(q => p.endsWith(q)); return k ? urls[k] + '#.png' : p; }); }); }
      this.x = x; this.ren = ren;
    } catch (e) { console.warn('sin efectos', e.message); }
  },
  explotar(x, y, z, e = .5) { if (!this.x) return; const h = this.x.play(this.E.explosion, x, y, z); if (!h) return; h.setScale(e, e, e); h.setFrame(112); h.setAllColor(255, 104, 22, 255); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 3; mundo.part.nube(x + Math.cos(a) * .6, y + .4 + Math.random(), z + Math.sin(a) * .6, Math.cos(a) * v, 2.5 + Math.random() * 4, Math.sin(a) * v, 1.1, .5, 1.6 + Math.random() * 1.6, this.hollin); } this.vivo = 4; },
  limpiar() { if (this.x) this.x.stopAll(); this.F.clear(); this.vivo = 0; },
  // fuego pegado a un auto: se prende y se apaga solo según haga falta
  llama(a, clave, on, x, y, z, e, atras) {
    const k = a.nombre + clave; let h = this.F.get(k), nuevo = false; if (!on) { if (h) { h.h.stopRoot(); this.F.delete(k); } return; }
    if (!h || (h.t += this.dt) > h.d) { h?.h.stopRoot(); const q = this.x.play(this.E.fuego, 0, 0, 0); if (!q) return; q.setAllColor(255, 92, 16, 255); nuevo = true; this.F.set(k, h = { h: q, t: 0, d: atras ? .45 : .8 }); }
    const M = this.M ||= new THREE.Matrix4(), S = this.S ||= new THREE.Matrix4(); a.modelo.grupo.updateWorldMatrix(true, false); M.copy(a.modelo.grupo.matrixWorld).multiply(S.makeRotationX(atras ? -1.45 : 0).setPosition(x, y, z)).multiply(S.makeScale(e, atras ? e * 2.6 : e, e)); this.P.set(M.elements); h.h.setMatrix(this.P); if (nuevo) h.h.setFrame(atras ? 48 : 30); this.vivo = 2;
  },
  paso(dt, autos, yo) {
    if (!this.x || dt <= 0) return; this.dt = dt; for (const a of autos) {
      const c = a.clase.caja, cerca = Math.hypot(a.x - yo.x, a.z - yo.z) < 60 && a.modelo.grupo.visible, fuego = cerca && a.usando && esNafta(a.clase.id); for (const l of [-1, 1]) this.llama(a, 'T' + l, fuego, l * .2, c[1] * .3, -c[2] * .98, .19, true);
      const rotas = a.modelo.piezas.reduce((n, p) => n + (p.fuera ? 1 : 0), 0), mal = cerca && a.modelo.piezas.length > 2 && rotas >= a.modelo.piezas.length - 1; this.llama(a, 'M', mal && a.arde > 0, 0, c[1] * .7, c[2] * .55, .26);
      if (mal && !a.ardio) { a.ardio = true; a.arde = 7; } if (!rotas) a.ardio = false; if (a.arde > 0) a.arde -= dt; if (mal && Math.random() < dt * 14) mundo.part.nube(a.x + Math.sin(a.ang) * c[2] * .55, a.y + c[1], a.z + Math.cos(a.ang) * c[2] * .55, a.vx * .5, 1.8, a.vz * .5, .5, .3, 1.6, this.hollin);
    }
    this.vivo = (this.vivo || 0) - dt; if (this.vivo > 0) this.x.update(Math.min(3, dt * 60));
  },
  dibujar(cam) {
    if (!this.x || !(this.vivo > 0)) return; const r = this.ren, g = r.getContext(); this.x.setProjectionMatrix(cam.projectionMatrix.elements); this.x.setCameraMatrix(cam.matrixWorldInverse.elements); g.colorMask(true, true, true, false); this.x.draw(); const t = r.getRenderTarget(); r.resetState(); r.setRenderTarget(t); // un dibujo vacío, para que el suavizado de bordes tome también los efectos
    const ac = r.autoClear; r.autoClear = false; r.render(this.nada ||= new THREE.Scene(), cam); r.autoClear = ac;
  }
};
