// CIUDAD: calles, manzanas, negocios y paredes. También el aeródromo. Todo a escala 1:10.
const CIUDAD = { x: -40, z: -502, a: 151, b: 90, X: [-180, -124, -68, -12, 44, 100], Z: [-580, -528, -476, -424], m: 5.2, h: 3.2, nombre: 'Villa Barro' };
// qué hay en cada manzana (de norte a sur, de oeste a este)
const MANZANAS = [['casas', 'casas', 'edif', 'casas', 'usados'], ['casas', 'edif', 'conce', 'edif', 'cochera'], ['carga', 'repara', 'plaza', 'taller', 'estacion']];
const NEGOCIOS = {
  taller: { n: 'Taller', cartel: 'TALLER TITO', sub: 'Mejoras y accesorios', c: '#d3202b', w: 24, d: 14, y: 7.3 }, repara: { n: 'Gomería', cartel: 'GOMERÍA', sub: 'Reparaciones', c: '#1f5fb0', w: 22, d: 14, y: 7 }, cochera: { n: 'Tu garage', cartel: 'MI GARAGE', sub: '', c: '#15171c', w: 20, d: 16, y: 6 },
  conce: { n: 'Concesionaria', cartel: 'AUTOS VILLA BARRO', sub: '0 km', c: '#d3202b', w: 28, d: 16, y: 9.3 }, usados: { n: 'Usados', cartel: 'USADOS EL COLO', sub: 'Compra y venta', c: '#c4761a', w: 28, d: 16, y: 9.3 }, estacion: { n: 'Estación de servicio', cartel: 'NAFTA', sub: 'Súper RC', c: '#d3202b', w: 15, d: 6, y: 8.1 }, carga: { n: 'Carga eléctrica', cartel: 'CARGA RÁPIDA', sub: '', c: '#1f5fb0', w: 0, d: 0, y: 7.5 }
};
const enCiudad = (x, z, mas = 0) => Math.abs(x - CIUDAD.x) < CIUDAD.a + mas && Math.abs(z - CIUDAD.z) < CIUDAD.b + mas;
const calleEn = (x, z) => { let a = 1e9, b = 1e9; for (const q of CIUDAD.X) a = Math.min(a, Math.abs(x - q)); for (const q of CIUDAD.Z) b = Math.min(b, Math.abs(z - q)); return Math.min(a, b); };
const enPistaAvion = (x, z) => Math.abs(z - 540) < 8.3 && x > -66 && x < 266;
const cesped = (x, z) => { const i = CIUDAD.X.findIndex((q, k) => x > q && x < CIUDAD.X[k + 1]), j = CIUDAD.Z.findIndex((q, k) => z > q && z < CIUDAD.Z[k + 1]); return calleEn(x, z) > 8.6 && i >= 0 && j >= 0 && /casas|plaza/.test(MANZANAS[j][i]); };
// lista de todo lo que se planta, con su tamaño para chocar
function armarCiudad(rnd) {
  const L = [], C = CIUDAD, puntos = {}, pon = (m, x, z, r = 0, o = {}) => { L.push({ m, x, z, r, ...o }); };
  const TP = ['#e8dcc4', '#d9c2a0', '#c9d3cf', '#e6cfc4', '#dfe3e6', '#c8b7a6', '#efe9da'], TT = ['#9c4a32', '#7d3f30', '#5b5f66', '#8a5a3a'], tn = l => l[rnd() * l.length | 0];
  MANZANAS.forEach((f, j) => f.forEach((t, i) => {
    const cx = (C.X[i] + C.X[i + 1]) / 2, cz = (C.Z[j] + C.Z[j + 1]) / 2;
    if (NEGOCIOS[t]) {
      const N = NEGOCIOS[t], z0 = t === 'estacion' || t === 'carga' ? cz + 1 : cz - 9; pon(t === 'usados' ? 'conce' : t, cx, z0, 0, { w: t === 'estacion' || t === 'carga' ? 0 : N.w, d: N.d, neg: t, tin: t === 'usados' ? '#e9c98f' : t === 'cochera' ? '#d9d4c8' : t === 'repara' ? '#cfd8de' : '#ece7dc' });
      if (t === 'estacion') { L.push({ x: cx, z: z0 - 9, r: 0, w: 15, d: 5.6 }); for (const x of [-6.4, 6.4]) L.push({ x: cx + x, z: z0, r: 0, w: 2, d: 6.6 }); } if (t === 'carga') for (const x of [-7, -2.4, 2.4, 7]) L.push({ x: cx + x, z: z0 - 3, r: 0, w: 1.4, d: 1.2 });
      puntos[t] = { x: cx, z: t === 'estacion' ? z0 : t === 'carga' ? z0 + .5 : cz + 8, neg: t, r: 0, tz: cz + 18 }; for (const s of [-1, 1]) { if (t !== 'cochera') pon('autoE', cx + s * 18.5, cz + 4, s * .12, { w: 1.8, d: 4, tin: tn(COLORES_E) }); }
    } else if (t === 'casas') { for (const s of [-1, 1]) for (const k of [-1, 1]) { const m = ['casa1', 'casa2', 'casa3'][rnd() * 3 | 0], [w, d] = { casa1: [11, 9], casa2: [9, 8], casa3: [14, 8.5] }[m]; pon(m, cx + k * 11 + (rnd() - .5) * 2, cz + s * 11.5, s > 0 ? 0 : Math.PI, { w, d, tin: tn(TP), tin2: tn(TT) }); L.push({ arbol: 1, x: cx + k * 19.5, z: cz + s * 3.5, e: .34 + rnd() * .1 }); if (rnd() < .6) L.push({ arbol: 1, x: cx + k * 2, z: cz + s * (3 + rnd() * 2), e: .3 }); } }
    else if (t === 'edif') { const e = [['edif1', 14, 12], ['edif2', 12, 12], ['edif3', 17, 11]]; for (const s of [-1, 1]) { const o = s > 0 ? [0, 1, 2] : [2, 0, 1]; let x = cx - 21.6; for (const k of o) { const [m, w, d] = e[k]; pon(m, x + w / 2, cz + s * 13.2, s > 0 ? 0 : Math.PI, { w, d, tin: tn(TP) }); x += w + .1; } } }
    else { pon('fuente', cx, cz, 0, { w: 9, d: 9 }); for (const [x, z, r] of [[-11, 0, Math.PI / 2], [11, 0, -Math.PI / 2], [0, -10, 0], [0, 10, Math.PI]]) pon('banco', cx + x, cz + z, r, { e: .5, w: 4.4, d: 1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) { L.push({ arbol: 1, x: cx + a * 15, z: cz + b * 13, e: .42 }); } pon('kiosco', cx + 16, cz + 2, -Math.PI / 2, { w: 4.4, d: 4 }); }
  }));
  // veredas: farolas, semáforos y autos estacionados
  for (const x of C.X) for (let z = C.Z[0] + 13; z < C.Z[3]; z += 26) pon('farolaC', x + 6.1, z, -Math.PI / 2, { poste: 1 }); for (const z of C.Z) for (let x = C.X[0] + 28; x < C.X[5]; x += 28) pon('farolaC', x, z - 6.1, 0, { poste: 1 });
  for (const x of [C.X[2], C.X[3], C.X[4]]) for (const z of [C.Z[1], C.Z[2]]) { pon('semaforo', x + 6.2, z + 6.2, -Math.PI / 2, { poste: 1 }); pon('semaforo', x - 6.2, z - 6.2, Math.PI / 2, { poste: 1 }); }
  for (let k = 0; k < 46; k++) { const v = rnd() < .5, s = rnd() < .5 ? 1 : -1; let x, z; if (v) { x = C.X[rnd() * 6 | 0] + s * 4.2; z = C.Z[rnd() * 3 | 0] + 13 + rnd() * 26; } else { z = C.Z[rnd() * 4 | 0] + s * 4.2; x = C.X[rnd() * 5 | 0] + 13 + rnd() * 30; } if (L.some(q => q.m === 'autoE' && Math.hypot(q.x - x, q.z - z) < 6)) continue; const r = v ? (s > 0 ? Math.PI : 0) : (s > 0 ? Math.PI / 2 : -Math.PI / 2); pon('autoE', x, z, r, { w: 1.8, d: 4, tin: tn(COLORES_E) }); }
  for (let i = L.length - 1; i >= 0; i--) if (L[i].poste && calleEn(L[i].x, L[i].z) < 5.6) L.splice(i, 1); // ninguna farola en medio de una calle
  pon('tanque', 118, -590, 0, { w: 6, d: 6 });
  // aeródromo
  pon('hangar', 60, 566, Math.PI, { w: 21, d: 18 }); pon('hangar', 92, 566, Math.PI, { w: 21, d: 18 }); pon('avioneta', 128, 560, 2.4, { w: 3, d: 9 }); pon('avioneta', 150, 562, 2.9, { w: 3, d: 9 }); pon('manga', 20, 556, 0, { poste: 1 }); pon('tanque', 182, 572, 0, { w: 6, d: 6, e: .8 });
  return { L, puntos };
}
const COLORES_E = ['#b9222a', '#e8e6df', '#23262b', '#2d5fa8', '#8d9399', '#d79a21', '#3f7a4d', '#6b2f3c'];
// las paredes son hileras de círculos: así chocan igual que las piedras
function paredesCiudad(L, fijar, h) {
  for (const p of L) { if (p.arbol) { fijar({ x: p.x, z: p.z, r: .3, y: 1e3 }); continue; } if (p.poste) { fijar({ x: p.x, z: p.z, r: .22, y: 1e3 }); continue; } if (!p.w) continue; const R = Math.min(.8, p.w / 2, p.d / 2), a = p.w / 2 - R, b = p.d / 2 - R, sn = Math.sin(p.r), cs = Math.cos(p.r), y = p.m === 'autoE' || p.m === 'banco' ? h(p.x, p.z) + 1.4 : 1e3, u = (x, z) => fijar({ x: p.x + cs * x + sn * z, z: p.z - sn * x + cs * z, r: R, y }); const nx = Math.max(1, Math.ceil(2 * a / (R * 1.3))), nz = Math.max(1, Math.ceil(2 * b / (R * 1.3))); for (let i = 0; i <= nx; i++) { u(-a + 2 * a * i / nx, -b); if (b > .05) u(-a + 2 * a * i / nx, b); } for (let i = 1; i < nz; i++) { u(-a, -b + 2 * b * i / nz); if (a > .05) u(a, -b + 2 * b * i / nz); } }
}
const cartelNegocio = (t, w = 1024, h = 160) => { const N = NEGOCIOS[t], c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = N.c; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd21f'; g.fillRect(0, h - 12, w, 12); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = N.sub ? 'left' : 'center'; g.font = 'italic 800 118px "Barlow Condensed",Impact,sans-serif'; g.fillText(N.cartel, N.sub ? 34 : w / 2, h / 2 - 2, N.sub ? w * .68 : w * .9); if (N.sub) { g.textAlign = 'right'; g.font = '700 46px "Barlow Condensed",sans-serif'; g.fillText(N.sub, w - 34, h / 2, w * .3); } const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 12; return x; };
function dibujarCiudad(pista, c) {
  const { esc, bosque, mHoja, mAguja, tonos } = c, { L } = pista.ciudad, por = {}; L.forEach(p => { if (p.m) (por[p.m] ||= []).push({ ...p, y: p.y ?? pista.altura(p.x, p.z) - (p.m === 'autoE' ? .02 : .05) }); });
  for (const m in por) { const l = por[m]; const nu = { edif1: 'edifN1', edif2: 'edifN2', edif3: 'edifN3' }[m] || m + 'N', hay = R.mod[nu]; bosque.sumar(m === 'autoE' ? 't_parado' : hay ? nu : m, l, { clave: 'C', lejos: R.mod[nu + '_l'] ? { n: nu + '_l', k: /casa/.test(m) ? 7 : 5 } : null, ...(m === 'autoE' ? { mat: q => material(q === 'faro' ? 'plasticoBlanco' : q === 'stop' ? 'motor' : q) } : {}), tinte: (n, i, p) => n === 'revoque' || n === 'fachada' || n === 'pinturaE' ? p.tin || '#fff' : n === 'teja' || n === 'tejaN' ? p.tin2 || '#8a4a34' : '#fff' }); }
  const ar = L.filter(p => p.arbol).map((p, i) => ({ ...p, y: pista.altura(p.x, p.z) - .1, r: i * 1.7, k: 1 + i % 3 })); for (const k of [1, 2, 3]) for (const q of ['tronco', 'hojas']) { const l = ar.filter(a => a.k === k); if (l.length) bosque.sumar(`arbol${k}_${q}`, l, { mat: m => m === 'hojas' ? mHoja : material(m), lejos: q === 'hojas' ? 'hojas' : null, tinte: m => m === 'hojas' ? tonos() : '#fff' }); }
  for (const p of L) if (p.neg) { const N = NEGOCIOS[p.neg], an = p.neg === 'estacion' || p.neg === 'carga' ? 11 : Math.min(18, N.w * .72), t = cartelNegocio(p.neg), m = new THREE.Mesh(new THREE.PlaneGeometry(an, an * .156), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .45, roughness: .5 })); const fz = { estacion: 5.62, carga: 5.12, conce: 8.9, usados: 8.9, cochera: 8.35 }[p.neg] ?? N.d / 2 + .34; m.position.set(p.x, pista.altura(p.x, p.z) + N.y, p.z + fz + .06); esc.add(m); }
}
// pintura del piso, en el mismo material del terreno
const CIUDAD_GLSL = (() => { const f = v => v.toFixed(2), C = CIUDAD; return {
  fp: `const float SX[6]=float[6](${C.X.map(f)});const float SZ[4]=float[4](${C.Z.map(f)});const float MZ[15]=float[15](${MANZANAS.flat().map(t => /casas/.test(t) ? '1.' : t === 'plaza' ? '2.' : '0.')});float urb=0.;`,
  color: `{vec2 q=w-vec2(${f(C.x)},${f(C.z)});urb=step(abs(q.x),${f(C.a)})*step(abs(q.y),${f(C.b)});float av=step(abs(w.y-540.),8.3)*step(abs(w.x-100.),166.);
    if(urb>.5||av>.5){float dx=99.,dz=99.;int ix=0,iz=0;for(int i=0;i<6;i++){float e=abs(w.x-SX[i]);if(e<dx)dx=e;if(w.x>SX[i])ix=i;}for(int i=0;i<4;i++){float e=abs(w.y-SZ[i]);if(e<dz)dz=e;if(w.y>SZ[i])iz=i;}
      float d=min(dx,dz),aa=fwidth(w.x)+fwidth(w.y)+.01,ri=texture2D(tRuido,w*.31).r;vec3 as=vec3(.058,.060,.064)*(.75+r1.r*.35+ri*.35)*(1.-.35*smoothstep(.62,.7,r1.g));vec3 pin=vec3(.72,.71,.66)*(.6+.5*ri);vec3 col=as;ruG=.88;float gr=0.;
      if(av>.5){float e=abs(w.y-540.);float ln=smoothstep(.22+aa,.22,e)*step(fract(w.x*.05),.55)+smoothstep(.16+aa,.16,abs(e-7.6));float pe=step(142.,abs(w.x-100.))*step(abs(w.x-100.),156.)*step(e,6.6)*step(fract(e*.5),.5);col=mix(as*1.25,pin,clamp(ln+pe,0.,1.)*step(.3,ri+.15));}
      else if(d<5.2){float cr=max(dx,dz);float l=smoothstep(.09+aa,.09,d)*step(fract((dx<dz?w.y:w.x)*.16),.5)*step(9.6,cr);float s=step(6.2,cr)*step(cr,8.9)*step(d,4.9)*step(fract((dx<dz?w.x:w.y)*.62),.5);col=mix(as,pin,clamp(l+s,0.,1.)*step(.28,ri+.12));col*=.75+.25*smoothstep(5.2,4.7,d);}
      else{float cu=step(d,5.55);vec2 g=abs(fract(w/1.55)-.5);float j=smoothstep(.485-aa*.3,.5,max(g.x,g.y));float z=(w.x<SX[0]||w.x>SX[5]||w.y<SZ[0]||w.y>SZ[3])?0.:MZ[iz*5+ix];vec3 bal=vec3(.36,.34,.31)*(.72+ri*.4+.12*r1.r);float h=fract(sin(dot(floor(w/1.55),vec2(12.99,78.23)))*43758.5);bal*=.92+.16*h;bal*=1.-.45*j;col=mix(bal,vec3(.46,.45,.42)*(.7+ri*.4),cu);if(d>8.4&&z>.5){gr=z>1.5?smoothstep(6.6,7.2,abs(max(abs(w.x-(SX[ix]+28.)),abs(w.y-(SZ[iz]+26.)))-1.)):1.;}else if(d>8.4)col=vec3(.21,.205,.195)*(.7+ri*.35+r1.r*.2);}
      diffuseColor.rgb=mix(col,cP,gr);nT.xy*=mix(.22,1.,gr);nG=vec3(0.,1.,0.);kP=0.;kH=0.;}}` }; })();
