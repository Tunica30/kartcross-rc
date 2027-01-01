// RECURSOS: carga modelos (Blender) y texturas, y define los materiales PBR.
const R = { tex: {}, mod: {} };
const U = { // uniformes compartidos por todos los sombreadores
  uT: { value: 0 }, uMojado: { value: 0 }, uLluvia: { value: 0 }, uViento: { value: 1 }, tRuido: { value: null }, uSolDir: { value: new THREE.Vector3(0, 1, 0) }, uSolCol: { value: new THREE.Color(1, 1, 1) }, uNoche: { value: 0 }
};
// --- Retoques al sombreador estándar, una sola vez para todos los materiales
{
  const C = THREE.ShaderChunk, i = C.lights_fragment_begin.indexOf('NUM_DIR_LIGHTS > 0'); let a = C.lights_fragment_begin.slice(0, i), b = C.lights_fragment_begin.slice(i);
  // Dos mapas de sombra para el mismo sol: uno fino que sigue al auto y otro fijo para todo el patio
  b = b.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \)[^;]*;/, `
    #if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
      if ( receiveShadow ) { vec2 bo = abs( vDirectionalShadowCoord[ 0 ].xy - .5 ); float le = smoothstep( .40, .485, max( bo.x, bo.y ) ), sc = 1., sl = 1.;
        if ( le < 1. ) sc = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1., directionalLightShadows[ 0 ].shadowBias, 1., vDirectionalShadowCoord[ 0 ] );
        if ( le > 0. ) sl = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1., directionalLightShadows[ 1 ].shadowBias, 1., vDirectionalShadowCoord[ 1 ] );
        directLight.color *= mix( sc, sl, le ); }
    #endif`);
  b = b.replace(/RE_Direct\( directLight,[^;]*;/, m => `#if UNROLLED_LOOP_INDEX == 0\n${m}\n#endif`);
  C.lights_fragment_begin = a + b;
  // El canal alfa de la imagen guarda cuánto refleja cada píxel: lo usa el paso de reflejos (SSR)
  C.opaque_fragment = C.opaque_fragment + `\n#ifdef OPAQUE\n#ifdef REFLEJO\ngl_FragColor.a = reflejo;\n#else\ngl_FragColor.a = 0.0;\n#endif\n#endif\n`;
}
function transparente(m) { m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; return m; }
// Agrega código a un material estándar. p: { clave, u, vp, v, fp, color, normal, rug, luz }
function parche(m, p) {
  const ant = m.onBeforeCompile, clave = (m.userData.clave || '') + p.clave; m.userData.clave = clave;
  m.onBeforeCompile = (s, r) => {
    ant?.call(m, s, r); Object.assign(s.uniforms, p.u || {});
    const en = (k, sh, t, antes) => { s[sh] = s[sh].replace(`#include <${k}>`, antes ? `${t}\n#include <${k}>` : `#include <${k}>\n${t}`); };
    if (p.vp) en('common', 'vertexShader', p.vp); if (p.vn) en('beginnormal_vertex', 'vertexShader', p.vn); if (p.v) en('begin_vertex', 'vertexShader', p.v);
    if (p.fp) en('common', 'fragmentShader', p.fp); if (p.color) en('color_fragment', 'fragmentShader', p.color); if (p.rug) en('metalnessmap_fragment', 'fragmentShader', p.rug);
    if (p.normal) en('normal_fragment_maps', 'fragmentShader', p.normal); if (p.luz) en('lights_physical_fragment', 'fragmentShader', p.luz); if (p.fin) en('opaque_fragment', 'fragmentShader', p.fin, true);
  };
  m.customProgramCacheKey = () => clave; return m;
}
const mojable = (m, k = 1) => parche(m, { clave: 'moja' + k.toFixed(2), u: { uMojado: U.uMojado }, fp: 'uniform float uMojado;', rug: `float mj=uMojado*${k.toFixed(2)}; diffuseColor.rgb*=1.-.42*mj; roughnessFactor=mix(roughnessFactor,.22,mj*.75);` });
const vientoGLSL = `uniform float uT,uViento;uniform sampler2D tRuido;
vec3 soplar(vec3 w,float k){float r=texture2D(tRuido,w.xz*.012+vec2(uT*.05,uT*.03)).r-.35;float f=sin(uT*3.1+w.x*.8+w.z*.6)*.25+sin(uT*7.3+w.x*2.1)*.1;return vec3(r*1.4+f,0.,r*.7+f*.6)*uViento*k;}`;

const T = (n, rx = 1, ry = rx) => { const t = R.tex[n].clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
const v2 = k => new THREE.Vector2(k, k);
const MATS = {
  pintura: d => ({ color: d.a, metalness: d.pint?.metalness ?? .25, roughness: d.pint?.roughness ?? .36, ...(d.pint?.map ? { color: '#8d9099', map: T('carbono_d', 3) } : {}), mate: d.pint?.mate, clearcoat: 1, clearcoatRoughness: .035, normalMap: T('escamas_n', 5), normalScale: v2(.32), fis: 1 }),
  pintura2: d => ({ color: d.b, metalness: .1, roughness: .4, clearcoat: 1, clearcoatRoughness: .05, normalMap: T('escamas_n', 5), normalScale: v2(.12), fis: 1 }),
  carbono: () => ({ color: '#c8ccd4', map: T('carbono_d', 3), normalMap: T('carbono_n', 3), normalScale: v2(.7), metalness: .35, roughness: .38, clearcoat: 1, clearcoatRoughness: .06, fis: 1 }),
  vidrio: () => ({ color: '#0e151a', metalness: .35, roughness: .05, clearcoat: 1, clearcoatRoughness: .02, fis: 1 }),
  casco: d => ({ color: d.b === '#22252b' ? '#dfe6e0' : d.b, roughness: .35, clearcoat: 1, clearcoatRoughness: .03, fis: 1 }),
  visor: () => ({ color: '#0a0c10', metalness: .6, roughness: .08, clearcoat: 1, clearcoatRoughness: .02, fis: 1 }),
  acero: () => ({ color: '#c9ccd1', metalness: .85, roughness: .3 }), aluminio: () => ({ color: '#c3c7ce', metalness: 1, roughness: .3 }), cromo: () => ({ color: '#f2f4f6', metalness: 1, roughness: .1 }),
  goma: () => ({ color: '#2a2927', roughness: .86, normalMap: T('goma_n', 2.2), normalScale: v2(.9) }), goma2: () => ({ color: '#17181a', roughness: .7, normalMap: T('goma_n', 6) }), gomaVieja: () => ({ color: '#232220', roughness: .95, normalMap: T('goma_n', .7), moja: .6 }),
  plastico: () => ({ color: '#17181b', roughness: .5 }), llanta: d => ({ color: d?.ll || '#e9e9e4', roughness: .34, metalness: .1 }), tuerca: () => ({ color: '#c62a30', metalness: 1, roughness: .28 }), resorte: () => ({ color: '#ffb300', metalness: .3, roughness: .32 }), motor: () => ({ color: '#b5161d', metalness: 1, roughness: .3 }),
  bateria: () => ({ color: '#1646b8', roughness: .28 }), traje: d => ({ color: new THREE.Color(d.a).multiplyScalar(.32), roughness: .85 }), guante: () => ({ color: '#17181b', roughness: .8 }), cinto: d => ({ color: d.a, roughness: .8 }),
  cableR: () => ({ color: '#c4161c', roughness: .5 }), cableN: () => ({ color: '#141414', roughness: .5 }), cableA: () => ({ color: '#2351c9', roughness: .5 }),
  faro: () => ({ color: '#ffffff', emissive: '#fff3d6', emissiveIntensity: 1.6, roughness: .15 }), stop: () => ({ color: '#7a0808', emissive: '#ff1500', emissiveIntensity: .5, roughness: .25 }),
  naranja: () => ({ color: '#e84c12', roughness: .55, moja: .5 }), reflectante: () => ({ color: '#eceeee', roughness: .3, moja: .4 }), etiqueta: () => ({ color: '#1d63b8', metalness: .5, roughness: .3 }), cuero: () => ({ color: '#5a3018', roughness: .55, normalMap: T('goma_n', 1.5), moja: .5 }), yerba: () => ({ color: '#66802a', roughness: 1 }), termo: () => ({ color: '#17604a', metalness: .5, roughness: .35 }),
  cueroBlanco: () => ({ color: '#f1f0ea', roughness: .45, moja: .4 }), cueroNegro: () => ({ color: '#17181a', roughness: .45 }), terracota: () => ({ color: '#b2603c', roughness: .9, normalMap: T('goma_n', .6), moja: 1 }), hierroM: () => ({ color: '#2c2f34', metalness: .55, roughness: .5 }), tierraM: () => ({ color: '#7d5233', roughness: .97, normalMap: T('goma_n', .5), moja: 1 }), pinturaC: () => ({ color: '#ff7a10', roughness: .3, emissive: '#ff5a00', emissiveIntensity: .5 }), tierraMaceta: () => ({ color: '#3a2617', roughness: 1, moja: 1 }), hojaVerde: () => ({ color: '#4c7f35', roughness: .55, side: 2, moja: .4 }), tallo: () => ({ color: '#5c7a38', roughness: .7 }), petalo: () => ({ color: '#d8233f', roughness: .6, side: 2 }), petaloBlanco: () => ({ color: '#fbfaf2', roughness: .6, side: 2 }), centroFlor: () => ({ color: '#eeb01e', roughness: .8 }),
  gomaBlanca: () => ({ color: '#eceae2', roughness: .8, moja: .4 }), gomaAzul: () => ({ color: '#1b5fae', roughness: .7, moja: .4 }), chapa: () => ({ color: '#3c9583', metalness: .25, roughness: .42, moja: .5 }), laton: () => ({ color: '#d2a848', metalness: 1, roughness: .3 }), plasticoBlanco: () => ({ color: '#f4f4ef', roughness: .45, moja: .5 }), piedra: () => ({ color: '#8d857a', roughness: .92, normalMap: T('corteza_n', .8), moja: 1 }),
  madera: () => ({ color: '#f4e6d6', map: T('madera_d', .32, .12), normalMap: T('madera_n', .32, .12), roughness: .82, moja: 1 }), corteza: () => ({ map: T('corteza_d', .35), normalMap: T('corteza_n', .35), normalScale: v2(1.4), roughness: .95, moja: .8 }),
  roca: () => ({ color: '#ffffff', roughness: .95, normalMap: T('tierra_n', 1.2), normalScale: v2(1.7), rocosa: 1, moja: .7 }), maderaCorte: () => ({ color: '#c9a271', roughness: .9, moja: .7 }), hongoOreja: () => ({ color: '#c98d4e', roughness: .7 }), hongoRojo: () => ({ color: '#c3281c', roughness: .3, moja: .3 }), hongoPie: () => ({ color: '#efe6d2', roughness: .75 }), coco: () => ({ color: '#6f7a2e', roughness: .6 }),
  tambor: () => ({ color: '#ffffff', metalness: .45, roughness: .45, moja: .5 }), cascoObra: () => ({ color: '#f2b90f', roughness: .3 }), lonaRoja: () => ({ color: '#d4322c', roughness: .85, side: 2, moja: .5 }), lonaBlanca: () => ({ color: '#f2eee2', roughness: .85, side: 2, moja: .5 }), lonaAzul: () => ({ color: '#2b6cb0', roughness: .85, side: 2, moja: .5 }), arenaM: () => ({ color: '#d2b482', roughness: 1, moja: 1 }), plasticoRojo: () => ({ color: '#d8352b', roughness: .4 }), plasticoAmarillo: () => ({ color: '#f1bf20', roughness: .4 }), estrella: () => ({ color: '#ffffff', roughness: .85, normalMap: T('goma_n', 1.5) }), caracol: () => ({ color: '#ecd6bd', roughness: .35 }),
  naranjaObra: () => ({ color: '#e06a12', metalness: .2, roughness: .5, moja: .5 }), ladrillo: () => ({ color: '#b4573a', roughness: .92, normalMap: T('goma_n', .9), moja: 1 }), bolsa: () => ({ color: '#cbbd9f', roughness: .9, normalMap: T('goma_n', .5), moja: .9 }), hormigon: () => ({ color: '#b3b1ab', roughness: .88, normalMap: T('tierra_n', .16), normalScale: v2(.45), moja: 1 }), oxido: () => ({ color: '#8a4526', metalness: .4, roughness: .8 }), faroNaranja: () => ({ color: '#ff9a2a', emissive: '#ff7a00', emissiveIntensity: .8, roughness: .3 }),
  pano: () => ({ color: '#ffffff', roughness: .95, normalMap: T('goma_n', 1.4), normalScale: v2(.5) }), maderaOscura: () => ({ color: '#a87650', map: T('madera_d', .3, .1), normalMap: T('madera_n', .3, .1), normalScale: v2(.35), roughness: .42 }), pantalla: () => ({ color: '#f6e7c4', emissive: '#ffdf9a', emissiveIntensity: .35, roughness: .9, side: 2 }), chocolate: () => ({ color: '#3a1d0e', roughness: .15 }),
  libroA: () => ({ color: '#8d2f2a', roughness: .7 }), libroB: () => ({ color: '#2f4f74', roughness: .7 }), libroC: () => ({ color: '#d3bd85', roughness: .75 }), libroD: () => ({ color: '#35604a', roughness: .7 }), libroE: () => ({ color: '#e3ded2', roughness: .75 }),
  revoque: () => ({ color: '#ffffff', roughness: .9, normalMap: T('goma_n', .35), normalScale: v2(.35), moja: .6 }), teja: () => ({ color: '#ffffff', roughness: .8, normalMap: T('goma_n', .5, .5), moja: .8 }), chapaGris: () => ({ color: '#8b9299', metalness: .5, roughness: .45, moja: .5 }), baldosa: () => ({ color: '#d9d5cc', roughness: .25 }),
  // edificios: revoque con chorreaduras, ladrillo a la vista y vidrios con una habitación detrás
  fachada: () => ({ color: '#ffffff', roughness: .92, normalMap: T('goma_n', .35), normalScale: v2(.4), muro: 1, moja: .6 }), ladrilloV: () => ({ color: '#ffffff', roughness: .9, muro: 2, moja: .8 }), ladrilloC: () => ({ color: '#ffffff', roughness: .9, muro: 7, moja: .8 }), piedraC: () => ({ color: '#cfc8ba', roughness: .85, normalMap: T('goma_n', .5), normalScale: v2(.3), muro: 3, moja: .6 }), vidrioN: () => ({ color: '#0b0f12', metalness: .15, roughness: .05, emissive: '#ffffff', emissiveIntensity: 1, cuarto: 1 }),
  tejaN: () => ({ color: '#ffffff', roughness: .78, muro: 6, moja: .9 }), persiana: () => ({ color: '#d8d2c4', roughness: .6, muro: 4 }), hierro: () => ({ color: '#1d2023', metalness: .6, roughness: .5 }), cristalV: () => ({ color: '#8fb3b4', metalness: .3, roughness: .06, transparent: true, opacity: .34, depthWrite: false }), membrana: () => ({ color: '#8c8f90', roughness: .8, moja: 1 }), tanqueN: () => ({ color: '#3a4046', roughness: .6, moja: .5 }), lonaVerde: () => ({ color: '#2f6d4a', roughness: .85, side: 2, moja: .5 }),
cartelL: () => ({ color: '#ffffff', roughness: .45, map: letreros(), emissive: '#ffffff', emissiveMap: letreros(), emissiveIntensity: .12, cartel: 1 }),
  ventana: () => ({ color: '#17222b', metalness: .6, roughness: .08, emissive: '#ffcf86', emissiveIntensity: 0 }), cristal: () => ({ color: '#b9d3dc', metalness: .2, roughness: .03, transparent: true, opacity: .22, depthWrite: false }), pantallaV: () => ({ color: '#0c1a14', emissive: '#37e08a', emissiveIntensity: 1.6, roughness: .2 }), aguaF: () => ({ color: '#3f8fa6', metalness: .1, roughness: .06 }),
  luzR: () => ({ color: '#5a0a08', emissive: '#ff2a12', emissiveIntensity: 1.6 }), luzA: () => ({ color: '#6a4a08', emissive: '#ffae12', emissiveIntensity: .12 }), luzV: () => ({ color: '#0a4a1a', emissive: '#2aff5a', emissiveIntensity: .25 }), pinturaE: () => ({ color: '#ffffff', metalness: .3, roughness: .3, clearcoat: 1, clearcoatRoughness: .06, fis: 1 }),
  plasticoAzul: () => ({ color: '#1f5fb0', roughness: .4, moja: .4 }), pelo: () => ({ color: '#3a2618', roughness: .8 }),
  hojaSeca: () => ({ color: '#b07a35', roughness: .8, side: 2, moja: .5 }), tela: () => ({ color: '#ffffff', roughness: .92, normalMap: T('goma_n', .5) }), gorra: () => ({ color: '#ffffff', roughness: .85 }), jean: () => ({ color: '#33476b', roughness: .95, normalMap: T('goma_n', .5) }), zapatilla: () => ({ color: '#e9e7e2', roughness: .7 }), piel: () => ({ color: '#c58f6a', roughness: .62 }), ojo: () => ({ color: '#15110e', roughness: .15 })
};
// Paredes: todo sale de la posición dentro del edificio, y cada edificio tiene sus propias manchas
const MURO_GLSL = t => ({ clave: 'muro' + t, u: { tMr: U.tRuido }, vp: 'varying vec3 vOb,vOn;varying float vId;', v: '#ifdef USE_INSTANCING\nvId=instanceMatrix[3].x*.37+instanceMatrix[3].z*.71;\n#else\nvId=0.;\n#endif\nvOb=position;vOn=normal;',
  fp: 'varying vec3 vOb,vOn;varying float vId;uniform sampler2D tMr;', color: `{vec3 an=abs(vOn);float u=an.x>an.z?vOb.z:vOb.x,y=vOb.y,h=an.y<.6?1.:0.;vec4 g=texture2D(tMr,vec2(u,y)*.045+vId),f=texture2D(tMr,vec2(u,y)*.31+vId*.3);
    ${t === 2 ? 'vec2 q=vec2(u*2.1,y*6.2);float fi=floor(q.y);q.x+=mod(fi,2.)*.5;vec2 c=fract(q),aa=fwidth(q)+.02;float ju=max(smoothstep(.06+aa.x,.06,min(c.x,1.-c.x)*.5+.02),smoothstep(.12+aa.y,.12,min(c.y,1.-c.y)+.02));ju=mix(ju,.22,smoothstep(.35,.9,aa.y));float k=fract(sin(dot(vec2(floor(q.x),fi),vec2(12.99,78.23)))*43758.5);k=mix(k,.5,smoothstep(.5,1.4,aa.y));vec3 la=mix(vec3(.40,.145,.085),vec3(.56,.25,.15),k)*(.78+f.g*.45);diffuseColor.rgb*=mix(la,vec3(.52,.48,.43),ju*.8);' : ''}
    ${t === 7 ? 'vec2 q=vec2(u*3.6,y*11.);float fi=floor(q.y);q.x+=mod(fi,2.)*.5;vec2 c=fract(q),aa=fwidth(q)+.02;float ju=max(smoothstep(.035+aa.x,.035,min(c.x,1.-c.x)),smoothstep(.09+aa.y,.09,min(c.y,1.-c.y)));ju=mix(ju,.22,smoothstep(.35,.9,aa.y));float k=fract(sin(dot(vec2(floor(q.x),fi),vec2(12.99,78.23)))*43758.5);k=mix(k,.5,smoothstep(.5,1.4,aa.y));vec3 la=mix(vec3(.40,.145,.085),vec3(.56,.25,.15),k)*(.78+f.g*.45);diffuseColor.rgb*=mix(la,vec3(.52,.48,.43),ju*.8);' : ''}
    ${t === 1 ? 'float de=smoothstep(.60,.66,g.r*.7+f.g*.4);diffuseColor.rgb*=mix(1.,.80,smoothstep(.35,.75,g.g));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.38,.33)*(.7+f.r*.5),de*.55*h);' : ''}
    ${t === 4 ? 'float s=fract(y*7.),aw=fwidth(y*7.);diffuseColor.rgb*=mix(.55+.45*smoothstep(.0,.28,s)*smoothstep(1.,.86,s),.86,smoothstep(.4,1.,aw));' : ''}
    ${t === 6 ? 'float su=smoothstep(.3,.5,abs(vOn.y)),r=vOb.z*2.3,fr=fract(r*sign(vOb.z)),fi=floor(r),x=vOb.x*2.7,ax=fwidth(x),az=fwidth(r);float on=mix(.62+.38*sqrt(abs(sin(x*3.1416))),.88,smoothstep(.4,1.2,ax)),es=mix(mix(.50,1.,smoothstep(0.,.22,1.-fr))*(.82+.18*fr),.86,smoothstep(.4,1.2,az));float k=fract(sin(dot(vec2(floor(x),fi),vec2(12.99,78.23)))*43758.5);diffuseColor.rgb*=mix(1.,on*es*mix(.80+.35*k,1.,smoothstep(.5,1.4,az)),su);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.17,.12),smoothstep(.62,.78,g.g*.7+f.r*.35)*.45*su);' : ''}
    ${t === 8 ? 'vec2 q=vec2(u*.62,y*1.28);float fi=floor(q.y);q.x+=mod(fi,2.)*.5+.13*sin(fi*7.3);vec2 c=fract(q),aa=fwidth(q)+.015;float ju=max(smoothstep(.022+aa.x,.018,min(c.x,1.-c.x)),smoothstep(.045+aa.y,.035,min(c.y,1.-c.y)));ju=mix(ju,.12,smoothstep(.3,.9,aa.y))*h;float k=fract(sin(dot(vec2(floor(q.x),fi),vec2(12.99,78.23)))*43758.5);k=mix(k,.5,smoothstep(.5,1.4,aa.y));vec3 la=mix(vec3(.25,.255,.275),vec3(.41,.40,.39),k*.75+g.g*.35)*(.66+f.g*.62);diffuseColor.rgb*=mix(la,vec3(.13,.13,.14),ju*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.22,.14),smoothstep(.62,.82,g.r*.6+f.b*.5)*.35*h);' : ''}
    ${t < 4 || t === 7 || t === 8 ? 'float ch=texture2D(tMr,vec2(u*.42+vId,y*.018)).g;diffuseColor.rgb*=1.-h*.26*smoothstep(.48,.78,ch)*(.6+.4*g.r);diffuseColor.rgb*=mix(1.,.70+f.r*.25,h*smoothstep(1.9,.1,y+g.g));diffuseColor.rgb*=.90+f.g*.2;' : ''}}` });
// Letreros de los locales: una sola imagen con todos, y cada local toma el suyo
function letreros() {
  if (R.letr) return R.letr; const N = [['FARMACIA', '#0f6b3a', '#fff'], ['PANADERÍA', '#6b3a1c', '#ffe2a8'], ['KIOSCO 24 HS', '#b3202a', '#fff'], ['FERRETERÍA', '#d9a01c', '#1b1d20'], ['VERDULERÍA', '#2f6d3a', '#fff6d0'], ['BAR EL PIÑÓN', '#16232f', '#ffcf7a'], ['ROTISERÍA', '#8d2a1c', '#fff'], ['HOBBY RC', '#1b4f9c', '#fff']];
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'); N.forEach(([t, a, b], i) => { g.fillStyle = a; g.fillRect(0, i * 128, 1024, 128); g.fillStyle = b; g.globalAlpha = .55; g.fillRect(16, i * 128 + 14, 992, 3); g.fillRect(16, i * 128 + 111, 992, 3); g.globalAlpha = 1; g.font = '800 84px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, i * 128 + 68, 900); });
  const x = new THREE.CanvasTexture(c); x.flipY = false; x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 12; return R.letr = x;
}
const CARTEL_GLSL = { clave: 'cartel', v: `{vec2 q=vMapUv;float k=floor(q.x),f=0.;
  #ifdef USE_INSTANCING
  f=floor(abs(instanceMatrix[3].x*.31+instanceMatrix[3].z*.17));
  #endif
  vMapUv=vec2(q.x-k,(mod(k+f,8.)+clamp(q.y,.01,.99))/8.);vEmissiveMapUv=vMapUv;}` };
const CUARTO_GLSL = { clave: 'cuarto', u: { uNoche: U.uNoche, uSolCol: U.uSolCol }, vp: 'varying vec2 vQ;varying vec3 vVd;flat varying vec2 vIn;', v: `{mat4 mm=modelMatrix;
  #ifdef USE_INSTANCING
  mm=modelMatrix*instanceMatrix;
  #endif
  vec3 w=(mm*vec4(position,1.)).xyz,N=normalize(mat3(mm)*normal),D=w-cameraPosition,T=normalize(cross(vec3(0.,1.,0.),N));vVd=vec3(dot(D,T),D.y,-dot(D,N));vQ=uv;vIn=fract(mm[3].xz*.137);}`,
  fp: 'varying vec2 vQ;varying vec3 vVd;flat varying vec2 vIn;uniform float uNoche;uniform vec3 uSolCol;float hz(float a){return fract(sin(dot(vec3(floor(vQ.x),vIn*61.),vec3(12.99,7.23,3.71))+a*2.17)*437.5);}',
  // la habitación: se busca contra qué pared, piso o techo choca la mirada
  luz: `{vec3 d=normalize(vVd)/vec3(1.25,1.25,2.2);d.z=max(d.z,1e-3);vec3 p=vec3(vec2(fract(vQ.x),1.-vQ.y)*2.-1.,0.),iv=1./(d+vec3(1e-5));vec3 t=abs(iv)-vec3(p.xy,0.)*iv;t.z=iv.z;float k=min(min(t.x,t.y),t.z);vec3 q=p+d*k;
    vec3 pa=mix(vec3(.62,.55,.45),vec3(.42,.50,.55),hz(1.)),c;if(k==t.z){c=pa;vec2 r=q.xy-vec2(hz(2.)-.5,.12);c=mix(c,vec3(.18,.13,.10)+hz(3.)*.3,step(abs(r.x),.34)*step(abs(r.y),.24));c=mix(c,vec3(.16,.11,.08),step(q.y,-.38)*step(abs(q.x+hz(4.)-.5),.55));}else if(k==t.x)c=pa*.72;else c=q.y>0.?vec3(.8):vec3(.30,.19,.11);
    float so=mix(1.,.34,clamp(q.z,0.,1.));float cu=.18+.5*hz(5.)*step(.35,hz(6.)),bo=abs(p.x),pl=.75+.25*sin(p.x*38.);float co=smoothstep(1.-cu-.02,1.-cu,bo);c=mix(c*so,mix(vec3(.80,.76,.68),vec3(.55,.60,.62),hz(7.))*pl*.8,co);
    float en=step(.45,hz(8.))*uNoche;vec3 li=mix(vec3(1.,.70,.36),vec3(.92,.95,1.),step(.8,hz(9.)));totalEmissiveRadiance=c*(uSolCol*.055+.10*(1.-uNoche)+li*en*1.5);}` };
const hechos = {};
function material(n, d, unico) {
  if (!unico && hechos[n]) return hechos[n];
  const { fis, moja, rocosa, mate, muro, cuarto, cartel, ...o } = (MATS[n] || (() => ({ color: '#ff00ff' })))(d || AUTOS[0]), m = fis ? new THREE.MeshPhysicalMaterial(o) : new THREE.MeshStandardMaterial(o); m.name = n; m.vertexColors = true; if (mate) m.clearcoat = .001;
  if (rocosa) parche(m, { clave: 'roca', u: { tT: { value: R.tex.tierra_d } }, fp: 'uniform sampler2D tT;', color: 'float rk=texture2D(tT,vNormalMapUv).r*.6+texture2D(tT,vNormalMapUv*.23).r*.4;diffuseColor.rgb*=.30+rk*1.25;' });
  if (muro) parche(m, MURO_GLSL(muro)); if (cuarto) parche(m, CUARTO_GLSL); if (cartel) parche(m, CARTEL_GLSL);
  if (moja && !unico) mojable(m, moja); if (!unico) hechos[n] = m; return m;
}
// Mallas instanciadas de un modelo: una por cada material
function instanciar(nombre, lista, { sombra = true, tinte = null, mat = material } = {}) {
  const g = new THREE.Group(), O = new THREE.Object3D(), c = new THREE.Color();
  for (const { geo, m } of R.mod[nombre]) {
    const im = new THREE.InstancedMesh(geo, mat(m), lista.length); lista.forEach((p, i) => { O.position.set(p.x, p.y, p.z); O.rotation.set(p.rx || 0, p.r || 0, p.rz || 0); O.scale.setScalar(p.e || 1); if (p.es) O.scale.set(...p.es); O.updateMatrix(); im.setMatrixAt(i, O.matrix); if (tinte) { const t = tinte(m, i, p); im.setColorAt(i, c.set(t || '#fff')); } });
    im.castShadow = sombra; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im);
  }
  return g;
}

async function cargarRecursos(avance, tope = 4096) { // tope: lado máximo de las texturas según la calidad gráfica
  const base = window.BASE || '', tx = { agua_n: 0, barro_n: 0, carbono_d: 1, carbono_n: 0, cesped_d: 2, cesped_n: 0, corteza_d: 2, corteza_n: 0, escamas_n: 0, goma_n: 0, hojas: 1, agujas: 1, madera_d: 2, madera_n: 0, ruido: 0, tierra_d: 0, tierra_n: 0 }, mods = ['auto', 'monster', 'rally', 'buggy', 'truggy', 'camion', 'drift', 'toro', 'kumo', 'gaviota', 'monte', 'cometa', 'pulga', 'chata', 'lobo', 'arenero', 'tolva', 'retro', 'palam', 'volca', 'rayo', 'avispa', 'flecha', 'aviones', 'patio', 'arboles', 'lugares', 'publico', 'obra', 'skate', 'casa', 'ciudad', 'accesorios', 'transito', 'edificios', 'edificios2', 'edificios3', 'gente', 'personaje', 'abuelo', 'criaturas', 'guardias', 'dragon', 'castillo']; let n = 0; const tot = Object.keys(tx).length + mods.length;
  const ok = () => avance(++n / tot), traer = async u => { const r = await fetch(base + u); if (!r.ok && r.status) throw new Error(u); return r; };
  // terreno del mundo abierto ya calculado (datos/campo.bin) y su mapa; si faltan, se calculan en el momento
  const campo = async () => { try {
    const r = await fetch(base + 'datos/campo.gz'); if (r.ok) { const b = await new Response(new Blob([await r.arrayBuffer()]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), [nx, mn, mx] = new Float32Array(b, 0, 4), n = nx * nx, A = new Uint16Array(b, 16, n), D = new Uint8Array(b, 16 + n * 2, n), alt = new Float32Array(n), rut = new Float32Array(n), k = (mx - mn) / 65535; for (let i = 0; i < n; i++) { alt[i] = mn + A[i] * k; rut[i] = D[i] > 250 ? 99 : D[i] / 10; } window.CAMPO_BIN = { nx, alt, rut, sup: new Uint8Array(b, 16 + n * 3, n * 4).slice() }; }
    const q = await fetch(base + 'datos/mapa.jpg'); if (q.ok) R.mapa = await createImageBitmap(await q.blob());
  } catch (e) { console.warn('campo', e.message); } };
  await Promise.all([ campo(),
    ...Object.entries(tx).map(async ([k, t]) => {
      const b = await (await traer(`texturas/${k}.${k === 'hojas' || k === 'agujas' ? 'png' : 'jpg'}`)).blob(), o = { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }; let im = await createImageBitmap(b, o);
      if (im.width > tope) { im.close(); im = await createImageBitmap(b, { ...o, resizeWidth: tope, resizeHeight: tope, resizeQuality: 'high' }); }
      const x = R.tex[k] = new THREE.Texture(im); x.flipY = false; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 16; if (t) x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true; ok();
    }),
    ...mods.map(async k => {
      const g = await new THREE.GLTFLoader().parseAsync(await (await traer(`modelos/${k}.glb`)).arrayBuffer(), ''); ok();
      for (const o of g.scene.children) { const l = []; o.traverse(q => { if (q.isMesh) { if (!q.geometry.attributes.color) { const nn = q.geometry.attributes.position.count; q.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nn * 3).fill(1), 3)); } l.push({ geo: q.geometry, m: q.material.name }); } }); R.mod[o.name] = l; }
    })
  ]);
  U.tRuido.value = R.tex.ruido;
}

function texNumero(d) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), osc = d.b === '#22252b' || d.b === '#1d3fae';
  g.fillStyle = d.b; g.fillRect(0, 0, 256, 256); g.fillStyle = d.a; g.fillRect(0, 0, 256, 26); g.fillRect(0, 230, 256, 26); g.fillStyle = osc ? '#fff' : '#16181d'; g.font = 'italic 800 180px "Barlow Condensed", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.num, 120, 138);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 12; return t;
}
const OXIDA = /^(pintura2?|acero|llanta|chapa|aluminio|cromo|resorte)$/;
// dónde se apoya cada accesorio: techo, luces, alerón y defensa (altura, adelante)
const APOYO = { tolva: { t: [1.74, -.14], l: [1.74, .2], a: [1.29, -1.36], d: [.55, 1.42], e: .9 }, kart: { t: [1.5, -.2], l: [1.5, .2], a: [.82, -1.22], d: [.42, 1.38], e: 1 }, monster: { t: [2.19, -.12], l: [2.19, .26], a: [1.72, -1.30], d: [.86, 1.56], e: 1.1 }, rally: { t: [1.31, -.2], l: [1.30, .16], a: [1.0, -1.18], d: [.40, 1.45], e: 1 }, buggy: { t: [1.13, -.12], l: [1.12, .16], a: [.78, -1.22], d: [.42, 1.46], e: .9 }, truggy: { t: [1.34, -.12], l: [1.32, .16], a: [1.02, -1.36], d: [.55, 1.58], e: 1 }, camion: { t: [2.05, .66], l: [2.06, 1.0], a: [1.04, -1.42], d: [.55, 1.68], e: 1.12 }, drift: { t: [1.14, -.2], l: [1.13, .14], a: [.78, -1.36], d: [.36, 1.56], e: .98 }, toro: { t: [1.15, -.3], l: [1.14, -.06], a: [.84, -1.40], d: [.38, 1.72], e: 1 }, kumo: { t: [1.11, -.16], l: [1.10, .16], a: [.78, -1.34], d: [.34, 1.62], e: .98 }, gaviota: { t: [1.10, -.2], l: [1.09, .04], a: [.78, -1.40], d: [.34, 1.70], e: .98 }, monte: { t: [1.24, -.42], l: [1.25, .12], a: [.80, -1.34], d: [.42, 1.62], e: 1 }, rayo: { t: [1.03, -.2], l: [1.02, .12], a: [.76, -1.45], d: [.34, 1.8], e: .96 }, avispa: { t: [1.1, -.2], l: [1.08, .1], a: [.78, -1.6], d: [.34, 1.74], e: .96 }, flecha: { t: [.98, -.4], l: [.6, .5], a: [.9, -1.6], d: [.34, 1.5], e: .6 }, cometa: { t: [1.05, -.3], l: [1.03, .1], a: [.74, -1.36], d: [.30, 1.74], e: .98 }, pulga: { t: [1.33, -.24], l: [1.31, .05], a: [.86, -1.10], d: [.40, 1.40], e: .86 }, chata: { t: [1.50, -.08], l: [1.49, .12], a: [1.06, -1.62], d: [.50, 1.80], e: 1.02 }, lobo: { t: [1.25, -.28], l: [1.23, 0], a: [.82, -1.42], d: [.36, 1.72], e: 1 }, arenero: { t: [1.51, -.22], l: [1.50, -.02], a: [.95, -1.10], d: [.44, 1.58], e: .96 } };
const NEON = [null, '#2a6bff', '#23ff6a', '#b32aff'];
function ponerAccesorios(ac, clase, pon, piezas, grupo) {
  const A = APOYO[clase.id] || APOYO.kart, q = (n, p) => { const g = pon(n, p[0], p[1]); g.scale.setScalar(A.e); return g; };
  if (ac.aleron) { const p = piezas.find(x => x.nombre === 'aleron'); if (p) { p.g.removeFromParent(); piezas.splice(piezas.indexOf(p), 1); } q('ac_ale' + ac.aleron, A.a); } if (ac.techo) q('ac_tec' + ac.techo, A.t); if (ac.luces) q('ac_luz' + ac.luces, ac.techo === 1 ? [A.l[0], A.l[1] + .32] : A.l); if (ac.defensa) q('ac_def' + ac.defensa, A.d);
  if (ac.neon) { const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, NEON[ac.neon]); r.addColorStop(.55, NEON[ac.neon] + '88'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.scale(1, 1.5); g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = transparente(new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, color: new THREE.Color(1.6, 1.6, 1.6) })), p = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 4.3).rotateX(-Math.PI / 2), m); p.position.y = .07; grupo.add(p); }
}
function modeloAuto(d, clase = CLASES[0]) {
  d = { ...d, ll: d.ll || clase.llanta }; const ck = d.cal ? CALCO_GLSL[d.cal] : null; const rd = clase.ruedas[0], rt = clase.ruedas[2], uEjes = { value: new THREE.Vector4(rd[1], rd[2], rt[1], rt[2]) };
  const grupo = new THREE.Group(), chasis = new THREE.Group(), uSucio = { value: 0 }, uOx = { value: d.ox || 0 }, uColB = { value: new THREE.Color('#4a3220') }, cache = {}, uAb = Abolla.uniformes(); grupo.add(chasis);
  const placa = texNumero(d);
  const mat = (n, rueda) => cache[n + rueda] ||= parche(n === 'motor' && /^(retro|palam|volca)$/.test(clase.id) ? material('hierroM', d, true) : n === 'placa' ? Object.assign(new THREE.MeshPhysicalMaterial({ map: placa, roughness: .4, clearcoat: .8 }), { vertexColors: true }) : material(n, d, true), {
    clave: 'sucio' + (rueda ? 'R' : 'C') + (d.ox && OXIDA.test(n) ? 'o' : '') + (ck && n === 'pintura' ? 'k' + d.cal : ''), color: (rueda ? '' : ABOLLA_GLSL.color) + (ck && n === 'pintura' ? `{float ck=0.;${ck}diffuseColor.rgb=mix(diffuseColor.rgb,uCal,clamp(ck,0.,1.));}` : '') + (d.ox && OXIDA.test(n) ? `{vec3 q=vOb*${rueda ? '2.2' : '1.'};float a1=texture2D(tRuido,q.zy*.55+q.x*.37).r*.6+texture2D(tRuido,q.xz*.7+q.y*.41).g*.4,a2=texture2D(tRuido,q.zy*2.3+q.x*1.9).g*.5+texture2D(tRuido,q.xz*2.9+q.y).r*.5;
      oxi=smoothstep(.0,.10,a1*.72+a2*.28-(.80-uOx*.36));float bo=smoothstep(-.05,.02,a1*.72+a2*.28-(.80-uOx*.36))*(1.-oxi);float ray=smoothstep(.985,1.,sin(q.z*41.+q.y*23.+a1*30.))*step(.52,a2)*uOx;
      vec3 he=mix(vec3(.20,.065,.022),vec3(.50,.20,.065),smoothstep(.35,.7,a2));float lum=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lum)*1.05,uOx*.35)*(1.-.12*uOx);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5),max(bo*.5,ray*.6));diffuseColor.rgb=mix(diffuseColor.rgb,he,oxi);}` : ''), u: { uCal: { value: new THREE.Color(d.c || d.b) }, uOx, uSucio, uColB, uEjes, tRuido: U.tRuido, uMojado: U.uMojado, ...(rueda ? {} : uAb) }, vp: 'varying vec3 vOb,vN;' + (rueda ? '' : ABOLLA_GLSL.vp), v: 'vOb=position;vN=normal;' + (rueda ? '' : ABOLLA_GLSL.v), fp: (rueda ? '' : ABOLLA_GLSL.fp) + 'varying vec3 vOb,vN;uniform vec3 uCal;uniform float uSucio,uMojado,uOx;float oxi=0.;uniform vec4 uEjes;uniform vec3 uColB;uniform sampler2D tRuido;',
    // barro que sube desde abajo y desde las ruedas a medida que el auto se ensucia
    rug: `float ru=texture2D(tRuido,vOb.zy*.45+vOb.x*.31).g*.65+texture2D(tRuido,vOb.xz*1.3+vOb.y).r*.35; float go=smoothstep(.60,.72,texture2D(tRuido,vOb.zy*.9+vOb.x*.7).g); ru-=go*.55; float alt=${rueda ? '.25' : 'clamp((vOb.y-.3)/1.15,0.,1.)*.8-.28*smoothstep(.95,.4,min(length(vOb.yz-uEjes.xy),length(vOb.yz-uEjes.zw)))'};
      float ba=smoothstep(0.,.13,uSucio*1.02-alt-ru*.55)*smoothstep(0.,.05,uSucio); float pel=clamp(uSucio*.5-alt*.3,0.,.35); diffuseColor.rgb=mix(diffuseColor.rgb,uColB*(.75+ru*.6),max(ba,pel)); roughnessFactor=mix(roughnessFactor,mix(.92,.42,uMojado),max(ba,pel)); metalnessFactor*=1.-ba;roughnessFactor=mix(max(roughnessFactor,uOx*.5),.95,oxi);metalnessFactor*=1.-oxi;`,
    // el barro tiene espesor: levanta la superficie
    normal: (rueda ? '' : ABOLLA_GLSL.normal) + '{vec3 sp=-vViewPosition,sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,normal),r2=cross(normal,sx);float hb=ba*(.35+(1.-ru)*.9),dt=dot(sx,r1);vec3 gd=sign(dt)*(dFdx(hb)*r1+dFdy(hb)*r2);normal=normalize(abs(dt)*normal-clamp(gd*.011,-abs(dt)*.9,abs(dt)*.9));}',
    luz: n && MATS[n] && /clearcoat/.test(MATS[n].toString()) || n === 'placa' ? 'material.clearcoat*=(1.-max(ba,pel*1.5))*(1.-oxi)*(1.-uOx*.75);' : ''
  });
  const poner = (nombre, padre, rueda) => { for (const { geo, m } of R.mod[clase.pre + nombre]) { const x = new THREE.Mesh(geo, mat(m, rueda)); x.castShadow = x.receiveShadow = true; padre.add(x); } };
  poner('chasis', chasis, false); const pv = new THREE.Group(), volante = new THREE.Group(); pv.position.set(0, .86, .235); pv.rotation.x = Math.PI + .437; pv.add(volante); if (!clase.pre) { chasis.add(pv); poner('volante', volante, false); }
  // piezas sueltas: cada una en su grupo, para que se puedan aflojar y salir
  const piezas = Object.keys(R.mod).filter(k => k.startsWith(clase.pre + 'p_')).map(k => { const g = new THREE.Group(), caja = new THREE.Box3(), c = new THREE.Vector3(); poner(k.slice(clase.pre.length), g, false); for (const { geo } of R.mod[k]) { geo.computeBoundingBox(); caja.union(geo.boundingBox); } caja.getCenter(c); g.children.forEach(m => m.position.copy(c).negate()); g.position.copy(c); chasis.add(g); return { nombre: k.slice(clase.pre.length + 2), g, c, dano: 0, fuera: false }; });
  if (d.acc) ponerAccesorios(d.acc, clase, (n, y, z) => { const g = new THREE.Group(); for (const { geo, m } of R.mod[n]) { const x = new THREE.Mesh(geo, mat(m, false)); x.castShadow = x.receiveShadow = true; g.add(x); } g.position.set(0, y, z); chasis.add(g); return g; }, piezas, grupo);
  const antena = clase.antena ? new THREE.Group() : null; if (antena) { antena.position.set(...clase.antena); const va = new THREE.Mesh(new THREE.CylinderGeometry(.008, .014, 1.55, 6).translate(0, .77, 0), new THREE.MeshStandardMaterial({ color: '#f1f1ee', roughness: .5 })), pu = new THREE.Mesh(new THREE.SphereGeometry(.05, 14, 10).translate(0, 1.57, 0), new THREE.MeshStandardMaterial({ color: d.a, roughness: .4 })); va.castShadow = true; antena.add(va, pu); chasis.add(antena); }
  const ruedas = clase.ruedas.map((r, i) => { const eje = new THREE.Group(), m = new THREE.Group(); eje.position.set(r[0], r[1], r[2]); eje.add(m); poner(i < 2 ? 'ruedaD' : 'ruedaT', m, true); grupo.add(eje); return { eje, m, r }; });
  const stop = Object.values(cache).find(m => m.name === 'stop'), faro = Object.values(cache).find(m => m.name === 'faro');
  const cabeza = chasis.children.filter(m => /casco|visor/.test(m.material?.name)); const mo = { grupo, chasis, poner, piezas, antena, volante, cabeza, ruedas, uAb, ab: [], uSucio, uColB, stop, faro, borrar() { Object.values(cache).forEach(m => m.dispose()); placa.dispose(); } }; if (typeof Maq !== 'undefined') Maq.armar(mo, clase); return mo;
}
