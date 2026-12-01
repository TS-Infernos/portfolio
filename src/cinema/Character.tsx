import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react'
import { asset } from '../data/assets'

export function Character({ active, angle, onUnavailable }: {
  active: boolean
  angle: number | null
  onUnavailable: () => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const seekTarget = useRef(0)
  const lastSeek = useRef(0)
  const { scrollY } = useScroll()
  const about = useMotionValue(1)
  const contact = useMotionValue(Number.MAX_SAFE_INTEGER)
  const height = useMotionValue(1)

  useEffect(() => {
    function measure() {
      const top = (id: string) => (document.getElementById(id)?.getBoundingClientRect().top ?? 0) + window.scrollY
      about.set(Math.max(1, top('about')))
      contact.set(top('contact'))
      height.set(Math.max(1, window.innerHeight))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(document.querySelector('main') ?? document.body)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [about, contact, height])

  const intro = useTransform(() => Math.max(0, Math.min(1, scrollY.get() / about.get())))
  const smoothed = useSpring(intro, { stiffness: 100, damping: 26 })
  const finish = useTransform(() => Math.max(0, Math.min(1, (scrollY.get() - contact.get()) / height.get() + .72)))
  const opacity = useTransform(() => Math.max(
    1 - Math.max(0, intro.get() - .74) * 4.65,
    finish.get() * .52,
  ))
  const lift = useTransform(smoothed, [0, 1], [0, -23])
  const scale = useTransform(smoothed, [0, 1], [1, .96])
  const rotation = useTransform(() => intro.get() >= 1 && finish.get() > 0 ? finish.get() * .125 : smoothed.get())

  function seek() {
    const element = video.current
    if (!element || !Number.isFinite(element.duration) || element.seeking) return
    const time = seekTarget.current * Math.max(0, element.duration - .085)
    if (Math.abs(element.currentTime - time) < .04) {
      element.dataset.frame = 'true'
      return
    }
    element.currentTime = time
  }

  useEffect(() => {
    if (angle === null && !active) return
    seekTarget.current = angle ?? rotation.get()
    seek()
  }, [active, angle, rotation])

  useMotionValueEvent(rotation, 'change', progress => {
    if (!active || angle !== null) return
    seekTarget.current = progress
    const now = performance.now()
    if (now - lastSeek.current >= 32) {
      lastSeek.current = now
      seek()
    }
  })

  return <motion.div className="atmosphere-subject" style={active ? { opacity, y: lift, scale } : { opacity }}>
    <video
      ref={video}
      muted
      playsInline
      preload={active || angle !== null ? 'auto' : 'none'}
      poster={asset('videos/ts-poster.webp')}
      onLoadedData={seek}
      onSeeked={event => {
        event.currentTarget.dataset.frame = 'true'
        seek()
      }}
      onError={onUnavailable}
    >
      <source src={asset('videos/ts-turntable.mp4')} type="video/mp4" />
      <source src={asset('videos/ts.mp4')} type="video/mp4" />
    </video>
  </motion.div>
}
