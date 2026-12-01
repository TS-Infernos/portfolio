import { useEffect } from 'react'
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import { Character } from '../cinema/Character'
import { CinematicWorld } from '../cinema/CinematicWorld'
import { asset } from '../data/assets'

export function Atmosphere({ paused, angle, onCharacterUnavailable }: {
  paused: boolean
  angle: number | null
  onCharacterUnavailable: () => void
}) {
  const reduced = useReducedMotion()
  const active = !paused && !reduced
  const { scrollY, scrollYProgress } = useScroll()
  const scroll = useSpring(scrollYProgress, { stiffness: 27, damping: 15 })
  const pointerX = useSpring(0, { stiffness: 55, damping: 22 })
  const pointerY = useSpring(0, { stiffness: 55, damping: 22 })
  const viewportHeight = useMotionValue(1)
  const distance = useTransform(() => Math.min(scrollY.get() / viewportHeight.get(), 1))
  const fieldX = useTransform(() => scroll.get() * 28 + pointerX.get() * 10)
  const fieldY = useTransform(() => scroll.get() * -18 + pointerY.get() * 8)
  const starX = useTransform(() => scroll.get() * -24 + pointerX.get() * 25)
  const starY = useTransform(() => scroll.get() * 24 + pointerY.get() * 18)
  useEffect(() => {
    const resize = () => viewportHeight.set(Math.max(1, window.innerHeight))
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [viewportHeight])

  useEffect(() => {
    if (!active) return
    const reset = () => {
      pointerX.set(0)
      pointerY.set(0)
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      pointerX.set(event.clientX / window.innerWidth * 2 - 1)
      pointerY.set(event.clientY / window.innerHeight * 2 - 1)
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', reset)
    window.addEventListener('blur', reset)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', reset)
      window.removeEventListener('blur', reset)
      reset()
    }
  }, [active, pointerX, pointerY])

  return <div className="atmosphere" data-paused={!active} aria-hidden="true">
    <motion.div className="atmosphere-parallax" style={active ? { x: fieldX, y: fieldY } : undefined}>
      <div className="atmosphere-field" />
      <div className="atmosphere-halo" />
    </motion.div>
    <motion.div className="atmosphere-parallax" style={active ? { x: starX, y: starY } : undefined}>
      <img className="galaxy-stars" src={asset('images/galaxy-stars.webp')} alt="" />
    </motion.div>
    <CinematicWorld paused={!active} />
    <Character active={active} angle={angle} onUnavailable={onCharacterUnavailable} />
    <motion.div className="atmosphere-scrim" style={{ opacity: distance }} />
    {active && <motion.div className="site-progress" style={{ scaleX: scrollYProgress }} />}
  </div>
}
