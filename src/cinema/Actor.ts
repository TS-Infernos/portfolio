import * as T from 'three'
import { asset } from '../data/assets'

const up = new T.Vector3(0, 1, 0)
const skin = '#956047'
const stride = .73

export function createActor(scene: T.Scene, onTextureReady: () => void) {
  const root = new T.Group()
  scene.add(root)
  const chest = new T.Group()
  const head = new T.Group()
  root.add(chest)
  chest.add(head)
  head.position.set(0, .62, .014)

  const sphere = new T.SphereGeometry(1, 18, 12)
  const rod = new T.CylinderGeometry(.91, 1, 1, 12)
  const mat = (color: string, roughness = .68) => new T.MeshStandardMaterial({ color, roughness })
  const shirt = mat('#ECE8E4')
  const seam = mat('#CBC7CD')
  const trousers = mat('#141721')
  const leather = mat('#10131C', .39)
  const flesh = mat(skin)
  const hair = mat('#17151A')
  const metal = mat('#8B929D', .28)

  function shape(parent: T.Object3D, material: T.Material, x: number, y: number, z: number,
    sx: number, sy: number, sz: number, geometry: T.BufferGeometry = sphere) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(sx, sy, sz)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }

  shape(chest, shirt, 0, .29, 0, .222, .295, .126)
  shape(chest, seam, 0, .30, .119, .012, .249, .012)
  shape(chest, leather, 0, .025, .003, .172, .027, .107)
  shape(chest, metal, 0, .025, .109, .036, .019, .006)
  shape(chest, flesh, 0, .55, .01, .062, .094, .064)
  for (const side of [-1, 1]) {
    const collar = shape(chest, shirt, side * .051, .505, .074, .055, .046, .046)
    collar.rotation.z = -side * .39
    shape(head, flesh, side * .112, .11, 0, .020, .041, .027)
  }
  shape(head, flesh, 0, .115, .012, .114, .142, .104)
  shape(head, hair, 0, .23, -.017, .122, .072, .114)
  for (let i = 0; i < 13; i++) {
    const angle = i * 2.4
    const wave = shape(head, hair, Math.cos(angle) * .086, .241 + i % 4 * .011, Math.sin(angle) * .075, .042, .051, .054)
    wave.rotation.z = Math.sin(angle) * .52
  }
  const helmet = new T.Group()
  head.add(helmet)
  shape(helmet, leather, 0, .14, .006, .151, .174, .144)
  shape(helmet, metal, 0, .153, .109, .113, .043, .054)
  shape(helmet, leather, 0, .047, .094, .11, .048, .069)
  helmet.visible = false

  const faceGeometry = new T.PlaneGeometry(.219, .238, 16, 18)
  const points = faceGeometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i)
    const y = points.getY(i)
    points.setZ(i, .018 + .103 * Math.sqrt(Math.max(.02, 1 - (x / .122) ** 2 - (y / .158) ** 2)))
  }
  const face = new T.Mesh(faceGeometry, new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  face.position.y = .122
  face.visible = false
  head.add(face)
  const source = new Image()
  let disposed = false
  source.onload = () => {
    if (disposed) return
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 144
    const context = canvas.getContext('2d')
    if (!context) return
    context.drawImage(source, 231, 150, 82, 102, 0, 0, 128, 144)
    const mask = context.createRadialGradient(0, 0, .74, 0, 0, 1)
    mask.addColorStop(0, '#fff')
    mask.addColorStop(1, '#fff0')
    context.globalCompositeOperation = 'destination-in'
    context.translate(64, 72)
    context.scale(64, 72)
    context.fillStyle = mask
    context.fillRect(-1, -1, 2, 2)
    const texture = new T.CanvasTexture(canvas)
    texture.colorSpace = T.SRGBColorSpace
    face.material.map = texture
    face.material.needsUpdate = true
    face.visible = true
    onTextureReady()
  }
  source.src = asset('videos/ts-poster.webp')

  const mouth = shape(head, mat('#49242A'), 0, .081, .123, .024, .006, .004)
  const eyes = [-1, 1].map(side => shape(head, flesh, side * .040, .153, .119, .022, .004, .003))
  const legs = [-1, 1].map(side => ({
    side,
    thigh: shape(root, trousers, 0, 0, 0, 1, 1, 1, rod),
    shin: shape(root, trousers, 0, 0, 0, 1, 1, 1, rod),
    jointCover: shape(root, trousers, 0, 0, 0, .070, .073, .070),
    shoe: shape(root, leather, 0, 0, 0, .067, .053, .128),
  }))
  const arms = [-1, 1].map(side => ({
    side,
    upper: shape(root, shirt, 0, 0, 0, 1, 1, 1, rod),
    lower: shape(root, flesh, 0, 0, 0, 1, 1, 1, rod),
    cuff: shape(root, side < 0 ? metal : flesh, 0, 0, 0, 1, 1, 1, rod),
    palm: shape(root, flesh, 0, 0, 0, .043, .056, .032),
  }))
  const delta = new T.Vector3()
  const mid = new T.Vector3()
  const a = new T.Vector3()
  const b = new T.Vector3()
  const bend = new T.Vector3()

  function limb(part: T.Mesh, start: T.Vector3, finish: T.Vector3, width: number, depth: number) {
    delta.subVectors(finish, start)
    part.position.copy(start).lerp(finish, .5)
    part.scale.set(width, Math.max(.001, delta.length()), depth)
    part.quaternion.setFromUnitVectors(up, delta.normalize())
  }

  function joint(start: T.Vector3, end: T.Vector3, first: number, second: number, direction: T.Vector3) {
    const axis = delta.subVectors(end, start)
    const distance = T.MathUtils.clamp(axis.length(), .025, first + second - .001)
    axis.normalize()
    const along = (first ** 2 - second ** 2 + distance ** 2) / (2 * distance)
    const height = Math.sqrt(Math.max(0, first ** 2 - along ** 2))
    bend.copy(direction).addScaledVector(axis, -direction.dot(axis)).normalize()
    return mid.copy(start).addScaledVector(axis, along).addScaledVector(bend, height)
  }

  const forward = new T.Vector3(0, 0, 1)
  const backward = new T.Vector3(0, 0, -1)
  const chestAxis = new T.Vector3(1, 0, 0)
  const shoeOffset = new T.Vector3(0, -.029, .047)
  const shoulder = new T.Vector3()
  const wrist = new T.Vector3()

  return {
    root,
    pose(distance: number, gait: number, riding: number, seconds: number, voice: number, mounting: number) {
      const bob = Math.sin(distance / stride * Math.PI * 4) * .014 * gait
      const hip = T.MathUtils.lerp(.94, .89, riding) + bob
      chest.position.set(0, hip, 0)
      chest.rotation.x = .035 + riding * .70
      chest.scale.y = 1 + Math.sin(seconds * 2.4) * .012 * (1 - gait)
      head.rotation.set(-riding * .36, Math.sin(seconds * .83) * .12 * (1 - riding), 0)
      const helmetFit = T.MathUtils.smoothstep(riding, .27, .77)
      helmet.visible = riding > .27
      helmet.position.set(.075 * (1 - helmetFit), -.43 * (1 - helmetFit), .19 * (1 - helmetFit))
      mouth.visible = voice > .06 && !helmet.visible
      mouth.scale.y = .003 + voice * .013
      const blink = seconds % 4.1 > 3.98
      for (const eye of eyes) eye.visible = blink && !helmet.visible
      for (const { side, thigh, shin, jointCover, shoe } of legs) {
        const phase = (distance / stride + (side > 0 ? .5 : 0)) % 1
        const swing = T.MathUtils.clamp((phase - .63) / .37, 0, 1)
        const offset = phase < .63 ? stride * (.315 - phase) : stride * (T.MathUtils.smoothstep(swing, 0, 1) - .5) * .63
        const lift = Math.sin(swing * Math.PI) * .12 * gait + (side > 0 ? mounting * .5 : 0)
        a.set(side * .098, hip, 0)
        b.set(side * (.097 + riding * .11), T.MathUtils.lerp(.081 + lift, .39, riding), T.MathUtils.lerp(offset * gait + (side > 0 ? mounting * .23 : 0), .24, riding))
        const knee = joint(a, b, .451, .427, forward)
        jointCover.position.copy(knee)
        limb(thigh, a, knee, .082, .084)
        limb(shin, knee, b, .066, .065)
        shoe.position.copy(b).add(shoeOffset)
        shoe.rotation.x = -.14 * Math.sin(swing * Math.PI) * gait - riding * .22
      }
      for (const { side, upper, lower, cuff, palm } of arms) {
        const swing = Math.cos(distance / stride * Math.PI * 2 + (side > 0 ? Math.PI : 0))
        shoulder.set(side * .2, .47, 0).applyAxisAngle(chestAxis, chest.rotation.x).add(chest.position)
        wrist.set(side * (.244 + .10 * riding), hip + .015 + riding * .30 + voice * .09, T.MathUtils.lerp(.03 - swing * .11 * gait + voice * .14, .76, riding))
        const elbow = joint(shoulder, wrist, .269, .248, backward)
        limb(upper, shoulder, elbow, .071, .068)
        limb(lower, elbow, wrist, .046, .043)
        limb(cuff, a.copy(wrist).lerp(elbow, .15), wrist, .047, .046)
        palm.position.copy(wrist)
      }
    },
    dispose() {
      disposed = true
      source.onload = null
    },
  }
}
