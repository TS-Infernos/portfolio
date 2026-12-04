import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { PALETTE, type MaterialLibrary } from '../materials'
import type { QualityProfile } from '../quality'

export interface AnimatedFoliage {
  group: THREE.Group
  phase: number
}

export interface WorldEnvironment {
  root: THREE.Group
  reflectors: Reflector[]
  update: (time: number, bikeZ: number) => void
  dispose: () => void
}

export function createWorldEnvironment(
  scene: THREE.Scene,
  materials: MaterialLibrary,
  quality: QualityProfile
): WorldEnvironment {
  const root = new THREE.Group()
  root.name = 'LuxuryWorld'
  scene.add(root)

  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []
  const reflectors: Reflector[] = []
  const foliageGroups: AnimatedFoliage[] = []
  const trafficStreaks: { mesh: THREE.Mesh; baseX: number; dir: number; speed: number; span: number }[] = []

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m)
    return m
  }

  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1))
  const cylGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 16))
  const leafGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.56, 5))

  const placeBox = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    receiveShadow = true,
    castShadow = false
  ) => {
    const m = new THREE.Mesh(boxGeo, mat)
    m.position.set(x, y, z)
    m.scale.set(sx, sy, sz)
    m.receiveShadow = receiveShadow
    m.castShadow = castShadow
    parent.add(m)
    return m
  }

  const addReflectiveInset = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    l: number
  ) => {
    if (!quality.reflectors) return
    const texW = Math.round(512 * quality.reflectorScale)
    const texH = Math.round(512 * quality.reflectorScale)
    const reflector = new Reflector(trackGeo(new THREE.PlaneGeometry(w, l)), {
      color: '#181E38',
      textureWidth: texW,
      textureHeight: texH,
      clipBias: 0.004,
    })
    reflector.rotation.x = -Math.PI / 2
    reflector.position.set(x, y, z)
    parent.add(reflector)
    reflectors.push(reflector)
  }

  const addPlanter = (parent: THREE.Object3D, x: number, y: number, z: number, scale = 1) => {
    const planterGroup = new THREE.Group()
    planterGroup.position.set(x, y, z)
    planterGroup.scale.setScalar(scale)
    parent.add(planterGroup)

    placeBox(planterGroup, materials.darkStone, 0, 0.34, 0, 1.05, 0.68, 1.05, true, true)
    placeBox(planterGroup, materials.warmMetal, 0, 0.68, 0, 1.09, 0.03, 1.09, false, false)
    // Subtle warm planter uplight strip
    placeBox(planterGroup, materials.warmCeilingLight, 0, 0.04, 0.535, 0.85, 0.03, 0.02, false, false)

    const crown = new THREE.Group()
    crown.position.set(0, 0.68, 0)
    planterGroup.add(crown)

    const frondCount = quality.tier === 'mobile' ? 7 : 12
    for (let i = 0; i < frondCount; i++) {
      const ang = (i / frondCount) * Math.PI * 2
      const frond = new THREE.Mesh(leafGeo, materials.foliageLeaf)
      frond.position.set(Math.cos(ang) * 0.2, 0.34 + (i % 3) * 0.14, Math.sin(ang) * 0.2)
      frond.rotation.set(Math.sin(ang) * 0.55, ang, Math.cos(ang) * 0.55)
      frond.scale.set(0.95, 1.15 + (i % 2) * 0.3, 0.35)
      frond.castShadow = quality.shadows
      crown.add(frond)
    }
    foliageGroups.push({ group: crown, phase: x * 0.7 + z * 0.2 })
  }

  const addArchitecturalBays = (
    parent: THREE.Object3D,
    zStart: number,
    bayCount: number,
    bayLength: number,
    halfWidth: number,
    height: number,
    includeLavenderTrim: boolean
  ) => {
    for (let i = 0; i < bayCount; i++) {
      const z = zStart - i * bayLength
      for (const side of [-1, 1]) {
        const x = side * halfWidth
        // Structural brushed titanium column + base plinth
        placeBox(parent, materials.brushedTitanium, x, height / 2, z, 0.26, height, 0.28, true, true)
        placeBox(parent, materials.darkStone, x, 0.14, z, 0.42, 0.28, 0.42, true, false)
        // Warm floor uplight beside structural column
        placeBox(parent, materials.warmCeilingLight, x - side * 0.24, 0.025, z, 0.08, 0.03, 0.22, false, false)
        // Curtain-wall glass span
        placeBox(parent, materials.glassWall, x, height / 2, z - bayLength * 0.5, 0.06, height - 0.18, bayLength - 0.3, false, false)
        // Horizontal architectural mullion bar
        placeBox(parent, materials.brushedTitanium, x, height * 0.54, z - bayLength * 0.5, 0.09, 0.07, bayLength - 0.24, false, false)
      }
      // Roof beam & recessed warm-white architectural ceiling strips
      placeBox(parent, materials.darkStone, 0, height + 0.12, z - bayLength * 0.5, halfWidth * 2 + 0.6, 0.24, bayLength, true, false)
      placeBox(parent, materials.brushedTitanium, 0, height - 0.04, z, halfWidth * 2, 0.16, 0.28, false, false)
      placeBox(parent, materials.warmCeilingLight, -halfWidth * 0.46, height - 0.02, z - bayLength * 0.5, 0.12, 0.03, bayLength * 0.72, false, false)
      placeBox(parent, materials.warmCeilingLight, halfWidth * 0.46, height - 0.02, z - bayLength * 0.5, 0.12, 0.03, bayLength * 0.72, false, false)
      if (includeLavenderTrim) {
        placeBox(parent, materials.lavenderTrimLight, -halfWidth + 0.25, height - 0.14, z - bayLength * 0.5, 0.05, 0.04, bayLength - 0.2, false, false)
        placeBox(parent, materials.lavenderTrimLight, halfWidth - 0.25, height - 0.14, z - bayLength * 0.5, 0.05, 0.04, bayLength - 0.2, false, false)
      }
    }
  }

  // =========================================================================
  // SCENE 01 — THE LUXURY ARRIVAL (z = +8 to z = -8)
  // =========================================================================
  const scene01 = new THREE.Group()
  root.add(scene01)

  placeBox(scene01, materials.marbleFloor, 0, -0.1, 0, 14, 0.2, 18, true, false)
  addReflectiveInset(scene01, 0, 0.004, 0, 10.5, 14)
  addArchitecturalBays(scene01, 6.5, 4, 3.6, 5.8, 5.4, true)
  addPlanter(scene01, -4.4, 0, 2.4, 1.05)
  addPlanter(scene01, 4.4, 0, 1.6, 1.05)
  addPlanter(scene01, -4.4, 0, -4.2, 1.0)
  addPlanter(scene01, 4.4, 0, -4.6, 1.0)

  // Warm-white architectural reception key light
  const arrivalLight = new THREE.PointLight(PALETTE.warmArchitectural, 26, 20, 1.6)
  arrivalLight.position.set(0, 4.6, 1.5)
  scene01.add(arrivalLight)

  // =========================================================================
  // SCENE 02 — WALKING THROUGH THE LUXURY CORRIDOR (z = -8 to z = -34)
  // =========================================================================
  const scene02 = new THREE.Group()
  root.add(scene02)

  placeBox(scene02, materials.corridorMarble, 0, -0.1, -21, 11.4, 0.2, 26.4, true, false)
  addReflectiveInset(scene02, 0, 0.004, -21, 7.6, 23)
  addArchitecturalBays(scene02, -8.5, 7, 3.6, 4.9, 4.8, true)

  // Lounge seating alcoves along corridor matching model.png Scene 02
  for (const zSeat of [-14.5, -24.5]) {
    placeBox(scene02, materials.fabricLounge, -3.55, 0.24, zSeat, 1.1, 0.44, 2.1, true, true)
    placeBox(scene02, materials.fabricLounge, -3.95, 0.56, zSeat, 0.28, 0.54, 2.1, true, true)
    placeBox(scene02, materials.darkStone, -2.55, 0.22, zSeat, 0.55, 0.44, 0.85, true, true)
    addPlanter(scene02, 3.7, 0, zSeat - 1.2, 0.95)
    addPlanter(scene02, -3.7, 0, zSeat - 3.6, 0.9)
  }

  const corridorWarmLight = new THREE.PointLight(PALETTE.warmArchitectural, 22, 22, 1.5)
  corridorWarmLight.position.set(0, 4.2, -19)
  scene02.add(corridorWarmLight)

  const corridorLavLight = new THREE.PointLight(PALETTE.lavenderGlow, 14, 18, 1.6)
  corridorLavLight.position.set(-1.5, 3.6, -28)
  scene02.add(corridorLavLight)

  // =========================================================================
  // SCENE 03 — THE DEVELOPER WORKSPACE SUITE (z = -34 to z = -50)
  // =========================================================================
  const scene03 = new THREE.Group()
  root.add(scene03)

  placeBox(scene03, materials.marbleFloor, 0, -0.1, -42, 13.5, 0.2, 16.4, true, false)
  addArchitecturalBays(scene03, -34, 4, 4.0, 5.6, 4.8, true)
  addPlanter(scene03, -4.3, 0, -39.5, 1.05)
  addPlanter(scene03, 4.4, 0, -46.5, 0.95)

  // Executive Desk & Dual-Monitor Studio Rig matching model.png Scene 03
  const deskGroup = new THREE.Group()
  deskGroup.position.set(2.1, 0, -41.8)
  deskGroup.rotation.y = -0.32
  scene03.add(deskGroup)

  // Tabletop & legs
  placeBox(deskGroup, materials.woodWarm, 0, 0.76, 0, 2.55, 0.06, 0.95, true, true)
  for (const lx of [-1.1, 1.1]) {
    placeBox(deskGroup, materials.brushedTitanium, lx, 0.38, 0, 0.08, 0.74, 0.72, true, true)
  }
  // Dual Wide Monitors (text-free IDE syntax graphics)
  for (const side of [-1, 1]) {
    const monX = side * 0.52
    const monGroup = new THREE.Group()
    monGroup.position.set(monX, 1.18, -0.24)
    monGroup.rotation.y = -side * 0.16
    deskGroup.add(monGroup)

    placeBox(monGroup, materials.darkStone, 0, 0, 0, 0.94, 0.54, 0.04, true, true)
    const screenMat = trackMat(
      new THREE.MeshBasicMaterial({ map: materials.monitorTextures[side < 0 ? 0 : 1] })
    )
    const screenMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.88, 0.48)), screenMat)
    screenMesh.position.set(0, 0, 0.022)
    monGroup.add(screenMesh)
    // Monitor stand arm
    placeBox(deskGroup, materials.brushedTitanium, monX * 0.85, 0.92, -0.3, 0.06, 0.3, 0.06, false, false)
  }

  // Mechanical Keyboard, Mouse, Studio Headphones & Desk Lamp
  placeBox(deskGroup, materials.darkStone, -0.05, 0.805, 0.18, 0.46, 0.022, 0.16, false, false)
  placeBox(deskGroup, materials.lavenderTrimLight, -0.05, 0.818, 0.18, 0.42, 0.005, 0.12, false, false)
  placeBox(deskGroup, materials.darkStone, 0.34, 0.805, 0.19, 0.08, 0.028, 0.12, false, false)
  // Desk Lamp
  placeBox(deskGroup, materials.brushedTitanium, -1.06, 1.05, -0.2, 0.04, 0.56, 0.04, false, false)
  placeBox(deskGroup, materials.warmCeilingLight, -0.96, 1.32, -0.14, 0.18, 0.04, 0.14, false, false)
  // Ergonomic Leather Task Chair
  const chair = new THREE.Group()
  chair.position.set(0.0, 0, 0.76)
  deskGroup.add(chair)
  placeBox(chair, materials.leatherDark, 0, 0.48, 0, 0.56, 0.08, 0.52, true, true)
  placeBox(chair, materials.leatherDark, 0, 0.88, 0.24, 0.5, 0.72, 0.09, true, true)
  placeBox(chair, materials.brushedTitanium, 0, 0.24, 0, 0.07, 0.46, 0.07, false, false)
  placeBox(chair, materials.brushedTitanium, 0, 0.04, 0, 0.54, 0.04, 0.54, false, false)

  const workspaceLight = new THREE.PointLight(PALETTE.warmArchitectural, 20, 14, 1.6)
  workspaceLight.position.set(1.2, 2.8, -41.5)
  scene03.add(workspaceLight)

  // =========================================================================
  // SCENE 04 — ARCHITECTURAL DRIVEWAY & BIKE REVEAL (z = -50 to z = -68)
  // =========================================================================
  const scene04 = new THREE.Group()
  root.add(scene04)

  placeBox(scene04, materials.darkStone, 0, -0.1, -59, 16, 0.2, 18.4, true, false)
  addReflectiveInset(scene04, -1.6, 0.004, -58.5, 8.2, 12.5)
  // Architectural glass portico overhang
  placeBox(scene04, materials.brushedTitanium, 0, 4.9, -54, 13.5, 0.24, 8, true, true)
  placeBox(scene04, materials.warmCeilingLight, -2.3, 4.76, -56.5, 4.2, 0.04, 0.18, false, false)
  addPlanter(scene04, -5.6, 0, -55, 1.15)
  addPlanter(scene04, 5.2, 0, -56.5, 1.15)

  // Dedicated Kawasaki Ninja H2R hero spotlight
  const bikeRevealSpot = new THREE.SpotLight(PALETTE.paleLavender, 55, 20, Math.PI / 5, 0.65, 1.4)
  bikeRevealSpot.position.set(-4.2, 5.6, -54.5)
  bikeRevealSpot.target.position.set(-2.3, 0.75, -58.5)
  scene04.add(bikeRevealSpot, bikeRevealSpot.target)

  // =========================================================================
  // SCENE 05 — CLOSED LUXURY NIGHT CITY CIRCUIT (z = -68 to z = -248)
  // =========================================================================
  const scene05 = new THREE.Group()
  root.add(scene05)

  // Main Wet Asphalt Viaduct Roadway
  placeBox(scene05, materials.wetAsphalt, 0, -0.1, -158, 12.5, 0.2, 182, true, false)
  addReflectiveInset(scene05, 0, 0.004, -158, 9.6, 174)

  // Raised Curbs, Brushed Steel Guardrails & Glass Windscreens
  for (const side of [-1, 1]) {
    placeBox(scene05, materials.darkStone, side * 5.9, 0.18, -158, 0.9, 0.36, 182, true, false)
    placeBox(scene05, materials.brushedTitanium, side * 5.65, 0.62, -158, 0.12, 0.1, 182, false, false)
    placeBox(scene05, materials.brushedTitanium, side * 5.65, 0.94, -158, 0.09, 0.08, 182, false, false)
    placeBox(scene05, materials.blueEdgeLight, side * 5.45, 0.04, -158, 0.04, 0.03, 182, false, false)
  }

  // Crisp Dashed Road Markings
  for (let z = -72; z >= -244; z -= 6.5) {
    placeBox(scene05, materials.roadMarking, 0, 0.006, z, 0.12, 0.008, 2.6, false, false)
  }

  // Modern Streetlamp Masts along Viaduct
  for (let i = 0; i < 16; i++) {
    const z = -74 - i * 11
    const side = i % 2 === 0 ? -1 : 1
    const x = side * 5.8
    placeBox(scene05, materials.brushedTitanium, x, 2.75, z, 0.14, 5.5, 0.14, false, false)
    placeBox(scene05, materials.brushedTitanium, x - side * 0.75, 5.45, z, 1.5, 0.1, 0.14, false, false)
    placeBox(scene05, materials.warmCeilingLight, x - side * 1.15, 5.38, z, 0.7, 0.04, 0.18, false, false)
  }

  // Architectural Overpass Portal / Underpass around z = -148
  placeBox(scene05, materials.darkStone, -7.2, 3.6, -148, 2.2, 7.2, 8.5, true, true)
  placeBox(scene05, materials.darkStone, 7.2, 3.6, -148, 2.2, 7.2, 8.5, true, true)
  placeBox(scene05, materials.brushedTitanium, 0, 7.1, -148, 16.8, 1.2, 8.5, true, true)
  placeBox(scene05, materials.lavenderTrimLight, 0, 6.45, -143.7, 12.2, 0.08, 0.08, false, false)

  // Roadside Trees & Landscaping along Viaduct Outer Decks
  for (let z = -80; z >= -236; z -= 26) {
    addPlanter(scene05, -6.9, 0.3, z, 1.15)
    addPlanter(scene05, 6.9, 0.3, z - 12, 1.15)
  }

  // Multi-Tiered Detailed Skyscrapers (NO plain single cubes!)
  const buildDetailedTower = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    variant: number
  ) => {
    const tower = new THREE.Group()
    tower.position.set(x, -6, z)
    parent.add(tower)

    const facade = materials.facadeMaterials[variant % materials.facadeMaterials.length].base

    // Tier 1: Podium Base
    const podiumH = Math.min(12, h * 0.22)
    placeBox(tower, materials.darkStone, 0, podiumH / 2, 0, w * 1.18, podiumH, d * 1.18, false, false)

    // Tier 2: Main Glazed Curtain-Wall Shaft
    const mainH = h * 0.56
    placeBox(tower, facade, 0, podiumH + mainH / 2, 0, w, mainH, d, false, false)

    // Vertical Titanium Architectural Fins / Mullions
    for (const fx of [-w * 0.48, 0, w * 0.48]) {
      placeBox(tower, materials.brushedTitanium, fx, podiumH + mainH / 2, d * 0.505, 0.24, mainH, 0.2, false, false)
    }

    // Tier 3: Setback Upper Penthouse Shaft + Illuminated Crown
    const upperH = h * 0.22
    const upperY = podiumH + mainH + upperH / 2
    placeBox(tower, facade, 0, upperY, 0, w * 0.72, upperH, d * 0.72, false, false)
    const crownY = podiumH + mainH + upperH
    const crownMat = variant % 2 === 0 ? materials.lavenderTrimLight : materials.blueEdgeLight
    placeBox(tower, crownMat, 0, crownY + 0.16, 0, w * 0.74, 0.24, d * 0.74, false, false)
    // Spire
    if (variant % 3 === 0) {
      placeBox(tower, materials.brushedTitanium, 0, crownY + 3.2, 0, 0.22, 6, 0.22, false, false)
    }
  }

  const totalTowers = quality.cityTowerCount
  for (let i = 0; i < totalTowers; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const row = Math.floor(i / 2)
    const z = -12 - row * (285 / Math.max(1, totalTowers * 0.5))
    const nearDist = 14 + (row % 3) * 8.5
    const x = side * nearDist
    const width = 7.5 + ((i * 3) % 5) * 1.6
    const depth = 7.5 + ((i * 5) % 4) * 1.8
    const height = 26 + ((i * 11) % 7) * 8.5
    buildDetailedTower(root, x, z, width, depth, height, i)
  }

  // Distant Automated City Light Streaks far outside the closed circuit
  const streakCount = quality.tier === 'mobile' ? 4 : 10
  for (let s = 0; s < streakCount; s++) {
    const dir = s % 2 === 0 ? 1 : -1
    const mesh = new THREE.Mesh(
      boxGeo,
      s % 2 === 0 ? materials.warmCeilingLight : materials.blueEdgeLight
    )
    const baseX = (s % 2 === 0 ? -1 : 1) * (24 + (s % 3) * 7)
    mesh.position.set(baseX, -2.5 + (s % 2) * 3, -95 - s * 16)
    mesh.scale.set(0.14, 0.08, 2.8)
    scene05.add(mesh)
    trafficStreaks.push({
      mesh,
      baseX,
      dir,
      speed: 14 + (s % 4) * 5,
      span: 140,
    })
  }

  // =========================================================================
  // SCENE 06 — LUXURY ARCHITECTURAL GALLERY (z = -248 to z = -274)
  // =========================================================================
  const scene06 = new THREE.Group()
  root.add(scene06)

  placeBox(scene06, materials.corridorMarble, 0, -0.1, -261, 14.5, 0.2, 26.4, true, false)
  addReflectiveInset(scene06, 0, 0.004, -261, 10.5, 22)
  addArchitecturalBays(scene06, -249, 6, 4.1, 6.2, 5.2, true)

  // Concentric Recessed Ceiling Light Halos matching model.png Scene 06
  for (const zHalo of [-255, -264]) {
    const haloGeo = trackGeo(new THREE.TorusGeometry(2.4, 0.05, 8, 48))
    const halo = new THREE.Mesh(haloGeo, materials.warmCeilingLight)
    halo.rotation.x = Math.PI / 2
    halo.position.set(0, 5.05, zHalo)
    scene06.add(halo)
  }

  // Clean Text-Free Illuminated Glass Showcase Monoliths matching model.png Scene 06
  for (let g = 0; g < 3; g++) {
    const gx = -3.8
    const gz = -253 - g * 6.2
    const monolith = new THREE.Group()
    monolith.position.set(gx, 0, gz)
    monolith.rotation.y = 0.42
    scene06.add(monolith)

    placeBox(monolith, materials.darkStone, 0, 0.35, 0, 2.35, 0.7, 0.35, true, true)
    placeBox(monolith, materials.brushedTitanium, 0, 1.55, 0, 2.45, 1.65, 0.14, true, true)
    placeBox(monolith, materials.lavenderTrimLight, 0, 2.4, 0, 2.48, 0.04, 0.16, false, false)

    const artMat = trackMat(new THREE.MeshBasicMaterial({ map: materials.galleryTextures[g % 3] }))
    const artPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.22, 1.42)), artMat)
    artPlane.position.set(0, 1.55, 0.075)
    monolith.add(artPlane)
  }
  addPlanter(scene06, 4.4, 0, -254, 1.05)
  addPlanter(scene06, 4.4, 0, -266, 1.05)

  // =========================================================================
  // SCENE 07 — FINAL LUXURY ROOFTOP DESTINATION (z = -274 to z = -304)
  // =========================================================================
  const scene07 = new THREE.Group()
  root.add(scene07)

  placeBox(scene07, materials.marbleFloor, 0, -0.1, -289, 18.5, 0.2, 30, true, false)
  addReflectiveInset(scene07, 0, 0.004, -289, 13.5, 22)

  // Perimeter Glass Balustrade overlooking panoramic nighttime skyline
  placeBox(scene07, materials.darkStone, 0, 0.16, -296.5, 18.2, 0.32, 0.42, true, false)
  placeBox(scene07, materials.glassBalustrade, 0, 0.78, -296.5, 18.0, 0.92, 0.05, false, false)
  placeBox(scene07, materials.warmMetal, 0, 1.26, -296.5, 18.2, 0.06, 0.1, false, false)
  for (let bx = -8; bx <= 8; bx += 2.6) {
    placeBox(scene07, materials.warmCeilingLight, bx, 0.04, -296.1, 0.22, 0.03, 0.1, false, false)
  }

  // Modern Glass Penthouse Lounge on Right (+X) matching model.png Scene 07
  const lounge = new THREE.Group()
  lounge.position.set(6.2, 0, -288)
  scene07.add(lounge)
  placeBox(lounge, materials.darkStone, 0, 3.85, 0, 5.2, 0.28, 9.6, true, true)
  placeBox(lounge, materials.lavenderTrimLight, -2.55, 3.72, 0, 0.12, 0.05, 9.4, false, false)
  placeBox(lounge, materials.glassWall, -2.4, 1.9, 0, 0.06, 3.6, 9.2, false, false)
  placeBox(lounge, materials.fabricLounge, 0.2, 0.36, 0, 1.4, 0.56, 3.4, true, true)
  placeBox(lounge, materials.warmCeilingLight, 0.6, 1.1, -2.1, 0.34, 0.26, 0.34, false, false)

  addPlanter(scene07, 3.2, 0, -294.2, 1.2)
  addPlanter(scene07, -5.6, 0, -294.2, 1.15)

  // Panoramic Distant City Skyline Ring beyond the Rooftop (-318..-360)
  const skylineRingCount = quality.tier === 'mobile' ? 10 : 18
  for (let k = 0; k < skylineRingCount; k++) {
    const angle = -Math.PI * 0.42 + (k / (skylineRingCount - 1)) * Math.PI * 0.84
    const dist = 46 + (k % 3) * 14
    const sx = Math.sin(angle) * dist
    const sz = -296 - Math.cos(angle) * dist
    const h = 30 + ((k * 7) % 6) * 11
    buildDetailedTower(scene07, sx, sz, 7 + (k % 3) * 2, 7 + (k % 2) * 2, h, k + 2)
  }

  const rooftopWarmLight = new THREE.PointLight(PALETTE.warmArchitectural, 26, 24, 1.5)
  rooftopWarmLight.position.set(3.2, 3.5, -288)
  scene07.add(rooftopWarmLight)

  // =========================================================================
  // ATMOSPHERIC NIGHT PARTICLES (Subtle Depth Dust / Mist Motes)
  // =========================================================================
  const pCount = quality.particleCount
  const pPositions = new Float32Array(pCount * 3)
  for (let i = 0; i < pCount; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 24
    pPositions[i * 3 + 1] = 0.4 + Math.random() * 6.5
    pPositions[i * 3 + 2] = 6 - Math.random() * 310
  }
  const pGeo = trackGeo(new THREE.BufferGeometry())
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3))
  const pMat = trackMat(
    new THREE.PointsMaterial({
      color: PALETTE.paleLavender,
      size: 0.055,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  )
  const particles = new THREE.Points(pGeo, pMat)
  root.add(particles)

  // Subtle Moving Starfield Dome
  const starCount = quality.tier === 'mobile' ? 160 : 420
  const starPos = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2
    const phi = Math.random() * Math.PI * 0.44
    const r = 180
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    starPos[i * 3 + 1] = r * Math.cos(phi) + 12
    starPos[i * 3 + 2] = -140 + r * Math.sin(phi) * Math.sin(theta)
  }
  const starGeo = trackGeo(new THREE.BufferGeometry())
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  const starMat = trackMat(
    new THREE.PointsMaterial({
      color: PALETTE.softBlue,
      size: 0.45,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  )
  const stars = new THREE.Points(starGeo, starMat)
  root.add(stars)

  return {
    root,
    reflectors,
    update(time: number, _bikeZ: number) {
      for (const f of foliageGroups) {
        f.group.rotation.z = Math.sin(time * 1.15 + f.phase) * 0.025
        f.group.rotation.x = Math.cos(time * 0.9 + f.phase) * 0.018
      }
      for (const streak of trafficStreaks) {
        const travel = ((time * streak.speed) % streak.span) * streak.dir
        streak.mesh.position.z = -158 + (streak.dir > 0 ? travel - streak.span * 0.5 : streak.span * 0.5 + travel)
        streak.mesh.position.x = streak.baseX
      }
      particles.position.y = Math.sin(time * 0.4) * 0.15
      stars.rotation.y = time * 0.004
    },
    dispose() {
      reflectors.forEach(r => r.dispose())
      geometries.forEach(g => g.dispose())
      localMaterials.forEach(m => m.dispose())
      scene.remove(root)
    },
  }
}
