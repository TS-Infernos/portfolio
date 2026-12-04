import * as THREE from 'three'

export const PALETTE = {
  midnightNavy: '#080A16',
  deepIndigo: '#1A2038',
  darkNavy: '#060916',
  atmosphericIndigo: '#10132D',
  darkViolet: '#0A091B',
  lavender: '#BBAFFF',
  paleLavender: '#D9D0FF',
  coolBlue: '#6C91FC',
  softBlue: '#A9C7FF',
  violetLighting: '#5640A6',
  lavenderGlow: '#B998EA',
  coolEnvBlue: '#334C9B',
  blueEdgeLighting: '#4D84AA',
  warmArchitectural: '#F3DFC6',
  warmAmberLight: '#E8B884',
  kawasakiGreen: '#4CE022',
} as const

export interface MaterialLibrary {
  marbleFloor: THREE.MeshPhysicalMaterial
  corridorMarble: THREE.MeshPhysicalMaterial
  darkStone: THREE.MeshStandardMaterial
  brushedTitanium: THREE.MeshStandardMaterial
  warmMetal: THREE.MeshStandardMaterial
  glassWall: THREE.MeshPhysicalMaterial
  glassBalustrade: THREE.MeshPhysicalMaterial
  wetAsphalt: THREE.MeshStandardMaterial
  roadMarking: THREE.MeshStandardMaterial
  carbonFiber: THREE.MeshPhysicalMaterial
  h2rMirrorBlack: THREE.MeshPhysicalMaterial
  kawasakiGreenFrame: THREE.MeshPhysicalMaterial
  warmCeilingLight: THREE.MeshStandardMaterial
  lavenderTrimLight: THREE.MeshStandardMaterial
  blueEdgeLight: THREE.MeshStandardMaterial
  foliageLeaf: THREE.MeshStandardMaterial
  woodWarm: THREE.MeshStandardMaterial
  leatherDark: THREE.MeshStandardMaterial
  fabricLounge: THREE.MeshStandardMaterial
  facadeMaterials: { base: THREE.MeshStandardMaterial; emissive: THREE.Texture }[]
  monitorTextures: THREE.CanvasTexture[]
  galleryTextures: THREE.CanvasTexture[]
  h2rBadgeTexture: THREE.CanvasTexture
  kawasakiBadgeTexture: THREE.CanvasTexture
  envMap: THREE.Texture
  dispose: () => void
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  return [canvas, ctx]
}

function toTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (1664525 * state + 1013904223) >>> 0
    return state / 4294967296
  }
}

function createMarbleMaps(size: number, repeatX: number, repeatY: number) {
  const [albedoCanvas, aCtx] = makeCanvas(size, size)
  const [roughCanvas, rCtx] = makeCanvas(size, size)
  const rand = seededRandom(4109)

  aCtx.fillStyle = '#090C19'
  aCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#222222'
  rCtx.fillRect(0, 0, size, size)

  for (let i = 0; i < 18; i++) {
    const x = rand() * size
    const y = rand() * size
    const rad = size * (0.2 + rand() * 0.35)
    const grad = aCtx.createRadialGradient(x, y, 0, x, y, rad)
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(28, 35, 64, 0.28)' : 'rgba(18, 22, 42, 0.24)')
    grad.addColorStop(1, 'rgba(9, 12, 25, 0)')
    aCtx.fillStyle = grad
    aCtx.fillRect(0, 0, size, size)
  }

  for (let v = 0; v < 26; v++) {
    let x = rand() * size
    let y = rand() * size
    let angle = rand() * Math.PI * 2
    const warm = v % 3 === 0
    aCtx.strokeStyle = warm ? 'rgba(218, 185, 146, 0.16)' : 'rgba(187, 175, 255, 0.12)'
    aCtx.lineWidth = 0.8 + rand() * 1.8
    rCtx.strokeStyle = 'rgba(90, 90, 90, 0.38)'
    rCtx.lineWidth = aCtx.lineWidth + 0.6

    aCtx.beginPath()
    rCtx.beginPath()
    aCtx.moveTo(x, y)
    rCtx.moveTo(x, y)
    for (let s = 0; s < 14; s++) {
      angle += (rand() - 0.5) * 0.7
      x += Math.cos(angle) * (size * 0.06)
      y += Math.sin(angle) * (size * 0.06)
      aCtx.lineTo(x, y)
      rCtx.lineTo(x, y)
    }
    aCtx.stroke()
    rCtx.stroke()
  }

  const tiles = 4
  const step = size / tiles
  aCtx.strokeStyle = 'rgba(4, 5, 12, 0.75)'
  aCtx.lineWidth = Math.max(1.5, size / 256)
  rCtx.strokeStyle = '#999999'
  rCtx.lineWidth = aCtx.lineWidth
  for (let i = 1; i < tiles; i++) {
    const p = i * step
    aCtx.beginPath()
    aCtx.moveTo(p, 0)
    aCtx.lineTo(p, size)
    aCtx.moveTo(0, p)
    aCtx.lineTo(size, p)
    aCtx.stroke()

    rCtx.beginPath()
    rCtx.moveTo(p, 0)
    rCtx.lineTo(p, size)
    rCtx.moveTo(0, p)
    rCtx.lineTo(size, p)
    rCtx.stroke()
  }

  return {
    map: toTexture(albedoCanvas, repeatX, repeatY, true),
    roughnessMap: toTexture(roughCanvas, repeatX, repeatY, false),
  }
}

function createCarbonFiberMaps(size: number) {
  const dim = Math.min(size, 256)
  const [aCanvas, aCtx] = makeCanvas(dim, dim)
  const [bCanvas, bCtx] = makeCanvas(dim, dim)
  const cell = Math.max(8, Math.floor(dim / 16))

  aCtx.fillStyle = '#0D0F15'
  aCtx.fillRect(0, 0, dim, dim)
  bCtx.fillStyle = '#606060'
  bCtx.fillRect(0, 0, dim, dim)

  for (let y = 0; y < dim; y += cell) {
    for (let x = 0; x < dim; x += cell) {
      const diag = ((x / cell + y / cell) | 0) % 2 === 0
      const gradA = diag
        ? aCtx.createLinearGradient(x, y, x + cell, y)
        : aCtx.createLinearGradient(x, y, x, y + cell)
      gradA.addColorStop(0, '#10131B')
      gradA.addColorStop(0.5, '#272C38')
      gradA.addColorStop(1, '#0F1219')
      aCtx.fillStyle = gradA
      aCtx.fillRect(x, y, cell - 1, cell - 1)

      bCtx.fillStyle = diag ? '#B8B8B8' : '#787878'
      bCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2)
    }
  }

  return {
    map: toTexture(aCanvas, 8, 8, true),
    bumpMap: toTexture(bCanvas, 8, 8, false),
  }
}

function createWetAsphaltMaps(size: number) {
  const [aCanvas, aCtx] = makeCanvas(size, size)
  const [rCanvas, rCtx] = makeCanvas(size, size)
  const rand = seededRandom(8812)

  aCtx.fillStyle = '#0B0E1A'
  aCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#AEAEAE'
  rCtx.fillRect(0, 0, size, size)

  const speckCount = Math.floor(size * 3.5)
  for (let i = 0; i < speckCount; i++) {
    const x = rand() * size
    const y = rand() * size
    const shade = 14 + Math.floor(rand() * 20)
    aCtx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 10})`
    aCtx.fillRect(x, y, 2, 2)
  }

  for (let p = 0; p < 16; p++) {
    const x = rand() * size
    const y = rand() * size
    const rx = size * (0.08 + rand() * 0.16)
    const ry = size * (0.14 + rand() * 0.25)
    const grad = rCtx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry))
    grad.addColorStop(0, '#121212')
    grad.addColorStop(0.6, '#262626')
    grad.addColorStop(1, 'rgba(174, 174, 174, 0)')
    rCtx.fillStyle = grad
    rCtx.beginPath()
    rCtx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2)
    rCtx.fill()

    aCtx.fillStyle = 'rgba(6, 9, 20, 0.28)'
    aCtx.beginPath()
    aCtx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    aCtx.fill()
  }

  return {
    map: toTexture(aCanvas, 3, 28, true),
    roughnessMap: toTexture(rCanvas, 3, 28, false),
  }
}

function createSkyscraperFacade(size: number, variant: number) {
  const [aCanvas, aCtx] = makeCanvas(size, size)
  const [eCanvas, eCtx] = makeCanvas(size, size)
  const rand = seededRandom(1200 + variant * 137)

  aCtx.fillStyle = '#090D1C'
  aCtx.fillRect(0, 0, size, size)
  eCtx.fillStyle = '#000000'
  eCtx.fillRect(0, 0, size, size)

  const cols = 8
  const rows = 14
  const padX = size / cols
  const padY = size / rows

  const warmPalette = ['#F5DCBC', '#E7B98A', '#D9D0FF', '#A9C7FF', '#7B98FF']

  for (let r = 0; r < rows; r++) {
    const floorLitBias = 0.28 + rand() * 0.5
    for (let c = 0; c < cols; c++) {
      const x = c * padX + padX * 0.14
      const y = r * padY + padY * 0.18
      const w = padX * 0.72
      const h = padY * 0.64

      aCtx.fillStyle = '#151D36'
      aCtx.fillRect(x, y, w, h)

      const lit = rand() < floorLitBias
      if (lit) {
        const tone = warmPalette[Math.floor(rand() * warmPalette.length)]
        const intensity = 0.35 + rand() * 0.6
        aCtx.fillStyle = tone
        aCtx.globalAlpha = intensity * 0.65
        aCtx.fillRect(x, y, w, h)
        aCtx.globalAlpha = 1

        eCtx.fillStyle = tone
        eCtx.globalAlpha = intensity * 0.85
        eCtx.fillRect(x, y, w, h)
        eCtx.globalAlpha = 1
      }
    }
    aCtx.fillStyle = '#070A15'
    aCtx.fillRect(0, r * padY, size, padY * 0.14)
  }

  const map = toTexture(aCanvas, 1, 2, true)
  const emissive = toTexture(eCanvas, 1, 2, true)
  const base = new THREE.MeshStandardMaterial({
    map,
    emissiveMap: emissive,
    emissive: new THREE.Color('#FFFFFF'),
    emissiveIntensity: 0.92,
    roughness: 0.18,
    metalness: 0.78,
  })
  return { base, emissive }
}

function createWorkspaceMonitorTexture(variant: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 288)
  const rand = seededRandom(501 + variant * 43)

  ctx.fillStyle = '#0A0E1C'
  ctx.fillRect(0, 0, 512, 288)

  ctx.fillStyle = '#11172D'
  ctx.fillRect(0, 0, 96, 288)
  ctx.fillRect(96, 0, 416, 26)

  const colors = ['#BBAFFF', '#6C91FC', '#A9C7FF', '#58D68D', '#D9D0FF']
  for (let i = 0; i < 11; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#6C91FC' : '#323D66'
    ctx.fillRect(14, 42 + i * 18, 42 + ((i * 19) % 34), 6)
  }

  for (let line = 0; line < 18; line++) {
    const indent = (line % 4) * 14
    let cx = 114 + indent
    const cy = 44 + line * 13
    const segments = 2 + Math.floor(rand() * 4)
    for (let s = 0; s < segments; s++) {
      const segW = 24 + rand() * 72
      if (cx + segW > 460) break
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)]
      ctx.globalAlpha = 0.65 + rand() * 0.3
      ctx.fillRect(cx, cy, segW, 5)
      cx += segW + 8
    }
  }
  ctx.globalAlpha = 1

  ctx.fillStyle = '#182140'
  ctx.fillRect(468, 36, 36, 240)
  for (let m = 0; m < 26; m++) {
    ctx.fillStyle = m % 4 === 0 ? '#BBAFFF' : '#4C5E96'
    ctx.fillRect(472, 44 + m * 8, 12 + (m % 3) * 6, 3)
  }

  return toTexture(canvas, 1, 1, true)
}

function createGalleryArtTexture(variant: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320)
  const bg = ctx.createLinearGradient(0, 0, 512, 320)
  if (variant === 0) {
    bg.addColorStop(0, '#0D1330')
    bg.addColorStop(0.55, '#263878')
    bg.addColorStop(1, '#D6B08A')
  } else if (variant === 1) {
    bg.addColorStop(0, '#080C1F')
    bg.addColorStop(0.5, '#334C9B')
    bg.addColorStop(1, '#BBAFFF')
  } else {
    bg.addColorStop(0, '#10132D')
    bg.addColorStop(0.6, '#5640A6')
    bg.addColorStop(1, '#A9C7FF')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 512, 320)

  ctx.fillStyle = 'rgba(8, 10, 22, 0.72)'
  ctx.beginPath()
  ctx.moveTo(0, 245)
  ctx.lineTo(130, 175)
  ctx.lineTo(270, 215)
  ctx.lineTo(395, 160)
  ctx.lineTo(512, 205)
  ctx.lineTo(512, 320)
  ctx.lineTo(0, 320)
  ctx.closePath()
  ctx.fill()

  const glow = ctx.createRadialGradient(340, 120, 8, 340, 120, 160)
  glow.addColorStop(0, 'rgba(243, 223, 198, 0.75)')
  glow.addColorStop(1, 'rgba(243, 223, 198, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 512, 320)

  return toTexture(canvas, 1, 1, true)
}

function createDecalTexture(label: string, accent: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64)
  ctx.clearRect(0, 0, 256, 64)
  ctx.font = 'italic 700 38px "Segoe UI", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = accent
  ctx.fillText(label, 128, 34)
  const tex = toTexture(canvas, 1, 1, true)
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  return tex
}

function createNightEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const envScene = new THREE.Scene()
  const skyGeo = new THREE.SphereGeometry(50, 32, 20)
  const [canvas, ctx] = makeCanvas(512, 256)
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#040610')
  grad.addColorStop(0.45, '#101532')
  grad.addColorStop(0.68, '#2C3B78')
  grad.addColorStop(0.76, '#6452A8')
  grad.addColorStop(0.84, '#29223B')
  grad.addColorStop(1, '#060812')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 256)

  for (let i = 0; i < 14; i++) {
    const x = (i / 14) * 512 + 12
    const warm = i % 3 === 0
    ctx.fillStyle = warm ? 'rgba(243, 223, 198, 0.45)' : 'rgba(187, 175, 255, 0.35)'
    ctx.fillRect(x, 140, 14, 34)
  }

  const skyTex = toTexture(canvas, 1, 1, true)
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  envScene.add(new THREE.Mesh(skyGeo, skyMat))

  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()
  const target = pmrem.fromScene(envScene, 0.04)
  skyGeo.dispose()
  skyMat.dispose()
  skyTex.dispose()
  pmrem.dispose()
  return target.texture
}

export function createMaterialLibrary(
  renderer: THREE.WebGLRenderer,
  textureSize: number
): MaterialLibrary {
  const disposableTextures: THREE.Texture[] = []
  const disposableMaterials: THREE.Material[] = []

  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m)
    return m
  }
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTextures.push(t)
    return t
  }

  const marble = createMarbleMaps(textureSize, 6, 10)
  trackTex(marble.map)
  trackTex(marble.roughnessMap)

  const corridorMaps = createMarbleMaps(textureSize, 4, 14)
  trackTex(corridorMaps.map)
  trackTex(corridorMaps.roughnessMap)

  const carbon = createCarbonFiberMaps(textureSize)
  trackTex(carbon.map)
  trackTex(carbon.bumpMap)

  const asphalt = createWetAsphaltMaps(textureSize)
  trackTex(asphalt.map)
  trackTex(asphalt.roughnessMap)

  const envMap = createNightEnvironment(renderer)
  trackTex(envMap)

  const facadeMaterials = [0, 1, 2].map(v => {
    const f = createSkyscraperFacade(Math.min(textureSize, 512), v)
    if (f.base.map) trackTex(f.base.map)
    trackTex(f.emissive)
    trackMat(f.base)
    return f
  })

  const monitorTextures = [0, 1].map(v => trackTex(createWorkspaceMonitorTexture(v)))
  const galleryTextures = [0, 1, 2].map(v => trackTex(createGalleryArtTexture(v)))
  const h2rBadgeTexture = trackTex(createDecalTexture('H2R', '#E5EAFA'))
  const kawasakiBadgeTexture = trackTex(createDecalTexture('Kawasaki', '#D7DCEB'))

  const marbleFloor = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: marble.map,
      roughnessMap: marble.roughnessMap,
      roughness: 0.24,
      metalness: 0.12,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.25,
    })
  )

  const corridorMarble = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: corridorMaps.map,
      roughnessMap: corridorMaps.roughnessMap,
      roughness: 0.22,
      metalness: 0.14,
      clearcoat: 0.88,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.3,
    })
  )

  const darkStone = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111629',
      roughness: 0.62,
      metalness: 0.18,
    })
  )

  const brushedTitanium = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2A314A',
      roughness: 0.28,
      metalness: 0.88,
      envMapIntensity: 1.2,
    })
  )

  const warmMetal = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C7A17A',
      roughness: 0.26,
      metalness: 0.85,
      envMapIntensity: 1.15,
    })
  )

  const glassWall = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#93B2F6',
      transparent: true,
      opacity: 0.22,
      roughness: 0.06,
      metalness: 0.1,
      reflectivity: 0.9,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      depthWrite: false,
      envMapIntensity: 1.5,
    })
  )

  const glassBalustrade = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#A9C7FF',
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1,
      depthWrite: false,
      envMapIntensity: 1.4,
    })
  )

  const wetAsphalt = trackMat(
    new THREE.MeshStandardMaterial({
      map: asphalt.map,
      roughnessMap: asphalt.roughnessMap,
      roughness: 0.72,
      metalness: 0.12,
      envMapIntensity: 1.15,
    })
  )

  const roadMarking = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D9D0FF',
      emissive: '#334C9B',
      emissiveIntensity: 0.28,
      roughness: 0.48,
    })
  )

  const carbonFiber = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: carbon.map,
      bumpMap: carbon.bumpMap,
      bumpScale: 0.008,
      roughness: 0.26,
      metalness: 0.35,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
    })
  )

  const h2rMirrorBlack = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0D1018',
      roughness: 0.09,
      metalness: 0.78,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.85,
    })
  )

  const kawasakiGreenFrame = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: PALETTE.kawasakiGreen,
      roughness: 0.22,
      metalness: 0.55,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12,
      emissive: '#174A08',
      emissiveIntensity: 0.22,
    })
  )

  const warmCeilingLight = trackMat(
    new THREE.MeshStandardMaterial({
      color: PALETTE.warmArchitectural,
      emissive: PALETTE.warmAmberLight,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  )

  const lavenderTrimLight = trackMat(
    new THREE.MeshStandardMaterial({
      color: PALETTE.paleLavender,
      emissive: PALETTE.lavenderGlow,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    })
  )

  const blueEdgeLight = trackMat(
    new THREE.MeshStandardMaterial({
      color: PALETTE.softBlue,
      emissive: PALETTE.coolBlue,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    })
  )

  const foliageLeaf = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#22442B',
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  )

  const woodWarm = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#34241C',
      roughness: 0.46,
      metalness: 0.08,
    })
  )

  const leatherDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#151824',
      roughness: 0.42,
      metalness: 0.12,
    })
  )

  const fabricLounge = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4B4550',
      roughness: 0.85,
      metalness: 0.02,
    })
  )

  return {
    marbleFloor,
    corridorMarble,
    darkStone,
    brushedTitanium,
    warmMetal,
    glassWall,
    glassBalustrade,
    wetAsphalt,
    roadMarking,
    carbonFiber,
    h2rMirrorBlack,
    kawasakiGreenFrame,
    warmCeilingLight,
    lavenderTrimLight,
    blueEdgeLight,
    foliageLeaf,
    woodWarm,
    leatherDark,
    fabricLounge,
    facadeMaterials,
    monitorTextures,
    galleryTextures,
    h2rBadgeTexture,
    kawasakiBadgeTexture,
    envMap,
    dispose() {
      disposableMaterials.forEach(m => m.dispose())
      disposableTextures.forEach(t => t.dispose())
    },
  }
}
