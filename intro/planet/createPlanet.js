import * as THREE from './vendor/three.module.js'
import { FallbackRenderer } from './fallback.js?v=kz1'
import { countryBorder } from './kazakhstan.js'

const CONFIG = {
  color: '#5687F4',
  whitePointRatio: 0.30,
  radius: 1,
  pointCount: 85000,
  rotationSpeed: 0.038,
  pointSize: 2.1,
  orbitRadius: 1.20,
  arcHeight: 0.24,
  pixelRatio: 1.75
}

export function createPlanet(canvas, { errorEl } = {}) {
  let firstFrame=false;
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  } catch {
    renderer = new FallbackRenderer(canvas)
  }
  renderer.setClearColor(0x000000)
  const ratioCap = () => Math.min(devicePixelRatio || 1, canvas.clientWidth < 700 ? 1.2 : CONFIG.pixelRatio)
  // The phone renderer is capped at 1.2x DPR: using the uncapped device DPR
  // for point sprites makes them overlap and bloom on Retina screens.
  // Keep the desktop graphic exactly as it was.
  const landPointSize = () => matchMedia('(max-width:767px)').matches
    ? 1.65 * ratioCap() * Math.min(1, Math.min(canvas.clientWidth, canvas.clientHeight) / 340)
    : CONFIG.pointSize * Math.min(devicePixelRatio || 1, 1.5)

  renderer.setPixelRatio(ratioCap())

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100)
  camera.position.z = 4.9
  const globe = new THREE.Group()
  scene.add(globe)
  globe.rotation.set(0.62, -1.23, -0.13)
  const blue = new THREE.Color(CONFIG.color)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let seed = 718
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const ll = (lat, lon, r = 1) => new THREE.Vector3(
    Math.cos(lat * Math.PI / 180) * Math.sin(lon * Math.PI / 180) * r,
    Math.sin(lat * Math.PI / 180) * r,
    Math.cos(lat * Math.PI / 180) * Math.cos(lon * Math.PI / 180) * r
  )
  const border = countryBorder(ll)
  globe.add(border)
  const pointVS = `attribute float strength; attribute float scale; attribute float whitePoint; varying float whiteMix; uniform float size; uniform float entrance; varying float alpha; void main(){whiteMix=whitePoint;vec3 p=position*(1.+(1.-entrance)*.32);vec4 mv=modelViewMatrix*vec4(p,1.);vec3 n=normalize(mat3(modelViewMatrix)*normalize(position));float facing=smoothstep(-.15,.65,n.z);alpha=strength*mix(.075,1.,facing)*entrance;gl_PointSize=size*scale*(4.4/-mv.z);gl_Position=projectionMatrix*mv;}`
  const pointFS = `uniform vec3 color; varying float alpha; varying float whiteMix;void main(){float d=length(gl_PointCoord-.5);float a=1.-smoothstep(.16,.5,d);if(a<.02)discard;gl_FragColor=vec4(mix(color,vec3(1.),whiteMix),a*alpha);}`

  function pointCloud(pos, strengths, scales, size) {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('strength', new THREE.Float32BufferAttribute(strengths, 1))
    geo.setAttribute('scale', new THREE.Float32BufferAttribute(scales, 1))
    const whites = new Float32Array(strengths.length)
    whites.fill(1, 0, Math.round(whites.length * CONFIG.whitePointRatio))
    let colorSeed = 91623
    for (let i = whites.length - 1; i > 0; i--) {
      colorSeed = (Math.imul(colorSeed, 1664525) + 1013904223) >>> 0
      const j = Math.floor(colorSeed / 4294967296 * (i + 1))
      ;[whites[i], whites[j]] = [whites[j], whites[i]]
    }
    geo.setAttribute('whitePoint', new THREE.BufferAttribute(whites, 1))
    const mat = new THREE.ShaderMaterial({
      vertexShader: pointVS,
      fragmentShader: pointFS,
      uniforms: { color: { value: blue }, size: { value: size }, entrance: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
    const obj = new THREE.Points(geo, mat)
    globe.add(obj)
    return obj
  }

  const arcs = []
  const satellites = []
  const network = new THREE.Group()
  globe.add(network)
  function arc(a, b, height) {
    const pts = []
    const angle = a.angleTo(b)
    for (let i = 0; i <= 120; i++) {
      const t = i / 120
      pts.push(a.clone().multiplyScalar(Math.sin((1 - t) * angle)).addScaledVector(b, Math.sin(t * angle)).divideScalar(Math.sin(angle)).multiplyScalar(1 + height * Math.sin(Math.PI * t)))
    }
    return new THREE.CatmullRomCurve3(pts)
  }
  function line(curve, opacity) {
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(160))
    const mat = new THREE.LineBasicMaterial({ color: blue, transparent: true, opacity, depthWrite: false })
    const l = new THREE.Line(geo, mat)
    network.add(l)
    return l
  }
  const nodeGeo = new THREE.SphereGeometry(0.009, 12, 8)
  const nodeMat = new THREE.MeshBasicMaterial({ color: blue })
  const cities = [
    { name: 'Алматы', lat: 43.2389, lon: 76.8897 },
    { name: 'Астана', lat: 51.1694, lon: 71.4491 },
    { name: 'Шымкент', lat: 42.3417, lon: 69.5901 },
    { name: 'Караганда', lat: 49.8047, lon: 73.1094 },
    { name: 'Актобе', lat: 50.2839, lon: 57.167 },
    { name: 'Атырау', lat: 47.0945, lon: 51.9238 },
    { name: 'Актау', lat: 43.6525, lon: 51.1575 },
    { name: 'Уральск', lat: 51.2278, lon: 51.3865 },
    { name: 'Костанай', lat: 53.2144, lon: 63.6246 },
    { name: 'Петропавловск', lat: 54.8732, lon: 69.1505 },
    { name: 'Кокшетау', lat: 53.2833, lon: 69.3833 },
    { name: 'Павлодар', lat: 52.2873, lon: 76.9674 },
    { name: 'Семей', lat: 50.4111, lon: 80.2275 },
    { name: 'Усть-Каменогорск', lat: 49.9483, lon: 82.6275 },
    { name: 'Талдыкорган', lat: 45.0156, lon: 78.3739 },
    { name: 'Тараз', lat: 42.9, lon: 71.3667 },
    { name: 'Кызылорда', lat: 44.8488, lon: 65.4823 },
    { name: 'Москва', country: 'Россия', lat: 55.7558, lon: 37.6173 },
    { name: 'Пекин', country: 'Китай', lat: 39.9042, lon: 116.4074 },
    { name: 'Ташкент', country: 'Узбекистан', lat: 41.2995, lon: 69.2401 },
    { name: 'Бишкек', country: 'Кыргызстан', lat: 42.8746, lon: 74.5698 },
    { name: 'Стамбул', country: 'Турция', lat: 41.0082, lon: 28.9784 },
    { name: 'Дубай', country: 'ОАЭ', lat: 25.2048, lon: 55.2708 },
    { name: 'Дели', country: 'Индия', lat: 28.6139, lon: 77.209 },
    { name: 'Берлин', country: 'Германия', lat: 52.52, lon: 13.405 },
    { name: 'Лондон', country: 'Великобритания', lat: 51.5074, lon: -0.1278 },
    { name: 'Сингапур', country: 'Сингапур', lat: 1.3521, lon: 103.8198 }
  ]
  const hubs = cities.map((c) => [c.lat, c.lon])
  for (const [i, h] of hubs.entries()) {
    const node = new THREE.Mesh(nodeGeo, nodeMat)
    node.name = cities[i].name
    node.position.copy(ll(...h, 1.006))
    node.scale.setScalar(i === 0 ? 1.9 : 0.75)
    network.add(node)
  }
  const hubPulse = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(Array.from({ length: 64 }, (_, i) => new THREE.Vector3(Math.cos(i / 64 * Math.PI * 2) * 0.024, Math.sin(i / 64 * Math.PI * 2) * 0.024, 0))),
    new THREE.LineBasicMaterial({ color: blue, transparent: true, opacity: 0.65 })
  )
  hubPulse.position.copy(ll(...hubs[0], 1.009))
  hubPulse.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ll(...hubs[0]))
  network.add(hubPulse)
  for (let i = 1; i < hubs.length; i++) {
    const a = ll(...hubs[0])
    const b = ll(...hubs[i])
    const c = arc(a, b, Math.min(0.24, Math.max(0.025, a.angleTo(b) * 0.27)))
    line(c, cities[i].country ? 0.36 : 0.65)
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 10, 8), nodeMat)
    network.add(dot)
    arcs.push({ curve: c, dot, phase: random(), speed: 0.12 + random() * 0.09 })
  }
  const rim = new THREE.Mesh(
    new THREE.SphereGeometry(1.014, 80, 64),
    new THREE.ShaderMaterial({
      uniforms: { color: { value: blue } },
      vertexShader: `varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform vec3 color;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),v)),4.);gl_FragColor=vec4(color,f*.10);}`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
  globe.add(rim)
  for (let j = 0; j < 3; j++) {
    const frame = new THREE.Group()
    frame.rotation.set(0.65 + j * 0.68, 0.25 + j * 0.72, -0.6 + j * 0.45)
    globe.add(frame)
    const r = CONFIG.orbitRadius + j * 0.045
    const sat = new THREE.Group()
    sat.add(new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.035, 0.025), new THREE.MeshBasicMaterial({ color: blue })))
    for (const sign of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.026, 0.004), new THREE.MeshBasicMaterial({ color: 0x18386e }))
      panel.position.x = sign * 0.045
      sat.add(panel)
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(panel.geometry), new THREE.LineBasicMaterial({ color: blue, transparent: true, opacity: 0.8 }))
      panel.add(edges)
    }
    frame.add(sat)
    frame.updateMatrix()
    const link = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: blue, transparent: true, opacity: 0, depthWrite: false })
    )
    const packet = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshBasicMaterial({ color: blue, transparent: true, opacity: 0 }))
    network.add(link, packet)
    link.visible = packet.visible = false
    satellites.push({ sat, frame, r, phase: j * 2.2, speed: 0.075 + j * 0.016, link, packet, cycle: -1, city: -1, index: j, position: new THREE.Vector3() })
  }
  const cityPositions = cities.map((c) => ll(c.lat, c.lon, 1.008))
  function updateSatelliteLinks(time) {
    for (const s of satellites) {
      s.position.copy(s.sat.position).applyMatrix4(s.frame.matrix)
      const clock = time + s.index * 2.1
      const cycle = Math.floor(clock / 6)
      const phase = clock % 6
      if (cycle !== s.cycle) {
        s.cycle = cycle
        const candidates = cityPositions.map((p, i) => ({ i, visibility: p.clone().normalize().dot(s.position) })).filter((c) => c.i > 0 && c.visibility > 1.04)
        s.city = candidates.length ? candidates[(cycle + s.index * 3) % candidates.length].i : -1
      }
      const origin = cityPositions[s.city]
      const visible = !!origin && phase < 3.8 && origin.clone().normalize().dot(s.position) > 1.02
      s.link.visible = s.packet.visible = visible
      if (!visible) continue
      const alpha = Math.min(1, phase / 0.45, (3.8 - phase) / 0.6)
      const positions = s.link.geometry.attributes.position
      positions.setXYZ(0, origin.x, origin.y, origin.z)
      positions.setXYZ(1, s.position.x, s.position.y, s.position.z)
      positions.needsUpdate = true
      s.link.geometry.computeBoundingSphere()
      s.link.material.opacity = alpha * 0.45
      s.packet.material.opacity = alpha
      const progress = phase / 3.8
      s.packet.position.lerpVectors(origin, s.position, progress < 0.5 ? progress * 2 : 2 - progress * 2)
    }
  }

  let points
  let running = true
  let disposed = false
  let dragging = false
  let lastX = 0
  let lastY = 0
  let targetX = 0.62
  let targetY = -1.23
  let mouseX = 0
  let mouseY = 0
  let time = 0
  const start = performance.now()
  let last = start
  let raf = 0

  function resize() {
    const w = canvas.clientWidth || 1
    const h = canvas.clientHeight || 1
    renderer.setPixelRatio(ratioCap())
    renderer.setSize(w, h, false)
    if (points) points.material.uniforms.size.value = landPointSize()
    border.material.uniforms.viewport.value.set(w, h)
    camera.aspect = w / h
    camera.position.z = w < h ? 5.6 : 4.5
    camera.position.z = Math.max(camera.position.z, 4.45 / camera.aspect)
    if (matchMedia('(max-width:767px)').matches) {
      // Wider phone framing, retaining the entire globe and its satellites.
      camera.position.z = Math.max(3.75, 3.75 / camera.aspect)
    }
    camera.updateProjectionMatrix()
  }

  function render(now) {
    if (!running || disposed) return
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05))
    last = now
    if (!reduced.matches) {
      time += dt
      if (!dragging) targetY += dt * CONFIG.rotationSpeed
    }
    globe.rotation.y += (targetY + mouseX - globe.rotation.y) * (1 - Math.exp(-dt * 6))
    globe.rotation.x += (targetX + mouseY - globe.rotation.x) * (1 - Math.exp(-dt * 6))
    const entrance = reduced.matches ? 1 : Math.min(1, (now - start) / 1800)
    border.material.uniforms.reveal.value = entrance
    if (points) points.material.uniforms.entrance.value = entrance
    hubPulse.scale.setScalar(1 + (Math.sin(time * 2.4) + 1) * 0.22)
    hubPulse.material.opacity = 0.4 + (Math.sin(time * 2.4) + 1) * 0.15
    for (const a of arcs) a.dot.position.copy(a.curve.getPointAt((time * a.speed + a.phase) % 1))
    for (const s of satellites) {
      const t = time * s.speed + s.phase
      s.sat.position.set(Math.cos(t) * s.r, 0, Math.sin(t) * s.r)
      s.sat.rotation.y = -t
    }
    updateSatelliteLinks(time)
    renderer.render(scene, camera)
    if(points&&entrance>=1&&!firstFrame){
      firstFrame=true
      window.deltaLoaded?.('planet')
    }
    raf = requestAnimationFrame(render)
  }

  function onPointerDown(e) {
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
    canvas.setPointerCapture?.(e.pointerId)
  }
  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect()
    mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.08
    mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.06
    if (!dragging) return
    targetY += (e.clientX - lastX) * 0.005
    targetX = Math.max(-1.2, Math.min(1.2, targetX + (e.clientY - lastY) * 0.004))
    lastX = e.clientX
    lastY = e.clientY
  }
  function onPointerUp() { dragging = false }
  function onKey(e) {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    if (e.key === 'ArrowLeft') targetY -= 0.15
    if (e.key === 'ArrowRight') targetY += 0.15
    if (e.key === 'ArrowUp') targetX -= 0.1
    if (e.key === 'ArrowDown') targetX += 0.1
  }
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, onPointerUp)
  canvas.addEventListener('keydown', onKey)
  resize()
  raf = requestAnimationFrame(render)

  fetch(new URL('./land.geojson',import.meta.url)).then((r) => {
    if (!r.ok) throw Error('land')
    return r.json()
  }).then((data) => {
    if (disposed) return
    const map = document.createElement('canvas')
    map.width = 2048
    map.height = 1024
    const ctx = map.getContext('2d', { willReadFrequently: true })
    ctx.fillStyle = 'white'
    for (const feature of data.features) {
      const geom = feature.geometry
      const polygons = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : []
      for (const polygon of polygons) {
        ctx.beginPath()
        for (const ring of polygon) {
          ring.forEach(([x, y], i) => {
            const px = (x + 180) / 360 * 2048
            const py = (90 - y) / 180 * 1024
            i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
          })
          ctx.closePath()
        }
        ctx.fill('evenodd')
      }
    }
    const pixels = ctx.getImageData(0, 0, 2048, 1024).data
    const pos = []
    const weights = []
    const sizes = []
    for (let i = 0; i < CONFIG.pointCount; i++) {
      const y = 1 - 2 * (i + 0.5) / CONFIG.pointCount
      const lat = Math.asin(y) * 180 / Math.PI
      const lon = ((i * 137.50776405) % 360) - 180
      const x = Math.floor((lon + 180) / 360 * 2048)
      const z = Math.floor((90 - lat) / 180 * 1024)
      const land = pixels[(z * 2048 + x) * 4 + 3] > 100
      if (!land && i % 7 !== 0) continue
      const p = ll(lat, lon)
      pos.push(p.x, p.y, p.z)
      weights.push(land ? 0.55 + random() * 0.45 : 0.10)
      sizes.push(land ? 0.65 + random() * 0.5 : 0.5)
    }
    points = pointCloud(pos, weights, sizes, landPointSize())
    globe.remove(network)
    globe.add(network)
    if(!running){
      renderer.render(scene,camera)
      firstFrame=true
      window.deltaLoaded?.('planet')
    }
  }).catch((error) => {
    if (errorEl) errorEl.hidden = false
    console.error(error)
    window.deltaLoadFailed?.()
  })

  return {
    resize,
    pause() {
      running = false
      cancelAnimationFrame(raf)
    },
    resume() {
      if (disposed || running) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(render)
    },
    dispose() {
      disposed = true
      running = false
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('keydown', onKey)
      scene.traverse((obj) => {
        obj.geometry?.dispose()
        if (obj.material) for (const m of [].concat(obj.material)) m.dispose()
      })
      renderer.dispose?.()
    }
  }
}
