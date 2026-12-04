import * as THREE from 'three'
import type { MaterialLibrary } from '../materials'

export interface KawasakiH2RModel {
  root: THREE.Group
  chassis: THREE.Group
  steerAssembly: THREE.Group
  frontWheel: THREE.Group
  rearWheel: THREE.Group
  /** Anchors for 2-bone IK rider attachment */
  handlebarLeftAnchor: THREE.Object3D
  handlebarRightAnchor: THREE.Object3D
  footpegLeftAnchor: THREE.Object3D
  footpegRightAnchor: THREE.Object3D
  seatAnchor: THREE.Object3D
  helmetRestAnchor: THREE.Object3D
  dispose: () => void
}

/**
 * Builds a high-detail procedural Kawasaki Ninja H2R track hyperbike.
 * Faces +Z when yaw = 0 (aligned with scene coordinate convention).
 * Omits road headlights and street mirrors to accurately reflect the track-only H2R.
 */
export function createKawasakiH2R(materials: MaterialLibrary): KawasakiH2RModel {
  const root = new THREE.Group()
  root.name = 'KawasakiNinjaH2R'

  const chassis = new THREE.Group()
  root.add(chassis)

  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m)
    return m
  }

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111318',
      roughness: 0.84,
      metalness: 0.04,
    })
  )
  const alloyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#202636',
      roughness: 0.25,
      metalness: 0.86,
      envMapIntensity: 1.3,
    })
  )
  const goldForkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B89552',
      roughness: 0.22,
      metalness: 0.9,
      envMapIntensity: 1.4,
    })
  )
  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8E96A8',
      roughness: 0.24,
      metalness: 0.92,
      envMapIntensity: 1.4,
    })
  )
  const discSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#AEB6C6',
      roughness: 0.19,
      metalness: 0.94,
      envMapIntensity: 1.5,
    })
  )
  const caliperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#464C5E',
      roughness: 0.34,
      metalness: 0.78,
    })
  )
  const intakeScreenMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#060812',
      emissive: '#334C9B',
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.6,
      clearcoat: 1,
    })
  )
  const dashMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#091024',
      emissive: '#6C91FC',
      emissiveIntensity: 0.9,
      roughness: 0.15,
    })
  )
  const seatLeatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#141720',
      roughness: 0.72,
      metalness: 0.08,
    })
  )
  const h2rBadgeMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: materials.h2rBadgeTexture,
      transparent: true,
      depthWrite: false,
    })
  )
  const kawasakiBadgeMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: materials.kawasakiBadgeTexture,
      transparent: true,
      depthWrite: false,
    })
  )

  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1))
  const cylGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 20))
  const sphereGeo = trackGeo(new THREE.SphereGeometry(1, 18, 14))

  const place = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    rx = 0,
    ry = 0,
    rz = 0
  ) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.scale.set(sx, sy, sz)
    m.rotation.set(rx, ry, rz)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  const addTubeStrut = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    radius: number
  ) => {
    const curve = new THREE.LineCurve3(p1, p2)
    const geo = trackGeo(new THREE.TubeGeometry(curve, 1, radius, 10, false))
    const mesh = new THREE.Mesh(geo, mat)
    mesh.castShadow = true
    parent.add(mesh)
  }

  const buildWheel = (tireWidth: number, rimRadius: number, dualDisc: boolean) => {
    const wheelGroup = new THREE.Group()
    const tireGeo = trackGeo(new THREE.TorusGeometry(rimRadius + 0.068, tireWidth * 0.52, 18, 36))
    const tire = new THREE.Mesh(tireGeo, tireMat)
    tire.rotation.y = Math.PI / 2
    tire.castShadow = true
    tire.receiveShadow = true
    wheelGroup.add(tire)

    // Alloy rim barrel
    const rimGeo = trackGeo(new THREE.CylinderGeometry(rimRadius, rimRadius, tireWidth * 0.62, 24, 1, true))
    const rim = new THREE.Mesh(rimGeo, alloyMat)
    rim.rotation.z = Math.PI / 2
    wheelGroup.add(rim)

    // Kawasaki green pinstripe rim rings
    for (const side of [-1, 1]) {
      const ringGeo = trackGeo(new THREE.TorusGeometry(rimRadius, 0.0055, 8, 36))
      const ring = new THREE.Mesh(ringGeo, materials.kawasakiGreenFrame)
      ring.rotation.y = Math.PI / 2
      ring.position.x = side * (tireWidth * 0.31)
      wheelGroup.add(ring)
    }

    // 5-Y-spoke star hub
    place(wheelGroup, cylGeo, alloyMat, 0, 0, 0, 0.055, tireWidth * 0.72, 0.055, 0, 0, Math.PI / 2)
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2
      const spoke = new THREE.Mesh(boxGeo, alloyMat)
      spoke.scale.set(0.022, rimRadius * 1.92, 0.022)
      spoke.rotation.x = a
      wheelGroup.add(spoke)
    }

    // Brake disc(s)
    const discSides = dualDisc ? [-1, 1] : [-1]
    for (const side of discSides) {
      const discGeo = trackGeo(new THREE.RingGeometry(rimRadius * 0.42, rimRadius * 0.78, 28))
      const disc = new THREE.Mesh(discGeo, discSteelMat)
      disc.rotation.y = Math.PI / 2
      disc.position.x = side * (tireWidth * 0.43)
      wheelGroup.add(disc)
    }

    return wheelGroup
  }

  // Wheelbases (front axle +Z = 0.73, rear axle -Z = -0.72, tire outer radius ~0.315m)
  const wheelY = 0.315
  const rearAxleZ = -0.72
  const frontAxleZ = 0.73

  const rearWheel = buildWheel(0.195, 0.225, false)
  rearWheel.position.set(0, wheelY, rearAxleZ)
  chassis.add(rearWheel)

  // --- Steering Assembly (Front Fork, Wheel, Clip-on Handlebars, Fender, Calipers) ---
  const steerAssembly = new THREE.Group()
  steerAssembly.position.set(0, 0.93, 0.43)
  steerAssembly.rotation.x = 0.42 // ~24 deg sportbike rake
  chassis.add(steerAssembly)

  const frontWheel = buildWheel(0.135, 0.225, true)
  frontWheel.position.set(0, -0.68, 0.03)
  frontWheel.rotation.x = -0.42
  steerAssembly.add(frontWheel)

  // Inverted USD Gold Forks & Lower Stanchions
  for (const side of [-1, 1]) {
    place(steerAssembly, cylGeo, goldForkMat, side * 0.105, -0.24, 0, 0.026, 0.56, 0.026)
    place(steerAssembly, cylGeo, titaniumMat, side * 0.105, -0.54, 0, 0.02, 0.28, 0.02)
    // Radial front brake calipers
    place(steerAssembly, boxGeo, caliperMat, side * 0.075, -0.63, -0.06, 0.042, 0.088, 0.065)
  }
  // Upper & lower triple clamps
  place(steerAssembly, boxGeo, alloyMat, 0, 0.02, 0, 0.25, 0.028, 0.085)
  place(steerAssembly, boxGeo, alloyMat, 0, -0.2, 0, 0.24, 0.032, 0.08)
  // Carbon front mudguard
  place(steerAssembly, sphereGeo, materials.carbonFiber, 0, -0.49, 0.06, 0.082, 0.06, 0.25, 0.18, 0, 0)

  // Clip-on racing handlebars + grips + levers + digital TFT cockpit
  for (const side of [-1, 1]) {
    place(steerAssembly, cylGeo, alloyMat, side * 0.19, 0.015, -0.035, 0.013, 0.2, 0.013, 0.12, 0, side * 1.32)
    place(steerAssembly, cylGeo, tireMat, side * 0.24, 0.005, -0.055, 0.017, 0.11, 0.017, 0.12, 0, side * 1.32)
    // Brake / Clutch lever
    place(steerAssembly, boxGeo, titaniumMat, side * 0.215, 0.01, 0.01, 0.11, 0.012, 0.016, 0, -side * 0.24, 0)
  }
  // TFT racing instrument screen
  place(steerAssembly, boxGeo, dashMat, 0, 0.07, 0.055, 0.135, 0.068, 0.018, -0.45, 0, 0)

  // IK anchors on handlebars
  const handlebarLeftAnchor = new THREE.Object3D()
  handlebarLeftAnchor.position.set(0.245, 0.02, -0.055)
  steerAssembly.add(handlebarLeftAnchor)

  const handlebarRightAnchor = new THREE.Object3D()
  handlebarRightAnchor.position.set(-0.245, 0.02, -0.055)
  steerAssembly.add(handlebarRightAnchor)

  // --- Signature Kawasaki Green Tubular Trellis Frame ---
  const trellisNodes: [number, number, number][] = [
    [0.11, 0.92, 0.37],
    [0.16, 0.8, 0.14],
    [0.14, 0.65, 0.22],
    [0.17, 0.78, -0.14],
    [0.15, 0.56, -0.19],
    [0.11, 0.86, -0.45],
  ]
  for (const side of [-1, 1]) {
    const p = (idx: number) =>
      new THREE.Vector3(trellisNodes[idx][0] * side, trellisNodes[idx][1], trellisNodes[idx][2])
    addTubeStrut(chassis, materials.kawasakiGreenFrame, p(0), p(1), 0.014)
    addTubeStrut(chassis, materials.kawasakiGreenFrame, p(0), p(2), 0.014)
    addTubeStrut(chassis, materials.kawasakiGreenFrame, p(1), p(2), 0.013)
    addTubeStrut(chassis, materials.kawasakiGreenFrame, p(1), p(3), 0.014)
    addTubeStrut(chassis, materials.kawasakiGreenFrame, p(2), p(3), 0.013)
    addTubeStrut(chassis, materials.kawasakiGreenFrame, p(2), p(4), 0.013)
    addTubeStrut(chassis, materials.kawasakiGreenFrame, p(3), p(4), 0.014)
    addTubeStrut(chassis, materials.kawasakiGreenFrame, p(3), p(5), 0.012)
    addTubeStrut(chassis, materials.kawasakiGreenFrame, p(4), p(5), 0.012)
  }

  // --- Single-Sided Rear Swingarm, Rear Shock & Chain Drive ---
  place(chassis, boxGeo, alloyMat, 0.125, 0.35, -0.44, 0.055, 0.085, 0.58, -0.08, 0, 0)
  place(chassis, cylGeo, materials.kawasakiGreenFrame, 0, 0.53, -0.34, 0.036, 0.26, 0.036, 0.65, 0, 0)

  // --- Engine Block, Centrifugal Supercharger Volute & Radiator ---
  place(chassis, boxGeo, alloyMat, 0, 0.5, 0.05, 0.27, 0.28, 0.34)
  place(chassis, cylGeo, titaniumMat, -0.155, 0.56, -0.02, 0.078, 0.09, 0.078, 0, 0, Math.PI / 2)
  // Front curved radiator
  place(chassis, boxGeo, alloyMat, 0, 0.49, 0.36, 0.29, 0.24, 0.045, 0.26, 0, 0)

  // --- Angled Titanium / Carbon Megaphone Exhaust ---
  for (const h of [-0.09, -0.03, 0.03, 0.09]) {
    addTubeStrut(
      chassis,
      titaniumMat,
      new THREE.Vector3(h, 0.54, 0.22),
      new THREE.Vector3(h * 0.7, 0.26, 0.04),
      0.018
    )
  }
  addTubeStrut(
    chassis,
    titaniumMat,
    new THREE.Vector3(0.05, 0.25, 0.02),
    new THREE.Vector3(-0.18, 0.31, -0.42),
    0.026
  )
  // Angled megaphone muffler on right side (-X)
  place(chassis, cylGeo, titaniumMat, -0.21, 0.43, -0.66, 0.058, 0.46, 0.058, -1.06, -0.18, 0)
  place(chassis, cylGeo, materials.carbonFiber, -0.23, 0.52, -0.82, 0.062, 0.14, 0.062, -1.06, -0.18, 0)

  // --- Aerodynamic Carbon-Fiber & Mirror-Black H2R Fairing Bodywork ---
  // Sharp front nose cowl (NO street headlights, NO street mirrors)
  const noseProfile = new THREE.Shape()
  noseProfile.moveTo(0, 0.58)
  noseProfile.lineTo(0.42, 0.72)
  noseProfile.lineTo(0.86, 0.92)
  noseProfile.lineTo(0.95, 1.07)
  noseProfile.lineTo(0.56, 1.15)
  noseProfile.lineTo(0.32, 0.96)
  noseProfile.closePath()
  const noseGeo = trackGeo(
    new THREE.ExtrudeGeometry(noseProfile, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 3,
    })
  )
  noseGeo.translate(0, 0, -0.11)
  const noseMesh = new THREE.Mesh(noseGeo, materials.carbonFiber)
  noseMesh.rotation.y = -Math.PI / 2
  noseMesh.castShadow = true
  chassis.add(noseMesh)

  // Central Ram-Air intake & dark aero windscreen
  place(chassis, boxGeo, intakeScreenMat, 0, 0.87, 0.88, 0.17, 0.095, 0.12, 0.15, 0, 0)
  place(chassis, sphereGeo, materials.glassBalustrade, 0, 1.12, 0.62, 0.14, 0.14, 0.28, -0.58, 0, 0)

  // Signature H2R Upper & Lower Carbon Aerodynamic Winglets
  for (const side of [-1, 1]) {
    // Upper cowl winglets
    const upperWing = place(
      chassis,
      boxGeo,
      materials.carbonFiber,
      side * 0.255,
      1.01,
      0.56,
      0.21,
      0.014,
      0.13,
      0.18,
      side * 0.22,
      -side * 0.22
    )
    upperWing.castShadow = true
    // Green accent edge on winglet
    place(
      chassis,
      boxGeo,
      materials.kawasakiGreenFrame,
      side * 0.26,
      1.018,
      0.565,
      0.21,
      0.006,
      0.015,
      0.18,
      side * 0.22,
      -side * 0.22
    )
    // Lower side fairing winglets
    place(
      chassis,
      boxGeo,
      materials.carbonFiber,
      side * 0.23,
      0.79,
      0.52,
      0.16,
      0.014,
      0.11,
      0.14,
      side * 0.18,
      -side * 0.14
    )
    // Side fairing mirror-black body panels + H2R & Kawasaki decals
    place(
      chassis,
      boxGeo,
      materials.h2rMirrorBlack,
      side * 0.175,
      0.66,
      0.34,
      0.04,
      0.34,
      0.46,
      0.12,
      side * 0.08,
      0
    )
    const h2rDecal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.24, 0.06)), h2rBadgeMat)
    h2rDecal.position.set(side * 0.205, 0.77, 0.36)
    h2rDecal.rotation.y = (side * Math.PI) / 2
    chassis.add(h2rDecal)

    const kawaDecal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.25, 0.055)), kawasakiBadgeMat)
    kawaDecal.position.set(side * 0.202, 0.38, 0.2)
    kawaDecal.rotation.y = (side * Math.PI) / 2
    chassis.add(kawaDecal)
  }

  // Lower belly pan aerodynamic chin
  place(chassis, boxGeo, materials.carbonFiber, 0, 0.25, 0.18, 0.24, 0.12, 0.64, 0.06, 0, 0)

  // Sculpted Fuel Tank
  place(chassis, sphereGeo, materials.h2rMirrorBlack, 0, 0.96, 0.08, 0.185, 0.145, 0.32, 0.16, 0, 0)
  place(chassis, boxGeo, materials.kawasakiGreenFrame, 0, 1.09, 0.1, 0.04, 0.01, 0.36, 0.12, 0, 0)

  // Rider Seat & Sharp Upswept Tail Section
  place(chassis, boxGeo, seatLeatherMat, 0, 0.83, -0.28, 0.22, 0.075, 0.34, -0.06, 0, 0)
  place(chassis, sphereGeo, materials.carbonFiber, 0, 0.95, -0.62, 0.145, 0.085, 0.34, -0.32, 0, 0)
  place(chassis, boxGeo, materials.kawasakiGreenFrame, 0, 1.0, -0.68, 0.032, 0.012, 0.28, -0.32, 0, 0)

  // Rearset Footpegs & IK Anchors
  for (const side of [-1, 1]) {
    place(chassis, cylGeo, titaniumMat, side * 0.21, 0.44, -0.32, 0.014, 0.12, 0.014, 0, 0, Math.PI / 2)
  }
  const footpegLeftAnchor = new THREE.Object3D()
  footpegLeftAnchor.position.set(0.22, 0.46, -0.32)
  chassis.add(footpegLeftAnchor)

  const footpegRightAnchor = new THREE.Object3D()
  footpegRightAnchor.position.set(-0.22, 0.46, -0.32)
  chassis.add(footpegRightAnchor)

  const seatAnchor = new THREE.Object3D()
  seatAnchor.position.set(0, 0.85, -0.26)
  chassis.add(seatAnchor)

  const helmetRestAnchor = new THREE.Object3D()
  helmetRestAnchor.position.set(0, 1.14, 0.12)
  chassis.add(helmetRestAnchor)

  return {
    root,
    chassis,
    steerAssembly,
    frontWheel,
    rearWheel,
    handlebarLeftAnchor,
    handlebarRightAnchor,
    footpegLeftAnchor,
    footpegRightAnchor,
    seatAnchor,
    helmetRestAnchor,
    dispose() {
      geometries.forEach(g => g.dispose())
      localMaterials.forEach(m => m.dispose())
    },
  }
}
