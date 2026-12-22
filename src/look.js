// Light, environment map and the shared toy material.
import * as THREE from 'three'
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
async function readBin(name) {
  const res = await fetch(asset(name + '.bin')); if (!res.ok) throw new Error('missing model ' + name)
  const raw = await res.arrayBuffer(), u8 = new Uint8Array(raw), buf = u8[0] === 0x1f && u8[1] === 0x8b ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw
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
export function environment(renderer) {
  // a small dusk room: warm floor bounce, pale overhead softboxes, a cool back wall. Kept close to neutral on purpose.
  const s = new THREE.Scene(), box = (c, i, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m) }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p; void main(){ float h=p.y; vec3 up=vec3(.20,.27,.36), ho=vec3(.95,.62,.42), dn=vec3(.34,.22,.15); vec3 c=h>0.?mix(ho,up,pow(max(h,0.),.45)):mix(ho*.6,dn,min(-h*4.,1.)); gl_FragColor=vec4(c,1.);}' })); s.add(dome)
  box('#fff0d8', 9, 7, .2, 3, 3, 13, 6); box('#fff0d8', 7, 7, .2, 3, -6, 13, 2); box('#ffe2bd', 4, .2, 5, 9, 16, 6, 2); box('#cfe0f2', 3, 9, 5, .2, -4, 7, -16)
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .035).texture; g.dispose(); return t
}
// painted vinyl: colour, normal, occlusion/roughness and a team mask in blue. Rim light keeps the figures off the background.
export function toyMaterial(maps, team, { rim = 1, screen = null, face = null } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ map: maps.col, normalMap: maps.nrm, aoMap: maps.orm, roughnessMap: maps.orm, roughness: 1, metalness: 0, clearcoat: .22, clearcoatRoughness: .32, envMapIntensity: .95 }); m.normalScale.set(1, -1)
  const U = m.userData.U = { uTeam: { value: new THREE.Color(TEAM[team].main) }, uFlash: { value: new THREE.Color(0, 0, 0) }, uRim: { value: new THREE.Color('#ffc58a').multiplyScalar(.55 * rim) }, uSoot: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 }, uGlowC: { value: new THREE.Color('#ffb03a') } }
  if (screen) { U.uFace = { value: face }; U.uScr = { value: new THREE.Vector4(screen.x, screen.y, screen.w, screen.h) }; U.uFaceI = { value: 1 } }
  m.customProgramCacheKey = () => 'toy' + (screen ? 1 : 0)
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U)
    if (screen) { s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRest=position;') }
    s.fragmentShader = 'uniform vec3 uTeam,uFlash,uRim,uGlowC; uniform float uSoot,uGlow,uTime;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n float tm=smoothstep(.25,.75,texture2D(roughnessMap,vRoughnessMapUv).b); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uTeam*1.08,tm); diffuseColor.rgb*=1.-.88*uSoot*smoothstep(.0,.6,.5+.5*sin(vMapUv.x*91.)*sin(vMapUv.y*77.)+uSoot*.45);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float f=pow(clamp(1.-dot(normalize(vViewPosition),normal),0.,1.),2.6); vec3 up=normalize((viewMatrix*vec4(0.,1.,-.65,0.)).xyz); float k=f*smoothstep(-.1,.75,dot(normal,up)); totalEmissiveRadiance+=uRim*k*(diffuseColor.rgb*.8+.2)+uFlash*(.35+f)+uGlowC*uGlow*f*(1.1+.5*sin(uTime*14.+vViewPosition.y*9.)); }')
    if (screen) s.fragmentShader = 'varying vec3 vRest; uniform sampler2D uFace; uniform vec4 uScr; uniform float uFaceI;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 { vec2 q=(vRest.xy-uScr.xy)/uScr.zw+.5; vec2 e=min(q,1.-q); if(vRest.z>.1&&e.x>0.&&e.y>0.){ vec2 c=q-.5; q=.5+c*(1.+.10*dot(c,c)*4.); vec3 px=texture2D(uFace,q).rgb; float ln=.80+.20*sin(q.y*330.); float roll=smoothstep(.10,.0,abs(fract(q.y+uTime*.17)-.5)); px*=ln*(1.+.16*roll); float v=smoothstep(0.,.07,e.x)*smoothstep(0.,.07,e.y); totalEmissiveRadiance+=px*px*2.1*v*uFaceI; diffuseColor.rgb*=.25; } }`)
  }
  return m
}
export function sun(scene, { size = 2048, ext = 13, tgt = [0, 0, 0] } = {}) {
  const k = new THREE.DirectionalLight('#ffe0b8', 3.1); k.position.set(tgt[0] + 7, 15, tgt[2] + 9); k.target.position.set(...tgt); k.castShadow = true; k.shadow.mapSize.set(size, size); const c = k.shadow.camera; c.left = -ext; c.right = ext; c.top = ext * .8; c.bottom = -ext * .8; c.near = 2; c.far = 42; k.shadow.bias = -.0004; k.shadow.normalBias = .025; k.shadow.radius = 3; scene.add(k, k.target)
  const b = new THREE.DirectionalLight('#7fb4d8', .8); b.position.set(-8, 7, -10); scene.add(b); return { key: k, back: b }
}
