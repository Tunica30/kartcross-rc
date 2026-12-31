// HUELLAS CON RELIEVE: cada rueda aplasta el suelo y corre la tierra a los costados. El mapa de alturas acompaña al auto y se repite cada L unidades.
const SURCO = { tSu: { value: null }, uSu: { value: new THREE.Vector4(0, 0, 96, 0) }, uSolDir: U.uSolDir };
const SURCO_GLSL = { clave: 'surco', u: SURCO,
  fp: 'uniform sampler2D tSu;uniform vec4 uSu;uniform vec3 uSolDir;float rS=0.,kS=0.,aS=0.;vec2 gS=vec2(0.);float hSu(vec2 p){vec4 s=texture2D(tSu,p/uSu.z);return s.g*.55*(1.-s.r)-s.r;}',
  color: `if(uSu.w>0.){vec2 dS=abs(vW.xz-uSu.xy);kS=(1.-smoothstep(uSu.z*.42,uSu.z*.48,max(dS.x,dS.y)))*(1.-smoothstep(26.,46.,length(vViewPosition)));if(kS>.01){
    vec3 Vs=normalize(cameraPosition-vW);vec2 pa=Vs.xz/max(Vs.y,.22)*uSu.w,pS=vW.xz;float h=hSu(pS);for(int i=0;i<4;i++){pS=mix(pS,vW.xz+pa*h,.7);h=hSu(pS);}
    float e=1.6*uSu.z/float(textureSize(tSu,0).x);gS=vec2(hSu(pS+vec2(e,0.))-hSu(pS-vec2(e,0.)),hSu(pS+vec2(0.,e))-hSu(pS-vec2(0.,e)))/(2.*e)*uSu.w*kS;
    vec2 sd=uSolDir.xz/max(.12,uSolDir.y)*uSu.w;float so=0.;for(int i=1;i<4;i++){float q=float(i)*.3;so=max(so,hSu(pS+sd*q)-h-q);}
    vec4 sS=texture2D(tSu,pS/uSu.z);rS=sS.r*kS;float lS=sS.g*(1.-sS.r)*kS;diffuseColor.rgb=mix(diffuseColor.rgb,mix(cT*(.62+.2*uMojado),diffuseColor.rgb*.80,aS),smoothstep(.05,.45,rS)*.75);diffuseColor.rgb*=(1.-.34*rS)*(1.+.16*lS)*(1.-.5*smoothstep(.02,.35,so)*kS);
    chr=max(chr,smoothstep(.7,.95,uMojado)*smoothstep(.5,.75,rS)*.85);}}`,
  rug: 'roughnessFactor=mix(roughnessFactor,mix(.86,.30,uMojado),smoothstep(.1,.6,rS)*(1.-chr)*.7);reflejo=max(reflejo,rS*uMojado*.3);',
  normal: '{vec3 nw=inverseTransformDirection(normal,viewMatrix);normal=normalize((viewMatrix*vec4(normalize(nw+vec3(-gS.x,0.,-gS.y)*1.5*(1.-chr)),0.)).xyz);}' };
class Surcos {
  constructor(ren, cal) {
    const n = [1024, 2048, 2048, 4096][cal], L = this.L = 96; this.ren = ren; this.rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: false }); this.n = n; SURCO.tSu.value = this.rt.texture; SURCO.uSu.value.set(0, 0, L, .15);
    const M = this.M = 900, g = this.g = new THREE.BufferGeometry(), id = []; for (let i = 0; i < M; i++) id.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); this.p = new Float32Array(M * 8); this.d = new Float32Array(M * 16); g.setAttribute('position', new THREE.BufferAttribute(this.p, 2)); g.setAttribute('d', new THREE.BufferAttribute(this.d, 4)); g.setIndex(id); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); this.c = 0;
    const base = { depthTest: false, depthWrite: false, side: 2, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
    // d: a lo ancho, a lo largo, fuerza, dibujo de la goma
    this.sello = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...base, blendEquation: THREE.MaxEquation, vertexShader: 'attribute vec4 d;varying vec4 k;void main(){k=d;gl_Position=vec4(position.xy*2.-1.,0.,1.);}', fragmentShader: 'varying vec4 k;void main(){float a=abs(k.x),t=fract(k.y*2.2+a*.55),ta=smoothstep(.10,.22,t)*smoothstep(.78,.66,t),in_=1.-smoothstep(.56,.68,a),r=in_*k.z*mix(1.,.62+.38*ta,k.w),c=smoothstep(.55,.74,a)*(1.-smoothstep(.80,1.,a))*k.z*(.75+.25*sin(k.y*7.+k.x*3.));gl_FragColor=vec4(r,c,0.,1.);}' })); this.sello.frustumCulled = false;
    this.borra = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...base, blendEquation: THREE.ReverseSubtractEquation, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(1./255.,1./255.,0.,0.);}' })); this.borra.frustumCulled = false;
    this.e1 = new THREE.Scene(); this.e1.add(this.sello); this.e2 = new THREE.Scene(); this.e2.add(this.borra); this.cam = new THREE.Camera(); this.due = new Int32Array(144).fill(1e6); this.t = 0; this.v = new Map(); this.todo = true;
  }
  // una rueda en (x, z): guarda dónde estaba y sella el tramo recorrido
  rueda(k, x, z, an, f, dib = 1) {
    const u = this.v.get(k); if (f < .03 || Math.abs(x - this.x) > 44 || Math.abs(z - this.z) > 44) { if (u) this.v.delete(k); return; } if (!u) return void this.v.set(k, { x, z, s: 0, f }); const dx = x - u.x, dz = z - u.z, l = Math.hypot(dx, dz); if (l < .16) return; if (l > 4) return void this.v.delete(k);
    const nx = dz / l * an * 1.75, nz = -dx / l * an * 1.75, ex = dx / l * .05, ez = dz / l * .05, L = this.L, ox = Math.floor(x / L), oz = Math.floor(z / L), px = x / L - ox, pz = z / L - oz, b = 5 / L; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { if (a && (a > 0 ? px > b : px < 1 - b) || c && (c > 0 ? pz > b : pz < 1 - b) || this.c >= this.M) continue; const P = (X, Z, i) => { this.p[this.c * 8 + i * 2] = X / L - ox + a; this.p[this.c * 8 + i * 2 + 1] = Z / L - oz + c; }; P(u.x - ex + nx, u.z - ez + nz, 0); P(u.x - ex - nx, u.z - ez - nz, 1); P(x + ex + nx, z + ez + nz, 2); P(x + ex - nx, z + ez - nz, 3); this.d.set([1, u.s, u.f, dib, -1, u.s, u.f, dib, 1, u.s + l, f, dib, -1, u.s + l, f, dib], this.c * 16); this.c++; }
    u.x = x; u.z = z; u.s = (u.s + l) % 1000; u.f = f;
  }
  paso(dt, x, z, lluvia) {
    this.x = x; this.z = z; SURCO.uSu.value.x = x; SURCO.uSu.value.y = z; const ren = this.ren, T = 8, px = this.n / 12, sucias = []; for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) { const i = Math.floor(x / T) - 6 + a, j = Math.floor(z / T) - 6 + b, o = ((j % 12) + 12) % 12 * 12 + ((i % 12) + 12) % 12, k = i * 4096 + j; if (this.due[o] !== k) { this.due[o] = k; sucias.push(o); } }
    this.t += dt * (1 + lluvia * 2.5); const borra = this.t > .9; if (!sucias.length && !borra && !this.c) return; const ant = ren.getRenderTarget(), au = ren.autoClear, cc = this.cc ||= new THREE.Color(), al = ren.getClearAlpha(); ren.getClearColor(cc); ren.autoClear = false; ren.setClearColor(0, 0); const rt = this.rt;
    if (sucias.length) { if (sucias.length > 100) { rt.scissorTest = false; ren.setRenderTarget(rt); ren.clear(true, false, false); } else { rt.scissorTest = true; for (const o of sucias) { const a = o % 12, b = o / 12 | 0, x0 = Math.floor(a * px), y0 = Math.floor(b * px); rt.scissor.set(x0, y0, Math.floor((a + 1) * px) - x0, Math.floor((b + 1) * px) - y0); ren.setRenderTarget(rt); ren.clear(true, false, false); } rt.scissorTest = false; } }
    ren.setRenderTarget(rt); if (borra) { this.t = 0; ren.render(this.e2, this.cam); } if (this.c) { this.g.setDrawRange(0, this.c * 6); this.g.attributes.position.needsUpdate = this.g.attributes.d.needsUpdate = true; ren.render(this.e1, this.cam); this.c = 0; } ren.setRenderTarget(ant); ren.autoClear = au; ren.setClearColor(cc, al);
  }
  limpiar() { this.due.fill(1e6); this.v.clear(); }
  borrar() { this.rt.dispose(); this.g.dispose(); SURCO.tSu.value = null; SURCO.uSu.value.w = 0; }
}
