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
    if (a === yo && f > 13) this.lento(.7);
  },
  marca(a, q) { Abolla.sumar(a.modelo, q); if (AV.on && a === yo) autoSel().ab = a.modelo.ab; },
  restos(a, f, gx, gz) { const P = mundo.part, x = a.x + gx * 1.1, z = a.z + gz * 1.1, y = a.y + .55, J = k => (Math.random() - .5) * k, v = this.cV ||= new THREE.Color('#cfe8ef'), p = this.cP ||= new THREE.Color(); p.set(a.d.a); for (let i = Math.min(16, f * .8); i > 0; i--) P.terron(x + J(.4), y + J(.4), z + J(.4), a.vx * .5 - gx * 2 + J(6), 2 + Math.random() * 5, a.vz * .5 - gz * 2 + J(6), .22 + Math.random() * .35, i % 2 ? v : p, false); P.chispas(x, y, z, Math.min(50, f * 3), a.vx * .6, a.vz * .6); },
  lento(d) { if (op.lenta === 1 || this.espera > 0) return; this.lenta = d; this.espera = 9; },
  // el tiempo se estira un instante y vuelve solo; d es tiempo real
  tiempo(d) { this.espera -= d; if (this.lenta <= 0 || estado !== 'carrera') { this.lenta = 0; this.zoom *= Math.exp(-4 * d); return d; } this.lenta -= d; const k = lerp(.24, 1, suave(.3, 0, this.lenta)); this.zoom += (1 - this.zoom) * Math.min(1, 6 * d); return d * k; },
  // mientras el auto está suelto no responde
  frenar(a) { if (a.tum) Object.assign(a.ctl, { gas: 0, freno: 0, giro: 0, mano: 0, turbo: false }); },
  // lo que se ve y se oye cuando rueda por el piso; el movimiento lo hace golpes.js
  paso(a, dt, cerca) {
    const T = a.tum; if (!T) { if (a.tumU === 1) { a.tumU = 0; if (a === yo) Est.suma?.('vuelcos'); } return; } if (T.dado === 1) { T.dado = 2; if (a === yo) { this.lento(1.1); cartel('¡Vuelco!', 1.6, 'aviso'); } }
    T.son = (T.son || 0) - dt; const v = Math.hypot(a.vx, a.vz); if (T.fue > 2.5 && T.son <= 0) { T.son = .13; mundo.estallar(a.x, a.y, a.z, 7, 4); mundo.part.chispas(a.x, a.y + .25, a.z, Math.min(30, T.fue * 3), a.vx, a.vz); if (cerca) Sonido.golpe(Math.min(9, T.fue) * cerca, false); if (a === yo) sacude = Math.max(sacude, Math.min(2.6, T.fue * .3)); if (op.roturas && Math.abs(a.rol) > 1.9 && T.fue > 4) { const c = Abolla.techo(a, a.rol > 0 ? 1 : -1); this.marca(a, c); cinta?.ev.push({ t: cinta.t, a: autos.indexOf(a), ab: c }); } }
    T.fue = 0; if (T.toca && Math.abs(a.rol) > 1.2 && v > 4 && Math.random() < dt * 30) mundo.part.chispas(a.x, a.y + .1, a.z, 5, a.vx * .7, a.vz * .7);
  },
  limpiar() { this.lenta = this.zoom = 0; for (const a of autos) { a.tum = null; a.tumA = 0; a.tumU = null; } }
};
