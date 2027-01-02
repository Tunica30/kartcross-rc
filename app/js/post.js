// POST: iluminación global en pantalla (luz que rebota + oclusión + contacto), reflejos SSR, brillo y tono.
const NO = 6; // cuántos vehículos ajenos llevan desenfoque de movimiento propio
class Post {
  constructor(ren, cal) {
    this.ren = ren; this.cal = cal; const H = THREE.HalfFloatType, L = THREE.LinearFilter; this.esc = new THREE.Scene(); this.cam = new THREE.Camera();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false; this.esc.add(this.tri);
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: H, minFilter: L, magFilter: L, depthBuffer: false });
    const dt = new THREE.DepthTexture(4, 4, THREE.FloatType); this.sc = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: op.liv ? 2 : cal ? 4 : 0, depthTexture: dt }); this.gi = rt(); this.gi2 = rt(); this.ss = rt(); this.co = rt(); this.mo = rt(); this.df = rt(); this.bl = Array.from({ length: 5 }, rt); this.bs = Array.from({ length: 5 }, rt);
    const V = this.u = { tC: { value: this.sc.texture }, tD: { value: dt }, tG: { value: null }, tS: { value: null }, tB: { value: null }, uPi: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() }, uVi: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uSolV: { value: new THREE.Vector3() }, uSolF: { value: 1 }, uDir: { value: new THREE.Vector2() }, uT: U.uT, tAgua: { value: null }, uExp: { value: 1.22 }, uLente: { value: 0 }, uAsp: { value: 1 }, uLluvia: U.uLluvia, uGiF: { value: 1 }, uVel: { value: 0 }, uFrio: { value: 0 }, uPv: { value: new THREE.Matrix4() }, uAi: { value: new THREE.Matrix4() }, uAv: { value: new THREE.Matrix4() }, uCaja: { value: new THREE.Vector3(1.2, 1.75, 1.45) }, uAp: { value: new THREE.Matrix4() }, uOb: { value: 0 }, uOi: { value: Array.from({ length: NO }, () => new THREE.Matrix4()) }, uOp: { value: Array.from({ length: NO }, () => new THREE.Matrix4()) }, uOc: { value: Array.from({ length: NO }, () => new THREE.Vector3()) }, uOn: { value: 0 }, uFoco: { value: 7 }, uDof: { value: 0 }, uBar: { value: 0 }, uColB: { value: new THREE.Color('#4a3220') }, tRu: { value: null }, tGl: { value: null } }; this.vpA = new THREE.Matrix4(); this.autoA = new THREE.Matrix4(); this.posA = new THREE.Vector3(); this.M = new THREE.Matrix4();
    // T0 lee sin niveles: da lo mismo (estas imágenes no tienen) y a la placa le lleva mucho menos preparar los bucles
    const com = `#define T0(s,q) textureLod(s,q,0.)
      varying vec2 v;uniform sampler2D tC,tD,tG,tS,tB;uniform mat4 uPi,uP,uVi;uniform vec2 uPx,uDir;uniform vec3 uSolV;uniform float uT,uSolF,uExp,uLente,uAsp,uLluvia,uGiF,uVel,uFrio;
      // posición y profundidad en la cámara, con las cuentas justas (la matriz es casi toda ceros)
      float Zp(vec2 q){return uPi[3][2]/(uPi[2][3]*(T0(tD,q).r*2.-1.)+uPi[3][3]);}
      vec3 P(vec2 q){float z=Zp(q);return vec3(((q*2.-1.)*vec2(uPi[0][0],uPi[1][1])+uPi[3].xy)*-z,z);}
      vec3 N(vec2 q,vec3 p){vec3 a=P(q+vec2(uPx.x,0.))-p,b=p-P(q-vec2(uPx.x,0.)),c=P(q+vec2(0.,uPx.y))-p,d=p-P(q-vec2(0.,uPx.y));return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));}
      float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
    const M = fs => new THREE.ShaderMaterial({ uniforms: V, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: com + fs });
    const n = cal > 1 ? 16 : 10, nc = cal > 2 ? 18 : 12, lc = cal > 2 ? '1.90' : '.85';
    this.mGi = M(`void main(){float z=T0(tD,v).r;if(z>=1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}vec3 p=P(v),n=N(v,p);p+=n*.012*(1.+length(p)*.03);float r=1.5,ra=min(r*uP[1][1]*.5/-p.z,.28),j=ign(gl_FragCoord.xy),oc=0.;vec3 gi=vec3(0.);
      for(int i=0;i<${n};i++){float k=(float(i)+j)/${n}.;float a=float(i)*2.39996+j*6.2832;vec2 q=v+vec2(cos(a)/uAsp,sin(a))*ra*(k*k*.9+.02);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;vec3 s=P(q)-p;float d=length(s);float c=max(0.,dot(n,s/d)-.06);float f=max(0.,1.-d/(r*1.35));oc+=c*f*(1.-k*.35);gi+=min(max(T0(tC,q).rgb,vec3(0.)),vec3(3.))*c*f;}
      float ao=clamp(1.-oc*${(3.1 / n).toFixed(4)},0.,1.);
      // sombra de contacto: un rayo cortito hacia el sol, para que las ruedas y los objetos pisen el suelo
      float cs=0.;if(uSolF>.02){vec3 q=p+n*.01;float st=.03,lg=0.;q+=uSolV*st*j;for(int i=0;i<${nc};i++){st*=1.12;q+=uSolV*st;lg+=st;vec4 c=uP*vec4(q,1.);vec2 w=c.xy/c.w*.5+.5;if(w.x<0.||w.x>1.||w.y<0.||w.y>1.)break;float dz=Zp(w)-q.z;if(dz>.012+lg*.02&&dz<.25+lg*.15){cs=1.-.75*lg/${lc};break;}}cs*=smoothstep(60.,18.,-p.z);}
      gl_FragColor=vec4(gi*${(2.6 / n).toFixed(4)},ao*(1.-.5*cs*uSolF));}`);
    this.mBl = M(`void main(){float z0=Zp(v);vec4 s=T0(tG,v);float w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=v+uDir*float(i);float k=exp(-abs(Zp(q)-z0)*6./max(1.,-z0*.12))*(1.-abs(float(i))*.16);s+=T0(tG,q)*k;w+=k;}gl_FragColor=s/w;}`);
    const ps = cal > 1 ? 44 : 26;
    this.mSs = M(`uniform sampler2D tAgua;void main(){float m=T0(tC,v).a;gl_FragColor=vec4(0.);if(m<.03)return;vec3 p=P(v);if(-p.z>120.)return;vec3 n=N(v,p);vec3 w=(uVi*vec4(p,1.)).xyz;
      vec2 o=texture2D(tAgua,w.xz*.09+uT*.02).xy+texture2D(tAgua,w.zx*.23-uT*.03).xy-1.;vec3 nw=normalize((uVi*vec4(n,0.)).xyz+vec3(o.x,0.,o.y)*(.05+.16*(1.-m)+uLluvia*.05));n=normalize((vec4(nw,0.)*uVi).xyz);
      vec3 d=normalize(p),r=reflect(d,n);if(r.z>.55)return;float j=ign(gl_FragCoord.xy),st=.10+(-p.z)*.012,t=st*j;vec3 q=p+n*.03;vec2 h=vec2(-1.);float ok=0.,ant=0.;
      for(int i=0;i<${ps};i++){ant=t;t+=st;st*=1.115;vec3 s=q+r*t;if(s.z>-.1)break;vec4 c=uP*vec4(s,1.);vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float z=Zp(u)-s.z;if(z>0.){if(z<st*1.6+.25){float a=ant,b=t;for(int k=0;k<6;k++){float e=(a+b)*.5;s=q+r*e;c=uP*vec4(s,1.);u=c.xy/c.w*.5+.5;if(Zp(u)>s.z)b=e;else a=e;}h=u;ok=1.;}break;}}
      if(ok<.5)return;vec2 bo=smoothstep(vec2(0.),vec2(.1),h)*smoothstep(vec2(0.),vec2(.1),1.-h);float fr=.04+.96*pow(1.-max(0.,dot(-d,n)),5.);float k=bo.x*bo.y*smoothstep(.55,.2,r.z);gl_FragColor=vec4(min(T0(tC,h).rgb,vec3(6.)),k*clamp(fr*1.25+.06,0.,1.)*m);}`);
    this.mB0 = M(`void main(){vec3 s=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.)*uPx;s+=min(T0(tB,v+o).rgb,vec3(12.));}s*=.25;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*(uDir.x>0.?smoothstep(1.05,2.6,l):1.),1.);}`);
    this.mB1 = M(`void main(){vec3 s=T0(tB,v).rgb*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;vec2 e=vec2(cos(a),sin(a));s+=T0(tB,v+e*uPx*1.6).rgb*2.+T0(tB,v+vec2(e.x-e.y,e.x+e.y)*uPx*1.6).rgb;}gl_FragColor=vec4(s/16.+T0(tG,v).rgb,1.);}`);
    // Imagen con la luz indirecta y los reflejos ya sumados
    this.mCo = M(`void main(){vec4 c=T0(tC,v);vec3 x=c.rgb;${cal ? `vec4 g=T0(tG,v);float l=dot(x,vec3(.3,.6,.1));vec3 alb=x/(l+.22);if(T0(tD,v).r<1.)x=x*mix(1.,g.a,uGiF)+g.rgb*alb*.42*uGiF;vec4 s=T0(tS,v);x=mix(x,s.rgb,s.a);` : ''}gl_FragColor=vec4(min(max(x,vec3(0.)),vec3(40.)),1.);}`);
    // Desenfoque de movimiento: cada punto se compara con dónde estaba en el cuadro anterior.
    // El auto propio se mueve con la cámara, así que usa su propia posición anterior y queda nítido
    const nm = cal > 2 ? 24 : 12;
    this.mMo = M(`uniform mat4 uPv,uAi,uAp,uAv,uOi[${NO}],uOp[${NO}];uniform vec3 uOc[${NO}];uniform int uOn;uniform float uOb;
      uniform vec3 uCaja;bool auto_(vec3 l){return abs(l.x)<uCaja.x&&abs(l.z)<uCaja.z&&l.y>.07&&l.y<uCaja.y;}
      void main(){vec3 w=(uVi*vec4(P(v),1.)).xyz,l=(uAi*vec4(w,1.)).xyz;bool au=auto_(l);if(au)w=(uAp*vec4(l,1.)).xyz;else for(int i=0;i<${NO};i++){if(i>=uOn)break;vec3 o=(uOi[i]*vec4(w,1.)).xyz;if(abs(o.x)<uOc[i].x&&abs(o.z)<uOc[i].z&&o.y>.05&&o.y<uOc[i].y){w=(uOp[i]*vec4(o,1.)).xyz;break;}}vec4 a=uPv*vec4(w,1.);vec2 d=(v-(a.xy/a.w*.5+.5))*uOb;if(a.w<=0.)d=vec2(0.);float m=length(d*vec2(uAsp,1.));d*=min(1.,.06/max(m,1e-5));if(m<.0008){gl_FragColor=T0(tC,v);return;}
      float j=ign(gl_FragCoord.xy)-.5;vec4 s=T0(tC,v);float n=1.;for(int i=0;i<${nm};i++){vec2 q=v+d*((float(i)+.5+j)/${nm}.-.5);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;if(!au&&auto_((uAv*vec4(P(q),1.)).xyz))continue;s+=min(T0(tC,q),vec4(14.));n++;}gl_FragColor=s/n;}`);
    // Fondo desenfocado, como cuando se fotografía una maqueta de cerca
    const nd = cal > 2 ? 40 : 24;
    this.mDf = M(`uniform float uFoco,uDof;float coc(float z){return clamp(abs(1./uFoco-1./z)*uDof*step(uFoco*.0,z),0.,1.)*mix(1.,.55,step(z,uFoco));}
      void main(){float z0=-Zp(v),c0=coc(z0),R=.0125;vec3 s=T0(tC,v).rgb;float n=1.,j=ign(gl_FragCoord.xy)*6.2832;for(int i=0;i<${nd};i++){float k=sqrt((float(i)+.5)/${nd}.),a=float(i)*2.39996+j;vec2 q=v+vec2(cos(a)/uAsp,sin(a))*k*R;float z=-Zp(q),c=coc(z);if(z>z0+.3)c=min(c,c0);float w=smoothstep(k-.12,k+.04,c);s+=min(T0(tC,q).rgb,vec3(14.))*w;n+=w;}gl_FragColor=vec4(s/n,1.);}`);
    this.mFin = M(`uniform sampler2D tRu;uniform float uBar;uniform vec3 uColB;vec3 aces(vec3 x){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
      float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      void main(){vec2 q=v;float dr=0.,bo=0.; // gotas sobre la lente cuando llueve: quietas y otras que corren hacia abajo dejando rastro
      if(uLente>.01){for(int i=0;i<3;i++){float e=i==0?7.:i==1?13.:24.;vec2 g=vec2(v.x*uAsp,v.y)*e+float(i)*3.7;vec2 id=floor(g);float a=h1(id+float(i)*7.),f=fract(uT*(.05+a*.07)+a*9.);vec2 c=fract(g)-.5-(vec2(h1(id+3.),h1(id+5.))-.5)*.5;c+=(texture2D(tRu,id*.13+c*.10).rb-.5)*.16;float r=(.09+.17*h1(id+1.))*(1.-f*f)*step(a,uLente*.55);float l=length(c);if(l<r){float k=1.-l/r;q-=c/e*(1.2+k)*smoothstep(0.,.3,k)*vec2(1./uAsp,1.);dr=max(dr,k);bo=max(bo,smoothstep(.0,.25,k)*smoothstep(.6,.2,k)*max(0.,c.y/r));}}
        for(int i=0;i<2;i++){float e=i==0?6.:10.,x=v.x*uAsp*e+float(i)*5.3,co=floor(x),a=h1(vec2(co,float(i)));if(a>uLente*.5)continue;float t=uT*(.10+.12*a)+a*7.,y=1.15-fract(t+.12*sin(t*9.))*1.4;x+=.18*sin(v.y*17.+a*20.);float dx=fract(x)-.5,dy=(v.y-y)*e*.8;float l=length(vec2(dx,dy*(dy>0.?.45:1.)));float k=max(0.,1.-l/.13);float ra=smoothstep(.055,.0,abs(dx))*step(0.,dy)*smoothstep(3.2,0.,dy)*.4;q.x-=dx*(k*1.6+ra)/e/uAsp;q.y-=dy*k*.8/e;dr=max(dr,max(k,ra*.5));}}
      vec3 x=T0(tC,clamp(q,0.,1.)).rgb;
      x+=T0(tB,q).rgb*.055;x+=bo*.35*x;
      if(uBar>.01){float m=0.;for(int i=0;i<3;i++){float e=i==0?4.:i==1?8.:17.;vec2 g=vec2(v.x*uAsp,v.y)*e+float(i)*9.1,id=floor(g);float a=h1(id+31.);if(a>uBar*(i==0?.35:.6))continue;vec2 c=fract(g)-.5-(vec2(h1(id+13.),h1(id+15.))-.5)*.4;float r=.10+.20*h1(id+11.);c+=(texture2D(tRu,id*.37+c*.16).rb-.5)*.32;m=max(m,smoothstep(r,r*.55,length(c)));}float ce=smoothstep(.12,.45,length((v-.5)*vec2(1.,.9)));m*=mix(.25,1.,ce)*smoothstep(0.,.25,uBar);x=mix(x,uColB*(.25+.5*texture2D(tRu,v*3.).g),m*.93);}
      x*=uExp;vec2 w=v-.5;x*=1.-dot(w,w)*.55;x=aces(x*1.05);x=pow(x,vec3(1./2.2));x=mix(vec3(dot(x,vec3(.3,.59,.11))),x,1.03-uFrio*.14);x+=(ign(gl_FragCoord.xy+fract(uT)*61.)-.5)/160.;x+=dr*.02;gl_FragColor=vec4(x,1.);}`);
  }
  // deja todos los pasos preparándose a la vez en la placa, en vez de uno por uno al dibujar el primer cuadro
  preparar() { for (const m of Object.values(this)) if (m?.isShaderMaterial) { this.tri.material = m; this.ren.setRenderTarget(m === this.mFin ? null : this.co); this.ren.compile(this.esc, this.cam); } this.ren.setRenderTarget(null); }
  medir(w, h) { this.w = w; this.h = h; for (const q of [this.sc, this.co, this.mo, this.df]) q.setSize(w, h); const e = .5; for (const r of [this.gi, this.gi2, this.ss]) { const k = r === this.ss && this.cal > 2 ? .75 : e; r.setSize(Math.ceil(w * k), Math.ceil(h * k)); } this.bl.forEach((r, i) => { const k = 2 ** (i + 1); r.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0)); this.bs[i].setSize(r.width, r.height); }); this.u.uAsp.value = w / h; }
  pasada(m, a, ow, oh) { this.tri.material = m; this.u.uPx.value.set(1 / ow, 1 / oh); this.ren.setRenderTarget(a); this.ren.render(this.esc, this.cam); }
  dibujar(esc, cam, solDir, o = {}) {
    const r = this.ren, u = this.u, { w, h } = this; u.tAgua.value = R.tex.agua_n; u.tRu.value = R.tex.ruido; u.tC.value = this.sc.texture; r.setRenderTarget(this.sc); r.setClearColor(0, 0); r.clear(); r.render(esc, cam); if (o.fx) o.fx.dibujar(cam); u.uP.value.copy(cam.projectionMatrix); u.uPi.value.copy(cam.projectionMatrixInverse); u.uVi.value.copy(cam.matrixWorld); u.uSolV.value.copy(solDir).transformDirection(cam.matrixWorldInverse);
    const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (this.cal) { const W = this.gi.width, Hh = this.gi.height; this.pasada(this.mGi, this.gi, w, h); for (const [a, b, x, y] of [[this.gi, this.gi2, 1, 0], [this.gi2, this.gi, 0, 1]]) { u.tG.value = a.texture; u.uDir.value.set(x / W, y / Hh); this.pasada(this.mBl, b, w, h); } this.pasada(this.mSs, this.ss, w, h); }
    this.u.tG.value = this.gi.texture; u.tS.value = this.ss.texture; this.pasada(this.mCo, this.co, w, h); u.tC.value = this.co.texture;
    const vp = this.M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (o.auto) {
      const salto = this.posA.distanceTo(cam.position) > 4 || !this.hay; u.uPv.value.copy(this.vpA); u.uAp.value.copy(this.autoA); u.uAi.value.copy(o.auto).invert(); u.uAv.value.multiplyMatrices(u.uAi.value, u.uVi.value); u.uCaja.value.set(...o.caja); u.uOb.value = salto ? 0 : Math.min(2, .0075 / Math.max(.003, o.dt)) * (o.obt ?? 1);
      if (this.cal) this.otros(cam, salto);
      if (this.cal && !op.liv && u.uOb.value > 0) { this.pasada(this.mMo, this.mo, w, h); u.tC.value = this.mo.texture; } this.autoA.copy(o.auto);
      u.uFoco.value += ((o.foco || 7) - u.uFoco.value) * (salto ? 1 : .15); u.uDof.value = o.dof || 0; if (this.cal > 1 && u.uDof.value > 0) { this.pasada(this.mDf, this.df, w, h); u.tC.value = this.df.texture; }
    } this.vpA.copy(vp); this.posA.copy(cam.position); this.hay = true;
    let src = u.tC.value, sw = w, shh = h; this.bl.forEach((b, i) => { u.tB.value = src; u.uDir.value.set(i ? 0 : 1, 0); this.pasada(this.mB0, b, sw, shh); src = b.texture; sw = b.width; shh = b.height; });
    for (let i = 3; i >= 0; i--) { u.tB.value = i === 3 ? this.bl[4].texture : this.bs[i + 1].texture; u.tG.value = this.bl[i].texture; const q = i === 3 ? this.bl[4] : this.bs[i + 1]; this.pasada(this.mB1, this.bs[i], q.width, q.height); }
    u.tB.value = this.bs[0].texture; this.pasada(this.mFin, null, w, h); r.shadowMap.autoUpdate = sh;
  }
  // los más cercanos entre rivales, amigos y tránsito, con su posición de este cuadro y la del anterior
  otros(cam, salto) {
    const V = this.ve ||= new Map(), L = [], c = cam.position, u = this.u, mete = (k, x, y, z, a, cb, rl, cj) => { const d = (x - c.x) ** 2 + (z - c.z) ** 2; if (d < 6400) L.push([d, k, x, y, z, a, cb, rl, cj]); };
    for (const a of autos) if (a !== yo && a.modelo?.grupo.visible) mete(a, a.x, a.y, a.z, a.ang, a.cab, a.rol, a.clase.caja); if (AV.on) for (const a of AV.vivos) if (a !== yo && a.modelo) mete(a, a.x, a.y, a.z, a.ang, a.cab || 0, a.rol || 0, a.clase?.caja || [1.1, 1.7, 1.9]); for (const q of trafico?.V || []) mete(q, q.x, q.y ?? 0, q.z, q.a, 0, 0, [1.25, 3.2, 3.4]);
    L.sort((p, q) => p[0] - q[0]); const E = this.eu ||= new THREE.Euler(0, 0, 0, 'YXZ'), Q = this.qu ||= new THREE.Quaternion(), P = this.po ||= new THREE.Vector3(), U1 = this.un ||= new THREE.Vector3(1, 1, 1), vis = new Set(); let n = 0;
    for (const [, k, x, y, z, a, cb, rl, cj] of L) { if (n >= NO) break; if (vis.has(k)) continue; vis.add(k); const m = V.get(k) || { a: new THREE.Matrix4(), b: new THREE.Matrix4(), n: false }; V.set(k, m); const t = m.a; m.a = m.b; m.b = t; m.b.compose(P.set(x, y, z), Q.setFromEuler(E.set(cb, a, rl)), U1); if (m.n && !salto) { u.uOi.value[n].copy(m.b).invert(); u.uOp.value[n].copy(m.a); u.uOc.value[n].set(...cj); n++; } m.n = true; }
    for (const k of V.keys()) if (!vis.has(k)) V.delete(k); u.uOn.value = n;
  }
  borrar() { for (const r of [this.sc, this.co, this.mo, this.df, this.gi, this.gi2, this.ss, ...this.bl, ...this.bs]) r.dispose(); }
}
