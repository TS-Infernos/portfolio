import { useEffect, useRef } from 'react'
import { useReducedMotion, useScroll, motion } from 'motion/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { CinemaEngine, CinemaStatus } from '../cinema/CinemaEngine'
import type { QualityMode } from '../cinema/quality'
import { asset } from '../data/assets'

gsap.registerPlugin(ScrollTrigger)

interface AtmosphereProps {
  paused: boolean
  qualityMode: QualityMode
  engineRef: React.MutableRefObject<CinemaEngine | null>
  onStatusChange: (status: CinemaStatus) => void
  onWebglUnavailable: (unavailable: boolean) => void
  webglUnavailable: boolean
}

export function Atmosphere({
  paused,
  qualityMode,
  engineRef,
  onStatusChange,
  onWebglUnavailable,
  webglUnavailable,
}: AtmosphereProps) {
  const reduced = Boolean(useReducedMotion())
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { scrollYProgress } = useScroll()

  useEffect(() => {
    if (reduced) return
    const canvas = canvasRef.current
    if (!canvas) return

    let disposed = false
    let engine: CinemaEngine | null = null
    let trigger: ScrollTrigger | null = null
    let observer: ResizeObserver | null = null

    const refresh = () => ScrollTrigger.refresh()

    void import('../cinema/CinemaEngine').then(({ CinemaEngine }) => {
      if (disposed) return
      engine = new CinemaEngine({
        canvas,
        initialQuality: qualityMode,
        onUnavailable: () => onWebglUnavailable(true),
        onStatusChange,
      })
      engineRef.current = engine

      // Hybrid GSAP ScrollTrigger + normalized page scroll mapping across the 7 connected scenes
      trigger = ScrollTrigger.create({
        start: 0,
        end: () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight),
        onUpdate: self => {
          engine?.setScrollProgress(self.progress)
        },
      })

      observer = new ResizeObserver(refresh)
      const main = document.querySelector('main')
      if (main) observer.observe(main)
      window.addEventListener('resize', refresh)
    })

    return () => {
      disposed = true
      observer?.disconnect()
      window.removeEventListener('resize', refresh)
      trigger?.kill()
      engine?.dispose()
      if (engineRef.current === engine) engineRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced])

  useEffect(() => {
    engineRef.current?.setPaused(paused)
  }, [paused, engineRef])

  useEffect(() => {
    engineRef.current?.setQualityMode(qualityMode)
  }, [qualityMode, engineRef])

  return (
    <div className="atmosphere" aria-hidden="true">
      {!reduced && !webglUnavailable ? (
        <canvas ref={canvasRef} className="cinema-webgl-canvas" />
      ) : (
        <div className="scene-camera">
          <img className="scene-still" src={asset('images/cinema-arrival.webp')} alt="" fetchPriority="high" />
        </div>
      )}
      <div className="scene-shade" />
      {!reduced && <motion.div className="site-progress" style={{ scaleX: scrollYProgress }} />}
    </div>
  )
}
