// TIERRA NUEVA: el anillo que rodea al mapa viejo. Autopista asfaltada, dos pueblos, lago con isla, cumbres y una meseta.
// Lo viejo (2160 x 2160) queda donde estaba: acá solo hay cosas de afuera y los ramales que lo unen.
const VIEJO = 2160;
const PUEBLOS = [{ id: 'este', n: 'Los Talas', x: 1385, z: 180, a: 100, b: 92, h: 3.2, s: 1 }, { id: 'oeste', n: 'Piedra Mansa', x: -1385, z: -180, a: 100, b: 92, h: 3.2, s: -1 }];
// lugares a los que no llega ningún camino: se sube trepando o haciendo una rampa
const CUMBRES = [{ n: 'Los gemelos', x: -1385, z: -1385, h: 150, r: 205 }, { n: 'El centinela', x: 1390, z: -1385, h: 128, r: 190 }], MESETA = { n: 'La meseta', x: -1385, z: 1375, r: 128, h: 33 };
const LAGOS_N = [{ n: 'El lago hondo', x: 1375, z: 1365, r: 126, h: 11, isla: 30, sola: true }];
const AUTOPISTA = [[-40, -1190], [380, -1196], [800, -1212], [1110, -1120], [1222, -820], [1262, -420], [1262, -60], [1262, 180], [1262, 440], [1236, 800], [1112, 1092], [800, 1190], [395, 1168], [0, 1160], [-420, 1176], [-800, 1196], [-1112, 1100], [-1226, 800], [-1262, 430], [-1262, 60], [-1262, -180], [-1262, -440], [-1222, -830], [-1092, -1108], [-760, -1206], [-380, -1196]];
// an: medio ancho del asfalto
const RUTAS_N = [
  { n: 'Autopista', p: AUTOPISTA, an: 7.4, cerrado: true },
  { n: 'Acceso a la ciudad', p: [[-12, -800], [-12, -850], [-18, -960], [-38, -1080], [-40, -1190]], an: 5.4 },
  { n: 'Acceso al aeropuerto', p: [[352, 862], [384, 905], [395, 990], [395, 1080], [395, 1168]], an: 5.4 },
  ...PUEBLOS.flatMap(u => { const s = u.s, X = u.x - s * 123; return [
    { n: 'Calle mayor de ' + u.n, p: [[X, u.z], [u.x - s * 60, u.z], [u.x, u.z], [u.x + s * 78, u.z]], an: 4.6, pueblo: u.id },
    ...[-46, 14, 68].map((d, i) => ({ n: ['Calle del molino', 'Calle de la plaza', 'Calle del fondo'][i], p: [[u.x + s * d, u.z - 70], [u.x + s * d, u.z], [u.x + s * d, u.z + 70]], an: 4.2, pueblo: u.id }))]; }),
  { n: 'Camino del este viejo', p: [[900, -270], [990, -300], [1090, -290], [1180, -330], [1262, -420]] },
  { n: 'Camino del oeste viejo', p: [[-890, -300], [-980, -330], [-1090, -310], [-1180, -360], [-1262, -440]] },
  { n: 'Bajada al lago hondo', p: [[1236, 800], [1300, 880], [1330, 980], [1340, 1080], [1330, 1150]] },
  { n: 'Picada de la meseta', p: [[-1226, 800], [-1310, 890], [-1350, 990], [-1380, 1090], [-1385, 1190]] },
  { n: 'Senda de los gemelos', p: [[-1222, -830], [-1310, -900], [-1350, -1000], [-1370, -1100], [-1380, -1150]] }
];
const COMARCAS_N = [...PUEBLOS.map(u => ({ n: u.n, x: u.x, z: u.z, r: 130 })), ...CUMBRES.map(c => ({ n: c.n, x: c.x, z: c.z, r: c.r })), { n: 'La meseta', x: MESETA.x, z: MESETA.z, r: 170 }, { n: 'El lago hondo', x: 1375, z: 1365, r: 200 }];
const enPueblo = (x, z, mas = 0) => PUEBLOS.some(u => Math.abs(x - u.x) < u.a + mas && Math.abs(z - u.z) < u.b + mas);

// relieve de la tierra nueva. H = herramientas de ruido del campo
function relieveNuevo(x, z, y, { n1, n2, n3, cresta }) {
  if (Math.max(Math.abs(x), Math.abs(z)) < 1085) return y;
  for (const c of CUMBRES) { const d = Math.hypot(x - c.x, z - c.z); if (d > c.r * 1.25) continue; const w = d + 22 * n1(x * .014 + c.h, z * .014) * suave(20, 90, d), C = 1 - suave(12, c.r, w); if (C <= 0) continue; let q = C ** 1.12 * (c.h + 46 * (cresta(x + c.h, z, .012) - .45) * suave(16, 80, d)); const e = Math.round(q / 15) * 15; q = lerp(q, e + (q - e) * .3, .62 * suave(4, 20, q) * (1 - suave(.8, 1, C))); if (d < 26) q = lerp(c.h, q, suave(13, 26, d)); y += q; }
  const m = Math.hypot(x - MESETA.x, z - MESETA.z); if (m < 190) { const w = m + 16 * n1(x * .025, z * .025) + 3 * n2(x * .11, z * .11), f = k => 1 - suave(MESETA.r + k, MESETA.r + k + 5, w); y = lerp(y, 3 + 1.4 * n3(x * .03, z * .03), f(0)) + MESETA.h * (.45 * f(14) + .55 * f(0)); }
  for (const u of PUEBLOS) { const q = Math.max(Math.abs(x - u.x) - u.a, Math.abs(z - u.z) - u.b); if (q < 45) y = lerp(u.h, y, suave(4, 45, q)); }
  return y;
}
// altura de la autopista: promedio ancho, para que suba y baje suave
function alisarRuta(L, cerrado) {
  const n = L.length, A = L.map(p => p.c), K = Math.min(70, n / 4 | 0); for (let r = 0; r < 3; r++) { const B = A.slice(); let s = 0; const en = i => cerrado ? B[((i % n) + n) % n] : B[clamp(i, 0, n - 1)]; for (let i = -K; i <= K; i++) s += en(i); for (let i = 0; i < n; i++) { A[i] = s / (2 * K + 1); s += en(i + K + 1) - en(i - K); } }
  L.forEach((p, i) => { let q = 1e9, h = 0; for (const u of PUEBLOS) { const d = Math.hypot(p.x - u.x, p.z - u.z); if (d < q) { q = d; h = u.h; } } p.c = lerp(h, A[i], suave(150, 330, q)); });
}
// qué puntos del mapa son asfalto de ruta: una grilla chica, se consulta en cada rueda
const Asfalto = {
  c: 1.25, armar(caminos, W) { const n = this.n = Math.ceil(W / this.c) + 1, g = this.g = new Uint8Array(n * n); this.W = W; for (const r of caminos) if (r.an) for (const p of r.P) { const R = r.an, i0 = Math.ceil((p.x - R + W / 2) / this.c), i1 = Math.floor((p.x + R + W / 2) / this.c), j0 = Math.ceil((p.z - R + W / 2) / this.c), j1 = Math.floor((p.z + R + W / 2) / this.c); for (let j = Math.max(0, j0); j <= Math.min(n - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(n - 1, i1); i++) if (Math.hypot(i * this.c - W / 2 - p.x, j * this.c - W / 2 - p.z) <= R) g[j * n + i] = 1; } },
  en(x, z) { if (!this.g) return false; const i = Math.round((x + this.W / 2) / this.c), j = Math.round((z + this.W / 2) / this.c); return i >= 0 && j >= 0 && i < this.n && j < this.n && this.g[j * this.n + i] === 1; }
};

// ---------- dibujo del asfalto: una cinta por tramo, con las líneas pintadas
function dibujarRutas(pista, esc) {
  const tex = an => { const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const g = c.getContext('2d'), e = 1024 / (an * 2), v = 2048 / 32, r = azar(77); g.fillStyle = '#3a3b3e'; g.fillRect(0, 0, 1024, 2048); for (let i = 0; i < 26000; i++) { const k = 40 + r() * 46 | 0; g.fillStyle = `rgba(${k},${k},${k + 3},.55)`; g.fillRect(r() * 1024, r() * 2048, 1 + r() * 3, 1 + r() * 3); }
    for (const l of an > 7 ? [-5.2, -1.9, 1.9, 5.2] : [-1.8, 1.8]) for (const q of [-.8, .8]) { const x = (l + q + an) * e, w = .6 * e, d = g.createLinearGradient(x - w, 0, x + w, 0); d.addColorStop(0, '#15161800'); d.addColorStop(.5, '#15161866'); d.addColorStop(1, '#15161800'); g.fillStyle = d; g.fillRect(x - w, 0, w * 2, 2048); }
    g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.strokeStyle = '#1a1b1dcc'; g.beginPath(); let x = r() * 1024, y = r() * 1700 + 100; g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += (r() - .5) * 46, y += (r() - .4) * 50); g.stroke(); }
    const lin = (l, w, col, a, b) => { g.fillStyle = col; g.fillRect((l - w / 2 + an) * e, a * v, w * e, (b - a) * v); }; if (an > 7) { for (const s of [-1, 1]) { lin(s * .17, .14, '#d9a521', 0, 32); lin(s * 6.75, .17, '#e4e2da', 0, 32); for (let k = 0; k < 4; k++) lin(s * 3.5, .15, '#e4e2da', k * 8, k * 8 + 3.4); } } else { for (let k = 0; k < 4; k++) lin(0, .15, an > 5 ? '#d9a521' : '#e4e2da', k * 8, k * 8 + 4); for (const s of [-1, 1]) if (an > 5) lin(s * (an - .55), .15, '#e4e2da', 0, 32); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; };
  const mats = {}, G = new THREE.Group(); pista.caminos.forEach((r, q) => {
    if (!r.an) return; const an = r.an, m = mats[an] ||= (() => { const t = new THREE.MeshStandardMaterial({ map: tex(an), roughness: .86, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); return mojable(t, .8); })(), n = r.P.length, ce = r.cerrado, P = i => r.P[ce ? ((i % n) + n) % n : clamp(i, 0, n - 1)], LA = [-an - .5, -an, -an / 2, 0, an / 2, an, an + .5], alza = .05 + (r.pueblo ? .012 : ce ? .03 : .02);
    for (let a = 0; a < n - (ce ? 0 : 1); a += 64) { const b = Math.min(n - (ce ? 0 : 1), a + 64), pos = [], uv = [], id = [], no = []; let f = 0; for (let i = a; ; i = Math.min(b, i + 2)) { const p = P(i), o = P(i - 1), s = P(i + 1); let tx = s.x - o.x, tz = s.z - o.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; for (const u of LA) { const x = p.x + tz * u, z = p.z - tx * u, fu = Math.abs(u) > an; pos.push(x, pista.altura(p.x + tz * clamp(u, -an, an), p.z - tx * clamp(u, -an, an)) + (fu ? -.35 : alza), z); uv.push(clamp((u + an) / (2 * an), .002, .998), i / 32); no.push(0, 1, 0); } if (f) for (let k = 0; k < 6; k++) { const A = (f - 1) * 7 + k, B = f * 7 + k; id.push(A, B, A + 1, A + 1, B, B + 1); } f++; if (i >= b) break; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3)); g.setIndex(id); g.computeVertexNormals(); g.computeBoundingSphere(); const M = new THREE.Mesh(g, m); M.receiveShadow = true; M.matrixAutoUpdate = false; G.add(M); }
  }); esc.add(G); return G;
}

// ---------- los pueblos: mismos modelos que la ciudad. El norte de la calle mayor es de negocios, el sur de casas y plaza
const LOCALES_P = { este: [['galpon', -78], ['estacion', -17], ['herreria', 41], ['iglesia', 86]], oeste: [['galpon', -78], ['carga', -17], ['repara', 41], ['estacion', 88]] };
function cosasPueblos(L, puntos) {
  const pon = (m, x, z, r = 0, o = {}) => L.push({ m, x, z, r, ...o }), TP = ['#e8dcc4', '#d9c2a0', '#c9d3cf', '#e6cfc4', '#dfe3e6', '#efe9da'], TT = ['#9c4a32', '#7d3f30', '#5b5f66', '#8a5a3a'];
  for (const u of PUEBLOS) {
    const rnd = azar(u.id === 'este' ? 611 : 733), tn = l => l[rnd() * l.length | 0], s = u.s, auto = (x, z, r) => pon('autoE', x, z, r, { w: 1.8, d: 4, tin: tn(COLORES_E) }), arbol = (x, z, e) => L.push({ arbol: 1, x, z, e });
    for (const [t, dx] of LOCALES_P[u.id]) {
      const cx = u.x + s * dx, surt = t === 'estacion' || t === 'carga', S = SERVICIOS[t], N = NEGOCIOS[t], cz = u.z - (surt ? 19 : 17);
      if (S) pon(S.m, cx, cz - (t === 'iglesia' ? 6 : 4), 0, { w: S.w, d: S.d, serv: t, let: S.l.length ? (t === 'galpon' ? (u.id === 'este' ? 2 : 0) : 0) : -1, tin: tn(TP) }); else pon(t, cx, cz, 0, { w: surt ? 0 : N.w, d: N.d, neg: t, tin: '#d8dccf' });
      if (t === 'estacion') { L.push({ x: cx, z: cz - 9, r: 0, w: 15, d: 5.6 }); for (const x of [-6.4, 6.4]) L.push({ x: cx + x, z: cz, r: 0, w: 2, d: 6.6 }); pon('totemN', cx + 11.5, cz + 9, 0, { w: 3.6, d: 1 }); } if (t === 'carga') { for (const x of [-7, -2.4, 2.4, 7]) L.push({ x: cx + x, z: cz - 3, r: 0, w: 1.4, d: 1.2 }); pon('totemE', cx + 13, cz + 9, 0, { w: 3.6, d: 1 }); }
      if (t === 'repara') for (const x of [-9, 9.4]) pon('pilaG', cx + x, cz + 10, 0, { w: 2.4, d: 2 }); if (t === 'galpon') pon('pallets', cx + 4, cz + 9.6, 0, { w: 4.2, d: 1.8 });
      if (N) puntos[t + '_' + u.id] = { x: surt ? cx : cx + 3, z: surt ? cz + (t === 'carga' ? .5 : 0) : u.z - 8.4, neg: t, r: 0, lugar: u.n };
    }
    const casa = (x, z, r) => { const m = ['casa1', 'casa2', 'casa3'][rnd() * 3 | 0], [w, d] = { casa1: [11, 9], casa2: [9, 8], casa3: [14, 8.5] }[m]; pon(m, x, z, r, { w, d, tin: tn(TP), tin2: tn(TT) }); };
    for (const dx of [-88, -69, 85]) { casa(u.x + s * dx, u.z + 15, Math.PI); arbol(u.x + s * (dx + 9.5), u.z + 12, .36); if (rnd() < .7) auto(u.x + s * (dx - 7.6), u.z + 11, Math.PI); } for (const dx of [-31, -13]) casa(u.x + s * dx, u.z + 15, Math.PI);
    for (const dx of [-88, -70, -30, -8, 30, 48, 86]) { casa(u.x + s * dx + (rnd() - .5) * 2, u.z + 54, 0); arbol(u.x + s * (dx + 9), u.z + 50 + rnd() * 8, .34 + rnd() * .2); } for (const dx of [-30, -8, 30, 48]) casa(u.x + s * dx, u.z - 56, Math.PI);
    const px = u.x + s * 41, pz = u.z + 24; pon('fuente', px, pz, 0, { w: 9, d: 9 }); for (const [x, z, r] of [[-11, 0, Math.PI / 2], [11, 0, -Math.PI / 2], [0, -10, 0], [0, 10, Math.PI]]) pon('bancoV', px + x, pz + z, r, { w: 2.2, d: .8 }); for (const a of [-1, 1]) for (const b of [-1, 1]) arbol(px + a * 15, pz + b * 11, .44); pon('kiosco', px + 16, pz + 2, -Math.PI / 2, { w: 4.4, d: 4 });
    for (let x = -92; x <= 92; x += 23) for (const k of [-1, 1]) if (![-46, 14, 68].some(c => Math.abs(c - x) < 7)) pon('farolaC', u.x + s * x, u.z + k * 6.2, k > 0 ? Math.PI : 0, { poste: 1 });
    for (const c of [-46, 14, 68]) for (const z of [-34, 34]) pon('farolaC', u.x + s * c + 5.6, u.z + z, -Math.PI / 2, { poste: 1 });
    for (const [x, k] of [[-60, 1], [-4, 1], [26, -1], [58, -1], [60, 1]]) pon(rnd() < .5 ? 'bancoV' : 'maceton', u.x + s * x, u.z + k * 7.6, k > 0 ? Math.PI : 0, { w: 2, d: .9 });
    for (let k = 0; k < 9; k++) { const c = [-46, 14, 68][k % 3]; auto(u.x + s * c + (k % 2 ? 3.1 : -3.1), u.z + (k > 4 ? 1 : -1) * (24 + k * 4), k % 2 ? Math.PI : 0); }
  }
}

// ---------- carteles de la autopista: verdes, a la derecha, 90 antes de cada salida
const SALIDAS = [['Villa Barro', 'Ciudad', -40, -1190], ['Los Talas', 'Nafta, herrería', 1262, 180], ['Piedra Mansa', 'Nafta, carga, gomería', -1262, -180], ['Aeropuerto', 'Desierto', 395, 1168], ['El lago hondo', 'Camino de tierra', 1236, 800], ['La meseta', 'Camino de tierra', -1226, 800], ['Los gemelos', 'Camino de tierra', -1222, -830]];
function cartelesRuta(pista, esc) {
  const A = pista.caminos.find(c => c.cerrado); if (!A) return; const n = A.P.length, mPo = new THREE.MeshStandardMaterial({ color: '#8d9399', metalness: .7, roughness: .4 }), mD = new THREE.MeshStandardMaterial({ color: '#73787d', metalness: .5, roughness: .5 }), pal = new THREE.CylinderGeometry(.09, .11, 5.2, 8).translate(0, 2.6, 0), cha = new THREE.BoxGeometry(6.4, 2.3, .09), cara = new THREE.PlaneGeometry(6.4, 2.3), G = new THREE.Group();
  for (const [t, sub, x, z] of SALIDAS) { let i0 = 0, m = 1e9; A.P.forEach((p, i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < m) { m = d; i0 = i; } });
    const c = document.createElement('canvas'); c.width = 1024; c.height = 368; const g = c.getContext('2d'); g.fillStyle = '#0d5c3a'; g.fillRect(0, 0, 1024, 368); g.strokeStyle = '#f2f4ef'; g.lineWidth = 10; g.beginPath(); g.roundRect(16, 16, 992, 336, 26); g.stroke(); g.fillStyle = '#f2f4ef'; g.textBaseline = 'middle'; g.font = '800 150px "Barlow Condensed",Impact,sans-serif'; g.fillText(t, 56, 138, 720); g.font = '600 78px "Barlow Condensed",sans-serif'; g.fillText(sub, 56, 272, 640); g.textAlign = 'right'; g.fillText('15 m', 968, 272); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 12; const mc = new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: '#fff', emissiveIntensity: .22, roughness: .45 });
    for (const s of [1, -1]) { const q = A.P[(((i0 - s * 90) % n) + n) % n], q2 = A.P[(((i0 - s * 89) % n) + n) % n], l = Math.hypot(q2.x - q.x, q2.z - q.z) || 1, dx = (q2.x - q.x) / l, dz = (q2.z - q.z) / l, X = q.x - dz * 11.4, Z = q.z + dx * 11.4, o = new THREE.Group(); for (const k of [-2.3, 2.3]) { const a = new THREE.Mesh(pal, mPo); a.position.set(k, 0, -.12); a.castShadow = true; o.add(a); } const b = new THREE.Mesh(cha, mD), f = new THREE.Mesh(cara, mc); b.position.y = 4.1; f.position.set(0, 4.1, .05); b.castShadow = true; o.add(b, f); o.position.set(X, pista.altura(X, Z) - .1, Z); o.rotation.y = Math.atan2(-dx, -dz); G.add(o); }
  }
  G.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); esc.add(G);
}
