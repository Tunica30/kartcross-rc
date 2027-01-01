// CIELO: atmósfera y nubes volumétricas. Las nubes se calculan por raymarching en una textura con forma
// de cúpula, de a un pedacito por cuadro, así cuestan poco y pueden tener muchos pasos.
const CLIMAS = {
  despejado: { cob: .45, gris: 0, sol: 1, amb: 1, niebla: 420, viento: .7, lluvia: 0 }, nublado: { cob: .66, gris: .45, sol: .42, amb: .95, niebla: 330, viento: 1.1, lluvia: 0 }, lluvia: { cob: 1.02, gris: 1, sol: .1, amb: .8, niebla: 170, viento: 1.9, lluvia: 1 }
};
const HORAS = {
  dia: { cenit: [.11, .29, .72], hor: [.52, .70, .90], sol: [1, .90, .74], fuerza: 4.4 }, tarde: { cenit: [.13, .20, .46], hor: [.98, .56, .30], sol: [1, .62, .32], fuerza: 4.2 },
  noche: { cenit: [.010, .016, .040], hor: [.030, .040, .072], sol: [.62, .74, 1], fuerza: .75, disco: .10, esc: .05 }
};
const cieloGLSL = `uniform vec3 uCen,uHor,uSolDir,uSolRad;uniform float uGris,uEsc;
vec3 atmos(vec3 d){float y=max(d.y,0.);float m=max(dot(d,uSolDir),0.);vec3 c=mix(uHor,uCen,pow(y,.42)*.98);c+=uSolRad*(pow(m,6.)*.05+pow(m,90.)*.10);vec3 g=uEsc*vec3(.52,.56,.62)*mix(1.15,.8,pow(y,.6));return mix(c,g,uGris);}`;
class Cielo {
  constructor(ren, calidad) {
    this.ren = ren; const N = this.N = calidad > 1 ? 1024 : calidad ? 768 : 512; this.tejas = 4; this.k = 0; this.mez = 1; this.t = 0;
    const rt = () => new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = rt(); this.b = rt(); this.c = rt();
    const S = 48, datos = new Uint8Array(S ** 3 * 2), rnd = azar(9), pt = [];
    const worley = n => { const p = Array.from({ length: n ** 3 }, () => [rnd(), rnd(), rnd()]); return (x, y, z) => { x *= n; y *= n; z *= n; const i = x | 0, j = y | 0, k = z | 0; let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const q = p[((i + a + n) % n) * n * n + ((j + b + n) % n) * n + ((k + c + n) % n)], d = (i + a + q[0] - x) ** 2 + (j + b + q[1] - y) ** 2 + (k + c + q[2] - z) ** 2; if (d < m) m = d; } return 1 - Math.min(1, Math.sqrt(m)); }; };
    const valor = n => { const p = Float32Array.from({ length: n ** 3 }, rnd), s = t => t * t * (3 - 2 * t); return (x, y, z) => { x *= n; y *= n; z *= n; const i = x | 0, j = y | 0, k = z | 0, a = s(x - i), b = s(y - j), c = s(z - k), g = (u, v, w) => p[((i + u) % n) * n * n + ((j + v) % n) * n + ((k + w) % n)]; return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), a), lerp(g(0, 1, 0), g(1, 1, 0), a), b), lerp(lerp(g(0, 0, 1), g(1, 0, 1), a), lerp(g(0, 1, 1), g(1, 1, 1), a), b), c); }; };
    const w1 = worley(4), w2 = worley(8), w3 = worley(15), v1 = valor(4), v2 = valor(8), v3 = valor(16);
    for (let z = 0, o = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = x / S, b = y / S, c = z / S, w = w1(a, b, c) * .6 + w2(a, b, c) * .28 + w3(a, b, c) * .12, v = v1(a, b, c) * .55 + v2(a, b, c) * .3 + v3(a, b, c) * .15; datos[o++] = clamp(v * .55 + w * .55 - .05, 0, 1) * 255; datos[o++] = clamp(w2(a, b, c) * .6 + w3(a, b, c) * .4, 0, 1) * 255; }
    const t3 = new THREE.Data3DTexture(datos, S, S, S); t3.format = THREE.RGFormat; t3.minFilter = t3.magFilter = THREE.LinearFilter; t3.wrapS = t3.wrapT = t3.wrapR = THREE.RepeatWrapping; t3.unpackAlignment = 1; t3.needsUpdate = true;
    const V = THREE.Vector3; this.u = { uCen: { value: new V() }, uHor: { value: new V() }, uSolDir: U.uSolDir, uSolRad: { value: new V() }, uGris: { value: 0 }, uCob: { value: .4 }, uTn: { value: 0 }, t3: { value: t3 }, uA: { value: null }, uB: { value: null }, uM: { value: 0 }, uFlash: { value: 0 }, uEsc: { value: 1 } };
    const pasos = calidad > 1 ? 72 : calidad ? 48 : 30;
    this.mNubes = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'out vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `precision highp sampler3D;in vec2 q;out vec4 o;uniform sampler3D t3;uniform float uCob,uTn;${cieloGLSL}
      const float RP=9000.,H0=1100.,H1=2500.;
      float den(vec3 p,float h,bool fino){vec3 w=p+vec3(uTn*22.,0.,uTn*9.);float b=texture(t3,w*vec3(.00016,.00024,.00016)).r;float g=texture(t3,vec3(w.xz*.000045,.37).xzy).r;
        float c=uCob+(g-.5)*.9; float f=smoothstep(0.,.16,h)*smoothstep(1.,.35,h); float d=(b*.95+.03)*f-(1.-c)*.62; if(d<=0.)return 0.; if(fino)d-=(1.-texture(t3,w*.0011+vec3(0.,uTn*.004,0.)).g)*.17*(1.-d); return clamp(d*3.2,0.,1.);}
      float hg(float c,float g){return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796;}
      void main(){float r2=dot(q,q);if(r2>1.12){o=vec4(0.,0.,0.,1.);return;}vec3 d=vec3(2.*q.x,1.-r2,2.*q.y)/(1.+r2);d.y=max(d.y,.004);d=normalize(d);
        float B=RP*d.y,t0=-B+sqrt(B*B+H0*(2.*RP+H0)),t1=-B+sqrt(B*B+H1*(2.*RP+H1));t1=min(t1,t0+9000.);float n=${pasos}.,dt=(t1-t0)/n;
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float t=t0+dt*j,T=1.;vec3 L=vec3(0.);float mu=dot(d,uSolDir);float fase=mix(hg(mu,.75),hg(mu,-.2),.45)*5.+.28;
        vec3 am=mix(uCen,uHor,.45)*1.05+uSolRad*.018;am=mix(am,vec3(.62,.66,.72)*uEsc,uGris);float dis=0.,pe=0.;
        for(float i=0.;i<n;i++){vec3 p=d*t;float h=(length(p+vec3(0.,RP,0.))-RP-H0)/(H1-H0);float e=den(p,h,true);
          if(e>.004){float s=0.;for(float k=1.;k<6.;k++){vec3 z=p+uSolDir*k*k*26.;float hz=(length(z+vec3(0.,RP,0.))-RP-H0)/(H1-H0);s+=den(z,hz,false)*k*52.;}
            float x=s*.016;float luz=(exp(-x)*.75+exp(-x*.22)*.28)*(1.-exp(-e*9.))*1.25;vec3 S=uSolRad*luz*fase*.30*mix(1.,.10,uGris)+am*(.35+.65*clamp(h,0.,1.));float a=exp(-e*dt*.011);L+=S*(1.-a)*T;dis+=t*(1.-a)*T;pe+=(1.-a)*T;T*=a;if(T<.01)break;}
          t+=dt;}
        float le=pe>0.?dis/pe:0.;float ni=1.-exp(-le*.000055);L=mix(L,atmos(d)*(1.-T),ni);float bo=smoothstep(0.,.05,d.y);o=vec4(L*bo,mix(1.,T,bo));}` });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const tri = new THREE.Mesh(g, this.mNubes); tri.frustumCulled = false; this.es = new THREE.Scene(); this.es.add(tri); this.cam = new THREE.Camera();
    this.malla = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 p;void main(){p=position;vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=c;gl_Position.z=c.w*.999999;}',
      fragmentShader: `varying vec3 p;uniform sampler2D uA,uB;uniform float uM,uFlash;${cieloGLSL}
      void main(){vec3 d=normalize(p);vec3 c=atmos(d);if(uEsc<.5){float es=smoothstep(.45,.12,uEsc);vec3 g=d*190.;vec3 i=floor(g);float h=fract(sin(dot(i,vec3(12.9898,78.233,37.719)))*43758.5);vec3 f=fract(g)-.5;c+=vec3(.9,.95,1.)*step(.9965,h)*smoothstep(.42,.0,length(f))*(.3+1.2*fract(h*917.))*smoothstep(.02,.25,d.y)*(1.-uGris)*es;}float m=dot(d,uSolDir);c+=uSolRad*smoothstep(.99965,.9998,m)*mix(22.,14.,smoothstep(.1,.5,uEsc))*(1.-uGris);vec3 e=normalize(vec3(d.x,max(d.y,0.),d.z));vec2 q=e.xz/(1.+e.y)*.5+.5;vec4 n=mix(texture2D(uA,q),texture2D(uB,q),uM);c=c*n.a+n.rgb;c*=1.+uFlash;gl_FragColor=vec4(c,0.);}` })); this.malla.renderOrder = 5; this.malla.frustumCulled = false;
  }
  teja(rt, i) {
    const n = this.tejas, s = this.N / n, r = this.ren, ant = r.getRenderTarget(), ac = r.autoClear;
    rt.scissor.set((i % n) * s, Math.floor(i / n) * s, s, s); rt.scissorTest = true; r.setRenderTarget(rt); r.autoClear = false; r.render(this.es, this.cam); r.autoClear = ac; r.setRenderTarget(ant);
  }
  completo() { this.u.uTn.value = this.t; for (const rt of [this.a, this.b]) for (let i = 0; i < this.tejas ** 2; i++) this.teja(rt, i); this.u.uA.value = this.a.texture; this.u.uB.value = this.b.texture; this.u.uM.value = 1; this.k = 0; }
  paso(dt, viento) {
    this.t += dt * viento; const n = this.tejas ** 2; if (this.k === 0) this.u.uTn.value = this.t; this.teja(this.c, this.k); this.u.uM.value = Math.min(1, (this.k + 1) / n);
    if (++this.k >= n) { const x = this.a; this.a = this.b; this.b = this.c; this.c = x; this.k = 0; this.u.uA.value = this.a.texture; this.u.uB.value = this.b.texture; this.u.uM.value = 0; }
  }
}
