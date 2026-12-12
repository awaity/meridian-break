import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { clamp, type Engine, type Host } from './stage'
import { Hotel, size, position, cell, storey } from './hotel'
import { box, buildStreet } from './street'

export const initial = () => ({
  seconds: 90,
  broken: 0,
  collected: 0,
  chain: 0,
  shots: 0,
  pulse: 0,
  open: false,
  ready: false,
  tx: 50,
  ty: 50,
  range: 0,
})
export const controls = () => ({ x: 0, y: 0, dx: 0, dy: 0, zoom: false })
type Piece = { mesh: T.Object3D; body: R.RigidBody; age: number; car: boolean }

export async function city(
  host: Host,
  hud: ReturnType<typeof initial>,
  input: ReturnType<typeof controls>,
): Promise<Engine> {
  const { renderer, reduced, sound, held, end } = host
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 1, 0.1, 220)
  const [street] = await Promise.all([buildStreet(scene), R.init()])
  const { units, vehicles, name, safe, edge, glass, steel, dust } = street
  scene.fog = new T.FogExp2(0xacbcd0, 0.012)
  const sun = new T.DirectionalLight(0xffedd1, 2.3)
  sun.position.set(-12, 35, 10)
  sun.castShadow = true
  const shadowSize = matchMedia('(any-pointer:coarse)').matches ? 1024 : 2048
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, far: 100 })
  sun.shadow.normalBias = 0.036
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFShadowMap
  const flash = new T.PointLight(0xff9723, 0, 24)
  const skyLight = new T.HemisphereLight(0xfffcf6, 0xb3bfd9, 1.52)
  scene.add(sun, skyLight, flash)
  const world = new R.World({ x: 0, y: -17, z: 0 })
  world.timestep = 1 / 60
  world.createCollider(R.ColliderDesc.cuboid(100, 0.1, 100).setTranslation(0, -0.1, 0))
  const blocks: R.Collider[] = [],
    pieces: Piece[] = []
  const puff = Array.from({ length: 84 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({ map: dust, transparent: true, depthWrite: false }),
    )
    sprite.visible = false
    scene.add(sprite)
    return { sprite, age: 0, life: 0, velocity: new T.Vector3() }
  })
  const ray = new T.Raycaster(),
    center = new T.Vector2(),
    marker = new T.Vector3(),
    ash = new T.Color(0xcbbba7)
  let hotel = new Hotel(),
    yaw = 0,
    pitch = 0,
    cooldown = 0,
    t = 0,
    sim = 0,
    collect = 0,
    particle = 0,
    aspect = 1
  let falling: R.RigidBody | undefined
  function makeBody(mesh: T.Object3D, w: number, h: number, d: number) {
    const { x, y, z } = mesh.position
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setRotation(mesh.quaternion),
    )
    world.createCollider(R.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setRestitution(0.19), body)
    return body
  }
  function reset(level: number) {
    Object.assign(hud, initial())
    Object.assign(input, controls())
    t = sim = collect = cooldown = 0
    yaw = [0.565, -0.28, 0.84][level]
    pitch = [0.093, 0.27, 0.16][level]
    camera.position.set([12.7, -6, 19][level], 2.23, [21.5, 20, 15.5][level])
    hotel = new Hotel(level)
    hud.seconds = hotel.mission.time
    sun.color.set([0xfff4de, 0xffb478, 0x9caafa][level])
    sun.intensity = [2.65, 2.2, 0.8][level]
    skyLight.intensity = [1.84, 1.3, 1][level]
    street.sky.material.color.set([0xffffff, 0xffb38b, 0x485980][level])
    safe.visible = false
    name.visible = true
    flash.intensity = 0
    if (falling) {
      world.removeRigidBody(falling)
      falling = undefined
    }
    for (const part of pieces) {
      world.removeRigidBody(part.body)
      if (!part.car) scene.remove(part.mesh)
    }
    pieces.length = 0
    for (const p of puff) p.sprite.visible = false
    for (const block of blocks) if (block.isValid()) world.removeCollider(block, false)
    units.forEach((group, i) => {
      group.visible = true
      const { x, y, z } = group.position
      blocks[i] = world.createCollider(
        R.ColliderDesc.cuboid(cell * 0.49, storey * 0.49, cell * 0.49).setTranslation(x, y, z),
      )
    })
    renderer.shadowMap.needsUpdate = true
    for (const { mesh, x, z, angle, shadow } of vehicles) {
      shadow.position.set(x, 0.022, z)
      shadow.material.opacity = 0.96
      shadow.rotation.z = angle
      mesh.position.set(x, 0.84, z)
      mesh.rotation.set(0, angle, 0)
      pieces.push({ mesh, body: makeBody(mesh, 2, 1.61, 4.48), age: 0, car: true })
    }
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
  }
  function smoke(pos: T.Vector3, amount: number) {
    for (let n = 0; n < amount; n++) {
      const p = puff[particle++ % puff.length]!,
        s = p.sprite
      s.position.copy(pos)
      p.age = 0
      p.life = 1.9 + Math.random() * 2.45
      p.velocity.randomDirection().multiplyScalar(1 + Math.random() * 4)
      p.velocity.y = Math.abs(p.velocity.y) + 0.8
      s.visible = true
      s.material.rotation = Math.random() * 6
      s.material.color.set(n % 4 ? 0xc6b49d : 0x594a42)
    }
  }
  function debris(pos: T.Vector3, amount: number) {
    for (let i = 0; i < amount && pieces.length < 145; i++) {
      const s = 0.17 + Math.random() * 0.83,
        scale = [s * 1.35, s * 0.59, s * 0.88] as const
      const mesh = box(
        scene,
        [steel, edge, glass, edge][i % 4]!,
        pos.x + Math.random() * 2 - 1,
        pos.y + Math.random() * 1.7,
        pos.z + Math.random() * 2 - 1,
        ...scale,
      )
      const body = makeBody(mesh, ...scale)
      body.setLinvel(
        { x: Math.random() * 15 - 7, y: Math.random() * 9, z: Math.random() * 11 - 1 },
        true,
      )
      body.setAngvel({ x: Math.random() * 9, y: Math.random() * 12, z: Math.random() * 5 }, true)
      pieces.push({ body, mesh, age: 0, car: false })
    }
  }
  function pulse() {
    if (cooldown > 0 || collect > 0) return
    cooldown = 0.56
    hud.shots++
    hud.pulse = 1
    sound.play(240, 38, 0.59, 0.48)
    camera.updateMatrixWorld()
    ray.setFromCamera(center, camera)
    const candidates = [...units.filter((u) => u.visible), ...vehicles.map((v) => v.mesh)]
    const hit = ray.intersectObjects(candidates, true)[0]
    const p = hit ? hit.point : ray.ray.at(23, new T.Vector3())
    if (!hit && ray.ray.direction.y < -0.02)
      ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0)), p)
    p.y = Math.max(p.y, 0)
    const ids = hotel.hit(p.x, p.y, p.z)
    for (const id of ids) {
      const unit = units[id]!
      unit.visible = false
      world.removeCollider(blocks[id]!, true)
      debris(unit.position, 5)
      smoke(unit.position, 4)
    }
    if (ids.length > 0) {
      hud.broken = size - hotel.active.size
      hud.chain = ids.length
      name.visible = [8, 9, 10, 11].every((i) => hotel.active.has(i))
    }
    releaseSafe()
    for (const { mesh, body, car } of pieces) {
      const dist = mesh.position.distanceTo(p)
      if (dist > 9) continue
      const v = mesh.position
        .clone()
        .sub(p)
        .normalize()
        .multiplyScalar(8 - dist * 0.6)
      v.y = car ? 8 : 8 + Math.random() * 6
      body.setLinvel(v, true)
      body.setAngvel({ x: Math.random() * 5 - 2, y: Math.random() * 5, z: Math.random() * 6 - 3 }, true)
    }
    if (!hit && p.y < 0.5) debris(p, 9)
    smoke(p, 16)
    flash.position.copy(p).addScaledVector(ray.ray.direction, -1.8)
    flash.intensity = 1400
    sound.play(1850, 75, 1.38, 1.42, true)
  }
  function releaseSafe() {
    if (!hotel.open || hud.open) return
    hud.open = true
    const point = position(hotel.target)
    safe.position.set(point.x, point.y, 6.82)
    safe.rotation.set(0, 0.36, 0)
    safe.visible = true
    falling = makeBody(safe, 1.9, 1.9, 1.86)
    falling.setLinvel({ x: 1, y: 1, z: 3 }, true)
  }
  function physics(dt: number) {
    renderer.shadowMap.needsUpdate = !!falling || pieces.some((part) => !part.body.isSleeping())
    sim += dt
    while (sim >= 1 / 60) {
      world.step()
      sim -= 1 / 60
    }
    for (let i = pieces.length - 1; i >= 0; i--) {
      const part = pieces[i]!,
        { mesh, body } = part
      part.age += dt
      if (!part.car && part.age > 5.5) {
        world.removeRigidBody(body)
        scene.remove(mesh)
        pieces.splice(i, 1)
        continue
      }
      mesh.position.copy(body.translation())
      mesh.quaternion.copy(body.rotation())
    }
    for (const { mesh, shadow } of vehicles) {
      shadow.position.set(mesh.position.x, 0.022, mesh.position.z)
      shadow.material.opacity = clamp(1.38 - mesh.position.y * 0.5, 0.1, 0.96)
      shadow.rotation.z = mesh.rotation.y
    }
    for (const p of puff) {
      if (!p.sprite.visible) continue
      p.age += dt
      const progress = p.age / p.life
      p.sprite.material.opacity = Math.max(0, (1 - progress) * 0.67)
      p.sprite.material.color.lerp(ash, dt * 1.48)
      p.sprite.position.addScaledVector(p.velocity, dt)
      p.sprite.scale.setScalar(1 + progress * 9)
      p.sprite.visible = progress < 1
    }
    if (falling) {
      safe.position.copy(falling.translation())
      safe.quaternion.copy(falling.rotation())
      hud.ready = safe.position.y < 4 && camera.position.distanceTo(safe.position) <= hotel.mission.range
    }
    if (collect > 0) {
      collect += dt
      safe.position.lerp(camera.position, Math.min(1, dt * 6))
      if (collect > 0.48) {
        collect = 0
        safe.visible = hud.open = hud.ready = false
        hud.collected = hotel.collected
        if (hotel.complete) end(true, t)
        else releaseSafe()
      }
    }
  }
  function frame(dt: number, playing: boolean) {
    if (playing) {
      t += dt
      hud.seconds = Math.max(0, Math.ceil(hotel.mission.time - t))
      cooldown -= dt
      hud.pulse = Math.max(0, hud.pulse - dt * 4.6)
      if (cooldown < -0.55) hud.chain = 0
      flash.intensity *= Math.exp(-dt * 16)
      yaw -= input.dx + dt * 1.4 * (+held.has('ArrowRight') - +held.has('ArrowLeft'))
      pitch = clamp(pitch - input.dy + dt * (+held.has('ArrowUp') - +held.has('ArrowDown')), -0.97, 1.29)
      input.dx = input.dy = 0
      const move = new T.Vector3(
        input.x + +held.has('KeyD') - +held.has('KeyA'),
        0,
        input.y + +held.has('KeyS') - +held.has('KeyW'),
      )
        .clampLength(0, 1)
        .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
      const next = camera.position.clone().addScaledVector(move, dt * 8)
      next.x = clamp(next.x, -7.9, 23)
      next.z = clamp(next.z, -7.8, 22.6)
      if (
        next.x > 7.9 ||
        next.z > 6.25 ||
        ![...hotel.active].some(
          (i) =>
            i < 12 && Math.abs(next.x - position(i).x) < 2.1 && Math.abs(next.z - position(i).z) < 2.1,
        )
      )
        camera.position.copy(next)
      camera.rotation.set(
        pitch + (reduced ? 0 : hud.pulse * 0.032),
        yaw,
        reduced ? 0 : Math.sin(t * 116) * 0.021 * hud.pulse,
        'YXZ',
      )
      if (held.has('Space')) pulse()
      if (hud.ready && held.has('KeyE')) pickup()
      physics(dt)
      sound.air(490, 0.065)
      if (t >= hotel.mission.time && !collect && !hotel.complete) end(false, t)
    }
    camera.fov = (aspect < 0.82 ? 77 : 58) * (input.zoom ? 0.69 : 1)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (!hotel.complete) {
      if (hud.open) {
        marker.copy(safe.position)
        marker.y += 2
      } else marker.copy(position(hotel.target))
      hud.range = Math.ceil(camera.position.distanceTo(hud.open ? safe.position : marker))
      marker.project(camera)
      hud.tx = clamp(50 + marker.x * 50, 8, 92)
      hud.ty = clamp(50 - marker.y * 50, 18, 78)
    }
  }
  function pickup() {
    if (!hud.ready || collect > 0 || !hotel.collect(camera.position.distanceTo(safe.position))) return
    collect = 0.01
    if (falling) {
      world.removeRigidBody(falling)
      falling = undefined
    }
    sound.play(410, 1160, 0.55)
  }
  return {
    frame,
    reset,
    resize(a) {
      aspect = a
    },
    key(k) {
      if (k === 'Space') pulse()
      if (k === 'KeyE') pickup()
    },
    dispose() {
      world.free()
    },
  }
}
