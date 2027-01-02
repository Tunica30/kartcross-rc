// GOLPES: qué pasa cuando el auto toca algo. Los choques empujan en el punto donde pegan (si es una punta, el auto gira)
// y los fuertes sueltan al auto como un cuerpo rígido: se levanta de cola, se inclina o vuelca según la física, nunca con una pirueta armada.
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _e1 = new THREE.Euler(0, 0, 0, 'YXZ'), ARRIBA = new THREE.Vector3(0, 1, 0);
const Golpe = {
  suelto: true, // con los vuelcos apagados en Opciones, el auto queda siempre sobre las ruedas
  medidas(a) { return a.med ||= (() => { const c = a.clase, r = c.ruedas, H = c.techo || 1.2, hw = Math.max(r[0][0], r[2][0]) + .16, hl = Math.max(c.caja[2] * .92, r[0][2] + .3), hc = .22 * H + .2; return { hw, hl, H, hc, ix: ((H * H + 4 * hl * hl) / 12) * .9, iy: ((hw * hw + hl * hl) / 3) * .8, iz: ((H * H + 4 * hw * hw) / 12) * 1.05 }; })(); },
  // impulso contra algo quieto. n: hacia el obstáculo. r: dónde pega, medido desde el centro del auto. e: rebote. tope: lo que aguanta el obstáculo antes de ceder
  contra(a, nx, nz, rx, rz, e = .12, tope = 1e9, alto = .42) {
    const m = this.medidas(a), px = a.vx + a.w * rz, pz = a.vz - a.w * rx, vn = px * nx + pz * nz; if (vn <= 0) return 0; const br = rz * nx - rx * nz, K = 1 + br * br / m.iy, j = Math.min((1 + e) * vn / K, tope / a.clase.masa);
    // raspa de costado: frena un poco lo que va a lo largo de la pared
    const tx = -nz, tz = nx, vt = px * tx + pz * tz, bt = rz * tx - rx * tz, jt = clamp(-vt / (1 + bt * bt / m.iy), -.22 * j, .22 * j), Jx = -nx * j + tx * jt, Jz = -nz * j + tz * jt;
    this.empuje(a, Jx, Jz, rx, rz, alto, vn); return j;
  },
  // aplica un impulso (por unidad de peso) y anota el golpe
  empuje(a, Jx, Jz, rx, rz, alto, vn) {
    const m = this.medidas(a), suave_ = a.humano && a.facil && !a.tum ? .6 : 1; a.vx += Jx; a.vz += Jz; const dw = (rz * Jx - rx * Jz) / m.iy * suave_, f = Math.hypot(Jx, Jz) / 1.12;
    if (f > 1.6 && vn > 2) { const l = Math.hypot(Jx, Jz) || 1; if (f > a.golpe) { a.gx = -Jx / l; a.gz = -Jz / l; a.golpe = f; } }
    if (!a.tum && f > 8.5 && this.suelto && a.medio !== 'agua' && !(typeof loco !== 'undefined' && loco)) this.soltar(a);
    if (a.tum) { const fre = Math.abs(Jx * Math.sin(a.ang) + Jz * Math.cos(a.ang)) / (Math.hypot(Jx, Jz) || 1); if (fre > .7) alto = Math.min(alto, m.hc - .3); _v1.set(rx, alto - m.hc, rz); // de frente se aplasta la trompa y se levanta la cola
      this.girar(a, _v1, _v2.set(Jx, 0, Jz)); } else a.w = clamp(a.w + dw, -7, 7);
  },
  // de auto común a cuerpo suelto, sin saltos: sigue como venía
  soltar(a) { const T = a.tum = { q: new THREE.Quaternion().setFromEuler(_e1.set(a.cab, a.ang, a.rol)), w: new THREE.Vector3(0, a.w, 0), t: 0, quieto: 0, firme: 0, vueltas: 0 }; a.tumA = 1; T.y = a.y; return T; },
  girar(a, r, J) { const m = this.medidas(a), T = a.tum, t = _v3.crossVectors(r, J).applyQuaternion(_q1.copy(T.q).invert()); t.set(t.x / m.ix, t.y / m.iy, t.z / m.iz).applyQuaternion(T.q); T.w.add(t); const l = T.w.length(); if (l > 11) T.w.multiplyScalar(11 / l); },
  puntos(a) { return a.pun ||= (() => { const { hw, hl, H, hc } = this.medidas(a), r = a.clase.ruedas; return [...r.map(q => [q[0], -hc, q[2], 1]), ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].flatMap(([s, z]) => [[s * hw * .85, .34 - hc, z * hl, 0], [s * hw * .9, .55 * H - hc, z * hl * .55, 0], [s * hw * .52, H - hc, z * hl * .26 - .1, 0]])]; })(); },
  // un paso del cuerpo suelto. a.x, a.z: centro; a.y: altura del piso del auto como si estuviera derecho
  paso(a, dt) {
    const T = a.tum, m = this.medidas(a), g = a.F.gravedad, AS = (x, z) => a.pista.altura(x, z) + (a.zona ? a.zona.apoyo(x, z) : 0), AL = Obr.n && a.pista.abierto && Obr.cercanos(a.x, a.z).length ? Obr.suelo(a, null, AS) : AS; T.t += dt; a.vy -= g * dt;
    a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; const wl = T.w.length(); if (wl > 1e-5) T.q.premultiply(_q1.setFromAxisAngle(_v1.copy(T.w).multiplyScalar(1 / wl), wl * dt)).normalize();
    let rue = 0, toca = 0, fue = 0; const gr = this._g ||= { x: 0, z: 0 }, up = _v1.copy(ARRIBA).applyQuaternion(T.q).y, cy = a.y + m.hc;
    const h0 = AL(a.x, a.z), e = .3, gx = clamp((AL(a.x + e, a.z) - AL(a.x - e, a.z)) / .6, -3, 3), gz = clamp((AL(a.x, a.z + e) - AL(a.x, a.z - e)) / .6, -3, 3), nl = 1 / Math.sqrt(1 + gx * gx + gz * gz), N = this._n ||= new THREE.Vector3(); N.set(-gx * nl, nl, -gz * nl);
    const fx = this._f ||= new THREE.Vector3(), R = this._r ||= new THREE.Vector3(), Q = this._t ||= new THREE.Vector3(), J = this._j ||= new THREE.Vector3(); fx.set(0, 0, 1).applyQuaternion(T.q); let hondo = 0;
    for (const p of this.puntos(a)) {
      R.set(p[0], p[1], p[2]).applyQuaternion(T.q); const d = (AL(a.x + R.x, a.z + R.z) - cy - R.y) * nl; if (d <= -.02) continue; if (p[3]) rue++; toca++; if (d > hondo) hondo = d;
      const vx = a.vx + T.w.y * R.z - T.w.z * R.y, vy = a.vy + T.w.z * R.x - T.w.x * R.z, vz = a.vz + T.w.x * R.y - T.w.y * R.x, un = vx * N.x + vy * N.y + vz * N.z, bias = Math.min(2.2, Math.max(0, d - .015) * 26); if (un >= bias) continue;
      const kn = 1 + this.inv(a, R, N), jn = (bias - un * (un < -3 ? p[3] ? 1.08 : 1.2 : 1)) / kn; if (un < -fue) fue = -un; J.copy(N).multiplyScalar(jn);
      // roce: las ruedas ruedan para adelante y agarran de costado; la chapa raspa
      Q.set(vx - un * N.x, vy - un * N.y, vz - un * N.z); let mu = .5; if (p[3] && up > .3) { const ad = Q.dot(fx); Q.addScaledVector(fx, -ad * .985); mu = .85; } const vt = Q.length(); if (vt > 1e-3) { Q.multiplyScalar(1 / vt); J.addScaledVector(Q, -Math.min(mu * jn, vt / (1 + this.inv(a, R, Q)))); }
      a.vx += J.x; a.vy += J.y; a.vz += J.z; this.girar(a, R, J);
    }
    if (hondo > .25) a.y += (hondo - .25) * .5; if (fue > 6) a.aterriza = Math.max(a.aterriza, fue * .8); T.toca = toca; T.fue = Math.max(T.fue || 0, toca && !rue ? fue : 0);
    if (a.humano && a.facil && up > .1 && up < .98) { _v2.crossVectors(_v1.set(0, 1, 0).applyQuaternion(T.q), ARRIBA); T.w.addScaledVector(_v2, 9 * dt); } T.w.multiplyScalar(Math.exp(-(toca ? 1.1 : .25) * dt));
    // aceite de campo: agua y barro lo frenan
    if (a.zona && toca) { const k = Math.exp(-1.6 * dt); a.vx *= k; a.vz *= k; }
    this.angulos(a); if (up < .2 && !T.dado) { T.dado = 1; } const v = Math.hypot(a.vx, a.vy, a.vz), w = T.w.length();
    // ¿ya está de nuevo sobre las ruedas?
    T.firme = up > .8 && rue >= 3 && w < 2.6 && Math.abs(a.vy) < 3.5 ? T.firme + dt : 0; if (T.firme > .05 && T.t > .12) return this.volver(a);
    if (T.para !== undefined) { // quedó dado vuelta: la mano lo endereza
      T.para += dt; const u = suave(0, .75, T.para); T.q.slerpQuaternions(T.q0, T.q1, u); a.y = lerp(T.y0, h0 + .02, u) + Math.sin(u * Math.PI) * .75; a.vx = a.vy = a.vz = 0; T.w.set(0, 0, 0); this.angulos(a); if (T.para > .78) this.volver(a); return;
    }
    T.quieto = v < 1.6 && w < 1.4 ? T.quieto + dt : 0; if (T.quieto > .55 || T.t > 6) { T.para = 0; T.y0 = a.y; T.q0 = T.q.clone(); T.q1 = new THREE.Quaternion().setFromEuler(_e1.set(0, a.ang, 0)); }
  },
  inv(a, r, n) { const m = this.medidas(a), t = _v2.crossVectors(r, n).applyQuaternion(_q1.copy(a.tum.q).invert()); return t.x * t.x / m.ix + t.y * t.y / m.iy + t.z * t.z / m.iz; },
  angulos(a) { const E = _e1.setFromQuaternion(a.tum.q, 'YXZ'); a.cab = E.x; a.rol = E.z; a.ang = a.ang + envolver(E.y - a.ang); a.w = a.tum.w.y; a.vel = a.vx * Math.sin(a.ang) + a.vz * Math.cos(a.ang); a.lado = a.vx * Math.cos(a.ang) - a.vz * Math.sin(a.ang); a.derrape = 0; a.patina = 0; a.piso = a.tum.toca > 0; a.aire = a.piso ? 0 : a.aire + 1 / 240; },
  volver(a) { const T = a.tum; a.sp.vr += clamp(T.w.dot(_v1.set(Math.sin(a.ang), 0, Math.cos(a.ang))) * .3, -2, 2); a.sp.vy -= .5; a.giraT = a.giraD = a.vel; a.w = clamp(T.w.y, -3, 3); a.vy = 0; a.tum = null; a.tumA = 0; a.tumU = T.dado ? 1 : 0; a.piso = true; a.aire = 0; a.vsA = 0; a.carga = 1; a.acel = a.acelL = 0; },
  // el dibujo gira alrededor del centro de peso
  poner(a, m) { const hc = this.medidas(a).hc; _v1.set(0, hc, 0).applyQuaternion(m.quaternion); m.position.set(a.x - _v1.x, a.y + hc - _v1.y, a.z - _v1.z); },

  // caja del auto contra un círculo (árbol, poste, piedra, pedazo de pared)
  circulo(a, f, abre) {
    const m = this.medidas(a), s = Math.sin(a.ang), c = Math.cos(a.ang), dx = f.x - a.x, dz = f.z - a.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) > m.hw + f.r || Math.abs(lz) > m.hl + f.r) return;
    let px = clamp(lx, -m.hw, m.hw), pz = clamp(lz, -m.hl, m.hl), nx = lx - px, nz = lz - pz, d = Math.hypot(nx, nz), ex; if (d > 1e-4) { if (d >= f.r) return; nx /= d; nz /= d; ex = f.r - d; } else if (m.hl - Math.abs(lz) < m.hw - Math.abs(lx)) { nx = 0; nz = Math.sign(lz) || 1; ex = m.hl - Math.abs(lz) + f.r; pz = nz * m.hl; } else { nz = 0; nx = Math.sign(lx) || 1; ex = m.hw - Math.abs(lx) + f.r; px = nx * m.hw; }
    const Nx = nx * c + nz * s, Nz = -nx * s + nz * c, rx = px * c + pz * s, rz = -px * s + pz * c, vn = (a.vx + a.w * rz) * Nx + (a.vz - a.w * rx) * Nz;
    if (f.fuerza) { if (vn > 0) { const M = a.clase.masa, j = this.contra(a, Nx, Nz, rx, rz, .08, f.fuerza, f.alto || .5); abre(f, Nx, Nz, j * M, vn, M); } if (f.roto) return; }
    else this.contra(a, Nx, Nz, rx, rz, f.reb ?? .14, 1e9, .4); a.x -= Nx * ex; a.z -= Nz * ex; a.lat = Math.sign(nx) || 1;
  },
  // barranca o pared de tierra: si lo que hay adelante es casi recto, no se trepa, se choca. Lo inclinado lo resuelve la tracción (auto.js)
  pared(a) { if (a.izado) return; // lo sube el malacate
    const v = Math.hypot(a.vx, a.vz); if (v < .4) return; const m = this.medidas(a), ux = a.vx / v, uz = a.vz / v, s = Math.sin(a.ang), c = Math.cos(a.ang), ad = ux * s + uz * c, la = ux * c - uz * s, t = Math.min(m.hl / Math.max(.05, Math.abs(ad)), m.hw / Math.max(.05, Math.abs(la))), A = a.pista.altura;
    for (const k of [0, 1, -1]) { // al medio y en las dos puntas
      const lx = clamp(la * t + (k && Math.abs(ad) > .5 ? k * m.hw * .85 : 0), -m.hw, m.hw), lz = clamp(ad * t + (k && Math.abs(ad) <= .5 ? k * m.hl * .85 : 0), -m.hl, m.hl), rx = lx * c + lz * s, rz = -lx * s + lz * c, x = a.x + rx, z = a.z + rz, h = A(x, z) - a.y; if (h < .5) continue;
      const gx = (A(x + .5, z) - A(x - .5, z)), gz = (A(x, z + .5) - A(x, z - .5)), G = Math.hypot(gx, gz); if (G < 1.8) continue; const base = h - Math.abs((a.cuesta?.[0] || 0) * rx + (a.cuesta?.[1] || 0) * rz); if (base < .32) continue; if (a.pista.abierto && Tierra.on && Tierra.tipo(x, z) === 1) { const V = Tierra.empuja(x + ux * .2, z + uz * .2, ux, uz, m.hw * .75, a.y + .22 + Math.max(0, (a.cuesta?.[0] || 0) * rx + (a.cuesta?.[1] || 0) * rz)); if (V > 0) { const q = Math.min(.12, V * .5 / (a.clase.masa || 1)); a.vx *= 1 - q; a.vz *= 1 - q; if (V > .15 && v > 6) a.arenazo = Math.min(1, (a.arenazo || 0) + V * .5); } continue; } const nx = gx / G, nz = gz / G, q = suave(1.8, 2.7, G), vn = (a.vx + a.w * rz) * nx + (a.vz - a.w * rx) * nz; if (vn <= 0) continue;
      const vy = a.vy; this.contra(a, nx, nz, rx, rz, .1, q > .98 ? 1e9 : a.clase.masa * vn * q, .4); a.vy = Math.min(vy, 2.5); const ex = Math.min(.12, (h - .45) / G * .5) * q; if (ex > 0) { a.x -= nx * ex; a.z -= nz * ex; } a.lat = Math.sign(lx) || 1;
    }
  }
};
// lo que se rompe: cuánto aguanta un árbol según su tamaño, o un poste
const fuerzaArbol = e => 46 * Math.pow(e / .9, 4.6), FUERZA_POSTE = 17;
