import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { texture } from './stage'
import { cell, position, size, storey } from './hotel'

const cube = new T.BoxGeometry()
export function box(
  parent: T.Object3D,
  material: T.Material | T.Material[],
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const obj = new T.Mesh(cube, material)
  obj.scale.set(w, h, d)
  obj.position.set(x, y, z)
  obj.castShadow = obj.receiveShadow = true
  parent.add(obj)
  return obj
}
const paint = (color: number) => new T.MeshStandardMaterial({ color })
const steel = paint(0x373c48),
  glass = new T.MeshStandardMaterial({ color: 0x192231, metalness: 0.48, roughness: 0.2 }),
  rubber = paint(0x181721),
  white = paint(0xf6ecd4),
  gold = paint(0xffba21)
const lit = new T.MeshBasicMaterial({ color: 0xffedb3 })
const red = new T.MeshBasicMaterial({ color: 0xff3c13 })
const chrome = new T.MeshStandardMaterial({ color: 0xaeb9c1, roughness: 0.22, metalness: 0.65 })

function lettering(text: string, ink: string, fill: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, 1024, 128)
  ctx.fillStyle = ink
  ctx.font = 'bold 88px serif'
  ctx.textAlign = 'center'
  ctx.fillText(text, 512, 96, 990)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map })
}
const taxiLabel = lettering('T  A  X  I', '#171515', '#ffe9ab')

function batch(source: T.Group) {
  const byColor = new Map<T.Material, T.BufferGeometry[]>()
  source.updateMatrixWorld()
  source.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    const key = mesh.material
    if (!byColor.has(key)) byColor.set(key, [])
    const geom = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
    byColor.get(key)!.push(geom.applyMatrix4(mesh.matrixWorld))
  })
  const result = new T.Group()
  byColor.forEach((geometries, material) => {
    const mesh = new T.Mesh(mergeGeometries(geometries), material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    result.add(mesh)
  })
  return result
}

export function car(color: number, taxi: boolean) {
  const group = new T.Group(),
    coat = new T.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.14 })
  function panel(
    mat: T.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r: number,
  ) {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }
  panel(coat, 2, 0.76, 4.66, 0, -0.11, 0, 0.2)
  const cabin = panel(glass, 1.86, 0.73, 2.99, 0, 0.51, -0.16, 0.16)
  const points = cabin.geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const f = (points.getY(i) + 0.365) / 0.73
    points.setX(i, points.getX(i) * (1 - f * 0.17))
    points.setZ(i, points.getZ(i) * (1 - f * 0.43) - 0.06 * f)
  }
  cabin.geometry.computeVertexNormals()
  panel(coat, 1.62, 0.116, 1.85, 0, 0.855, -0.21, 0.055)
  panel(rubber, 1.03, 0.29, 0.105, 0, 0.012, 2.3, 0.05)
  panel(rubber, 1.88, 0.13, 0.11, 0, -0.22, 2.31, 0.054)
  for (let j = 0; j < 4; j++) box(group, chrome, 0, j * 0.056 - 0.075, 2.36, 0.94, 0.009, 0.01)
  box(group, white, 0, -0.28, 2.39, 0.47, 0.13, 0.05)
  if (taxi) {
    panel(rubber, 0.73, 0.24, 0.31, 0, 1.01, 0, 0.05)
    box(group, taxiLabel, 0, 1.02, 0.16, 0.66, 0.18, 0.01)
  }
  for (const side of [-1, 1]) {
    panel(chrome, 0.39, 0.21, 0.12, side * 0.727, 0.03, 2.275, 0.055)
    panel(lit, 0.33, 0.135, 0.086, side * 0.727, 0.04, 2.31, 0.036)
    box(group, red, side * 0.66, 0.01, -2.27, 0.6, 0.24, 0.08)
    box(group, rubber, side * 0.86, 0.55, -0.27, 0.07, 0.62, 0.12).rotation.z = side * 0.19
    panel(coat, 0.3, 0.15, 0.18, side * 1.02, 0.38, 0.91, 0.07)
    box(group, rubber, side * 1.001, -0.07, 0, 0.015, 0.058, 4.18)
    box(group, chrome, side * 0.966, 0.23, 0, 0.022, 0.025, 3.86)
    box(group, rubber, side * 1.001, 0.012, -0.21, 0.01, 0.42, 0.014)
    if (taxi)
      for (let i = 0; i < 22; i++)
        box(group, rubber, side * 1.007, (i % 2) * 0.085 + 0.015, 0.085 * i - 0.94, 0.01, 0.085, 0.085)
    for (const end of [-1, 1]) {
      const pillar = box(group, coat, side * 0.817, 0.55, end * 1.11 - 0.18, 0.095, 0.847, 0.11)
      pillar.rotation.set(-end * 0.72, 0, side * 0.15)
      box(group, chrome, side * 1.01, 0.13, end * 0.56 - 0.51, 0.03, 0.044, 0.17)
      for (const hub of [false, true]) {
        const r = hub ? 0.255 : 0.405
        const wheel = new T.Mesh(
          new T.CylinderGeometry(r, r, hub ? 0.08 : 0.25, 32),
          hub ? chrome : rubber,
        )
        wheel.rotation.z = Math.PI / 2
        wheel.position.set(side * (hub ? 1.087 : 0.95), -0.4, end * 1.39)
        group.add(wheel)
      }
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4
        box(
          group,
          steel,
          side * 1.129,
          -0.4 + Math.sin(a) * 0.15,
          end * 1.39 + Math.cos(a) * 0.15,
          0.012,
          0.063,
          0.125,
        ).rotation.x = -a
      }
    }
  }
  return batch(group)
}
export async function buildStreet(scene: T.Scene) {
  const [window, offices, grit, clouds, dust] = await Promise.all(
    ['window', 'offices', 'grit', 'clouds', 'dust'].map(texture),
  )
  const sky = new T.Mesh(
    new T.SphereGeometry(160, 64, 32),
    new T.MeshBasicMaterial({ map: clouds, side: T.BackSide, fog: false }),
  )
  clouds.wrapS = T.RepeatWrapping
  clouds.repeat.set(3, 2.2)
  clouds.offset.y = -1.08
  scene.add(sky)
  const environment = clouds.clone()
  environment.mapping = T.EquirectangularReflectionMapping
  environment.needsUpdate = true
  scene.environment = environment
  scene.environmentIntensity = 0.34
  const asphalt = grit.clone()
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  asphalt.repeat.set(13, 13)
  asphalt.needsUpdate = true
  const road = new T.MeshStandardMaterial({
    map: asphalt,
    color: 0x515057,
    roughness: 0.65,
    bumpMap: asphalt,
    bumpScale: 0.12,
    metalness: 0.12,
    roughnessMap: asphalt,
  })
  const pavement = new T.MeshStandardMaterial({ map: grit, color: 0xd2c6b2 })
  const edge = paint(0xad9a84),
    canopy = paint(0x192436)
  const surface = box(scene, road, 0, -0.11, 0, 180, 0.2, 180)
  surface.castShadow = false
  const street = new T.Group()
  for (const x of [-32, -17, 13, 29]) {
    for (let i = 0; i < 10; i++) box(street, white, x, 0.002, 7 + i * 1.12, 3.5, 0.012, 0.58)
  }
  for (let i = -13; i < 14; i++) {
    if (i === 2 || i === 3 || i === 4) continue
    box(street, white, i * 5, 0.002, 12, 2.8, 0.02, 0.1)
  }
  for (const z of [6.6, 17.95]) box(street, gold, -22, 0.001, z, 59, 0.01, 0.096)
  for (const z of [0, 26, -27]) {
    for (const x of [-51, -35, -19, -2, 34, 52]) {
      const height = 14 + (Math.abs(x * 7 + z * 13) % 23)
      box(street, pavement, x, 0.04, z, 16, 0.16, 12)
      if (x === -2 && z === 0) continue
      const tex = (x % 2 ? window : offices).clone()
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.repeat.set(x % 2 ? 6 : 2, Math.ceil(height / 3.35))
      tex.needsUpdate = true
      const wall = new T.MeshLambertMaterial({ map: tex, color: x % 2 ? 0xbfb6a4 : 0xe5e7ec })
      box(street, wall, x, height / 2 + 2.7, z, 15.45, height, 10.3)
      box(street, glass, x, 1.45, z, 15, 2.9, 10.1)
      box(street, edge, x, height + 2.85, z, 15.9, 0.43, 10.73)
      box(street, canopy, x, 3.23, z, 15.78, 0.4, 10.8)
      for (let i = -7; i < 8; i += 3.5) box(street, edge, x + i, 1.67, z, 0.26, 3.34, 10.35)
      box(street, pavement, x + 1, height + 3, z, 4.3, 2, 4.3)
    }
  }
  for (const x of [-58, 62]) box(street, edge, x, 11, 0, 14, 22, 72)
  const skyline = offices.clone()
  skyline.wrapS = skyline.wrapT = T.RepeatWrapping
  skyline.repeat.set(3, 10)
  skyline.needsUpdate = true
  const far = new T.MeshLambertMaterial({ map: skyline, color: 0xadb8c7 })
  for (let i = -2; i <= 2; i++) {
    const height = 19 + (i + 2) * 3
    box(street, far, 4 + i * 19, height / 2, -48, 18, height, 10)
  }
  box(street, far, 21, 13, -18, 12, 26, 19)
  box(street, edge, 21, 2.45, -7.9, 12, 0.43, 2.4)
  box(street, steel, 12, 7, -12, 17, 1.5, 3.3)
  box(street, pavement, 12, 7.75, -12, 17, 0.2, 3.6)
  const leaves = [0x374336, 0x546342, 0x636b46, 0x8f8143].map(
    (color) => new T.MeshLambertMaterial({ color, side: T.DoubleSide }),
  )
  const leafGeo = new T.PlaneGeometry(0.28, 0.17)
  const clusters = leaves.map((mat) => new T.InstancedMesh(leafGeo, mat, 6000))
  const dummy = new T.Object3D()
  let leafIndex = 0
  for (const [x, z] of [
    [-11, 5],
    [28, 4],
    [-19, 6],
    [29, 18],
    [-10, 18],
    [-22, 18],
    [-26, 5],
    [8, -20],
    [28, -6],
    [8, -10],
  ]) {
    const trunk = new T.Mesh(new T.CylinderGeometry(0.086, 0.21, 5, 9), steel)
    trunk.position.set(x, 2.5, z)
    street.add(trunk)
    for (let branch = 0; branch < 12; branch++) {
      const a = branch * 2.4
      const twig = new T.Mesh(new T.CylinderGeometry(0.024, 0.087, 2.5, 7), steel)
      twig.position.set(x + Math.cos(a) * 0.61, 4 + Math.sin(branch) * 0.54, z + Math.sin(a) * 0.61)
      twig.rotation.set(0, -a, -0.66, 'YXZ')
      street.add(twig)
      for (let j = 0; j < 200; j++) {
        dummy.position.randomDirection().multiplyScalar(Math.cbrt(Math.random()) * 1.36)
        dummy.position.add(
          new T.Vector3(x + 1.31 * Math.cos(a), 5.1 + Math.sin(branch) * 0.83, z + 1.31 * Math.sin(a)),
        )
        dummy.rotation.set(j * 2.43, j * 1.47, a + j)
        dummy.scale.setScalar(0.75 + Math.random() * 0.87)
        dummy.updateMatrix()
        clusters[leafIndex % 4].setMatrixAt(Math.floor(leafIndex / 4), dummy.matrix)
        leafIndex++
      }
    }
  }
  scene.add(...clusters)
  const avenue = lettering('8  A V E', '#ede5cb', '#283145')
  for (const [x, z] of [
    [-8, 5.7],
    [7.8, 5.8],
    [27, 5.4],
    [26, 18.9],
    [-5, 18.4],
    [8, -7],
  ]) {
    box(street, steel, x, 3.15, z, 0.15, 6.3, 0.15)
    box(street, steel, x, 5.5, z + 1.9, 0.12, 0.12, 4)
    box(street, steel, x, 5.1, z + 3.85, 0.45, 1.34, 0.49)
    box(street, red, x, 5.51, z + 4.12, 0.27, 0.25, 0.06)
    box(street, lit, x, 6.17, z + 0.23, 0.4, 0.34, 0.65)
    box(street, avenue, x, 3.46, z, 2, 0.44, 0.08)
  }
  scene.add(batch(street))
  const facade = new T.MeshStandardMaterial({
      map: window,
      color: 0xfff1d9,
      bumpMap: window,
      bumpScale: 0.35,
    }),
    ground = paint(0x3f4753)
  const base = new T.Group()
  box(base, facade, 0, 0, 0, cell, storey, cell)
  box(base, edge, 0, storey / 2 - 0.14, 0, cell + 0.18, 0.25, cell + 0.18)
  box(base, pavement, cell / 2 - 0.09, 0, cell / 2 - 0.07, 0.28, storey, 0.3)
  for (const side of [-1, 1]) {
    box(base, edge, side * 1.58, 0, 1.81, 0.15, storey, 0.18)
    box(base, edge, 1.81, 0, side * 1.58, 0.18, storey, 0.15)
    box(base, steel, side * 0.11, 0.22, 1.814, 0.043, 2.1, 0.04)
  }
  box(base, pavement, 0, -0.99, 1.85, 3.08, 0.125, 0.23)
  const corner = batch(base)
  const units = Array.from({ length: size }, (_, i) => {
    const g = corner.clone(),
      p = position(i)
    if (i < 12) {
      ;(g.children[0] as T.Mesh).material = ground
      box(g, glass, 0, -0.48, 0, 3.21, 2.39, 3.62)
      box(g, canopy, 0, 1.12, 0, 3.67, 1.0, 4.1)
      for (const side of [-1, 1]) box(g, lit, side * 1.33, 0.14, 1.94, 0.09, 0.86, 0.13)
    }
    if (i >= 60) box(g, edge, 0, 1.7, 0, 3.99, 0.5, 3.98)
    if (i % 12 === 11 && i >= 24) box(g, paint(0xac3627), 1.3, 0, 2.01, 1.1, 3.39, 0.37)
    g.position.copy(p)
    scene.add(g)
    return g
  })
  const name = box(
    scene,
    lettering('M E R I D I A N', '#e8d6ac', '#242638'),
    0,
    2.85,
    5.72,
    11.8,
    1.16,
    0.075,
  )
  const safe = new T.Group()
  box(safe, steel, 0, 0, 0, 1.86, 1.9, 1.8)
  box(safe, gold, 0, 0, 0.95, 1.72, 1.67, 0.22)
  box(safe, steel, 0, 0, 1.07, 0.61, 0.48, 0.17)
  box(safe, lit, 0, 0, 1.17, 0.44, 0.31, 0.04)
  scene.add(safe)
  const vehicles = [
    [-2, 13, 1.32, 0xb22219],
    [5.15, 16.48, 0.59, 0xf4ad16],
    [-7, 9, 1.2, 0xf4ad16],
    [14, 8, -1.35, 0xebdbce],
    [14, -4, 0.45, 0xa82b21],
    [3, 10, -1.17, 0xf4ad16],
  ].map(([x, z, angle, color]) => {
    const mesh = car(color, color === 0xf4ad16)
    mesh.position.set(x, 0.84, z)
    mesh.rotation.y = angle
    const shadow = new T.Mesh(
      new T.PlaneGeometry(3.96, 7.36),
      new T.MeshBasicMaterial({
        color: 0x000004,
        transparent: true,
        opacity: 0.96,
        map: dust,
        depthWrite: false,
      }),
    )
    shadow.rotation.set(-Math.PI / 2, 0, angle)
    shadow.position.set(x, 0.022, z)
    scene.add(mesh, shadow)
    return { mesh, x, z, angle, shadow }
  })
  return { units, name, safe, vehicles, dust, edge, glass, steel, sky }
}
