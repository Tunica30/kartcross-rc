// MENÚ PRINCIPAL: el garage de fondo con el auto elegido, y el mundo se carga recién al salir a correr.
const MODOS_TXT = [
  ['Carrera', 'Cinco rivales, la pista que elijas y a fondo.'], ['Contrarreloj', 'Vos solo contra tu mejor vuelta.'], ['Campeonato', 'Varias fechas, puntos y un auto especial de premio.'], ['Mundo abierto', 'Todo el campo para andar libre y buscar banderines.'],
  ['Desafíos', 'Pruebas cortas con medalla de bronce, plata y oro.'], ['Mi carrera', 'Ganá plata, comprá vehículos y mejoralos.'], ['Modos locos', 'Eliminación, fútbol con autos y persecución.'], ['Historia', 'Arrancás con un auto viejo y terminás con el garage lleno.'], ['Creativo', 'El mundo de la Historia con todo gratis, para probar lo que quieras.']];
const Menu = {
  k: '', pend: false, suc: Guardado.leer('suc', {}),
  fichas() {
    if (AV.on) { const s = autoSel(); return [s, ...hist.autos.filter(a => a !== s)].slice(0, 6); }
    const mia = claseMia(), f = (c, d) => ({ c: c.id, d, p: {}, suc: this.suc[c.id] || 0 }), otros = CLASES.filter(c => c !== mia && tieneExo(c) && (op.modo !== 5 || profe.autos.includes(c.id))).slice(0, 5);
    return [f(mia, pintar_(AUTOS[op.auto], mia)), ...otros.map((c, i) => f(c, pintar_(AUTOS[(op.auto + i + 1) % 6], c)))];
  },
  // deja a la vista el auto que corresponde. Solo rearma el salón si algo cambió
  ver() {
    if (!post) return; const F = this.fichas(), k = JSON.stringify(F.map(f => [f.c, f.d, f.id, f.p, f.ac, f.col, f.sin, f.rot, f.ox])), hi = AV.on; Garage.abrir('cochera'); Garage.uPiso.value = hi ? hist.piso : .12;
    if (k !== this.k) { this.k = k; const g = Garage.giro; Garage.poner(F); Garage.giro = this.giro ?? g; this.giro = Garage.giro; } else Garage.modelos.forEach((m, i) => { if (F[i] && Garage.lava <= 0) m.uSucio.value = F[i].suc || 0; });
    const [t, d] = MODOS_TXT[op.modo]; $('mTit').textContent = t; $('mTxt').textContent = d; const f = F[0], c = CLASES.find(q => q.id === f.c), A = { ...FISICA, ...c.fis, ...(hi ? ajusteHist(f) : ajusteMio()) }, n = esNafta(f.c), rota = hi && f.rot.findIndex(v => v >= .7), txt = !hi ? c.detalle + '.' : rota >= 0 ? `Tiene rota la rueda ${RUEDA[rota]}. Pasá por la gomería.` : `${n ? 'Nafta' : 'Batería'} al ${Math.round(f.e * 100)} %${f.suc > .3 ? ', y le vendría bien un lavado' : ''}.`, lava = !hi && f.suc > .15;
    $('mFicha').innerHTML = `<h3>${hi && f.viejo && !f.pintado ? 'El del abuelo' : c.nombre}<span class="${n ? 'n' : ''}">${n ? 'Naftero' : 'Eléctrico'}</span></h3><p>${txt}</p><div class="ba">${[['Velocidad', (A.velMax - 18) / 24], ['Aceleración', (A.empuje - 12) / 26], ['Agarre', (A.mu - .6) / .6]].map(([q, v]) => `<span>${q}<u><b style="width:${Math.round(clamp(v, .06, 1) * 100)}%"></b></u></span>`).join('')}</div>${lava ? '<button class="suave" id="mLavar">Lavar</button>' : ''}`;
    if (lava) $('mLavar').onclick = () => { this.suc[f.c] = 0; Guardado.escribir('suc', this.suc); $('mLavar').remove(); Garage.lavar(() => {}); }; $('mAnt').hidden = $('mSig').hidden = op.modo === 4 || hi && hist.autos.length < 2 || op.modo === 5 && profe.autos.length < 2;
  },
  cambio() { Crea.perfil(); Menu.pend = true; if (estado === 'menu') pintarMenu(); },
  otro(s) {
    const g = (l, v) => l[(l.indexOf(v) + s + l.length) % l.length]; if (AV.on) { const l = hist.autos.filter(a => a === autoSel() || !faltaA(a).length); hist.sel = g(l, autoSel()).id; guardarHist(); } else if (op.modo === 5) { profe.veh = g(CLASES.map(c => c.id).filter(i => profe.autos.includes(i)), claseMia().id); guardarProfe(); } else { do op.veh = (op.veh + s + CLASES.length) % CLASES.length; while (!tieneExo(CLASES[op.veh])); guardar(); } this.cambio();
  },
  // al volver de una carrera, el auto queda tan sucio como terminó
  dejar() { this.k = ''; if (!AV.on && yo) { this.suc[yo.clase.id] = +clamp(yo.modelo.uSucio.value, 0, 1).toFixed(2); Guardado.escribir('suc', this.suc); } },
  salir() { const w = cambiaMundo(); if (!w && !Menu.pend) return largar(); cargando(() => { Menu.pend = false; if (w) cargarPista(); else { armarAutos(); ponerClima(); climaDe = mundo; } largar(); }); },
  paso(dt, m) {
    Garage.lento = .05; Garage.paso(dt); Garage.lento = 0; this.giro = Garage.giro; this.t = (this.t || 0) + dt; const g = Garage.modelos[0]; if (g) for (let k = 0; k < 2; k++) g.ruedas[k].eje.rotation.y = Mando.volanteListo() ? m.giro * .5 : Math.sin(this.t * .8) * .3;
    const an = innerWidth / innerHeight; cam.position.y = 1.75; cam.fov = an > 2 ? 34 : 38; cam.lookAt(0, .62, 1.3); cam.updateProjectionMatrix();
  }
};
