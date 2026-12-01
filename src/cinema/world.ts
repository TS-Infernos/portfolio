import * as T from 'three'
import { createActor } from './Actor'
import { updateJourney } from './journey'
import { mouthOpening } from './speechMotion'
import { createEnvironment, sceneAnchors, spacing } from './environment'

const cameraX = [-1.48, -.25, -1.45, -1.25, .15, .25, -1.35]
const cameraY = [2.26, 2.26, 2.12, 1.70, 1.52, 2.46, 2.62]
const focusX = [.5, .1, 1.35, -.55, .07, 0, .65]
const lightColors = ['#B998EA', '#86B2ED', '#A793E8', '#A793E8', '#6C91FC', '#B998EA', '#86B2ED']

export function mountWorld(canvas: HTMLCanvasElement, onUnavailable: () => void) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' })
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.32

  const scene = new T.Scene()
  scene.fog = new T.FogExp2('#10132D', .048)
  const camera = new T.PerspectiveCamera(51, 1, .1, 74)
  const compact = window.matchMedia('(max-width: 768px)').matches
  renderer.shadowMap.enabled = !compact
  const environment = createEnvironment(scene, compact)
  const { lights, reflectors } = environment
  const actor = createActor(scene, () => {
    if (paused && !lost) draw(performance.now(), false)
  })
  const fill = new T.HemisphereLight('#DDD3FA', '#1A2038', 1.58)
  const key = new T.DirectionalLight('#B998EA', 2.05)
  key.position.set(3, 5, 5)
  key.castShadow = !compact
  key.shadow.mapSize.set(512, 512)
  key.shadow.normalBias = .035
  scene.add(fill, key, key.target)

  const anchors = sceneAnchors.map(id => document.getElementById(id))
  let offsets: number[] = []
  let frame = 0
  let previous = 0
  let sceneTime = 0
  let walking = 0
  let target = 0
  let position = 0
  let pointerX = 0
  let pointerY = 0
  let panX = 0
  let panY = 0
  let paused = false
  let lost = false
  let ratio = 1
  let sampled = 0
  let frameTime = 0
  let placed = false
  const interpolateLight = new T.Color()
  const nextLight = new T.Color()
  const look = new T.Vector3()
  const tracking = new T.Vector3()

  function onScroll() {
    const y = window.scrollY + Math.min(window.scrollY * .12, 105)
    const index = offsets.findIndex(offset => offset > y) - 1
    if (y >= offsets[offsets.length - 1]) target = offsets.length - 1
    else if (index >= 0) target = index + T.MathUtils.clamp((y - offsets[index]) / Math.max(1, offsets[index + 1] - offsets[index]), 0, 1)
    else target = 0
  }

  function measure() {
    offsets = anchors.map(element => (element?.getBoundingClientRect().top ?? 0) + window.scrollY)
    onScroll()
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    camera.aspect = Math.max(1, width) / Math.max(1, height)
    camera.fov = width <= 768 ? 62 : 51
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    measure()
    if (paused && !lost) draw(performance.now(), false)
  }

  function draw(now: number, sample: boolean) {
    const interval = previous ? (now - previous) / 1000 : .016
    const elapsed = Math.min(.12, interval)
    previous = now
    if (!placed) {
      position = target
      placed = true
    }
    const oldPosition = position
    position = T.MathUtils.damp(position, target, 4.1, elapsed)
    if (sample) sceneTime += elapsed
    const speed = Math.abs(position - oldPosition) * spacing / Math.max(.001, elapsed)
    walking = T.MathUtils.damp(walking, Math.min(1, speed / 1.2), 9, elapsed)
    updateJourney(actor, environment, position, sceneTime, walking, spacing, sample ? mouthOpening(now) : 0)
    panX = T.MathUtils.damp(panX, pointerX, 3.2, elapsed)
    panY = T.MathUtils.damp(panY, pointerY, 3.2, elapsed)
    const index = Math.min(Math.floor(position), sceneAnchors.length - 2)
    const mix = T.MathUtils.smoothstep(position - index, 0, 1)
    const blend = (stops: number[]) => T.MathUtils.lerp(stops[index], stops[index + 1], mix)
    const z = 7.35 - position * spacing
    const x = blend(cameraX) + panX * .49
    const y = blend(cameraY) + panY * .24
    camera.position.set(x, y, z)
    look.set(blend(focusX) + panX * .16, y - .42, z - 10)
    const chase = T.MathUtils.smoothstep(position, 3.15, 3.5) * (1 - T.MathUtils.smoothstep(position, 4.52, 4.98))
    const bike = environment.bike.root.position
    camera.position.lerp(tracking.set(bike.x + 3.25 + panX * .28, bike.y + 2.1 + panY * .19, bike.z + 6.45), chase)
    look.lerp(tracking.set(bike.x + 1.2, bike.y + 1.15, bike.z - 3.7), chase)
    camera.lookAt(look)
    key.color.copy(interpolateLight.set(lightColors[index]).lerp(nextLight.set(lightColors[index + 1]), mix))
    key.intensity = 2.05 + Math.sin(sceneTime * .48) * .08
    key.position.z = z
    key.target.position.z = z - 9
    lights.position.z = -(sceneTime * .65 % 4)
    const reflectionZone = Math.round(position) - 3
    reflectors.forEach((reflector, index) => {
      reflector.visible = ratio >= .95 && index === reflectionZone
    })
    renderer.render(scene, camera)
    if (sample && ++sampled > 28) frameTime += Math.min(.12, interval)
    if (sampled === 72) {
      if (frameTime / 44 > .024 && ratio > .76) {
        ratio = Math.max(.75, ratio * .77)
        resize()
        sampled = 0
        frameTime = 0
      }
    }
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    draw(now, true)
  }

  function sync() {
    cancelAnimationFrame(frame)
    previous = 0
    if (!paused && !lost && !document.hidden) frame = requestAnimationFrame(tick)
  }

  function move(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return
    pointerX = event.clientX / window.innerWidth * 2 - 1
    pointerY = event.clientY / window.innerHeight * 2 - 1
  }
  function center() { pointerX = pointerY = 0 }
  function contextLost(event: Event) {
    event.preventDefault()
    lost = true
    sync()
    onUnavailable()
  }

  ratio = Math.min(window.devicePixelRatio || 1, compact ? .92 : 1.45)
  const observer = new ResizeObserver(measure)
  observer.observe(document.querySelector('main') ?? document.body)
  resize()
  draw(performance.now(), false)
  window.addEventListener('resize', resize)
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('pointermove', move, { passive: true })
  window.addEventListener('blur', center)
  document.documentElement.addEventListener('pointerleave', center)
  document.addEventListener('visibilitychange', sync)
  canvas.addEventListener('webglcontextlost', contextLost)
  sync()

  return {
    setPaused(value: boolean) {
      paused = value
      sync()
    },
    dispose() {
      lost = true
      sync()
      observer.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('blur', center)
      document.documentElement.removeEventListener('pointerleave', center)
      document.removeEventListener('visibilitychange', sync)
      canvas.removeEventListener('webglcontextlost', contextLost)
      actor.dispose()
      const resources = new Set<T.BufferGeometry | T.Material>()
      scene.traverse(object => {
        if (!(object instanceof T.Mesh)) return
        resources.add(object.geometry)
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (material instanceof T.MeshBasicMaterial || material instanceof T.MeshStandardMaterial) material.map?.dispose()
          resources.add(material)
        }
        if (object instanceof T.InstancedMesh) object.dispose()
      })
      resources.forEach(resource => resource.dispose())
      reflectors.forEach(reflector => reflector.dispose())
      key.shadow.dispose()
      renderer.dispose()
    },
  }
}
