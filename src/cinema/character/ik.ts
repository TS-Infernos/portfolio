import * as THREE from 'three'

const _ab = new THREE.Vector3()
const _dir = new THREE.Vector3()
const _pole = new THREE.Vector3()
const _perp = new THREE.Vector3()
const _delta = new THREE.Vector3()
const _up = new THREE.Vector3(0, 1, 0)

/**
 * Analytic two-bone inverse kinematics solver.
 * Computes the middle joint (elbow or knee) position given root, target, and pole hint.
 */
export function solveTwoBoneIK(
  root: THREE.Vector3,
  target: THREE.Vector3,
  poleHint: THREE.Vector3,
  len1: number,
  len2: number,
  outMid: THREE.Vector3,
  outEnd?: THREE.Vector3
) {
  _ab.subVectors(target, root)
  const rawDist = _ab.length()
  const maxReach = Math.max(0.001, len1 + len2 - 0.004)
  const minReach = Math.abs(len1 - len2) + 0.004
  const d = THREE.MathUtils.clamp(rawDist, minReach, maxReach)

  if (rawDist > 0.0001) {
    _dir.copy(_ab).divideScalar(rawDist)
  } else {
    _dir.set(0, -1, 0)
  }

  if (outEnd) {
    outEnd.copy(root).addScaledVector(_dir, d)
  }

  // Orthogonalize pole hint relative to root->target axis
  _pole.subVectors(poleHint, root)
  _perp.copy(_pole).addScaledVector(_dir, -_pole.dot(_dir))
  if (_perp.lengthSq() < 1e-6) {
    _perp.set(0, 0, 1)
    _perp.addScaledVector(_dir, -_perp.dot(_dir))
  }
  _perp.normalize()

  const cosA = THREE.MathUtils.clamp((d * d + len1 * len1 - len2 * len2) / (2 * d * len1), -1, 1)
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA))

  outMid
    .copy(root)
    .addScaledVector(_dir, len1 * cosA)
    .addScaledVector(_perp, len1 * sinA)
}

/**
 * Orients and scales an anatomical limb segment mesh between start and end joint positions.
 */
export function orientLimbSegment(
  mesh: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3,
  radiusX: number,
  radiusZ: number
) {
  _delta.subVectors(end, start)
  const len = Math.max(0.002, _delta.length())
  mesh.position.copy(start).lerp(end, 0.5)
  mesh.scale.set(radiusX, len, radiusZ)
  _delta.divideScalar(len)
  mesh.quaternion.setFromUnitVectors(_up, _delta)
}
