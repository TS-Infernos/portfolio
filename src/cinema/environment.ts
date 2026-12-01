import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { stoneTexture } from './materials'

export const sceneAnchors = ['home', 'about', 'skills', 'experience', 'circuit', 'projects', 'contact']
export const spacing = 25

export function createEnvironment(scene: T.Scene, compact: boolean) {
  const material = (color: string, metalness = .12, roughness = .48, emissive = '#000000') =>
    new T.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity: .7 })
  const steel = material('#1A2038', .62)
  const black = material('#080A16', .28)
  const floor = material('#262D47', .38, .28)
  floor.map = stoneTexture()
  const asphalt = material('#151A2A', .26, .52)
  const violet = material('#A793E8', .25, .25, '#5640A6')
  const blue = material('#86B2ED', .25, .3, '#334C9B')
  const glass = material('#242C55', .55, .19)
  const green = material('#42B34F', .45, .36)
  const carbon = material('#141923', .64, .26)
  const brass = material('#A69175', .62, .37)
  const warm = material('#F0D3AE', .08, .4, '#C19770')
  const foliage = material('#354736', .02, .83)
  const leaf = new T.IcosahedronGeometry(1, 0)
  const rim = new T.TorusGeometry(.5, .018, 6, 28)
  const disc = new T.CylinderGeometry(.37, .37, .035, 28)
  const rubber = material('#0D1020', .03, .94)
  const wall = material('#12162A')
  const cube = new T.BoxGeometry(1, 1, 1)
  const pipe = new T.CylinderGeometry(1, 1, 1, 12)
  const tire = new T.TorusGeometry(.59, .14, 10, 32)
  const ring = new T.TorusGeometry(3.1, .035, 8, 64, Math.PI * 1.64)
  const { PI } = Math

  function mesh(parent: T.Object3D, geometry: T.BufferGeometry, surface: T.Material,
    x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
    const object = new T.Mesh(geometry, surface)
    object.position.set(x, y, z)
    object.scale.set(sx, sy, sz)
    parent.add(object)
    return object
  }

  const box = (parent: T.Object3D, surface: T.Material, x: number, y: number, z: number,
    width: number, height: number, depth: number) => mesh(parent, cube, surface, x, y, z, width, height, depth)

  function strut(parent: T.Object3D, surface: T.Material, from: number[], to: number[], radius: number) {
    const a = new T.Vector3(...from)
    const b = new T.Vector3(...to)
    const center = a.clone().lerp(b, .5)
    const part = mesh(parent, pipe, surface, center.x, center.y, center.z, radius, a.distanceTo(b), radius)
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  }

  function motorcycle(parent: T.Object3D, x = 2.4, z = -1) {
    const bike = new T.Group()
    bike.position.set(x, .02, z)
    bike.rotation.y = -.49
    parent.add(bike)
    const wheels = [-1.05, 1.05].map(wheelX => {
      const pivot = new T.Group()
      pivot.position.set(wheelX, .72, 0)
      bike.add(pivot)
      const wheel = new T.Group()
      pivot.add(wheel)
      mesh(wheel, tire, rubber, 0, 0, 0, 1, 1, wheelX < 0 ? 1.49 : 1)
      for (const side of [-1, 1]) {
        mesh(wheel, rim, green, 0, 0, side * .105)
        mesh(wheel, disc, brass, 0, 0, side * .09).rotation.x = PI / 2
      }
      for (let spoke = 0; spoke < 5; spoke++) {
        const phi = spoke * PI * .4
        strut(wheel, carbon, [0, 0, 0], [Math.cos(phi) * .49, Math.sin(phi) * .49, 0], .033)
      }
      return { pivot, wheel }
    })
    box(bike, black, -.41, 1.55, 0, 1.12, .17, .43).rotation.z = -.13
    box(bike, steel, -.15, 1.05, 0, .7, .55, .42)
    const tank = mesh(bike, new T.SphereGeometry(1, 22, 14), glass, .22, 1.5, 0, .59, .31, .31)
    tank.rotation.z = -.16
    const profile = new T.Shape()
    profile.moveTo(.24, 1.13)
    profile.lineTo(.35, .89)
    profile.lineTo(.88, .99)
    profile.lineTo(1.13, 1.43)
    profile.lineTo(.84, 1.66)
    profile.lineTo(.65, 1.91)
    profile.lineTo(.33, 1.66)
    profile.closePath()
    mesh(bike, new T.ExtrudeGeometry(profile, { depth: .44, bevelEnabled: true, bevelSize: .045, bevelThickness: .045, bevelSegments: 2 }), carbon, 0, 0, -.22)
    box(bike, glass, .61, 1.86, 0, .32, .1, .31).rotation.z = -.57
    box(bike, carbon, -.82, 1.58, 0, .62, .14, .31).rotation.z = -.12
    strut(bike, steel, [-1.08, .98, .29], [-.46, .82, .29], .09)
    for (const z of [-.21, .21]) {
      strut(bike, steel, [1.05, .72, z], [.59, 1.81, z], .055)
      strut(bike, steel, [-1.05, .72, z], [-.22, 1.1, z], .05)
      strut(bike, green, [-.54, 1.43, z], [.3, 1.13, z], .035)
      strut(bike, green, [-.32, 1.13, z], [.15, 1.59, z], .028)
      for (const y of [1.36, 1.6]) {
        const wing = box(bike, carbon, .81, y, z * 1.74, .37, .036, .43)
        wing.rotation.y = Math.sign(z) * .55
        wing.rotation.x = Math.sign(z) * .1
      }
    }
    strut(bike, black, [.61, 1.82, -.43], [.61, 1.82, .43], .04)
    for (let fin = 0; fin < 5; fin++) {
      box(bike, steel, -.07, 1.07 + fin * .052, 0, .46, .018, .49)
    }
    for (const side of [-1, 1]) {
      box(bike, brass, .84, .79, side * .12, .105, .14, .073).rotation.z = -.24
      strut(bike, steel, [.67, .98, side * .21], [.96, .73, side * .21], .032)
      strut(bike, steel, [-.18, .91, side * .26], [-.29, .9, side * .43], .037)
    }
    strut(bike, brass, [-.62, .89, .085], [-.23, 1.25, .085], .036)
    if (!compact) bike.traverse(object => { if (object instanceof T.Mesh) object.castShadow = true })
    return { root: bike, wheels }
  }

  function skyline(parent: T.Group, start: number, count: number) {
    const buildings = new T.InstancedMesh(cube, wall, count * 3)
    const lights = new T.InstancedMesh(cube, blue, count * 8)
    const dummy = new T.Object3D()
    const set = (target: T.InstancedMesh, index: number, x: number, y: number, z: number,
      w: number, h: number, d: number) => {
      dummy.position.set(x, y, z)
      dummy.scale.set(w, h, d)
      dummy.updateMatrix()
      target.setMatrixAt(index, dummy.matrix)
    }
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 1 : -1
      const x = side * (6 + (i % 5) * 1.23)
      const z = start - i * 1.8
      const height = 3.2 + (i * 7 % 13) * .62
      const width = 1.42 + (i % 5) * .31
      const depth = 1.55 + (i * 3 % 5) * .34
      set(buildings, i * 3, x, height * .29 - 1.4, z, width, height * .58, depth)
      set(buildings, i * 3 + 1, x + side * .11, height * .71 - 1.4, z, width * .83, height * .34, depth * .83)
      set(buildings, i * 3 + 2, x + side * .21, height * .94 - 1.4, z, width * .56, height * .17, depth * .64)
      for (let level = 0; level < 8; level++) {
        const upper = level > 4
        const face = upper ? x + side * .11 - side * width * .422 : x - side * width * .505
        set(lights, i * 8 + level, face, height * (.16 + level * .09) - 1.4, z, .025, .026, depth * .63)
      }
    }
    parent.add(buildings, lights)
  }

  function screen(parent: T.Group, x: number, y: number, z: number, width: number, height: number) {
    const panel = new T.Group()
    panel.position.set(x, y, z)
    box(panel, steel, 0, 0, 0, width, height, .14)
    box(panel, glass, 0, 0, .081, width - .08, height - .08, .02)
    box(panel, violet, 0, -height / 2, .1, width, .025, .03)
    parent.add(panel)
    return panel
  }

  function planter(parent: T.Group, x: number, z: number) {
    box(parent, steel, x, .24, z, .97, .48, .88)
    box(parent, black, x, .49, z, .87, .025, .78)
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4
      const plant = mesh(parent, leaf, foliage, x + Math.sin(angle) * .29, .68 + i % 3 * .16, z + Math.cos(angle) * .26, .18, .32, .1)
      plant.rotation.set(Math.sin(angle) * .65, angle, Math.cos(angle) * .65)
    }
  }

  function pavilion(parent: T.Group, span: number, bays: number) {
    for (let i = 0; i < bays; i++) {
      const z = 2.2 - i * 2.67
      for (const side of [-1, 1]) {
        const x = side * span
        box(parent, steel, x, 2.36, z, .15, 4.72, .18)
        box(parent, glass, x, 2.34, z - 1.31, .055, 4.61, 2.48)
        box(parent, brass, x - side * .12, 1.15, z - 1.32, .07, .045, 2.55)
      }
      box(parent, steel, 0, 4.64, z, span * 2, .15, .32)
      box(parent, warm, 0, 4.53, z, span * 1.78, .042, .047)
    }
  }

  const reflectors: Reflector[] = []
  function polishedInset(parent: T.Group, x: number, z: number, width: number, length: number) {
    if (compact) return
    const reflector = new Reflector(new T.PlaneGeometry(width, length), {
      color: '#1A2038', textureWidth: 384, textureHeight: 256, clipBias: .008,
    })
    reflector.rotation.x = -PI / 2
    reflector.position.set(x, .003, z)
    reflector.visible = false
    parent.add(reflector)
    reflectors.push(reflector)
  }

  const zones = sceneAnchors.map((_, index) => {
    const zone = new T.Group()
    zone.position.z = -index * spacing
    scene.add(zone)
    box(zone, index === 4 ? asphalt : floor, 0, -.105, -7, 16, .2, 27).receiveShadow = !compact
    for (const x of [-4.8, 4.8]) box(zone, index % 2 ? blue : violet, x, .008, -5, .028, .02, 24)
    return zone
  })
  const [arrival, corridor, studio, reveal, street, exhibit, rooftop] = zones
  pavilion(arrival, 5.4, 5)
  pavilion(corridor, 4.75, compact ? 5 : 8)
  pavilion(reveal, 5.3, 5)
  pavilion(exhibit, 5.7, 5)
  polishedInset(reveal, 1.8, -1.5, 7, 10)
  polishedInset(street, 0, -5.1, 8.5, 17)
  for (const zone of [arrival, corridor, studio, reveal, exhibit, rooftop]) {
    planter(zone, 4.15, -3.9)
    planter(zone, -4.1, -5.2)
  }
  box(arrival, black, 1.7, .026, -.8, 5.3, .05, 3.8)
  for (let i = 0; i < 6; i++) {
    box(corridor, violet, 4.59, .08, 4 - i * 2.67, .028, .03, 2.48)
    box(corridor, blue, -4.59, .08, 4 - i * 2.67, .028, .03, 2.48)
  }

  const desk = new T.Group()
  desk.position.set(2.6, 0, -1.8)
  desk.rotation.y = -.25
  studio.add(desk)
  box(desk, steel, 0, 1.05, 0, 5.4, .13, 1.24)
  for (const x of [-2.3, 2.3]) box(desk, black, x, .52, 0, .13, 1.04, .9)
  for (let i = -1; i <= 1; i++) {
    const panel = screen(desk, i * 1.58, 1.88, -.31, 1.49, .87)
    panel.rotation.y = -i * .25
    for (let line = 0; line < 5; line++) {
      const width = .33 + ((line + i + 4) % 4) * .15
      box(panel, line % 2 ? blue : violet, -.53 + width / 2, .22 - line * .098, .104, width, .020, .012)
    }
    box(desk, steel, i * 1.58, 1.27, -.3, .10, .34, .09)
  }

  skyline(street, 5, compact ? 12 : 24)
  for (const side of [-1, 1]) {
    box(street, steel, side * 4.1, .45, -6.9, .085, .105, 24)
    box(street, steel, side * 4.1, .67, -6.9, .06, .065, 24)
    for (let i = 0; i < 10; i++) {
      const z = 3 - i * 2.4
      box(street, i % 2 ? blue : wall, side * 3.77, .04, z, .32, .08, 2.27)
      box(street, steel, side * 4.1, .37, z, .08, .74, .1)
    }
  }
  const bike = motorcycle(reveal, -2.1, -.65)
  bike.root.updateWorldMatrix(true, false)
  scene.attach(bike.root)
  const parkedBike = bike.root.position.clone()
  box(reveal, violet, -1.8, .033, -3.65, 5, .035, .03)
  const displayLight = new T.SpotLight('#DDD3FA', 39, 13, Math.PI / 5, .75, 2)
  displayLight.position.set(-3.8, 4.38, 1.1)
  displayLight.target.position.set(-2.1, .9, -.65)
  reveal.add(displayLight, displayLight.target)
  for (let i = 0; i < 6; i++) {
    box(street, blue, 0, .013, 3 - i * 3.45, .06, .012, 1.28)
    const z = 1 - i * 3.6
    const x = i % 2 ? -4.5 : 4.5
    box(street, steel, x, 1.9, z, .075, 3.8, .075)
    box(street, violet, x * .94, 3.76, z, .67, .045, .12)
  }
  const lights = new T.Group()
  street.add(lights)
  const reflected = material('#181D40', .68, .21, '#10132D')
  for (let i = 0; i < 4; i++) {
    box(lights, i % 2 ? violet : blue, i % 2 ? -2.5 : 3.4, .055, -i * 4, .07, .03, 1.35)
    box(lights, reflected, i % 2 ? -2.5 : 3.4, .012, -i * 4 - .55, .23, .01, 2.28)
  }

  for (const x of [-3.2, 0, 3.2]) {
    box(exhibit, steel, x, .58, -1.5 - Math.abs(x) * .45, 1.18, 1.16, 1.18)
    const sculpture = mesh(exhibit, ring, x === 0 ? brass : carbon, x, 1.93, -1.5 - Math.abs(x) * .45, .25, .25, .36)
    sculpture.rotation.set(.28, -.35 + x * .1, PI * 1.32)
  }

  box(rooftop, steel, -3.35, .28, -2.1, 3.3, .56, .93)
  box(rooftop, glass, -3.35, .58, -2.1, 3.03, .13, .78)
  box(rooftop, steel, -3.35, .78, -2.46, 3.23, .54, .18).rotation.x = -.11
  skyline(rooftop, -4, compact ? 13 : 23)
  box(rooftop, steel, 0, .88, -4.5, 15, .13, .17)
  box(rooftop, glass, 0, .48, -4.5, 15, .7, .085)
  box(rooftop, violet, 0, .99, -4.5, 15, .025, .06)
  return { lights, reflectors, bike, parkedBike }
}
