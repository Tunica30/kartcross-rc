// LA CASA DEL ABUELO: la historia nueva arranca a pie. Hay que encontrar la llave, abrir la cochera, arreglar el auto y salir.
// hist.ini: 0 carta, 1 buscar la llave, 2 abrir el portón, 3 mirar el auto, 4 juntar y arreglar, 5 subirse. Sin valor: ya empezó.
const CASA_AB = { x: -152, z: 280, cx: -127, cz: 281, may: { x: -146.4, z: 287.2 }, parada: { x: -22, z: 305 } };
const ABU_PIDE = { soga: 1, chatarra: 2 };
const Abuelo = {
  get on() { return AV.on && hist.ini >= 0 && hist.ini < 9; }, ab: 0,
  // choques fijos: casa, paredes de la cochera, tanque y molino. Va con la lista de la ciudad
  cosas(L) { const C = CASA_AB, p = (x, z, w, d, m, o) => L.push({ x, z, r: 0, w, d, ...(m ? { m } : {}), ...o }); p(C.x, C.z, 11, 9, 'casa1', { tin: '#e3d3b4', tin2: '#7d3f30' }); for (const s of [-1, 1]) { p(C.cx + s * 4, C.cz, .5, 9); p(C.cx + s * 3.4, C.cz + 4.5, 1.2, .5); } p(C.cx, C.cz - 4.3, 8, 1.4); p(C.cx + 3.2, C.cz - 3.0, 1, 1); p(C.cx - 3.2, C.cz - 2.9, .8, .8); p(C.x - 11, C.z - 9, 4.4, 4.4); p(C.x - 15, C.z - 5, 1.6, 1.6); },
  armar() { // dibujo: una sola vez por mundo
    if (this.esc === mundo.esc) return; this.esc = mundo.esc; const G = this.G = new THREE.Group(), C = CASA_AB, A = pista.altura; mundo.esc.add(G);
    const pon = (n, x, z, r = 0, y = 0, pa = G) => { const g = new THREE.Group(); for (const { geo, m } of R.mod[n]) { const q = new THREE.Mesh(geo, material(m)); q.castShadow = q.receiveShadow = true; g.add(q); } g.position.set(x, (pa === G ? A(x, z) : 0) + y, z); g.rotation.y = r; pa.add(g); return g; };
    this.pon = pon; pon('ab_cochera', C.cx, C.cz, 0, -.09); this.hojas = [-1, 1].map(s => { const g = pon('ab_hoja', C.cx + s * 2.72, C.cz + 4.62, 0, -.02), i = new THREE.Group(); while (g.children.length) i.add(g.children[0]); i.scale.x = -s; g.add(i); if (s > 0) i.traverse(o => { if (o.isMesh) o.material = o.material; }); return g; }); this.can = pon('ab_candado', C.cx, C.cz + 4.78, 0, 1.55);
    pon('ab_molino', C.x - 15, C.z - 5); this.rueda = pon('ab_rueda', C.x - 15, C.z - 5, 0, 10.05); this.rueda.position.z += .42; pon('ab_tanque', C.x - 11, C.z - 9); pon('ab_buzon', C.x + 9, C.z + 21, .2); this.mac = pon('ab_maceta', C.may.x, C.may.z, .3); pon('ab_maceta', C.may.x - 1.6, C.may.z + .1, 1.4); this.lla = pon('ab_llave', C.may.x, C.may.z, .7, .03); this.lla.scale.setScalar(1.3); this.lla.visible = false;
    for (let x = C.x - 14; x <= C.cx + 12; x += 4.15) if (Math.abs(x - (C.x + 9)) > 3 && Math.abs(x - C.cx) > 6) pon('ab_cerco', x, C.z + 19.6); pon('parada', C.parada.x - 1, C.parada.z + 6.2, Math.PI); pon('bancoV', C.x - 3.6, C.z + 7.6, 0);
    this.f = [-1.9, -.65, .65, 1.9].map(d => { const f = { x: C.cx + d, z: C.cz + 4.6, r: .62, y: 1e3 }, k = Math.floor(f.x / 16) * 1000 + Math.floor(f.z / 16); (pista.fijos.get(k) || pista.fijos.set(k, []).get(k)).push(f); return f; }); this.fA = [-1, 1].flatMap(s => [.4, 1, 1.6, 2.2, 2.6].map(t => { const f = { x: C.cx + s * (2.72 + .37 * t), z: C.cz + 4.62 + .93 * t, r: .3, y: 1e3 }, k = Math.floor(f.x / 16) * 1000 + Math.floor(f.z / 16); (pista.fijos.get(k) || pista.fijos.set(k, []).get(k)).push(f); return f; })); this.ab = this.on && hist.ini < 3 ? 0 : 1; this.puertas();
    const P = this.pol = new THREE.PointLight('#ffce8a', 0, 13, 1.6); P.position.set(C.cx, A(C.cx, C.cz) + 2.7, C.cz); mundo.esc.add(P); /* siempre prendida en la escena: si aparece o desaparece, la placa rearma todos los materiales y el juego se clava */ this.trabas();
  },
  // ¿hay una pared de la cochera o una hoja del portón en este punto? Para que la cámara no la atraviese
  tapa(x, z) { const C = CASA_AB, u = Math.abs(x - C.cx), w = z - C.cz; if (u > 5 || w < -5 || w > 8 || !this.hojas) return false; if (w < 4.8 && w > -4.8 && Math.abs(u - 4) < .32) return true; if (u < 4.2 && Math.abs(w + 4.5) < .32) return true; if (Math.abs(w - 4.55) < .32 && u < 4.2 && (u > 2.6 || this.ab < .5)) return true; if (this.ab > .5 && w > 4.5 && w < 7.4 && Math.abs(u - 2.72 - .37 * (w - 4.62) / .93) < .32) return true; return false; },
  trabas() { this.f.forEach(f => { f.roto = this.ab > .6; }); this.fA.forEach(f => { f.roto = this.ab < .95; }); },
  puertas() { const u = this.ab * this.ab * (3 - 2 * this.ab); this.hojas[0].rotation.y = -u * 1.95; this.hojas[1].rotation.y = u * 1.95; this.can.visible = this.ab < .02; },
  destino() { const C = CASA_AB, t = hist.ini; return t < 2 ? { x: C.may.x, z: C.may.z + 1, n: 'La casa del abuelo' } : { x: C.cx, z: C.cz + 6, n: 'La cochera' }; },
  // arranca la partida: en la parada del colectivo, o en el patio si ya había llegado
  empezar() {
    const C = CASA_AB, n = hist.ini; Object.assign(yo, { x: C.cx, z: C.cz - .3, ang: 0, vx: 0, vz: 0, vy: 0, w: 0 }); yo.y = pista.altura(yo.x, yo.z); hist.pos = { x: yo.x, z: yo.z, a: 0 }; this.armar(); estado = 'carrera'; cinta = null; Pie.bajar(true); const p = n < 2 ? { x: C.parada.x, z: C.parada.z + 1.5, a: -Math.PI / 2 } : { x: C.cx, z: C.cz + 12, a: Math.PI }; Object.assign(Pie, { x: p.x, z: p.z, y: pista.altura(p.x, p.z), ang: p.a, yaw: p.a, raton: 0 }); Pie.camara(1, true); Dia.h = n ? Dia.h : 8.4; Dia.hora?.(); if (!n) this.carta(); this.obj();
  },
  carta() { AV.quieto = true; const e = $('carta'); e.hidden = false; document.body.classList.remove('corriendo'); $('cartaOk').onclick = () => this.leida(); $('cartaOk').focus(); },
  leida() { $('carta').hidden = true; AV.quieto = false; document.body.classList.add('corriendo'); document.activeElement?.blur(); this.va(1); cartel('Andá a la casa del abuelo', 3); },
  va(n) { hist.ini = n; guardarHist(); this.txt = ''; this.obj(); },
  obj() {
    const e = $('hObj'), n = hist.ini; if (!this.on || !Pie.on && n !== 5) { e.hidden = true; return; } const F = [Moch.L], c = k => Math.min(ABU_PIDE[k], Moch.cuenta(k, F)), d = Math.hypot(Pie.x - CASA_AB.may.x, Pie.z - CASA_AB.may.z), li = (ok, t) => `<li class="${ok ? 'ya' : ''}">${t}</li>`;
    const t = n < 2 ? (d > 30 ? ['Andá a la casa del abuelo', 'Mirá el mapa: la ruta celeste te lleva. Con Shift corrés.'] : ['Buscá la llave', 'La carta dice que está debajo de la maceta, al lado de la puerta.']) : n === 2 ? ['Abrí la cochera', 'El portón tiene candado, y vos tenés la llave.'] : n === 3 ? ['Mirá el auto', 'Está adentro, tapado de polvo.'] : n === 4 ? ['Arreglá el auto', `<ul>${li(c('chatarra') >= 2, `Chatarra: ${c('chatarra')} de 2. Hay tirada alrededor de la cochera.`)}${li(c('soga'), c('soga') ? 'Correa de soga: lista' : `Juncos: ${Math.min(OBJ.soga.receta.fibra || 3, Moch.cuenta('fibra', F))} de ${OBJ.soga.receta.fibra || 3}. Crecen en la orilla de la laguna, atrás de la casa.`)}${c('soga') ? '' : li(0, 'Abrí la mochila con I y hacé una soga: va a ser la correa.')}</ul>`] : ['¡Arrancó!', 'Subite al auto con E.'];
    const h = `<b>${t[0]}</b>${t[1][0] === '<' ? t[1] : `<span>${t[1]}</span>`}`; e.hidden = !!Moch.abierta && n !== 4; if (h !== this.txt) { this.txt = h; e.innerHTML = h; }
  },
  // lo que se puede hacer acá, para el aviso de la tecla E
  buscar(mete, ve) {
    if (!this.on) return; const C = CASA_AB, n = hist.ini; if (n === 1) { const d = ve(C.may.x, C.may.z, .3, 2); if (d >= 0) mete(Math.max(0, d - .5), { t: 'Levantar la maceta', x: C.may.x, z: C.may.z, g: 'agachar', dur: 1.3, fin: () => { this.lla.visible = true; this.mac.position.x += .55; this.mac.rotation.z = -.2; Sonido.luz(true); cartel('¡La llave de la cochera!', 2.6, 'bien'); setTimeout(() => { this.lla.visible = false; }, 1500); this.va(2); } }); }
    if (n === 2) { const d = ve(C.cx, C.cz + 4.7, .5, 2.4); if (d >= 0) mete(Math.max(0, d - .5), { t: 'Abrir el candado', x: C.cx, z: C.cz + 4.7, g: 'atar', dur: 1.5, fin: () => { this.abre = true; Sonido.golpe(2, true); this.can.visible = false; this.va(3); } }); }
    if (n === 5 && Pie.lejosAuto() < 2.4) mete(0, { t: 'Subir al auto', f: () => Pie.subir() });
    if (n === 3 || n === 4) { const la = Pie.lejosAuto(); if (la < 1.7) { const si = n === 4 && Object.entries(ABU_PIDE).every(([k, v]) => Moch.cuenta(k, [Moch.L]) >= v); mete(0, n === 3 ? { t: 'Revisar el auto', x: yo.x, z: yo.z, g: 'agachar', dur: 1.6, fin: () => { AV.decir('Tito', 'Soy Tito, el mecánico del pueblo. Ese fierro hace años que no arranca: le falta la correa y hay que emparchar el escape.'); AV.decir('Tito', 'Con dos chatarras y una soga bien hecha lo sacás andando. Los juncos para la soga crecen en la orilla de la laguna.'); this.va(4); Suelo.clave = ''; } } : si ? { t: 'Arreglar el auto', x: yo.x, z: yo.z, g: 'golpe', dur: 5.5, txt: 'Arreglando el auto', fin: () => this.arranca() } : { t: 'Te faltan materiales para arreglarlo', no: 1 }); } }
  },
  arranca() { for (const [k, v] of Object.entries(ABU_PIDE)) Moch.gastar(k, v); const s = yo; Sonido.explosion?.(.05); for (let i = 0; i < 26; i++) mundo.part.terron(s.x + (Math.random() - .5), s.y + .4, s.z - 1.6, (Math.random() - .5) * 2, .8 + Math.random(), -1.5 - Math.random() * 2, .12, this.cH ||= new THREE.Color('#4a4a4c'), .2); sacude = 1.4; cartel('¡Arrancó!', 2.4, 'bien'); this.va(5); },
  subio() { if (hist.ini !== 5) return; hist.ini = 9; hist.empezo = 1; $('hObj').hidden = true; AV.capitulo(0); guardarHist(); },
  // cosas puestas a mano para esta parte, además de lo que hay tirado en el mundo
  extra: [['fibra', -108.5, 256], ['fibra', -111, 253], ['fibra', -106.5, 259.5], ['fibra', -113.5, 251], ['fibra', -105, 262.5], ['fibra', -109.5, 260], ['chatarra', -120.6, 278], ['chatarra', -121, 285.5], ['chatarra', -133.6, 276.5], ['chatarra', -134.5, 289], ['rama', -140, 292], ['rama', -117, 291], ['piedra', -139, 274], ['piedra', -116, 283]].map(([t, x, z], i) => ({ k: 'ab' + i, t, x, z, g: i * 1.7, e: 1, v: false, golpes: 0 })),
  sueltos(x, z, R) { if (Math.abs(x + 125) > R + 40 || Math.abs(z - 275) > R + 40) return []; return this.extra.filter(q => Math.hypot(q.x - x, q.z - z) < R && Suelo.hay(q)).map(q => (q.y ??= pista.altura(q.x, q.z), q)); },
  paso(dt) {
    if (!pista?.abierto) return; this.armar(); this.G.visible = Math.hypot(quien().x + 138, quien().z - 281) < 420; if (!this.G.visible) { this.pol.intensity = 0; return; } this.rueda.rotation.z -= dt * (.7 + .5 * Math.sin(Dia.h || 0)); this.pol.intensity = this.ab > .1 ? 9 + 14 * (mundo.nk || 0) : 4;
    const q = this.on && hist.ini < 3 ? 0 : 1; if (this.ab !== q) { this.ab = clamp(this.ab + (q ? dt * .55 : -9), 0, 1); this.trabas(); this.puertas(); if (Math.random() < dt * 14) mundo.part.terron(CASA_AB.cx + (Math.random() - .5) * 5, this.G.children[0].position.y + 3, CASA_AB.cz + 4.7, 0, -.2, .3, .05, this.cP ||= new THREE.Color('#b8a27c'), .1); }
    if (this.on) { if ((this.tO = (this.tO || 0) - dt) < 0) { this.tO = .25; this.obj(); } }
  }
};
// TERRENOS en venta para hacer la casa propia: lados de n cuadros de 2,5. Van acá porque el relieve los aplana al cargar
const LOTES = [
  { id: 'c1', n: 8, x: -62, z: -230, $: 5000, nom: 'Terreno chico del norte' },
  { id: 'c2', n: 8, x: 88, z: -340, $: 5000, nom: 'Terreno chico del este' },
  { id: 'm1', n: 12, x: -20, z: 340, $: 13000, nom: 'Terreno de la laguna' },
  { id: 'm2', n: 12, x: -230, z: -325, $: 13000, nom: 'Terreno del pinar' },
  { id: 'm3', n: 12, x: 755, z: 440, $: 13000, nom: 'Terreno del desierto' },
  { id: 'g1', n: 18, x: -220, z: 485, $: 29000, nom: 'Terreno grande del embalse' }
].map(l => ({ ...l, a: l.n * 1.25 }));
const enLote = (x, z, m = 0) => { for (const l of LOTES) if (Math.abs(x - l.x) < l.a + m && Math.abs(z - l.z) < l.a + m) return l; return null; };
