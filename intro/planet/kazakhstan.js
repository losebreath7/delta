// Generalized national outline, [longitude, latitude] in degrees.
// https://github.com/johan/world.geo.json/blob/master/countries/KAZ.geo.json
export const outline = [
  [70.9623, 42.2662],
  [70.389, 42.0813],
  [69.07, 41.3842],
  [68.6325, 40.6687],
  [68.2599, 40.6623],
  [67.9859, 41.136],
  [66.714, 41.1684],
  [66.5106, 41.9876],
  [66.0234, 41.9946],
  [66.098, 42.9977],
  [64.9008, 43.7281],
  [63.1858, 43.6501],
  [62.0133, 43.5045],
  [61.0583, 44.4058],
  [60.24, 44.784],
  [58.69, 45.5],
  [58.5031, 45.5868],
  [55.9289, 44.9959],
  [55.9682, 41.3086],
  [55.4553, 41.2599],
  [54.7553, 42.044],
  [54.0794, 42.3241],
  [52.9443, 42.116],
  [52.5025, 41.7833],
  [52.4463, 42.0272],
  [52.6921, 42.4439],
  [52.5014, 42.7923],
  [51.3424, 43.133],
  [50.8913, 44.031],
  [50.3391, 44.284],
  [50.3056, 44.6098],
  [51.2785, 44.5149],
  [51.3169, 45.246],
  [52.1674, 45.4084],
  [53.0409, 45.259],
  [53.2209, 46.2346],
  [53.0427, 46.853],
  [52.042, 46.8046],
  [51.1919, 47.0487],
  [50.0341, 46.609],
  [49.1012, 46.3993],
  [48.5932, 46.561],
  [48.6947, 47.0756],
  [48.0573, 47.7438],
  [47.3152, 47.7158],
  [46.4664, 48.3942],
  [47.0437, 49.152],
  [46.7516, 49.356],
  [47.5495, 50.4547],
  [48.5778, 49.8748],
  [48.7024, 50.6051],
  [50.7666, 51.6928],
  [52.3287, 51.7187],
  [54.5329, 51.0262],
  [55.7169, 50.6217],
  [56.778, 51.0436],
  [58.3633, 51.0637],
  [59.6423, 50.5454],
  [59.9328, 50.8422],
  [61.3374, 50.7991],
  [61.588, 51.2727],
  [59.9675, 51.9604],
  [60.9273, 52.4475],
  [60.74, 52.72],
  [61.7, 52.98],
  [60.9781, 53.665],
  [61.4366, 54.0063],
  [65.1785, 54.3542],
  [65.6669, 54.6013],
  [68.1691, 54.9704],
  [69.0682, 55.3852],
  [70.8653, 55.1697],
  [71.1801, 54.1333],
  [72.2241, 54.3767],
  [73.5085, 54.0356],
  [73.4257, 53.4898],
  [74.3848, 53.5469],
  [76.8911, 54.4905],
  [76.5252, 54.177],
  [77.8009, 53.4044],
  [80.0356, 50.8648],
  [80.5684, 51.3883],
  [81.946, 50.8122],
  [83.383, 51.0692],
  [83.9351, 50.8892],
  [84.4164, 50.3114],
  [85.1156, 50.1173],
  [85.5413, 49.6929],
  [86.8294, 49.8267],
  [87.36, 49.215],
  [86.5988, 48.5492],
  [85.7682, 48.4558],
  [85.7205, 47.453],
  [85.1643, 47.001],
  [83.1805, 47.33],
  [82.4589, 45.5397],
  [81.9471, 45.317],
  [79.9661, 44.9175],
  [80.8662, 43.1804],
  [80.1801, 42.9201],
  [80.26, 42.35],
  [79.6436, 42.4967],
  [79.1422, 42.8561],
  [77.6584, 42.9607],
  [76.0004, 42.988],
  [75.637, 42.8779],
  [74.2129, 43.2983],
  [73.6453, 43.0913],
  [73.4898, 42.5009],
  [71.8446, 42.8454],
  [71.1863, 42.7043],
  [70.9623, 42.2662]
]

import * as THREE from './vendor/three.module.js'

// A screen-space stroke keeps the outline legible on small screens.
// The coordinates use the same spherical projection as the city markers.
export function countryBorder(ll) {
  const ring = outline.slice(0, -1).map(([lon, lat]) => ll(lat, lon, 1.002))
  const positions = [], tangents = [], sides = [], indices = []
  ring.forEach((point, i) => {
    const next = (i + 1) % ring.length
    const prev = (i + ring.length - 1) % ring.length
    const incoming = point.clone().sub(ring[prev]).normalize()
    const tangent = ring[next].clone().sub(point).normalize().add(incoming).normalize()
    for (const sign of [-1, 1]) {
      positions.push(...point.toArray())
      tangents.push(...tangent.toArray())
      sides.push(sign)
    }
    const a = i * 2, b = next * 2
    indices.push(a, a+1, b, b, a+1, b+1)
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('direction', new THREE.Float32BufferAttribute(tangents, 3))
  geometry.setAttribute('edge', new THREE.Float32BufferAttribute(sides, 1))
  geometry.setIndex(indices)
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { viewport: { value: new THREE.Vector2() }, reveal: { value: 0 } },
    vertexShader: `
      attribute vec3 direction;
      attribute float edge;
      uniform vec2 viewport;
      varying float across, facing;
      void main(){
        vec4 v = modelViewMatrix * vec4(position,1.);
        facing = dot(normalize(normalMatrix * position),normalize(-v.xyz));
        vec4 clip = projectionMatrix * v;
        vec4 d = projectionMatrix * modelViewMatrix * vec4(direction,0.);
        vec2 t = (d.xy * clip.w - clip.xy * d.w) * viewport;
        vec2 n = vec2(-t.y,t.x) / max(length(t),.00001);
        clip.xy += n * edge * 5. * clip.w / viewport;
        across = edge;
        gl_Position = clip;
      }`,
    fragmentShader: `
      varying float across, facing;
      uniform float reveal;
      void main(){
        float x = abs(across);
        float a = smoothstep(0.,.16,facing) * reveal;
        vec3 c = mix(vec3(.68,.9,1.),vec3(.09,.32,.94),smoothstep(.20,.53,x));
        gl_FragColor = vec4(c,a*(1.-smoothstep(.36,1.,x)));
      }`
  })
  material.forceSinglePass = true
  const mesh = new THREE.Mesh(geometry,material)
  mesh.userData.outline = ring
  mesh.renderOrder = 2
  return mesh
}
