// ZONAS GRANDES DEL MUNDO. Cada una es una región entera con su propio relieve, suelo y plantas, y se mezcla de a poco con la vecina.
// d < 0: adentro. Los bordes se ondulan con ruido para que no queden redondos.
const Bioma = (() => {
  const C = (x0, z0, x1, z1, r) => ({ x0, z0, x1, z1, r });
  const FORMA = {
    des: [C(960, 720, 1330, 1100, 420), C(560, 440, 820, 620, 225), C(1385, 260, 1400, 800, 250), C(232, 220, 400, 330, 78), C(400, 330, 560, 440, 110), C(1330, 1100, 1500, 1500, 330)],
    pan: [C(-640, 760, -600, 1010, 205), C(-640, 760, -860, 690, 130), C(-600, 1010, -960, 1010, 150), C(-208, 84, -208, 108, 74)],
    niv: [C(840, -850, 1390, -1390, 390), C(1120, -860, 1600, -900, 260), C(700, -1250, 1100, -1500, 260)],
    col: [C(-620, -20, -900, -90, 165), C(-900, -90, -1420, -190, 255)],
    bos: [C(-480, -450, -860, -860, 225), C(-860, -860, -1390, -1390, 330), C(-620, -900, -560, -1400, 260), C(340, -930, 470, -900, 130)]
  }, OND = { des: 46, pan: 34, niv: 60, col: 34, bos: 50 }, N = [ruido2B(101), ruido2B(57)], ZI = window.ZONAS_MENOS || 0, M = {};
  function ruido2B(sem) { let T; return (x, y) => { if (!T) { T = new Float32Array(65536); const r = azar(sem); for (let i = 0; i < 65536; i++) T[i] = r() * 2 - 1; } const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, q) => T[((q & 255) << 8) | (p & 255)]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }; }
  const dist = (k, x, z) => {
    let m = 1e9; for (const c of FORMA[k]) { const ax = c.x1 - c.x0, az = c.z1 - c.z0, t = clamp(((x - c.x0) * ax + (z - c.z0) * az) / (ax * ax + az * az || 1), 0, 1), d = Math.hypot(x - c.x0 - ax * t, z - c.z0 - az * t) - c.r; m = m > 1e8 ? d : Math.min(m, d) - Math.max(0, 90 - Math.abs(m - d)) ** 2 / 360; }
    if (m > 260 || m < -320) return m + ZI; const o = OND[k] * (k === 'pan' && Math.hypot(x + 208, z - 95) < 200 ? .3 : 1); return m + o * (N[0](x * .0062 + 3, z * .0062) + .45 * N[1](x * .019, z * .019 + 8)) + ZI;
  };
  // llanos hechos por la gente: cerca de ellos el campo se aplana de a poco
  const llano = (x, z) => Math.min(Math.max(Math.abs(x - CIUDAD.x) - CIUDAD.a, Math.abs(z - CIUDAD.z) - CIUDAD.b), Math.max(Math.abs(x - 100) - 190, Math.abs(z - 544) - 26), Math.max(Math.abs(x) - 372, Math.abs(z - 872) - 58), Math.max(Math.abs(x) - 196, Math.abs(z - 756) - 42), ...PUEBLOS.map(u => Math.max(Math.abs(x - u.x) - u.a, Math.abs(z - u.z) - u.b)));
  // puntos y recorridos de las actividades que van fuera de los caminos
  const claros = () => {
    const P = []; const pt = (q, r) => q && P.push([q[0], q[1], r]), tira = (r, an, cer) => { for (let i = 0; i < r.length - (cer ? 0 : 1); i++) { const a = r[i], b = r[(i + 1) % r.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let k = 0; k <= n; k++) pt([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)], an); } };
    if (typeof ACTIVIDADES !== 'undefined') for (const d of ACTIVIDADES) { pt([d.x, d.z], 8); pt(d.a, 9); pt(d.q, 9); for (const q of d.it || []) pt(q, 6); if (d.suelta) tira(d.r, 11, d.cerrada); }
    if (typeof CAJAS !== 'undefined') for (const c of [...CAJAS, ...CHASIS]) pt([c.x, c.z], 4); if (typeof PARTES_TORO !== 'undefined') for (const c of PARTES_TORO) pt([c.x, c.z], 4);
    const C = new Map(); for (const p of P) { const k = Math.floor(p[0] / 32) * 1000 + Math.floor(p[1] / 32); (C.get(k) || C.set(k, []).get(k)).push(p); }
    return (x, z, r) => { const i = Math.floor(x / 32), j = Math.floor(z / 32); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of C.get((i + a) * 1000 + j + b) || []) if (Math.hypot(p[0] - x, p[1] - z) < p[2] + r) return true; return false; };
  };
  return {
    claros, dist, llano, N, menos: ZI,
    // cuánto manda cada zona en el relieve (franja ancha) 
    peso: (k, x, z, an = 90) => 1 - suave(-an, an * .55, dist(k, x, z)),
    nieve: (x, z) => lerp(44, -16, 1 - suave(-120, 130, dist('niv', x, z))), // altura desde la que hay nieve: baja a medida que se entra en la zona fría
    // máscara liviana para el dibujo: seco, pantano, frío, bosque
    c: 6, mascara(W) { if (M.d) return M; const n = M.n = Math.round(W / this.c) + 1, d = M.d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * this.c - W / 2, z = j * this.c - W / 2, o = (j * n + i) * 4; d[o] = 255 * (1 - suave(-20, 190, dist('des', x, z))); d[o + 1] = 255 * (1 - suave(-30, 70, dist('pan', x, z))); d[o + 2] = 255 * (1 - suave(-120, 130, dist('niv', x, z))); d[o + 3] = 255 * (1 - suave(-60, 80, dist('bos', x, z))); } M.W = W; return M; },
    lee(x, z) { const n = M.n, o = (clamp(Math.round((z + M.W / 2) / this.c), 0, n - 1) * n + clamp(Math.round((x + M.W / 2) / this.c), 0, n - 1)) * 4, d = M.d; return [d[o] / 255, d[o + 1] / 255, d[o + 2] / 255, d[o + 3] / 255]; }
  };
})();
// lagunas playas y barriales del pantano
const LAG_P = [[-700, 800, 46], [-560, 880, 50], [-640, 970, 44], [-520, 1010, 38], [-740, 920, 40], [-820, 980, 48], [-950, 1030, 42], [-500, 800, 26], [-610, 1100, 42], [-880, 890, 26], [-760, 1080, 34]].map(([x, z, r]) => ({ n: 'El gran pantano', x, z, r, h: .55, pan: 1 }));
