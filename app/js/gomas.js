// GOMAS: cubiertas con dibujo de verdad. El agarre depende de la goma y del piso, el dibujo se gasta andando
// y una goma pelada termina reventando. Las cadenas se ponen y se sacan parado, desde la pausa.
const PISO_N = ['pasto', 'tierra', 'arena', 'roca', 'asfalto', 'nieve'];
const CUBIERTAS = { // agarre en cada piso (1 = el de siempre), [seco, mojado]; gasto: cuánto dura en cada piso
  mixta: { n: 'Mixtas', que: 'Andan bien en todos lados y en ninguno son las mejores. En la nieve patinan.', $: 120, g: { pasto: [.98, .9], tierra: [1, .92], arena: [.96, .95], roca: [1, .9], asfalto: [1, .9], nieve: [.26, .22], barro: [1, 1] }, hunde: 1, vida: { asfalto: 1.1, roca: 1.5 } },
  lisa: { n: 'Lisas', que: 'Las mejores en asfalto, también mojado. En barro y nieve no sirven.', $: 170, g: { pasto: [.82, .6], tierra: [.88, .66], arena: [.76, .74], roca: [.98, .8], asfalto: [1.13, 1], nieve: [.13, .11], barro: [.42, .42] }, hunde: 1.3, vida: { tierra: 1.8, roca: 3, pasto: 1.5 } },
  pantanera: { n: 'Pantaneras', que: 'Tacos altos: salen del barro y suben por la tierra. En asfalto resbalan, y con lluvia más.', $: 260, g: { pasto: [1.04, 1.05], tierra: [1.05, 1.1], arena: [1.08, 1.06], roca: [1, .92], asfalto: [.87, .72], nieve: [.42, .38], barro: [1.4, 1.4] }, hunde: .7, vida: { asfalto: 2.6, roca: 1.7 } },
  nieve: { n: 'De nieve', que: 'Tacos chicos, muchos cortes y clavos: agarran en nieve y hielo. En asfalto se gastan rápido.', $: 280, g: { pasto: [.95, .92], tierra: [.94, .92], arena: [.9, .9], roca: [.94, .9], asfalto: [.88, .84], nieve: [.98, .92], barro: [.92, .92] }, hunde: 1, vida: { asfalto: 2.6, roca: 2.2, nieve: .5 } }
};
const CADENAS = { $: 90, nieve: 1.06, barro: 1.12, duro: .8 }, VIDA_GOMA = 1700; // segundos a buen ritmo sobre tierra
const GOMA_DE = c => ({ toro: 'lisa', kumo: 'lisa', gaviota: 'lisa', cometa: 'lisa', rayo: 'lisa', avispa: 'lisa', flecha: 'lisa', drift: 'lisa', monster: 'pantanera', truggy: 'pantanera', arenero: 'pantanera', tolva: 'pantanera', retro: 'pantanera', palam: 'pantanera', volca: 'pantanera', topad: 'pantanera', aplan: 'pantanera', grua: 'pantanera' })[c] || 'mixta';
const conGomas = h => { if (!h.cub) h.cub = { t: GOMA_DE(h.c), d: h.viejo ? [.62, .56, .48, .54] : h.p.ruedas ? [1, 1, 1, 1] : [.7, .7, .6, .65] }; return h; };

const Gomas = {
  avisado: 0, tR: 0,
  // agarre de una goma en un piso. d: dibujo que le queda, de 1 a 0
  agarre(t, piso, moj, d, cad) {
    const [a, b] = CUBIERTAS[t].g[piso], blando = piso === 'nieve' || piso === 'barro' || moj > .4 && t !== 'lisa', q = clamp(d / .55, 0, 1); let k = lerp(a, b, clamp(moj * 1.4, 0, 1)) * (blando ? lerp(.45, 1, q) : lerp(.84, 1, q));
    if (cad) k = piso === 'nieve' ? Math.max(k, CADENAS.nieve) : piso === 'barro' ? Math.max(k, CADENAS.barro) : k * CADENAS.duro; return k;
  },
  pisoDe(a) { return a.medio === 'barro' ? 'barro' : PISO_N[pista.suelo(a.x, a.z)]; },
  // cada cuadro: pone el agarre del auto y gasta. Devuelve el aviso, si hay
  paso(a, h, dt) {
    const C = conGomas(h).cub, piso = this.pisoDe(a), G = CUBIERTAS[C.t], av = Math.abs(a.vel), cad = h.cad > 0, moj = SUELO.mojado, F = a.F, B = a.F0; this.piso = piso;
    const K = C.d.map(d => this.agarre(C.t, piso, moj, d, cad)), m = (K[0] + K[1] + K[2] + K[3]) / 4; this.k = m; this.m = this.m === undefined ? m : lerp(this.m, m, Math.min(1, dt * 7)); F.mu = B.mu * this.m; a.dibG = K.map(k => k / m); if (B.trepa) F.trepa = B.trepa * (C.t === 'pantanera' ? 1.2 : C.t === 'lisa' ? .85 : 1); F.hunde = B.hunde * lerp(1.15, 1, Math.min(1, m)) * (cad ? .9 : G.hunde);
    const duro = cad && piso !== 'nieve' && piso !== 'barro'; F.velMax = B.velMax * (cad ? duro ? .5 : .72 : 1); if (duro && a.piso && av > 1) a.bacheV = (a.bacheV || 0) + Math.sin((this.vib = (this.vib || 0) + av * dt * 9)) * Math.min(1.6, av * .16);
    if (a.clase.sup) { const [q, v] = FUERA[piso], al = a.clase.sup === 2 && piso === 'asfalto' ? .28 * clamp(av / 55, 0, 1) ** 2 : 0; F.mu *= q * (piso === 'asfalto' ? 1 - .2 * clamp(moj * 1.4, 0, 1) + al : 1); this.sv = lerp(this.sv ?? v, v, Math.min(1, dt * 2)); F.velMax *= this.sv; this.fuera = piso !== 'asfalto'; } const ds = a.des || 0; a.pisoDuro = piso === 'asfalto' ? 1 : /arena|barro|nieve/.test(piso) ? 0 : .5; if (ds) F.velMax *= 1 - .28 * ds * a.pisoDuro;
    if (!a.piso || dt <= 0) return null;
    // el dibujo se va andando, y mucho más rápido patinando o cruzado
    const ab = (G.vida[piso] ?? 1) * (1 + 2.5 * ds * a.pisoDuro), r = dt / VIDA_GOMA * ab * (av / 20), pat = (a.patina || 0) * dt / VIDA_GOMA * 9 * ab, lad = Math.min(1, a.derrape || 0) * dt / VIDA_GOMA * 5 * ab; let av2 = null;
    if (cad) { if (duro) { h.cad = Math.max(0, h.cad - dt * av / 20 / 150); if (!h.cad) { av2 = ['Se cortaron las cadenas', 2.4]; this.vestir(a, h); } } else h.cad = Math.max(.02, h.cad - dt * av / 20 / 1500); }
    else for (let i = 0; i < 4; i++) { const an = C.d[i]; if (h.rot[i] >= .7) continue; C.d[i] = Math.max(-.2, an - r - lad * (i > 1 ? 1 : .7) - pat * (i > 1 || F.trac4 > 0 ? 1 : 0));
      if (an > .25 && C.d[i] <= .25) av2 ||= ['Te queda poco dibujo en las cubiertas', 2.6]; if (an > 0 && C.d[i] <= 0) av2 = [`Cubierta pelada: ${RUEDA[i]}. Puede reventar`, 3.2];
      if (C.d[i] < 0 && av > 4 && (C.d[i] <= -.199 || Math.random() < dt * -C.d[i] * .12)) { this.reventar(a, h, i); av2 = [`¡Reventó la rueda ${RUEDA[i]}!`, 3, 1]; } }
    if ((this.tV = (this.tV || 0) + dt) > 2) { this.tV = 0; this.gastarVista(a, C); }
    return av2;
  },
  reventar(a, h, i) { h.rot[i] = 1; (h.rev ||= [0, 0, 0, 0])[i] = 1; const r = a.ruedas[i], sn = Math.sin(a.ang), cs = Math.cos(a.ang), x = a.x + cs * r[0] + sn * r[2], z = a.z - sn * r[0] + cs * r[2]; Sonido.explosion(.5); mundo.estallar(x, a.y, z, 10, 4); a.w += (i % 2 ? -1 : 1) * .5; this.gastarVista(a, h.cub, h.rev); guardarHist(); },
  // qué conviene decirle al que maneja según dónde está pisando
  consejo(h) { const p = this.piso, k = this.k; if (p === 'nieve' && k < .6) return hist.cad.length || h.cad > 0 ? 'Acá hay nieve: con estas gomas no subís. Pará y poné las cadenas desde la pausa.' : 'Acá hay nieve: con estas gomas no subís. En la gomería venden cubiertas de nieve y cadenas.'; if (p === 'barro' && k < .6) return 'Con esas gomas no agarrás nada en el barro. Para acá van las pantaneras.'; return null; },
  // ---------- compras
  precio(h, t) { return Math.round(CUBIERTAS[t].$ * factorAuto(h) / 5) * 5; },
  comprar(h, t) { if (!pagar(this.precio(h, t))) return false; this.guardar(h); h.cub = { t, d: [1, 1, 1, 1] }; this.sanar(h); guardarHist(); return true; },
  guardar(h) { const C = conGomas(h).cub; if (Math.min(...C.d) > .12 && !h.rot.some(v => v >= .7)) hist.gom.push({ t: C.t, d: C.d.slice() }); },
  poner(h, k) { const q = hist.gom[k]; if (!q) return false; hist.gom.splice(k, 1); this.guardar(h); h.cub = { t: q.t, d: q.d }; this.sanar(h); guardarHist(); return true; },
  sanar(h) { h.rot = h.rot.map(() => 0); h.rev = [0, 0, 0, 0]; }, precioU(q) { return Math.max(10, Math.round(CUBIERTAS[q.t].$ * .45 * (q.d[0] + q.d[1] + q.d[2] + q.d[3]) / 4 / 10) * 10); },
  vender(k) { const q = hist.gom.splice(k, 1)[0]; if (!q) return false; hist.plata += this.precioU(q); guardarHist(); return true; },
  comprarCad() { if (!pagar(CADENAS.$)) return false; hist.cad.push(1); guardarHist(); return true; },
  cadenas(h) { if (h.cad > 0) { hist.cad.push(h.cad); h.cad = 0; } else { if (!hist.cad.length) return false; hist.cad.sort((a, b) => a - b); h.cad = hist.cad.pop(); } guardarHist(); return true; },
  // una rueda arreglada en la gomería vuelve con goma: si estaba pelada le ponen una usada
  arreglada(h, i) { const C = conGomas(h).cub; if (h.rev) h.rev[i] = 0; if (C.d[i] < .3) C.d[i] = .5; },

  // ---------- cómo se ven. Cada taco recuerda cuánto sobresale, para poder gastarlo
  hacer(t, R, W, r0) {
    const k = [t, R.toFixed(3), W.toFixed(3)].join(); this.G ||= {}; if (this.G[k]) return this.G[k]; const P = [], N = [], A = [], I = [], al = { mixta: .075, lisa: .012, pantanera: .15, nieve: .07 }[t] * R, Rb = R - al, w = W / 2, v = (x, r, a, nx, nr, h) => { P.push(x, r * Math.cos(a), r * Math.sin(a)); N.push(nx, nr * Math.cos(a), nr * Math.sin(a)); A.push(h); return P.length / 3 - 1; };
    // carcasa: flanco redondeado y banda de rodamiento; las lisas llevan dos canales finos
    const hr = t === 'lisa' ? .3 : .55, pf = [[-w * .78, r0 * .97], [-w * .95, lerp(r0, Rb, .3)], [-w, lerp(r0, Rb, .62)], [-w * .93, lerp(r0, Rb, .88)], [-w * .8, Rb * .985]]; const banda = t === 'lisa' ? [[-w * .4, Rb], [-w * .36, Rb], [-w * .34, Rb - .02 * R], [-w * .28, Rb - .02 * R], [-w * .26, Rb], [w * .26, Rb], [w * .28, Rb - .02 * R], [w * .34, Rb - .02 * R], [w * .36, Rb], [w * .4, Rb]] : [[-w * .4, Rb], [0, Rb * 1.004], [w * .4, Rb]];
    const Q = [...pf, ...banda, ...pf.map(([x, r]) => [-x, r]).reverse()], S = 56; Q.forEach(([x, r], i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)]; let nx = -(b[1] - a[1]), nr = b[0] - a[0]; const l = Math.hypot(nx, nr) || 1; nx /= l; nr /= l; for (let s = 0; s <= S; s++) v(x, r, s / S * 6.28319, nx, nr, 0); });
    for (let i = 0; i < Q.length - 1; i++) for (let s = 0; s < S; s++) { const a = i * (S + 1) + s, b = a + S + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    // un taco: caja inclinada pegada a la banda. x0..x1 a lo ancho, a: ángulo, da: largo, gi: inclinación
    const taco = (x0, x1, a, da, gi, baja = 0) => { const h = al, E = [[x0, a], [x1, a + gi], [x1, a + gi + da], [x0, a + da]], ab = E.map(([x, q]) => { const c = 1 - .10 * (Math.abs(x) / w) ** 3 - (Math.abs(x) > w * .82 ? baja : 0); return [x, q, Rb * c * .985]; }), mx = (x0 + x1) / 2, ma = a + (gi + da) / 2; const top = ab.map(([x, q, r]) => [lerp(x, mx, .12), lerp(q, ma, .14), r + h]);
      const cara = (l, nx, na, nr) => { const b = P.length / 3, c = l.map(([x, q, r, e]) => { const cq = Math.cos(q), sq = Math.sin(q); P.push(x, r * cq, r * sq); const y = nr * cq - na * sq, z = nr * sq + na * cq; N.push(nx, y, z); A.push(e); }); I.push(b, b + 2, b + 1, b, b + 3, b + 2); };
      cara(top.map(q => [...q, h]), 0, 0, 1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = [[...ab[j], 0], [...ab[i], 0], [...top[i], h], [...top[j], h]]; cara(m, i === 1 ? 1 : i === 3 ? -1 : 0, i === 0 ? -1 : i === 2 ? 1 : 0, .15); } };
    if (t === 'mixta') { const n = 26, p = 6.28319 / n; for (let i = 0; i < n; i++) { taco(-w * .30, w * .02, i * p, p * .62, p * .3); taco(w * .06, w * .36, (i + .5) * p, p * .62, -p * .3); for (const s of [-1, 1]) taco(s < 0 ? -w * .94 : w * .44, s < 0 ? -w * .44 : w * .94, (i + (s > 0 ? .1 : .6)) * p, p * .56, s * p * .16); } }
    if (t === 'pantanera') { const n = 15, p = 6.28319 / n; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) * p; if (s < 0) { taco(-w * 1.02, -w * .34, a, p * .40, p * .34, .02); taco(-w * .34, w * .06, a + p * .34, p * .36, p * .24); } else { taco(w * .34, w * 1.02, a + p * .34, p * .40, -p * .34, .02); taco(-w * .06, w * .34, a + p * .58, p * .36, -p * .24); } } }
    if (t === 'nieve') { const n = 34, p = 6.28319 / n, m = 6; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x0 = -w * .93 + j * w * 1.86 / m; taco(x0 + w * .02, x0 + w * 1.86 / m - w * .02, (i + (j % 2) * .5) * p, p * .34, p * .10); taco(x0 + w * .02, x0 + w * 1.86 / m - w * .02, (i + (j % 2) * .5 + .42) * p, p * .34, p * .10); } }
    return this.G[k] = { P: Float32Array.from(P), N: Float32Array.from(N), A: Float32Array.from(A), I, Rb, r0, R, W };
  },
  // d: dibujo (1 nuevo, 0 pelada); rota: desinflada, aplastada contra la llanta
  forma(q, geo, d, rota) { const p = geo.attributes.position, { P, A, r0 } = q, g = 1 - clamp(d, 0, 1); for (let i = 0; i < A.length; i++) { const y = P[i * 3 + 1], z = P[i * 3 + 2], r = Math.hypot(y, z) || 1; let n = r - A[i] * g * .94; if (rota) { const a = Math.atan2(z, y); n = lerp(r0 * .98, n, .42 + .16 * Math.sin(a * 5) + .1 * Math.sin(a * 11)); } p.setXYZ(i, P[i * 3] * (rota ? 1.12 : 1), y / r * n, z / r * n); } p.needsUpdate = true; },
  cadenaGeo(R, W) {
    const k = 'c' + R.toFixed(3) + W.toFixed(3); this.G ||= {}; if (this.G[k]) return this.G[k]; const L = [], T = new THREE.TorusGeometry(.030, .0085, 5, 8), M = new THREE.Matrix4(), E = new THREE.Euler(), Qn = new THREE.Quaternion(), U = new THREE.Vector3(1.35, 1, 1), eslabon = (x, a, r, giro, tras) => { Qn.setFromEuler(E.set(a, 0, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(giro ? 0 : Math.PI / 2, tras, 0, 'YXZ'))); L.push(T.clone().applyMatrix4(M.compose(new THREE.Vector3(x, r * Math.cos(a), r * Math.sin(a)), Qn, U))); };
    const w = W / 2 + .012, n = 9, m = Math.max(4, Math.round(W / .062)); for (let i = 0; i < n; i++) for (const s of [0, 1]) for (let j = 0; j <= m; j++) { const u = j / m; { const k = Math.abs(u * 2 - 1); eslabon(lerp(-w, w, u), (i + (s ? u : 1 - u) * .5 + (s ? .5 : 0)) / n * 6.28319, R * (1 - .07 * k ** 3 - .13 * suave(.86, 1, k)) + .008, j % 2, 0); } }
    for (const s of [-1, 1]) { const c = Math.round(R * .8 * 6.28 / .066); for (let i = 0; i < c; i++) eslabon(s * w, i / c * 6.28319, R * .8, i % 2, Math.PI / 2); }
    let v = 0, ix = 0; for (const g of L) { v += g.attributes.position.count; ix += g.index.count; } const P = new Float32Array(v * 3), N = new Float32Array(v * 3), I = new Uint32Array(ix); let a = 0, b = 0; for (const g of L) { P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3); for (let i = 0; i < g.index.count; i++) I[b++] = g.index.array[i] + a; a += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(v * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(v * 3).fill(1), 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return this.G[k] = g;
  },
  // cambia las gomas del modelo por las que tiene puestas
  poneModelo(M, C, cad, rev) {
    M.ruedas.forEach((w, i) => {
      const go = w.m.children.filter(x => !x.userData.g && /^(goma|plastico)$/.test(x.material.name)), ref = go.find(x => x.material.name === 'goma'); if (!ref) return; const bx = (ref.geometry.boundingBox || (ref.geometry.computeBoundingBox(), ref.geometry.boundingBox)).max, R = bx.y, W = bx.x * 2, q = this.hacer(C.t, C.t === 'pantanera' ? R * 1.035 : R, W, R * .615);
      go.forEach(x => { x.visible = false; }); w.m.children.filter(x => x.userData.g).forEach(x => { if (x.userData.g === 1) x.geometry.dispose(); w.m.remove(x); });
      const g = new THREE.BufferGeometry(), n = q.A.length; g.setAttribute('position', new THREE.BufferAttribute(q.P.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(q.N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setIndex(q.I); const x = new THREE.Mesh(g, ref.material); x.castShadow = x.receiveShadow = true; x.userData.g = 1; w.goma = { q, g, d: 9 }; w.m.add(x);
      if (cad) { const c = new THREE.Mesh(this.cadenaGeo(R * 1.005, W), M.metal || material('acero')); c.castShadow = true; c.userData.g = 2; w.m.add(c); }
    }); this.gastarVista({ modelo: M }, C, rev, true);
  },
  gastarVista(a, C, rev, ya) { a.modelo.ruedas.forEach((w, i) => { const o = w.goma; if (!o) return; const f = !!(rev || AV.on && a === yo && autoSel().rev)?.[i], d = Math.max(0, C.d[i]); if (ya || f !== o.f || Math.abs(d - o.d) > .02) { o.d = d; o.f = f; this.forma(o.q, o.g, d, f); } }); },
  // presión: 0 normal, .5 baja, 1 muy baja. El auto trae un compresor chico
  AIRE: [['Ruedas con presión normal', 0], ['Ruedas a media presión', .5], ['Ruedas casi desinfladas', 1]],
  aire(h) { const k = this.AIRE.findIndex(q => q[1] === (h.des || 0)); h.des = this.AIRE[(k + 1) % 3][1]; yo.des = h.des; return this.AIRE[(k + 1) % 3][0]; },
  vestir(a, h) { this.poneModelo(a.modelo, conGomas(h).cub, h.cad > 0, h.rev); }
};
hist.gom ||= []; hist.cad ||= [];
