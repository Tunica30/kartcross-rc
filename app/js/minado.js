// CÓMO SE SIENTE PICAR: los minerales que salen son cosas con peso que caen, rebotan y se juntan al pasar; el clic siempre pica lo que está en la mira,
// aunque haya cerca algo para levantar; y desde los ojos se ve la herramienta en la mano.
const Pz = {
  cen(o) { return [o % 280 + 2860.5, Math.floor(o / 78400) - 85.5, Math.floor(o % 78400 / 280) - 139.5]; },
  // un mineral que salta de la roca: se guarda solo cuando pasás cerca, si te entra
  sale(id, n, x, y, z) {
    const L = Pie.piso2 ||= []; for (let q = 0; q < n; q++) { const o = Obj3D.hacer(id, .3) || new THREE.Group(), a = Math.atan2(Pie.x - x, Pie.z - z) + (Math.random() - .5) * 1.2, v = .8 + Math.random() * 1.1; o.traverse(m => { m.castShadow = false; }); o.position.set(x, y, z); o.rotation.set(Math.random() * 6, Math.random() * 6, 0); mundo.esc.add(o); L.push({ i: id, n: 1, x, y, z, o, au: 1, t: 0, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 1.6 + Math.random() * 1.2, g: 6 + Math.random() * 5 }); } while (L.length > 90) L.shift().o.removeFromParent();
  },
  piso(b) { return Casa.suelo(b.x, b.z, b.y + .15); },
  entra(b) { return autoSel().c === 'tolva' && !Pie.empuja && Pie.lejosAuto() < 9 || Moch.entra(Pie.empuja ? hist.car.L : Moch.L, b.i, b.n); },
  paso(dt) {
    const L = Pie.piso2; if (!L?.length || !mundo) return; dt = Math.min(dt, .05); for (let q = L.length - 1; q >= 0; q--) {
      const b = L[q], mi = b.x > 2000; if (b.y === undefined) { b.y = b.o.position.y; b.vx = b.vz = 0; b.vy = 0; b.t = 0; } b.t += dt; if (b.h === undefined) { const u = b.o.userData; b.h = u.caja ? clamp(-u.caja.min.y * (u.e || 1) * .8, .05, .3) : .12; }
      if (b.au && Pie.on && Vida.v > 0 && b.t > .55) { const dx = Pie.x - b.x, dy = Pie.y + .9 - b.y, dz = Pie.z - b.z, d = Math.hypot(dx, dz); if (d < 1.9 && Math.abs(dy) < 2 && (b.im || (b.tE = (b.tE || 0) - dt) < 0)) { if (!b.im) { b.tE = .7; if (!this.entra(b)) { if (d < 1.2 && !(this.tL > 0)) { this.tL = 6; Pie.lleno(); } } else b.im = 1; } if (b.im) { const k = 1 - Math.exp(-11 * dt); b.x += dx * k; b.y += dy * k; b.z += dz * k; b.o.position.set(b.x, b.y, b.z); if (Math.hypot(dx, dy, dz) < .55) { b.o.removeFromParent(); L.splice(q, 1); Pie.dar(b.i, b.n); } continue; } } else b.im = 0; }
      if (b.qu) { if ((b.tq = (b.tq || 0) - dt) > 0) continue; b.tq = .12; const h = this.piso(b); if (Math.abs(h + b.h - b.y) < .04) continue; if (h + b.h > b.y && h + b.h - b.y < .6) { b.y = h + b.h; b.o.position.y = b.y; continue; } b.qu = 0; }
      b.vy -= 17 * dt; let x = b.x + b.vx * dt, z = b.z + b.vz * dt; if (mi) { if (Blq.lleno(x + Math.sign(b.vx) * .12, b.y, b.z)) { b.vx *= -.3; x = b.x; } if (Blq.lleno(b.x, b.y, z + Math.sign(b.vz) * .12)) { b.vz *= -.3; z = b.z; } if (b.vy > 0 && Blq.lleno(b.x, b.y + .15, b.z) && !Blq.lleno(b.x, b.y, b.z)) b.vy = 0; } b.x = x; b.z = z; const y0 = b.y; b.y += b.vy * dt; const h = this.piso({ x, z, y: y0 }) + b.h;
      if (b.y <= h) { b.y = h; if (b.vy < -1.6) { if (b.vy < -3 && Math.hypot(b.x - quien().x, b.z - quien().z) < 14) Gruta.son('golpe', b.x, b.z, .18); b.vy *= -.34; } else b.vy = 0; b.vx *= .55; b.vz *= .55; if (Math.hypot(b.vx, b.vz) < .12 && !b.vy) { b.vx = b.vz = 0; b.qu = 1; } if (mi && Cue.en(b.x, b.y, b.z)?.la) { mundo.part.chispas(b.x, b.y, b.z, 6, 0, 0); b.o.removeFromParent(); L.splice(q, 1); continue; } }
      if (!b.qu) { b.o.rotation.x += Math.hypot(b.vx, b.vz) * 2.2 * dt; b.o.rotation.z += b.vx * dt; } b.o.position.set(b.x, b.y, b.z);
    } this.tL = (this.tL || 0) - dt;
  },
  // lo que quedó sin nada que lo sostenga se cae: pedazos chicos de roca suelta con minerales y vetas sin piso
  sueltos(O) {
    const M = Blq.M, V = new Set(), sal = [], L = []; for (const o0 of O) for (const s of [1, -1, 280, -280, 78400, -78400]) {
      const a = o0 + s; if (V.has(a) || a < 0 || a >= M.length || Cue.ab(a)) continue; const C = [a], W = new Set(C); let ok = true; for (let q = 0; q < C.length && ok; q++) { if (M[C[q]] === 2 || M[C[q]] === 3) { ok = false; break; } for (const t of [1, -1, 280, -280, 78400, -78400]) { const b = C[q] + t; if (b < 0 || b >= M.length) { ok = false; break; } if (W.has(b) || Cue.ab(b)) continue; W.add(b); C.push(b); if (C.length > 16) { ok = false; break; } } } for (const c of W) V.add(c); if (!ok) continue;
      for (const c of C) { const i = c % 280, j = Math.floor(c % 78400 / 280), k = Math.floor(c / 78400); if (Blq.fijo(i, j, k)) { ok = false; break; } } if (!ok) continue; for (const c of C) { const i = c % 280, j = Math.floor(c % 78400 / 280), k = Math.floor(c / 78400); L.push([c, 0]); sal.push([c, Blq.mineral(i, j, k)]); }
    } if (!L.length) return; this.ya = true; Blq.hacer(L); this.ya = false; for (const [c, t] of sal) { const p = this.cen(c); Pie.saltan(...p, t ? Mina.COL[t] : '#8a8078', 1); this.sale(t || 'roca', 1, ...p); }
  },
  // desde los ojos: la herramienta en la mano, abajo a la derecha
  mano(p) {
    const q = p.enMano(), id = Pie.on && p.x > 2000 && Blq.ojo && !p.empuja && !p.g.visible && (p.act?.id || q?.i) || ''; if (this.es !== mundo.esc) { this.es = mundo.esc; this.vm = new THREE.Group(); this.es.add(this.vm); this.vi = ''; } const g = this.vm; if (id !== this.vi) { this.vi = id; g.clear(); const o = id && Obj3D.hacer(id, /^(pico|pala)/.test(id) ? .30 : .15); if (o) { o.traverse(m => { m.castShadow = false; }); g.add(o); this.ob = o; } } g.visible = !!id && !Cam1.no; if (!g.visible) return;
    const a = p.act, u = a && /golpe|cavar/.test(a.g) ? a.u : 0, h = u < .45 ? -.55 * sua(0, .45, u) : u < .68 ? lerp(-.55, 1.0, sua(.45, .68, u)) : lerp(1.0, 0, sua(.68, 1, u)), m = Math.sin(p.dpV = (p.dpV || 0) + (p.vel || 0) * .03) * .008; g.quaternion.copy(cam.quaternion); g.position.set(.27, -.20 + m - h * .04, -.56 - h * .05).applyQuaternion(cam.quaternion).add(cam.position); const o = this.ob; if (o) o.rotation.set(-.35 - h * .95, Math.PI / 2 - .25, .12, 'YXZ');
  },
}, Cam1 = { no: false };
{
  const ha = Blq.hacer; Blq.hacer = function (L) { const r = ha.call(this, L); if (r && !Pz.ya) { const O = L.filter(q => q[1] === 0).map(q => q[0]); if (O.length && O.length < 400) Pz.sueltos(O); } return r; };
  // una veta de las paredes que se queda sin roca abajo o atrás deja caer lo que tenía
  const ca = Blq.cambiar; Blq.cambiar = function (L) { const a = Mina.vet, C = ca.call(this, L); if (C.length && a) { Mina.vet = null; const B = new Set(Mina.vetas()); for (const q of a) if (!B.has(q) && Suelo.hay(q) && Math.hypot(q.x - Pie.x, q.z - Pie.z) < 7 && Pie.on && !Amigos.ap) { Suelo.sacar(q); Pz.sale(q.t, 2, q.x, q.y + .5, q.z); } } return C; };
  const ve = Mina.vetas; Mina.vetas = function () { if (this.vet) return this.vet; const L = ve.call(this); return this.vet = L.filter(q => { if (!Blq.cerca(q.x, q.z)) return true; let n = 0; for (let a = 0; a < 8; a++) if (Blq.lleno(q.x + Math.sin(a * .785) * .6, q.y + .6, q.z + Math.cos(a * .785) * .6)) n++; return n > 0 && Blq.lleno(q.x, q.y - .35, q.z); }); };
  // el clic es para picar lo que está en la mira; la E, para lo demás
  const bb = Blq.buscar; Blq.buscar = function (p, mete, he) { this.pc = null; return bb.call(this, p, (d, o) => { if (this.apunta() && !/^(Levantar|Abrir|Cerrar|No se puede cerrar|Sacar|Arreglar)/.test(o.t)) this.pc = o; mete(d, o); }, he); };
  const bu = Pie.buscar; Pie.buscar = function () { Blq.pc = null; const o = bu.call(this); if (!this.apr || !Mina.en(this.x) || this.empuja || !Blq.apunta() || !Blq.pc) return o; if (o?.rep && o.q && Math.abs(envolver(Math.atan2(o.q.x - this.x, o.q.z - this.z) - this.yaw)) < .4 && this.pit > -.35 && this.pit < .8) return o; return Blq.pc; };
  const mi = Pie.mirar; Pie.mirar = function (dt) { const a = this.apr && Mina.en(this.x) && Blq.apunta(); mi.call(this, dt); if (a && !this.apr && this.bt) { this.apr = true; if (this.act?.aire) this.act.dur = .5; } };
  $('lienzo').addEventListener('mousedown', e => { if (e.button === 0) Pie.bt = 1; }); addEventListener('mouseup', e => { if (e.button === 0) Pie.bt = 0; }); addEventListener('blur', () => { Pie.bt = 0; });
  // si en la mira justo no hay nada a mano, busca el bloque más cercano alrededor de la mira
  const mr = Blq.mira; Blq.mira = function (p) { const r = mr.call(this, p); if (r) return r; const y = p.yaw, t = p.pit; let m = null; for (const d of [.16, .32]) { for (let a = 0; a < 8 && !m; a++) { p.yaw = y + Math.sin(a * .785) * d; p.pit = t + Math.cos(a * .785) * d; m = mr.call(this, p); } if (m) break; } p.yaw = y; p.pit = t; return m; };
  const so = Pie.soltarEn; Pie.soltarEn = function (it, x, z) { so.call(this, it, x, z); const b = this.piso2?.[this.piso2.length - 1]; if (b && Mina.en(x)) b.o.position.y = Casa.suelo(x, z, this.y) + .3; };
  const cm = Blq.camara; Blq.camara = function (p, dt, s) { cm.call(this, p, dt, s); Pz.mano(p); };
  const ap = AV.paso; AV.paso = function (dt, m) { Pz.paso(dt); if (Pz.vm?.visible && !(Pie.on && Pie.x > 2000)) Pz.vm.visible = false; return ap.call(this, dt, m); };
}
