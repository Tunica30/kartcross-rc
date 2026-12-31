// BATERÍA Y BOXES: en la carrera larga la batería se gasta con el gas y se recarga parando en el rectángulo de boxes.
const VUELTAS_BOX = 12, BAT_BAJA = .15;
function ubicarBoxes(p, def) { // el tramo más derecho cerca de la largada, sin saltos ni barro
  const N = p.N, largo = 16; let m = null; for (let s = -90; s <= 90; s += 2) { if (s > -30 && s < 14) continue; let c = 0; for (let u = -4; u <= largo + 4; u += 2) { const q = p.en(s + u), i = (((s + u) % N) + N) % N; c = Math.max(c, Math.abs(q.ks) * 40 + (Math.abs(q.h) > .04 ? 9 : 0) + (p.zonaEn(i) ? 9 : 0)); if (p.atajo && i > p.atajo.i - 6 && i < p.atajo.j + 6) c = Math.max(c, 9); for (const w of p.maderas) if (i >= w.i - 3 && i <= w.i + w.largo + 3) c = Math.max(c, 9); } c += Math.abs(s) * .004; if (!m || c < m.c) m = { c, s }; }
  const s = (m.s + N) % N; return { s, largo, lat: (p.L[(Math.round(s) + 8) % N] > 0 ? -1 : 1) * 3.55 };
}
// lo que falta para llegar a boxes, en unidades
const distBox = a => { const P = a.pista, b = P.boxes; return ((((b.s - a.s) % P.N) + P.N) % P.N) * P.ds; };
const enBox = a => { const P = a.pista, b = P.boxes, d = ((((a.s - b.s) % P.N) + P.N) % P.N); return d < b.largo && !a.enA && Math.sign(a.lat) === Math.sign(b.lat) && Math.abs(a.lat) > 1.7; };
function pasoBateria(a, dt) {
  const g = a.usando ? 1.6 : 1; a.bat = Math.max(0, a.bat - (a.ctl.gas * .0078 * g + .0006) * dt); a.cargando = false;
  if (enBox(a) && Math.abs(a.vel) < 1.6 && a.ctl.gas < .3) { a.bat = Math.min(1, a.bat + dt / 6.5); a.cargando = a.bat < 1; a.paro = true; }
  a.pot = a.bat > BAT_BAJA ? 1 : lerp(.5, 1, a.bat / BAT_BAJA);
}
// Rival: decide cuándo parar y se arrima. Devuelve { lat, tope } mientras va a boxes
function rivalBoxes(a, vueltas) {
  if (!a.conBat || a.fin) return null; const d = distBox(a), b = a.pista.boxes, faltan = vueltas - a.s / a.pista.N, gasto = .235;
  if (a.quiereB) { if (a.bat > Math.min(.97, faltan * gasto + .12)) { a.quiereB = false; return null; } }
  else if (d < 70 && d > 45 && a.bat < (a.limB ??= .36 + Math.random() * .14) && a.bat < faltan * gasto) a.quiereB = true;
  if (!a.quiereB) return null; const adentro = enBox(a), q = (a.numB ?? 0) % 3 * 4.6 + 2.5, dp = d > a.pista.largo * .5 ? d - a.pista.largo + q : d + q; // cada uno para en su lugar
  if (dp < -b.largo) return null; return { lat: dp < 34 ? b.lat : null, tope: dp < .8 && adentro ? 0 : Math.sqrt(Math.max(0, dp - .4) * 2 * 7) + .8 };
}
