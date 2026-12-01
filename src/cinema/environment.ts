import * as T from 'three'
import { experience, project } from '../data/portfolio'

export const sceneAnchors = ['home', 'about', 'skills', 'experience', 'projects', 'contact']
export const spacing = 25

export function createEnvironment(scene: T.Scene, compact: boolean) {
  const material = (color: string, metalness = .12, roughness = .48, emissive = '#000000') =>
    new T.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity: .7 })
  const steel = material('#1A2038', .62)
  const black = material('#080A16', .28)
  const floor = material('#10132D', .48, .26)
  const violet = material('#A793E8', .25, .25, '#5640A6')
  const blue = material('#86B2ED', .25, .3, '#334C9B')
  const glass = material('#242C55', .55, .19)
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

  function motorcycle(parent: T.Object3D) {
    const bike = new T.Group()
    bike.position.set(2.4, .02, -1)
    bike.rotation.y = -.49
    parent.add(bike)
    for (const x of [-1.05, 1.05]) {
      mesh(bike, tire, rubber, x, .72, 0)
      mesh(bike, pipe, steel, x, .72, 0, .37, .15, .37).rotation.x = PI / 2
    }
    box(bike, black, -.41, 1.55, 0, 1.12, .17, .43).rotation.z = -.13
    box(bike, steel, -.15, 1.05, 0, .7, .55, .42)
    const tank = mesh(bike, new T.SphereGeometry(1, 22, 14), glass, .22, 1.5, 0, .59, .31, .31)
    tank.rotation.z = -.16
    const fairing = mesh(bike, new T.SphereGeometry(1, 18, 12), black, .73, 1.33, 0, .44, .47, .34)
    fairing.rotation.z = .6
    for (const z of [-.21, .21]) {
      strut(bike, steel, [1.05, .72, z], [.59, 1.81, z], .055)
      strut(bike, steel, [-1.05, .72, z], [-.22, 1.1, z], .05)
      strut(bike, violet, [-.54, 1.43, z], [.3, 1.13, z], .025)
    }
    strut(bike, black, [.61, 1.82, -.43], [.61, 1.82, .43], .04)
    box(bike, blue, 1.05, 1.44, 0, .09, .09, .38)
    if (!compact) bike.traverse(object => { if (object instanceof T.Mesh) object.castShadow = true })
  }

  function skyline(parent: T.Group, start: number, count: number) {
    const buildings = new T.InstancedMesh(cube, wall, count)
    const lights = new T.InstancedMesh(cube, blue, count * 5)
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
      set(buildings, i, x, height / 2 - 1.4, z, 1.8, height, 2.3)
      for (let level = 0; level < 5; level++) {
        set(lights, i * 5 + level, x - side * .91, height * (.28 + level * .13) - 1.4, z, .035, .04, 1.45)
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

  function display(panel: T.Group, title: string, caption: string, width: number, height: number) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = Math.round(512 * height / width)
    const context = canvas.getContext('2d')
    if (!context) return
    context.fillStyle = '#12162A'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#A793E8'
    context.fillRect(28, 29, 58, 3)
    context.fillStyle = '#F4F2FC'
    context.font = '600 34px system-ui'
    context.fillText(title, 28, Math.round(canvas.height * .53), 456)
    context.fillStyle = '#C4C3D9'
    context.font = '21px system-ui'
    context.fillText(caption, 28, Math.round(canvas.height * .71), 456)
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    mesh(panel, new T.PlaneGeometry(width - .14, height - .14),
      new T.MeshBasicMaterial({ map: texture }), 0, 0, .105)
  }

  const zones = sceneAnchors.map((_, index) => {
    const zone = new T.Group()
    zone.position.z = -index * spacing
    scene.add(zone)
    box(zone, floor, 0, -.105, -7, 16, .2, 27).receiveShadow = !compact
    for (const x of [-4.8, 4.8]) box(zone, index % 2 ? blue : violet, x, .008, -5, .028, .02, 24)
    return zone
  })
  const [arrival, corridor, studio, street, exhibit, rooftop] = zones
  for (const depth of [0, -2.5, -5]) {
    const arch = mesh(arrival, ring, depth === 0 ? violet : blue, 1.9, 2.73, depth)
    arch.rotation.z = .48 - depth * .11
  }
  box(arrival, black, 1.9, .055, -.35, 5, .11, 3.4)

  for (let i = 0; i < (compact ? 5 : 8); i++) {
    const z = -i * 2.65 + 3
    box(corridor, steel, 0, 4.85, z, 10, .22, .31)
    box(corridor, violet, 0, 4.69, z, 3.6, .025, .072)
    for (const x of [-4.75, 4.75]) {
      box(corridor, steel, x, 2.4, z, .21, 4.8, .32)
      box(corridor, glass, x, 2.4, z - 1.1, .06, 4.55, 1.9)
    }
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

  skyline(street, 5, compact ? 9 : 16)
  motorcycle(street)
  const streetDisplay = screen(street, 3.4, 2.69, -3.6, 3.1, 1.31)
  streetDisplay.rotation.y = -.18
  display(streetDisplay, experience.company, experience.role, 3.1, 1.31)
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
    const panel = screen(exhibit, x, 2.28, -2 - Math.abs(x) * .27, 2.8, 1.7)
    panel.rotation.y = -x * .14
    box(exhibit, black, x, .29, -.8 - Math.abs(x) * .27, 2.1, .58, 1.45)
    if (x === 0) display(panel, project.name, project.subtitle, 2.8, 1.7)
  }

  skyline(rooftop, -4, compact ? 13 : 23)
  box(rooftop, steel, 0, .88, -4.5, 15, .13, .17)
  box(rooftop, glass, 0, .48, -4.5, 15, .7, .085)
  box(rooftop, violet, 0, .99, -4.5, 15, .025, .06)
  return { lights }
}
