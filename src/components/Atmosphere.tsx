import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { chapters, footage } from '../cinema/footage'
import { asset } from '../data/assets'

export function Atmosphere({ paused }: { paused: boolean }) {
  const reduced = useReducedMotion()
  const active = !paused && !reduced
  const [chapter, setChapter] = useState('home')
  const [ready, setReady] = useState<Record<string, boolean>>({})
  const videoNodes = useRef(new Map<string, HTMLVideoElement>())
  const { scrollYProgress } = useScroll()
  const drift = useSpring(scrollYProgress, { stiffness: 37, damping: 17 })
  const x = useTransform(drift, [0, 1], ['0%', '-2%'])
  const scale = useTransform(drift, [0, .6, 1], [1.035, 1.085, 1.035])

  useEffect(() => {
    const root = document.querySelector('main')
    if (!root) return
    let frame = 0
    let current: HTMLVideoElement | undefined
    let lastSeek = 0
    let playingIntro = false
    let openingAvailable = window.scrollY < 8
    let maxScroll = 1
    let lastChapter = ''
    const nodes = new Map<string, HTMLVideoElement>()
    let marks: { id: string; start: number }[] = []

    function measure() {
      const viewport = window.innerHeight
      maxScroll = Math.max(1, document.documentElement.scrollHeight - viewport)
      marks = chapters.flatMap(({ id }) => {
        const section = document.getElementById(id)
        if (!section) return []
        const top = section.getBoundingClientRect().top + window.scrollY
        const lead = id === 'contact' ? Math.min(viewport * .28, 245) : Math.min(viewport * .18, 120)
        const start = Math.max(0, top - lead)
        return [{ id, start: id === 'contact' ? Math.min(start, Math.max(0, maxScroll - Math.min(viewport * .2, 160))) : start }]
      })
      schedule()
    }

    function update() {
      frame = 0
      if (document.hidden || marks.length === 0) return
      const top = window.scrollY
      if (top > 8) openingAvailable = false
      const following = marks.findIndex(mark => mark.start > top)
      const index = following === -1 ? marks.length - 1 : Math.max(0, following - 1)
      const mark = marks[index]
      if (lastChapter !== mark.id) {
        setChapter(mark.id)
        lastChapter = mark.id
      }
      const next = videoNodes.current.get(mark.id)
      if (current !== next) {
        current?.pause()
        current = next
        playingIntro = false
        lastSeek = 0
      }
      if (!next || !active || !Number.isFinite(next.duration)) return

      const cutout = footage.find(clip => clip.id === mark.id)?.cutout
      const end = cutout ? Math.min(6.9, next.duration - .08) : Math.max(0, next.duration - .08)
      if (cutout && openingAvailable) {
        if (next.currentTime >= end) {
          next.pause()
          return
        }
        if (!playingIntro) {
          playingIntro = true
          void next.play().catch(() => { openingAvailable = false })
        }
        return
      }
      next.pause()
      playingIntro = false
      const until = Math.min(maxScroll, marks[index + 1]?.start ?? maxScroll)
      const length = Math.max(1, until - mark.start)
      const target = Math.max(0, Math.min(1, (top - mark.start) / length)) * end
      const now = performance.now()
      if (next.seeking || Math.abs(next.currentTime - target) < .065) return
      if (now - lastSeek < 45) {
        schedule()
        return
      }
      lastSeek = now
      next.currentTime = target
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    function onVisibility() {
      if (document.hidden) current?.pause()
      playingIntro = false
      schedule()
    }
    function stopOpening(event: Event) {
      const video = event.currentTarget as HTMLVideoElement
      if (!playingIntro || video.currentTime < 6.9) return
      playingIntro = false
      video.pause()
    }
    for (const [id, video] of videoNodes.current) {
      nodes.set(id, video)
      video.addEventListener('loadeddata', schedule)
      video.addEventListener('seeked', schedule)
      if (id === 'home') video.addEventListener('timeupdate', stopOpening)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', schedule, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    measure()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', schedule)
      document.removeEventListener('visibilitychange', onVisibility)
      for (const video of nodes.values()) {
        video.pause()
        video.removeEventListener('loadeddata', schedule)
        video.removeEventListener('seeked', schedule)
        video.removeEventListener('timeupdate', stopOpening)
      }
    }
  }, [active])

  const current = footage.find(clip => clip.id === chapter)
  return <div className="atmosphere" data-chapter={chapter} aria-hidden="true">
    <motion.div className="scene-camera" style={active ? { x, scale } : undefined}>
      <img className="scene-still" src={asset('images/cinema-arrival.webp')} alt="" fetchPriority="high" />
      <img className="scene-still scene-rooftop" src={asset('images/cinema-rooftop.webp')} alt="" loading="lazy" />
    </motion.div>
    {footage.map(({ id, src, poster, cutout }) => <motion.video
      key={id}
      ref={video => { if (video) videoNodes.current.set(id, video); else videoNodes.current.delete(id) }}
      className={cutout ? 'scene-video scene-cutout' : 'scene-video'}
      style={!cutout && active ? { scale } : undefined}
      data-current={id === chapter && (!reduced ? ready[id] || !!poster : !!poster)}
      src={src}
      poster={poster}
      muted
      playsInline
      preload={id === chapter && !reduced ? 'auto' : 'none'}
      onLoadedData={() => setReady(values => ({ ...values, [id]: true }))}
      onError={() => setReady(values => ({ ...values, [id]: false }))}
    />)}
    <div className="scene-shade" />
    {active && <motion.div className="site-progress" style={{ scaleX: scrollYProgress }} />}
    {current?.cutout && <div className="scene-footlight" />}
  </div>
}
