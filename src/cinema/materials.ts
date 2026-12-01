import * as T from 'three'

export function stoneTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) return null
  const pixels = context.createImageData(256, 256)
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const index = (x + y * 256) * 4
      const u = x / 256 * Math.PI * 2
      const v = y / 256 * Math.PI * 2
      const cloud = Math.sin(2 * u + v + Math.sin(3 * v - u) * .5)
      const grain = Math.sin(u * 51 + v * 69) * 2
      const vein = Math.pow(Math.max(0, Math.cos(3 * u + 2 * v + cloud * 1.3 + Math.sin(2 * v) * .68)), 23)
      const intensity = 201 + 24 * cloud + grain - 62 * vein
      pixels.data[index] = intensity
      pixels.data[index + 1] = intensity + 6
      pixels.data[index + 2] = intensity + 15
      pixels.data[index + 3] = 255
    }
  }
  context.putImageData(pixels, 0, 0)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(3, 6)
  texture.anisotropy = 4
  return texture
}
