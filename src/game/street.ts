import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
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
  glass = paint(0x253446),
  rubber = paint(0x181721),
  white = paint(0xf6ecd4),
  gold = paint(0xffba21)
const lit = new T.MeshBasicMaterial({ color: 0xffedb3 })
const red = new T.MeshBasicMaterial({ color: 0xff3c13 })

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
    coat = paint(color)
  box(group, coat, 0, -0.09, 0, 2, 0.69, 4.5)
  box(group, glass, 0, 0.55, -0.12, 1.76, 0.69, 2.44)
  box(group, coat, 0, 0.95, -0.12, 1.93, 0.12, 2.55)
  box(group, rubber, 0, -0.03, 2.26, 1.08, 0.31, 0.09)
  box(group, white, 0, -0.28, 2.32, 0.47, 0.13, 0.05)
  if (taxi) {
    box(group, rubber, 0, 1.11, 0, 0.83, 0.24, 0.26)
    box(group, lit, 0, 1.13, 0.14, 0.72, 0.15, 0.02)
  }
  for (const side of [-1, 1]) {
    box(group, lit, side * 0.76, 0.01, 2.27, 0.43, 0.24, 0.1)
    box(group, red, side * 0.66, 0.01, -2.27, 0.6, 0.24, 0.08)
    box(group, steel, side * 0.9, 0.6, 0, 0.07, 0.68, 0.12)
    box(group, coat, side * 1.02, 0.45, 0.91, 0.3, 0.16, 0.14)
    for (const end of [-1, 1]) {
      box(group, coat, side * 0.89, 0.55, end * 1.19 - 0.12, 0.09, 0.77, 0.14)
      for (const hub of [false, true]) {
        const r = hub ? 0.215 : 0.405
        const wheel = new T.Mesh(
          new T.CylinderGeometry(r, r, hub ? 0.08 : 0.25, 16),
          hub ? steel : rubber,
        )
        wheel.rotation.z = Math.PI / 2
        wheel.position.set(side * (hub ? 1.087 : 0.95), -0.4, end * 1.39)
        group.add(wheel)
      }
    }
  }
  return batch(group)
}
export async function buildStreet(scene: T.Scene) {
  const [window, offices, grit, clouds, sign, dust] = await Promise.all(
    ['window', 'offices', 'grit', 'clouds', 'sign', 'dust'].map(texture),
  )
  const sky = new T.Mesh(
    new T.SphereGeometry(160, 64, 32),
    new T.MeshBasicMaterial({ map: clouds, side: T.BackSide, fog: false }),
  )
  clouds.wrapS = T.RepeatWrapping
  clouds.repeat.set(3, 2.2)
  clouds.offset.y = -1.08
  scene.add(sky)
  const asphalt = grit.clone()
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  asphalt.repeat.set(13, 13)
  asphalt.needsUpdate = true
  const road = new T.MeshStandardMaterial({
    map: asphalt,
    color: 0x686970,
    roughness: 0.42,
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
  const leaves = [paint(0x374336), paint(0x546342), paint(0x636b46)]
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
    box(street, steel, x, 2.5, z, 0.4, 5, 0.4)
    for (let i = 0; i < 13; i++) {
      const leaf = new T.Mesh(new T.IcosahedronGeometry(1.3 + 0.32 * Math.sin(i), 0), leaves[i % 3])
      leaf.position.set(x + 1.34 * Math.sin(i * 2.4), 4.9 + Math.cos(i) * 1.35, z + Math.cos(i * 1.8))
      street.add(leaf)
    }
  }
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
    box(street, steel, x, 3.46, z, 2, 0.44, 0.08)
  }
  scene.add(batch(street))
  const facade = new T.MeshStandardMaterial({ map: window, color: 0xfff1d9 }),
    ground = paint(0x3f4753)
  const base = new T.Group()
  box(base, facade, 0, 0, 0, cell, storey, cell)
  box(base, edge, 0, storey / 2 - 0.14, 0, cell + 0.18, 0.25, cell + 0.18)
  box(base, pavement, cell / 2 - 0.09, 0, cell / 2 - 0.07, 0.28, storey, 0.3)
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
  const name = box(scene, new T.MeshBasicMaterial({ map: sign }), 0, 2.85, 5.72, 11.8, 1.16, 0.075)
  const safe = new T.Group()
  box(safe, steel, 0, 0, 0, 1.86, 1.9, 1.8)
  box(safe, gold, 0, 0, 0.95, 1.72, 1.67, 0.22)
  box(safe, steel, 0, 0, 1.07, 0.61, 0.48, 0.17)
  box(safe, lit, 0, 0, 1.17, 0.44, 0.31, 0.04)
  scene.add(safe)
  const vehicles = [
    [-2, 13, 1.32, 0xb22219],
    [5.6, 16, 0.36, 0xf4ad16],
    [-7, 9, 1.2, 0xf4ad16],
    [14, 8, -1.35, 0xebdbce],
    [14, -4, 0.45, 0xa82b21],
    [3, 10, -1.17, 0xf4ad16],
  ].map(([x, z, angle, color]) => {
    const mesh = car(color, color === 0xf4ad16)
    mesh.position.set(x, 0.84, z)
    mesh.rotation.y = angle
    scene.add(mesh)
    return { mesh, x, z, angle }
  })
  return { units, name, safe, vehicles, dust, edge, glass, steel }
}
