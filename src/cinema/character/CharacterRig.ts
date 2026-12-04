import * as THREE from 'three'
import { asset } from '../../data/assets'
import type { MaterialLibrary } from '../materials'
import { orientLimbSegment, solveTwoBoneIK } from './ik'

export interface CharacterPoseParams {
  /** World root position of character */
  worldPosition: THREE.Vector3
  /** Character facing yaw (radians, 0 = facing +Z) */
  yaw: number
  /** Pelvis vertical bob & crouch offset */
  pelvisOffsetY: number
  /** Forward torso lean (radians, positive = lean forward) */
  torsoPitch: number
  /** Lateral torso lean (radians, for motorcycle corner banking) */
  torsoRoll: number
  /** Torso twist (radians) */
  torsoYaw: number
  /** Head look offsets (radians) */
  headYaw: number
  headPitch: number
  /** Breathing phase (seconds) */
  time: number
  /** Speech mouth openness 0..1 */
  mouthOpen: number
  /** Blink amount 0..1 */
  blink: number
  /** Gait phase 0..2*PI and gait blend 0..1 */
  walkPhase: number
  walkWeight: number
  /** Riding blend 0..1 */
  rideWeight: number
  /** Optional world-space IK overrides for hands and feet */
  leftHandTarget?: THREE.Vector3
  rightHandTarget?: THREE.Vector3
  leftFootTarget?: THREE.Vector3
  rightFootTarget?: THREE.Vector3
  /** Helmet attachment state */
  helmetMode: 'hidden' | 'right-hand' | 'head' | 'bike-rest'
  helmetBlend?: number
  helmetRestPos?: THREE.Vector3
  /** Speaking gesture intensity 0..1 */
  gestureWeight: number
  /** Seated workspace posture blend 0..1 */
  sitWeight: number
}

export interface CharacterRig {
  root: THREE.Group
  headWorldPos: THREE.Vector3
  applyPose: (pose: CharacterPoseParams) => void
  dispose: () => void
}

const SKIN_TONE = '#B9846B'
const HAIR_COLOR = '#141319'
const SHIRT_COLOR = '#EAE9EC'
const TROUSER_COLOR = '#151822'
const SHOE_COLOR = '#0D1018'

export function createCharacterRig(
  materials: MaterialLibrary,
  onFaceTextureReady?: () => void
): CharacterRig {
  const root = new THREE.Group()
  root.name = 'TamilselvanCharacter'

  const geometries: THREE.BufferGeometry[] = []
  const localMaterials: THREE.Material[] = []
  const localTextures: THREE.Texture[] = []

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g)
    return g
  }
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m)
    return m
  }

  const sphereGeo = trackGeo(new THREE.SphereGeometry(1, 20, 16))
  const taperedLimbGeo = trackGeo(new THREE.CylinderGeometry(0.82, 1, 1, 16))
  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1))
  const torusGeo = trackGeo(new THREE.TorusGeometry(1, 0.24, 10, 20))

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: SKIN_TONE,
      roughness: 0.66,
      metalness: 0.02,
    })
  )
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: HAIR_COLOR,
      roughness: 0.8,
      metalness: 0.04,
    })
  )
  const shirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: SHIRT_COLOR,
      roughness: 0.74,
      metalness: 0.03,
    })
  )
  const collarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#DFDDE3',
      roughness: 0.68,
      metalness: 0.04,
    })
  )
  const trouserMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: TROUSER_COLOR,
      roughness: 0.68,
      metalness: 0.06,
    })
  )
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: SHOE_COLOR,
      roughness: 0.28,
      metalness: 0.14,
    })
  )
  const metalWatchMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9BA3B4',
      roughness: 0.22,
      metalness: 0.9,
      envMapIntensity: 1.3,
    })
  )
  const mouthCavityMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3B1B1E',
      roughness: 0.85,
    })
  )
  const visorMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#0C1222',
      roughness: 0.06,
      metalness: 0.45,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.8,
    })
  )

  const makeMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    castShadow = true
  ) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.scale.set(sx, sy, sz)
    m.castShadow = castShadow
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  // --- Skeleton Anchor Groups ---
  const pelvis = new THREE.Group()
  pelvis.position.set(0, 0.91, 0)
  root.add(pelvis)

  const torso = new THREE.Group()
  torso.position.set(0, 0.04, 0)
  pelvis.add(torso)

  const chest = new THREE.Group()
  chest.position.set(0, 0.24, 0)
  torso.add(chest)

  const neck = new THREE.Group()
  neck.position.set(0, 0.27, 0.01)
  chest.add(neck)

  const head = new THREE.Group()
  head.position.set(0, 0.11, 0.01)
  neck.add(head)

  // --- Pelvis / Belt / Trousers Bridge ---
  makeMesh(pelvis, sphereGeo, trouserMat, 0, -0.02, 0, 0.165, 0.105, 0.115)
  makeMesh(pelvis, sphereGeo, leatherMat, 0, 0.04, 0.002, 0.168, 0.025, 0.112)
  makeMesh(pelvis, boxGeo, metalWatchMat, 0, 0.042, 0.112, 0.044, 0.028, 0.012)

  // --- Torso / White Formal Shirt ---
  makeMesh(torso, taperedLimbGeo, shirtMat, 0, 0.13, 0, 0.195, 0.24, 0.125)
  makeMesh(chest, sphereGeo, shirtMat, 0, 0.09, 0.004, 0.215, 0.19, 0.128)
  // Shoulder caps
  for (const side of [-1, 1]) {
    makeMesh(chest, sphereGeo, shirtMat, side * 0.185, 0.18, 0, 0.072, 0.068, 0.068)
    // Folded formal shirt collar points
    const collar = makeMesh(chest, boxGeo, collarMat, side * 0.048, 0.245, 0.062, 0.056, 0.046, 0.02)
    collar.rotation.set(0.28, side * 0.35, -side * 0.36)
  }
  // Central shirt placket + subtle buttons
  makeMesh(torso, boxGeo, collarMat, 0, 0.22, 0.118, 0.022, 0.36, 0.01)
  for (let b = 0; b < 4; b++) {
    makeMesh(torso, sphereGeo, collarMat, 0, 0.1 + b * 0.085, 0.125, 0.007, 0.007, 0.004, false)
  }
  // Neck skin cylinder
  makeMesh(neck, taperedLimbGeo, skinMat, 0, 0.055, 0, 0.058, 0.12, 0.058)

  // --- Head, Ears, Curly Hair & Projected Identity Face ---
  makeMesh(head, sphereGeo, skinMat, 0, 0.095, 0.005, 0.096, 0.118, 0.1)
  // Jawline taper
  const jaw = makeMesh(head, sphereGeo, skinMat, 0, 0.028, 0.022, 0.072, 0.055, 0.078)
  jaw.rotation.x = 0.15
  // Ears
  for (const side of [-1, 1]) {
    makeMesh(head, sphereGeo, skinMat, side * 0.098, 0.088, -0.004, 0.017, 0.032, 0.02)
  }

  // Sculpted volumetric curly black hair matching ts.mp4
  makeMesh(head, sphereGeo, hairMat, 0, 0.17, -0.016, 0.105, 0.072, 0.108)
  makeMesh(head, sphereGeo, hairMat, 0, 0.125, -0.058, 0.098, 0.092, 0.072)
  for (let i = 0; i < 18; i++) {
    const t = i / 18
    const ang = t * Math.PI * 2
    const rx = Math.cos(ang) * (0.068 + (i % 3) * 0.012)
    const rz = Math.sin(ang) * (0.066 + ((i + 1) % 3) * 0.012) - 0.01
    const ry = 0.195 + Math.sin(i * 1.9) * 0.022
    if (rz > 0.05 && ry < 0.19) continue
    const curl = makeMesh(head, sphereGeo, hairMat, rx, ry, rz, 0.036, 0.034, 0.036)
    curl.rotation.set(i * 0.4, ang, i * 0.3)
  }

  // Curved UV-projected face patch from ts-poster.webp
  const faceGeo = trackGeo(new THREE.PlaneGeometry(0.165, 0.196, 18, 20))
  const posAttr = faceGeo.attributes.position
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i)
    const py = posAttr.getY(i)
    const nx = px / 0.105
    const ny = py / 0.126
    const curveZ = 0.094 * Math.sqrt(Math.max(0.05, 1 - nx * nx * 0.72 - ny * ny * 0.65))
    posAttr.setZ(i, curveZ)
  }
  faceGeo.computeVertexNormals()

  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.74,
      metalness: 0.02,
      transparent: true,
      alphaTest: 0.02,
      depthWrite: false,
    })
  )
  const facePatch = new THREE.Mesh(faceGeo, faceMat)
  facePatch.position.set(0, 0.092, 0.014)
  facePatch.visible = false
  head.add(facePatch)

  const loader = new THREE.TextureLoader()
  let disposed = false
  loader.load(
    asset('images/cinema-face.png'),
    tex => {
      if (disposed) {
        tex.dispose()
        return
      }
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 4
      localTextures.push(tex)
      faceMat.map = tex
      faceMat.needsUpdate = true
      facePatch.visible = true
      onFaceTextureReady?.()
    },
    undefined,
    () => {
      // If image load fails, clean fallback skin mesh remains visible
    }
  )

  // Subtle eyelids + speech viseme mouth overlay
  const eyelids = [-1, 1].map(side => {
    const lid = makeMesh(head, sphereGeo, skinMat, side * 0.033, 0.118, 0.101, 0.017, 0.002, 0.008, false)
    lid.visible = false
    return lid
  })
  const mouthViseme = makeMesh(head, sphereGeo, mouthCavityMat, 0, 0.052, 0.104, 0.018, 0.003, 0.006, false)
  mouthViseme.visible = false

  // --- Full-Face Black & Kawasaki-Green Racing Helmet ---
  const helmetGroup = new THREE.Group()
  makeMesh(helmetGroup, sphereGeo, materials.carbonFiber, 0, 0.108, 0.004, 0.132, 0.145, 0.146)
  // Chin bar
  const chinGuard = makeMesh(helmetGroup, boxGeo, materials.carbonFiber, 0, 0.032, 0.092, 0.158, 0.072, 0.105)
  chinGuard.rotation.x = 0.18
  // Aerodynamic dark visor
  const visor = makeMesh(helmetGroup, sphereGeo, visorMat, 0, 0.108, 0.048, 0.122, 0.058, 0.112)
  visor.scale.z = 1.06
  // Kawasaki green racing stripe & rear aero winglet
  makeMesh(helmetGroup, boxGeo, materials.kawasakiGreenFrame, 0, 0.242, -0.01, 0.026, 0.018, 0.18)
  const aeroTail = makeMesh(helmetGroup, boxGeo, materials.carbonFiber, 0, 0.195, -0.132, 0.11, 0.026, 0.075)
  aeroTail.rotation.x = -0.22
  helmetGroup.visible = false
  root.add(helmetGroup)

  // --- Articulated Arms (Upper = rolled white shirt sleeve, Lower = skin + watch on left) ---
  const arms = ([-1, 1] as const).map(side => {
    const upper = makeMesh(root, taperedLimbGeo, shirtMat, 0, 0, 0, 0.058, 1, 0.058)
    const elbowSleeveCuff = makeMesh(root, torusGeo, collarMat, 0, 0, 0, 0.054, 0.054, 0.024)
    const lower = makeMesh(root, taperedLimbGeo, skinMat, 0, 0, 0, 0.044, 1, 0.044)
    const hand = makeMesh(root, sphereGeo, skinMat, 0, 0, 0, 0.038, 0.05, 0.028)
    let watchBand: THREE.Mesh | undefined
    let watchFace: THREE.Mesh | undefined
    if (side === 1) {
      // Character's left wrist (+X when facing +Z)
      watchBand = makeMesh(root, torusGeo, leatherMat, 0, 0, 0, 0.042, 0.042, 0.024)
      watchFace = makeMesh(root, boxGeo, metalWatchMat, 0, 0, 0, 0.034, 0.016, 0.034)
    }
    return { side, upper, elbowSleeveCuff, lower, hand, watchBand, watchFace }
  })

  // --- Articulated Legs (Black tailored trousers + formal shoes) ---
  const legs = ([-1, 1] as const).map(side => {
    const thigh = makeMesh(root, taperedLimbGeo, trouserMat, 0, 0, 0, 0.082, 1, 0.084)
    const knee = makeMesh(root, sphereGeo, trouserMat, 0, 0, 0, 0.068, 0.068, 0.068)
    const shin = makeMesh(root, taperedLimbGeo, trouserMat, 0, 0, 0, 0.064, 1, 0.066)
    const shoeGroup = new THREE.Group()
    makeMesh(shoeGroup, sphereGeo, leatherMat, 0, 0.032, 0.055, 0.052, 0.036, 0.118)
    makeMesh(shoeGroup, boxGeo, leatherMat, 0, 0.014, 0.02, 0.095, 0.024, 0.22)
    root.add(shoeGroup)
    return { side, thigh, knee, shin, shoeGroup }
  })

  // Scratch vectors for pose calculation (zero GC allocation per frame)
  const _shoulder = new THREE.Vector3()
  const _wrist = new THREE.Vector3()
  const _elbow = new THREE.Vector3()
  const _armPole = new THREE.Vector3()
  const _hip = new THREE.Vector3()
  const _ankle = new THREE.Vector3()
  const _knee = new THREE.Vector3()
  const _legPole = new THREE.Vector3()
  const _handPos = new THREE.Vector3()
  const _tmpQuat = new THREE.Quaternion()
  const _euler = new THREE.Euler()
  const _rightHandWorld = new THREE.Vector3()
  const _headWorld = new THREE.Vector3()
  const headWorldPos = new THREE.Vector3()

  function applyPose(pose: CharacterPoseParams) {
    root.position.copy(pose.worldPosition)
    root.rotation.set(0, pose.yaw, 0)

    const breath = Math.sin(pose.time * 2.1) * 0.008
    const walkSin = Math.sin(pose.walkPhase)
    const walkCos = Math.cos(pose.walkPhase)

    // Pelvis motion: gentle vertical stride bounce + crouch during ride/sit
    const strideBob = Math.abs(walkCos) * 0.028 * pose.walkWeight
    pelvis.position.set(
      0,
      0.91 + pose.pelvisOffsetY + strideBob - pose.rideWeight * 0.16 - pose.sitWeight * 0.34,
      0
    )
    pelvis.rotation.set(
      pose.torsoPitch * 0.25,
      walkSin * 0.07 * pose.walkWeight,
      pose.torsoRoll * 0.45 - walkCos * 0.03 * pose.walkWeight
    )

    // Spine & Chest
    torso.rotation.set(
      pose.torsoPitch * 0.75 + (0.03 + breath * 0.5),
      pose.torsoYaw - walkSin * 0.11 * pose.walkWeight,
      pose.torsoRoll * 0.55
    )
    chest.scale.set(1 + breath * 0.8, 1, 1 + breath * 1.1)

    // Neck & Head
    neck.rotation.set(-pose.torsoPitch * 0.35 + pose.headPitch * 0.35, pose.headYaw * 0.35, -pose.torsoRoll * 0.35)
    head.rotation.set(-pose.torsoPitch * 0.35 + pose.headPitch * 0.65, pose.headYaw * 0.65, -pose.torsoRoll * 0.25)

    // Blinking & Lip Sync
    for (const lid of eyelids) {
      lid.visible = pose.blink > 0.12
      lid.scale.y = THREE.MathUtils.lerp(0.002, 0.013, pose.blink)
    }
    if (pose.mouthOpen > 0.03) {
      mouthViseme.visible = true
      mouthViseme.scale.set(0.016 + pose.mouthOpen * 0.005, 0.003 + pose.mouthOpen * 0.011, 0.007)
      jaw.position.y = 0.028 - pose.mouthOpen * 0.005
    } else {
      mouthViseme.visible = false
      jaw.position.y = 0.028
    }

    root.updateMatrixWorld(true)
    head.getWorldPosition(headWorldPos)

    // Update Legs via 2-bone IK
    for (const leg of legs) {
      const side = leg.side
      _hip.set(side * 0.1, -0.02, 0).applyMatrix4(pelvis.matrixWorld)

      const phase = pose.walkPhase + (side < 0 ? 0 : Math.PI)
      const strideZ = Math.sin(phase) * 0.36 * pose.walkWeight
      const liftY = Math.max(0, Math.cos(phase)) * 0.11 * pose.walkWeight

      if (pose.leftFootTarget && pose.rightFootTarget && pose.rideWeight > 0.01) {
        const targetWorld = side < 0 ? pose.rightFootTarget : pose.leftFootTarget
        _ankle.set(side * 0.115, 0.075 + liftY, strideZ).applyMatrix4(root.matrixWorld)
        _ankle.lerp(targetWorld, pose.rideWeight)
      } else if (pose.sitWeight > 0.01) {
        _ankle.set(side * 0.125, 0.075, 0.34).applyMatrix4(root.matrixWorld)
      } else {
        _ankle.set(side * 0.105, 0.075 + liftY, strideZ).applyMatrix4(root.matrixWorld)
      }

      // Knee pole forward along character facing (+outward on bike to avoid tank clipping)
      const kneeOut = side * (0.12 + pose.rideWeight * 0.19)
      _legPole.set(kneeOut, 0.56, 0.85).applyMatrix4(root.matrixWorld)
      solveTwoBoneIK(_hip, _ankle, _legPole, 0.43, 0.415, _knee)

      orientLimbSegment(leg.thigh, _hip, _knee, 0.08, 0.084)
      orientLimbSegment(leg.shin, _knee, _ankle, 0.062, 0.064)
      leg.knee.position.copy(_knee)

      // Position shoe cleanly at ankle
      leg.shoeGroup.position.copy(_ankle)
      leg.shoeGroup.position.y -= 0.07
      const footPitch = pose.walkWeight * Math.sin(phase - 0.5) * 0.25 * (liftY > 0.02 ? 1 : 0.2)
      _euler.set(footPitch + pose.rideWeight * 0.25, pose.yaw + side * pose.rideWeight * 0.12, 0, 'YXZ')
      leg.shoeGroup.quaternion.setFromEuler(_euler)
    }

    // Update Arms via 2-bone IK
    for (const arm of arms) {
      const side = arm.side
      _shoulder.set(side * 0.2, 0.175, 0).applyMatrix4(chest.matrixWorld)

      const armSwing = Math.sin(pose.walkPhase + (side < 0 ? Math.PI : 0))
      const gesture =
        pose.gestureWeight *
        (side > 0
          ? 0.6 + 0.4 * Math.sin(pose.time * 3.1)
          : 0.3 + 0.35 * Math.cos(pose.time * 2.4))

      // Default standing / walking / gesturing wrist target
      _wrist
        .set(
          side * (0.245 + gesture * 0.04),
          0.83 + pose.pelvisOffsetY + armSwing * 0.08 * pose.walkWeight + gesture * 0.26,
          0.08 + armSwing * 0.26 * pose.walkWeight + gesture * 0.24
        )
        .applyMatrix4(root.matrixWorld)

      if (pose.sitWeight > 0.01) {
        const sitHand = new THREE.Vector3(
          side * 0.23,
          0.74,
          side > 0 ? 0.29 : 0.36
        ).applyMatrix4(root.matrixWorld)
        _wrist.lerp(sitHand, pose.sitWeight)
      }

      if (pose.leftHandTarget && pose.rightHandTarget && pose.rideWeight > 0.01) {
        const bikeTarget = side < 0 ? pose.rightHandTarget : pose.leftHandTarget
        _wrist.lerp(bikeTarget, pose.rideWeight)
      }

      // Helmet pickup animation in right hand (side < 0)
      if (side < 0 && pose.helmetMode === 'right-hand') {
        const lift = pose.helmetBlend ?? 0
        const headTarget = _headWorld.copy(headWorldPos).add(new THREE.Vector3(0.14, 0.04, 0.06))
        _wrist.lerp(headTarget, THREE.MathUtils.smoothstep(lift, 0, 1))
      }

      _armPole
        .set(side * 0.46, 0.96, -0.45 + pose.rideWeight * 0.25)
        .applyMatrix4(root.matrixWorld)
      solveTwoBoneIK(_shoulder, _wrist, _armPole, 0.295, 0.27, _elbow)

      // Rolled-up formal sleeve ends 65% down upper-to-elbow / upper-forearm transition
      orientLimbSegment(arm.upper, _shoulder, _elbow, 0.056, 0.056)
      orientLimbSegment(arm.lower, _elbow, _wrist, 0.043, 0.043)

      // Rolled cuff ring near elbow
      arm.elbowSleeveCuff.position.copy(_elbow).lerp(_wrist, 0.16)
      _tmpQuat.setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        _handPos.subVectors(_wrist, _elbow).normalize()
      )
      arm.elbowSleeveCuff.quaternion.copy(_tmpQuat)

      arm.hand.position.copy(_wrist)
      arm.hand.quaternion.copy(root.quaternion)

      if (arm.watchBand && arm.watchFace) {
        arm.watchBand.position.copy(_elbow).lerp(_wrist, 0.84)
        arm.watchBand.quaternion.copy(_tmpQuat)
        arm.watchFace.position.copy(arm.watchBand.position).add(new THREE.Vector3(0, 0.024, 0).applyQuaternion(root.quaternion))
        arm.watchFace.quaternion.copy(root.quaternion)
      }

      if (side < 0) _rightHandWorld.copy(_wrist)
    }

    // Update Helmet Visibility & Position
    if (pose.helmetMode === 'hidden') {
      helmetGroup.visible = false
    } else if (pose.helmetMode === 'head') {
      helmetGroup.visible = true
      head.getWorldPosition(helmetGroup.position)
      head.getWorldQuaternion(helmetGroup.quaternion)
      helmetGroup.position.y -= 0.008
    } else if (pose.helmetMode === 'bike-rest' && pose.helmetRestPos) {
      helmetGroup.visible = true
      helmetGroup.position.copy(pose.helmetRestPos)
      helmetGroup.rotation.set(0, pose.yaw + 0.4, 0)
    } else if (pose.helmetMode === 'right-hand') {
      helmetGroup.visible = true
      const blend = THREE.MathUtils.smoothstep(pose.helmetBlend ?? 0, 0.25, 0.95)
      const handCarry = _handPos.copy(_rightHandWorld).add(new THREE.Vector3(0, -0.06, 0.03))
      head.getWorldPosition(_headWorld)
      helmetGroup.position.copy(handCarry).lerp(_headWorld, blend)
      head.getWorldQuaternion(_tmpQuat)
      helmetGroup.quaternion.copy(root.quaternion).slerp(_tmpQuat, blend)
    }
  }

  return {
    root,
    headWorldPos,
    applyPose,
    dispose() {
      disposed = true
      geometries.forEach(g => g.dispose())
      localMaterials.forEach(m => m.dispose())
      localTextures.forEach(t => t.dispose())
    },
  }
}
