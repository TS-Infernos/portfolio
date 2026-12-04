import { asset, hasAsset } from '../data/assets'

export const chapters = [
  { id: 'home', file: 'introduction' },
  { id: 'about', file: 'walking' },
  { id: 'skills', file: 'workspace' },
  { id: 'experience', file: 'bike-reveal' },
  { id: 'bike-mount', file: 'bike-mount' },
  { id: 'circuit', file: 'riding' },
  { id: 'contact', file: 'rooftop' },
] as const

const media = (file: string) => asset('videos/' + file)
export const introductionClip = hasAsset(media('introduction.mp4')) ? media('introduction.mp4') : undefined

export const footage = chapters.flatMap(({ id, file }) => {
  const cutout = id === 'home' && !introductionClip
  const src = media(cutout ? 'home-subject.webm' : file + '.mp4')
  const poster = media(cutout ? 'home-subject.webp' : file + '.webp')
  return hasAsset(src) ? [{ id, src, poster: hasAsset(poster) ? poster : undefined, cutout }] : []
})

export const hasFootage = (id: string) => footage.some(clip => clip.id === id)
