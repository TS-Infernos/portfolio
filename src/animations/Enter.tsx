import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'

export function Enter({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  const element = useRef<HTMLDivElement>(null)
  const [entered, setEntered] = useState(false)
  useEffect(() => {
    if (reduce || !element.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setEntered(true)
      observer.disconnect()
    }, { threshold: .12 })
    observer.observe(element.current)
    return () => observer.disconnect()
  }, [reduce])
  const classes = [className, entered && 'enter-active'].filter(Boolean).join(' ')
  return <div ref={element} className={classes || undefined}>{children}</div>
}

export function Score({ value }: { value: number }) {
  const target = useRef<HTMLSpanElement>(null)
  const reduce = useReducedMotion()
  const [number, setNumber] = useState(value)
  useEffect(() => {
    const element = target.current
    if (reduce || !element) return
    let frame = 0
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const start = performance.now()
      const count = (now: number) => {
        const progress = Math.min((now - start) / 730, 1)
        setNumber(Math.round(value * (1 - (1 - progress) ** 3)))
        if (progress < 1) frame = requestAnimationFrame(count)
      }
      frame = requestAnimationFrame(count)
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value, reduce])
  return <strong>
    <span className="sr-only">{value} out of 100</span>
    <span ref={target} aria-hidden="true">{reduce ? value : number}<small>/100</small></span>
  </strong>
}
