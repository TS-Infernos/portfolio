import files from 'virtual:portfolio-assets'

export const asset = (path: string) => `${import.meta.env.BASE_URL}assets/${path}`
const paths = new Set(files)

export function hasAsset(src: string) {
  return paths.has(decodeURIComponent(src.slice(import.meta.env.BASE_URL.length)))
}

export function gallery(folder: string) {
  const prefix = `assets/images/${folder}/`
  return files.filter(file => file.startsWith(prefix) && /\.(avif|webp|png|jpe?g|gif)$/i.test(file))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map(file => {
      const filename = file.split('/').at(-1)!
      const stem = filename.replace(/\.[^.]+$/, '')
      return { src: import.meta.env.BASE_URL + file.split('/').map(encodeURIComponent).join('/'), stem }
    })
}

export function assetTitle(stem: string) {
  const words = stem.replace(/[_-]+/g, ' ').replace(/([a-z])([0-9])/gi, '$1 $2').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}
