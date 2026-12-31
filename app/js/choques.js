// CHOQUES: la chapa se hunde donde pegás, el auto puede dar tumbos y los golpes fuertes se ven en cámara lenta.
const N_AB = 6, ABOLLA_GLSL = {
  vp: `uniform vec4 uAbP[${N_AB}],uAbD[${N_AB}];varying float vAb;`,
  v: `vAb=0.;for(int i=0;i<${N_AB};i++){float q=uAbP[i].w;if(q>.004){float d=length(position-uAbP[i].xyz)/uAbD[i].w,w=exp(-d*d*1.7);w*=.82+.34*sin(position.x*13.+position.y*17.+float(i))*sin(position.z*15.-position.y*11.);transformed+=uAbD[i].xyz*q*w;vAb+=q*w*4.5;}}vAb=min(vAb,1.);`,
  fp: 'varying float vAb;',
  color: 'if(vAb>.04){float rq=smoothstep(.50,.66,texture2D(tRuido,vec2(vOb.z*.35+vOb.x*.3,vOb.y*2.7+vOb.x)).r+vAb*.16)*smoothstep(.12,.55,vAb);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.22*vAb),vec3(.33,.33,.34),rq*.75);}',
  normal: 'if(vAb>.04){vec3 pf=-vViewPosition,gf=normalize(cross(dFdx(pf),dFdy(pf)));gf*=sign(dot(gf,normal)+1e-5);normal=normalize(mix(normal,gf,smoothstep(.04,.40,vAb)*.8));}'
};
const Abolla = {
  uniformes: () => ({ uAbP: { value: Array.from({ length: N_AB }, () => new THREE.Vector4()) }, uAbD: { value: Array.from({ length: N_AB }, () => new THREE.Vector4(0, 0, 0, 1)) } }),
  // lista de abolladuras [x, y, z, dx, dy, dz, hondo, radio], en medidas del auto
  poner(m, l = []) { m.ab = l; for (let i = 0; i < N_AB; i++) { const q = l[i]; m.uAb.uAbP.value[i].set(...(q ? [q[0], q[1], q[2], q[6]] : [0, 0, 0, 0])); m.uAb.uAbD.value[i].set(...(q ? [q[3], q[4], q[5], q[7]] : [0, 0, 0, 1])); } },
  sumar(m, q) { const l = m.ab.slice(), c = l.find(o => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) < .45); if (c) { const n = c.slice(); n[6] = Math.min(.30, n[6] + q[6] * .6); l[l.indexOf(c)] = n; } else if (l.length < N_AB) l.push(q); else { let k = 0; l.forEach((o, i) => { if (o[6] < l[k][6]) k = i; }); if (l[k][6] < q[6]) l[k] = q; } this.poner(m, l.map(o => o.map(v => Math.round(v * 1000) / 1000))); },
  // dónde y cuánto se hunde con un golpe de fuerza f que vino desde (gx, gz)
  de(a, f, gx, gz) { const s = Math.sin(a.ang), c = Math.cos(a.ang), la = gx * c - gz * s, ad = gx * s + gz * c, [W, , L] = a.clase.caja, t = 1 / Math.max(Math.abs(la) / (W * .84), Math.abs(ad) / (L * .95), .1); return [la * t, .42 + Math.random() * .34, ad * t, -la, -.12, -ad, clamp((f - 3) * .017, .02, .24), .42 + Math.min(.3, f * .014)]; },
  techo(a, lado) { return [lado * a.clase.caja[0] * .35 * Math.random(), (a.clase.techo || 1.2) * .96, (Math.random() - .5) * .7, 0, -1, 0, .05 + Math.random() * .08, .5]; },
  hondo: h => (h.ab || []).reduce((s, q) => s + q[6], 0)
};
const Choque = {
  lenta: 0, espera: 0, zoom: 0,
  // de cada golpe del cuadro: abolla, tira vidrios y a veces lo hace volcar
  golpe(a, cerca) {
    const f = a.golpe, gx = a.gx || 0, gz = a.gz || 0; if (estado === 'largada' || !(gx || gz)) return; const n = autos.indexOf(a), t = cinta ? cinta.t : 0;
    if (op.roturas && f > 4) { const q = Abolla.de(a, f, gx, gz); this.marca(a, q); cinta?.ev.push({ t, a: n, ab: q }); }
    if (cerca && f > 7) this.restos(a, f, gx, gz);
    const la = gx * Math.cos(a.ang) - gz * Math.sin(a.ang); if (f > 12 && !(op.vuelcos === 1) && !a.tum && !a.fin && (Math.abs(la) > .3 || f > 17) && reloj - (a.tumU ?? -99) > 12 && a.medio !== 'agua' && !loco) this.volcar(a, f, la);
    else if (a === yo && f > 11) this.lento(.7);
  },
  marca(a, q) { Abolla.sumar(a.modelo, q); if (AV.on && a === yo) autoSel().ab = a.modelo.ab; },
  restos(a, f, gx, gz) { const P = mundo.part, x = a.x + gx * 1.1, z = a.z + gz * 1.1, y = a.y + .55, J = k => (Math.random() - .5) * k, v = this.cV ||= new THREE.Color('#cfe8ef'), p = this.cP ||= new THREE.Color(); p.set(a.d.a); for (let i = Math.min(16, f * .8); i > 0; i--) P.terron(x + J(.4), y + J(.4), z + J(.4), a.vx * .5 - gx * 2 + J(6), 2 + Math.random() * 5, a.vz * .5 - gz * 2 + J(6), .22 + Math.random() * .35, i % 2 ? v : p, false); P.chispas(x, y, z, Math.min(50, f * 3), a.vx * .6, a.vz * .6); },
  lento(d) { if (op.lenta === 1 || this.espera > 0) return; this.lenta = d; this.espera = 9; },
  // el tiempo se estira un instante y vuelve solo; d es tiempo real
  tiempo(d) { this.espera -= d; if (this.lenta <= 0 || estado !== 'carrera') { this.lenta = 0; this.zoom *= Math.exp(-4 * d); return d; } this.lenta -= d; const k = lerp(.24, 1, suave(.3, 0, this.lenta)); this.zoom += (1 - this.zoom) * Math.min(1, 6 * d); return d * k; },
  volcar(a, f, la) {
    const n = f > 21 ? 2 : 1; a.tum = { t: 0, d: .30 + n * .72, n, s: la > 0 ? 1 : -1, q: 0 }; a.vy = Math.max(a.vy, 4.5 + f * .12); a.tumU = reloj; if (a === yo) { this.lento(1.1); cartel('¡Vuelco!', 1.6, 'aviso'); }
  },
  // en cada paso de la física: mientras da tumbos no responde
  frenar(a, dt) { if (!a.tum) return; Object.assign(a.ctl, { gas: 0, freno: 0, giro: 0, mano: 0, turbo: false }); const k = Math.exp(-1.1 * dt); a.vx *= k; a.vz *= k; a.w *= Math.exp(-3 * dt); },
  paso(a, dt, cerca) {
    const T = a.tum; if (!T) return; T.t += dt; const u = Math.min(1, T.t / T.d), e = 1 - (1 - u) ** 1.7; a.tumA = T.s * e * T.n * Math.PI * 2; const q = Math.floor(e * T.n * 4 + .5);
    if (q > T.q) { T.q = q; if (q % 4) { const sx = Math.cos(a.ang) * -T.s * .8, sz = Math.sin(a.ang) * T.s * .8; mundo.estallar(a.x + sx, a.y, a.z + sz, 9, 4); mundo.part.chispas(a.x + sx, a.y + .2, a.z + sz, 18, a.vx, a.vz); if (cerca) Sonido.golpe((9 - q) * cerca, q % 2 === 0); if (a === yo) sacude = Math.max(sacude, 2.4); if (op.roturas && q % 4 === 2) { const c = Abolla.techo(a, T.s); this.marca(a, c); cinta?.ev.push({ t: cinta.t, a: autos.indexOf(a), ab: c }); } } }
    if (u >= 1) { a.tum = null; a.tumA = 0; a.vy = Math.min(a.vy, 0); if (cerca) Sonido.golpe(5 * cerca, true); if (a === yo) Est.suma?.('vuelcos'); }
  },
  // gira la figura alrededor del centro del auto, apoyada siempre en el piso
  girar(a, m) { const A = a.tumA, s = Math.sin(A), c = Math.cos(A), h = .5, W = a.clase.caja[0] * .8, H = a.clase.techo || 1.2, sube = h - c * h + Math.abs(s) * Math.max(0, W - h) + Math.max(0, -c) * Math.max(0, H - 2 * h); m.rotation.z += A; m.position.x += Math.cos(a.ang) * s * h; m.position.z -= Math.sin(a.ang) * s * h; m.position.y += sube; },
  limpiar() { this.lenta = this.zoom = 0; for (const a of autos) { a.tum = null; a.tumA = 0; a.tumU = null; } }
};
