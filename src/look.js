// Light, environment map and the shared toy material.
import * as THREE from 'three'
import { mapFile } from './maps.js'
export const TEAM = [{ name: 'RED', main: '#e2412b', trim: '#ffd9a0', ui: '#e2412b' }, { name: 'BLUE', main: '#1f6fd0', trim: '#cfeaff', ui: '#2b7fe0' }]
export const texl = new THREE.TextureLoader()
export const V = new URL(import.meta.url).searchParams.get('v') || ''
export const asset = f => new URL('../assets/' + f, import.meta.url).href
const blank = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t }
export function tex(f, { srgb = false, repeat = false, flip = false, aniso = 4 } = {}) {
  return new Promise((res, rej) => texl.load(asset(f), t => { t.flipY = flip; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; res(t) }, undefined, () => rej(new Error('missing picture ' + f))))
}
// reads the packed meshes from tools/pack.mjs. returns { meshes: [{ name, mat, geo, t, r, s }], joints }
const cache = new Map()
export function loadBin(name) { if (!cache.has(name)) cache.set(name, readBin(name)); return cache.get(name) }
async function readBin(name) { const res = await fetch(asset(name + '.bin')); if (!res.ok) throw new Error('missing model ' + name); return unpack(await res.arrayBuffer()) }
async function unpack(raw) {
  const u8 = new Uint8Array(raw), buf = u8[0] === 0x1f && u8[1] === 0x8b ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw
  const hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), b0 = 4 + hl
  for (const m of head.meshes) {
    const g = m.geo = new THREE.BufferGeometry(), q = new Uint16Array(buf, b0 + m.pos, m.n * 3), P = new Float32Array(m.n * 3); for (let i = 0; i < P.length; i++) P[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3])
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const nb = new THREE.InterleavedBuffer(new Int8Array(buf, b0 + m.nrm, m.n * 4), 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nb, 3, 0, true))
    for (const k of ['uv', 'uv1']) if (m[k] !== undefined) g.setAttribute(k, m[k + 'f'] ? new THREE.BufferAttribute(new Float32Array(buf, b0 + m[k], m.n * 2), 2) : new THREE.BufferAttribute(new Uint16Array(buf, b0 + m[k], m.n * 2), 2, true))
    if (m.col !== undefined) g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(buf, b0 + m.col, m.n * 4), 4, true))
    if (m.ji !== undefined) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, b0 + m.ji, m.n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, b0 + m.jw, m.n * 4), 4, true)) }
    g.setIndex(new THREE.BufferAttribute(m.i32 ? new Uint32Array(buf, b0 + m.idx, m.ic) : new Uint16Array(buf, b0 + m.idx, m.ic), 1)); g.computeBoundingSphere(); g.computeBoundingBox()
  }
  return head
}
const HOME = { up: [.20, .27, .36], horizon: [.95, .62, .42], down: [.34, .22, .15], key: '#fff0d8', side: '#cfe0f2' }
export function environment(renderer, e = HOME) {
  // a small dusk room: warm floor bounce, pale overhead softboxes, a cool back wall. Kept close to neutral on purpose.
  const s = new THREE.Scene(), col = c => new THREE.Color(c), key = col(e.key), warm = key.clone(); warm.g *= .8727; warm.b *= .7411
  const box = (c, i, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(i) })); m.position.set(x, y, z); s.add(m) }, v = a => ({ value: new THREE.Vector3(...a) })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { up: v(e.up), ho: v(e.horizon), dn: v(e.down) }, vertexShader: 'varying vec3 p; void main(){p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p; uniform vec3 up,ho,dn; void main(){ float h=p.y; vec3 c=h>0.?mix(ho,up,pow(max(h,0.),.45)):mix(ho*.6,dn,min(-h*4.,1.)); gl_FragColor=vec4(c,1.);}' })); s.add(dome)
  box(key, 9, 7, .2, 3, 3, 13, 6); box(key, 7, 7, .2, 3, -6, 13, 2); box(warm, 4, .2, 5, 9, 16, 6, 2); box(col(e.side), 3, 9, 5, .2, -4, 7, -16)
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(s, .035), t = rt.texture; g.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose() }); t.userData.free = () => rt.dispose(); return t
}
// painted vinyl: colour, normal, occlusion/roughness and a team mask in blue. Rim light keeps the figures off the background.
export const RIM = { value: new THREE.Color(1, 1, 1) }      // tint of the light edge on all figures, changes with the map
export function toyMaterial(maps, team, { rim = 1, screen = null, face = null } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ map: maps.col, normalMap: maps.nrm, aoMap: maps.orm, roughnessMap: maps.orm, roughness: 1, metalness: 0, clearcoat: .22, clearcoatRoughness: .32, envMapIntensity: .95 }); m.normalScale.set(1, -1)
  const U = m.userData.U = { uTeam: { value: new THREE.Color(TEAM[team].main) }, uFlash: { value: new THREE.Color(0, 0, 0) }, uRim: { value: new THREE.Color('#ffc58a').multiplyScalar(.55 * rim) }, uTint: RIM, uSoot: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 }, uGlowC: { value: new THREE.Color('#ffb03a') } }
  if (screen) { U.uFace = { value: face }; U.uScr = { value: new THREE.Vector4(screen.x, screen.y, screen.w, screen.h) }; U.uFaceI = { value: 1 } }
  m.customProgramCacheKey = () => 'toy' + (screen ? 1 : 0)
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U)
    if (screen) { s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest=position;') }
    s.fragmentShader = 'uniform vec3 uTeam,uFlash,uRim,uTint,uGlowC; uniform float uSoot,uGlow,uTime;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n float tm=smoothstep(.25,.75,texture2D(roughnessMap,vRoughnessMapUv).b); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uTeam*1.08,tm); diffuseColor.rgb*=1.-.88*uSoot*smoothstep(.0,.6,.5+.5*sin(vMapUv.x*91.)*sin(vMapUv.y*77.)+uSoot*.45);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float f=pow(clamp(1.-dot(normalize(vViewPosition),normal),0.,1.),2.6); vec3 up=normalize((viewMatrix*vec4(0.,1.,-.65,0.)).xyz); float k=f*smoothstep(-.1,.75,dot(normal,up)); totalEmissiveRadiance+=uRim*uTint*k*(diffuseColor.rgb*.8+.2)+uFlash*(.35+f)+uGlowC*uGlow*f*(1.1+.5*sin(uTime*14.+vViewPosition.y*9.)); }')
    if (screen) s.fragmentShader = 'varying vec3 vRest; uniform sampler2D uFace; uniform vec4 uScr; uniform float uFaceI;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 { vec2 q=(vRest.xy-uScr.xy)/uScr.zw+.5; vec2 e=min(q,1.-q); if(vRest.z>.1&&e.x>0.&&e.y>0.){ vec2 c=q-.5; q=.5+c*(1.+.10*dot(c,c)*4.); vec3 px=texture2D(uFace,q).rgb; float ln=.80+.20*sin(q.y*330.); float roll=smoothstep(.10,.0,abs(fract(q.y+uTime*.17)-.5)); px*=ln*(1.+.16*roll); float v=smoothstep(0.,.07,e.x)*smoothstep(0.,.07,e.y); totalEmissiveRadiance+=px*px*2.1*v*uFaceI; diffuseColor.rgb*=.25; } }`)
  }
  return m
}
export function sun(scene, { size = 2048, ext = 13, tgt = [0, 0, 0] } = {}) {
  const k = new THREE.DirectionalLight('#ffe0b8', 3.1); k.position.set(tgt[0] + 7, 15, tgt[2] + 9); k.target.position.set(...tgt); k.castShadow = true; k.shadow.mapSize.set(size, size); const c = k.shadow.camera; c.left = -ext; c.right = ext; c.top = ext * .8; c.bottom = -ext * .8; c.near = 2; c.far = 42; k.shadow.bias = -.0004; k.shadow.normalBias = .025; k.shadow.radius = 3; scene.add(k, k.target)
  const b = new THREE.DirectionalLight('#7fb4d8', .8); b.position.set(-8, 7, -10); scene.add(b); return { key: k, back: b }
}
// the light of a map on players, ball and court
export function aim(L, m) {
  const put = (l, d, o) => { const n = Math.hypot(...d), k = o ? 18.8414 / n : 1; l.position.set(d[0] * k, d[1] * k, d[2] * k) }     // the sun always stands equally far away, so the shadow picture fits
  put(L.key, m.sun.dir, 1); L.key.color.set(m.sun.col); L.key.intensity = m.sun.power; put(L.back, m.back.dir); L.back.color.set(m.back.col); L.back.intensity = m.back.power
  const w = new THREE.Color('#ffc58a'), c = new THREE.Color(m.rim || '#ffc58a'); RIM.value.setRGB(c.r / w.r, c.g / w.g, c.b / w.b)
}

// ---------------------------------------------------------------- files of a map
// loose: a map that is still being built borrows missing court pictures from the first map
export async function fetchMap(m, loose = false) {
  const get = async f => { let r = await fetch(asset(mapFile(m, f))); if (!r.ok && loose && f.startsWith('court_')) { console.warn('map ' + m.id + ' has no ' + f + ' yet'); r = await fetch(asset(f)) } if (!r.ok) throw new Error('missing file ' + mapFile(m, f)); return r }
  const pic = f => get(f + '.webp').then(r => r.blob()), [bin, info, set, far, ground, col, nr] = await Promise.all([get('arena.bin').then(r => r.arrayBuffer()), get('info.json').then(r => r.json()), pic('set'), pic('far'), pic('ground'), pic('court_col'), pic('court_nr')])
  return { bin, info, set, far, ground, col, nr }
}
export const mapMeshes = raw => unpack(raw.bin)
// decodes beside the running picture. The big copy in memory goes away as soon as the graphics chip has the picture
export async function bitmapTex(blob, { srgb = false, aniso = 4 } = {}) {
  let img; try { img = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) } catch { img = new Image(); const u = URL.createObjectURL(blob); img.src = u; try { await img.decode() } finally { URL.revokeObjectURL(u) } }
  const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.source.data = null; img.close?.() }; return t
}

// one big picture stops the game for a tenth of a second. With rest it goes over in strips, one per frame
export async function upload(r, t, rest, live) {
  const img = t.image, W = img.width, H = img.height, rows = Math.max(64, 5e5 / W | 0); if (!rest || !img.close || H <= rows || Math.max(W, H) > r.capabilities.maxTextureSize) return r.initTexture(t)
  t.onUpdate = null; t.source.data = { width: W, height: H }; t.source.dataReady = false; t.mipmapsAutoUpdate = false; r.initTexture(t)
  try { for (let y = 0; y < H; y += rows) { const h = Math.min(rows, H - y), b = await createImageBitmap(img, 0, y, W, h, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), s = new THREE.Texture(b); s.flipY = false; if (live()) { t.mipmapsAutoUpdate = y + h >= H; r.copyTextureToTexture(s, t, null, { x: 0, y }) } b.close(); if (!live()) return; await rest() } } finally { img.close(); t.source.data = null }
}

// ---------------------------------------------------------------- sky
const NOISE2 = 'float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);} float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 x){return n(x)*.5+n(x*2.1+3.)*.27+n(x*4.3+9.)*.15+n(x*8.7)*.08;}'
export const LOWQ = { value: 0 }      // 1 on the smallest picture step: the sky leaves out what costs most
export function skyMaterial(s, uT, skyC) {
  const v = a => ({ value: new THREE.Vector3(...a) }), D = (s.discs || []).slice(0, 4), A = s.aurora && s.aurora.k > 0 ? s.aurora : null, low = s.starsFrom ?? (A || D.length ? .015 : .35), night = low < .3
  const U = { uT, skyC, a: v(s.a), b: v(s.b), c: v(s.c), e: v(s.e), lit: v(s.lit), lit2: v(s.lit2), uCl: { value: s.cloud }, uSt: { value: s.stars }, uLow: LOWQ, uFrom: { value: low } }
  if (A) { U.aA = v(A.a); U.aB = v(A.b); U.aK = { value: A.k }; U.aY = { value: A.y ?? .10 } }
  if (D.length) { U.dP = { value: D.map(d => { const p = new THREE.Vector3(...d.dir).normalize(); return new THREE.Vector4(p.x, p.y, p.z, d.size) }) }; U.dC = { value: D.map(d => new THREE.Vector4(...(d.col || [1, 1, 1]), d.glow ?? .5)) }; U.dK = { value: D.map(d => ({ sun: 0, moon: 1, earth: 2 }[d.kind] ?? 0)) } }
  const defines = {}; if (A) defines.AURORA = 1; if (D.length) defines.DISCS = D.length; if (night) defines.NIGHT = 1
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, defines, uniforms: U, vertexShader: 'varying vec3 p; void main(){p=position/220.; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position.z=gl_Position.w*.99999;}', fragmentShader: `varying vec3 p; uniform float uT,uCl,uSt,uLow,uFrom; uniform vec3 skyC,a,b,c,e,lit,lit2; ${NOISE2}
#ifdef AURORA
    uniform vec3 aA,aB; uniform float aK,aY;
    // hanging curtains: a bright lower hem, rays going up, folds that wander
    vec3 curtain(float az,float y,float s,float base,float hi){ float t=uT*.05+s*7.; float w=n(vec2(az*1.6+t*.6,s*3.))-.5; float x=az+w*.55; float hem=base+.075*(n(vec2(x*2.3-t*.5,s*5.+t*.3))-.5)+.02*sin(x*7.+t*3.); float v=(y-hem)/hi; if(v<-.12||v>1.6) return vec3(0.); float ray=.42+.58*n(vec2(x*34.+3.*n(vec2(x*6.,t)),t*2.2+s)); float fold=smoothstep(.22,.72,n(vec2(x*3.1+t*.8,t*.5+s*11.))); float k=smoothstep(-.12,.05,v)*exp(-max(v,0.)*2.6)*(1.-smoothstep(1.,1.6,v)); k*=mix(1.,ray,smoothstep(0.,.25,v)*.85+.15)*fold; return mix(aA,aB,smoothstep(.05,.75,v))*k; }
#endif
#ifdef DISCS
    uniform vec4 dP[DISCS],dC[DISCS]; uniform float dK[DISCS];
    void disc(vec3 d,vec4 P,vec4 C,float K,inout vec3 k,inout float hid){ float c0=dot(d,P.xyz); if(c0<=.05) return; vec3 X=normalize(cross(P.xyz,vec3(0.,1.,0.))),Y=cross(X,P.xyz); vec2 q=vec2(dot(d,X),dot(d,Y))/(c0*P.w); float r=length(q); vec3 col=C.rgb;
      vec3 halo=K>1.5?vec3(.25,.55,1.)*col:col; float o=max(r-1.,0.); k+=halo*C.a*(.30*exp(-o*(K>1.5?6.:2.6))+(K<.5?.22:.07)*exp(-o*.55))*(1.-hid); if(r>1.02) return;
      float in_=smoothstep(1.,1.-max(fwidth(r)*1.5,.004),r); vec3 N=vec3(q,sqrt(max(0.,1.-r*r))); vec3 L=normalize(vec3(-.55,.42,.62)); float li=smoothstep(-.12,.55,dot(N,L)); vec3 m;
      if(K<.5) m=col*(.82+.18*N.z);
      else if(K<1.5){ vec2 g=q*2.1+4.; float sea=smoothstep(.42,.62,fb(g)); float cr=0.; for(int i=0;i<7;i++){ float f=float(i); vec2 o2=vec2(h(vec2(f,1.3)),h(vec2(f,7.7)))*1.5-.75; float R=.06+.17*h(vec2(f,4.1)); vec2 w=(q-o2)/R; float l=length(w),to=dot(w,vec2(-.79,.61)); cr+=smoothstep(1.,.86,l)*(-.12-.30*to)+smoothstep(1.22,1.,l)*smoothstep(.90,1.,l)*(.05+.16*to); } m=col*(.80-.34*sea+cr+.10*(n(q*17.)-.5))*(.05+.95*li); }
      else { float t=uT*.012, ct=cos(t),st=sin(t); vec3 S=vec3(N.x*.92-N.y*.39,N.x*.39+N.y*.92,N.z); S=vec3(S.x*ct+S.z*st,S.y,S.z*ct-S.x*st); float la=fb(S.xy*1.7+vec2(S.z*1.3,5.))*.6+fb(S.zy*1.9+vec2(9.,S.x*1.1))*.4; float land=smoothstep(.505,.53,la); vec3 sea=mix(vec3(.012,.07,.30),vec3(.03,.24,.52),smoothstep(.40,.51,la)); vec3 ground=mix(vec3(.10,.24,.06),vec3(.46,.33,.16),smoothstep(.55,.64,la)); m=mix(sea,ground,land); m=mix(m,vec3(.92,.96,1.),smoothstep(.80,.88,abs(S.y)+.10*(la-.5)));
        float cw=n(S.xy*2.+20.); float cl=fb(vec2(S.x*2.3+S.z*1.7,S.y*5.2+cw*1.6)+vec2(uT*.01,3.)); cl=smoothstep(.50,.66,cl); m=mix(m,vec3(1.),cl*.94); float sp=pow(max(dot(reflect(-L,N),vec3(0.,0.,1.)),0.),24.)*(1.-land)*(1.-cl); m=(m*1.15+sp*.5)*(.015+li); m+=vec3(.22,.52,1.)*pow(1.-N.z,2.6)*(.12+1.1*li); m*=col; }
      k=mix(k,m,in_); hid=max(hid,in_); }
#endif
    void main(){ vec3 d=normalize(p); float y=max(d.y,0.); vec3 k=mix(a,b,smoothstep(0.,.14,y)); k=mix(k,c,smoothstep(.10,.38,y)); k=mix(k,e,smoothstep(.35,.95,y)); float hid=0.;
#ifdef NIGHT
      { vec2 q=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)))*105.; vec2 g=floor(q); float r=h(g); if(r>.93){ vec2 o=vec2(h(g+3.1),h(g+7.7))*.5+.25; float m=h(g+11.3); m*=m*m; float R=.10+.16*m; float s=smoothstep(R,R*.25,length(fract(q)-o)); k+=vec3(.92+.16*h(g+1.),1.,1.02+.25*h(g+5.))*s*(.35+2.6*m)*uSt*smoothstep(uFrom,uFrom+.12,d.y)*(.75+.25*sin(uT*2.2+r*900.)); } }
#endif
#ifdef DISCS
      for(int i=0;i<DISCS;i++) disc(d,dP[i],dC[i],dK[i],k,hid);
#endif
#ifdef AURORA
      if(d.y>0.){ float az=atan(d.x,-d.z); vec3 au=curtain(az,d.y,0.,aY,.17); if(uLow<.5) au+=curtain(az*1.15+1.7,d.y,1.,aY+.07,.24)*.75; k+=au*aK*(1.-hid)*(1.-smoothstep(2.55,3.05,abs(az))); }
#endif
      vec2 q=d.xz/(d.y+.16); float w=fb(q*vec2(.55,1.5)+vec2(uT*.006,0.)); float cl=smoothstep(.50,.74,w)*smoothstep(.02,.14,y); vec3 li=mix(lit,lit2,smoothstep(.05,.55,y)); k=mix(k,li*(.62+.6*smoothstep(.72,.52,w)),cl*uCl);
#ifndef NIGHT
      vec2 g=floor(d.xz/(d.y+.4)*130.); float s=step(.9965,h(g)); k+=s*smoothstep(uFrom,uFrom+.45,y)*(1.-cl)*(.5+.5*sin(uT*2.+h(g+3.)*40.))*uSt;
#endif
      k+=skyC*(.25+.5*cl); gl_FragColor=vec4(k,1.); }` })
}

// ---------------------------------------------------------------- what floats in the air: one draw call, all movement in the vertex shader
const AIR = { snow: 0, embers: 1, petals: 2, confetti: 3, dust: 4 }, AIRC = { snow: ['#ffffff', '#e4f0ff'], embers: ['#ff8a2a', '#ffc04a', '#ff5a1e'], petals: ['#ff9dbb', '#ffd0e0', '#ff7aa8'], confetti: ['#e2412b', '#ffd84a', '#1f6fd0', '#f1e2c2'], dust: ['#fff0d0'] }
export function makeAir(uT) {
  const N = 400, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const s = new Float32Array(N * 4); for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) s[i * 4 + k] = (.5 + (i + 1) * [.8191725, .6710436, .5497005, .7548777][k]) % 1
  g.setAttribute('iS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = 0; const U = { uT, uK: { value: 0 }, uC: { value: [0, 1, 2, 3].map(() => new THREE.Color()) } }
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: `uniform float uT,uK; uniform vec3 uC[4]; attribute vec4 iS; varying vec2 vU; varying vec4 vC; varying float vL;
    void main(){ vU=uv; float r=iS.w,r2=fract(r*17.3),r3=fract(r*91.7),t=uT; vec3 B=vec3(36.,11.5,27.),v; float sz,sw,f;
      if(uK<.5){v=vec3(.45+.35*r2,-.75-.65*r3,.12); sz=.045+.055*r2*r2; sw=.35; f=.9;} else if(uK<1.5){v=vec3(.22+.3*r2,.7+1.1*r3,.05); sz=.050+.065*r2; sw=.45; f=1.7;} else if(uK<2.5){v=vec3(.65,-.55-.35*r3,.15); sz=.13+.07*r2; sw=.55; f=1.1;} else if(uK<3.5){v=vec3(.10,-.8-.55*r3,.04); sz=.11+.06*r2; sw=.40; f=1.5;} else {v=vec3(.10,.05*(r3-.5),.03); sz=.030+.035*r2; sw=.30; f=.35;}
      vec3 u=fract(iS.xyz+v*t/B); vec3 p=u*B+vec3(-18.,.02,-15.); float ph=r*40.; p.x+=sin(t*f+ph)*sw; p.z+=cos(t*f*.8+ph*1.7)*sw*.7; float al=smoothstep(0.,.05,u.y)*smoothstep(1.,.90,u.y)*smoothstep(0.,.04,u.x)*smoothstep(1.,.96,u.x)*smoothstep(0.,.04,u.z)*smoothstep(1.,.92,u.z); vec4 a; vL=1.;
      if(uK>1.5&&uK<3.5){ float A=t*(1.3+2.4*r2)+ph,Bn=t*(.9+1.6*r3)+ph*2.; vec3 c=vec3(uv-.5,0.)*sz*vec3(uK<2.5?.8:.62,1.,1.); float ca=cos(A),sa=sin(A),cb=cos(Bn),sb=sin(Bn); c=vec3(c.x*cb-c.y*sb,c.x*sb+c.y*cb,0.); c=vec3(c.x,c.y*ca,c.y*sa); vL=.62+.45*abs(ca); a=viewMatrix*vec4(p+c,1.); } else { a=viewMatrix*vec4(p,1.); a.xy+=(uv-.5)*sz*(uK<.5?1.35:uK<1.5?2.6:2.2); }
      al*=smoothstep(1.6,4.5,-a.z); if(uK>.5&&uK<1.5) al*=.55+.45*sin(t*(7.+9.*r2)+ph); if(uK>3.5) al*=.35+.35*sin(t*.7+ph); int i=int(r2*3.999); vec3 col=i==0?uC[0]:i==1?uC[1]:i==2?uC[2]:uC[3]; vC=vec4(col,al); gl_Position=projectionMatrix*a; }`,
    fragmentShader: `uniform float uK; varying vec2 vU; varying vec4 vC; varying float vL; void main(){ vec2 q=vU*2.-1.; float r=length(q),k; vec3 c=vC.rgb; float add=0.; if(uK<.5) k=smoothstep(1.,.35,r)*.92; else if(uK<1.5){ k=smoothstep(.46,.20,r)*5.+pow(max(0.,1.-r),2.)*1.3; add=1.; } else if(uK<2.5){ float w=.62*sqrt(max(0.,1.-q.y*q.y))*(1.-.35*q.y); k=smoothstep(0.,.10,w-abs(q.x))*step(abs(q.x)*1.2,1.15-q.y*.9); c*=.80+.30*(q.y*.5+.5); } else if(uK<3.5) k=1.; else { k=pow(max(0.,1.-r),1.6)*1.5; add=1.; }
      k*=vC.a; if(k<.004) discard; gl_FragColor=vec4(c*vL*k,add>.5?0.:min(k,1.)); }` })); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false
  let want = 0; const A = { mesh, set(o) { want = o && o.kind in AIR ? Math.min(N, Math.max(0, o.n ?? 200)) | 0 : 0; if (!want) return; U.uK.value = AIR[o.kind]; const c = o.col?.length ? o.col : AIRC[o.kind]; for (let i = 0; i < 4; i++) U.uC.value[i].set(c[i % c.length]) }, step(q, off) { g.instanceCount = want * [.3, .55, 1, 1][q] | 0; mesh.visible = !off && g.instanceCount > 0 } }; return A
}
