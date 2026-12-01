import { useEffect, useRef, useState } from 'react'
import type { mountWorld } from './world'

export function CinematicWorld({ paused }: { paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<ReturnType<typeof mountWorld> | null>(null)
  const pauseState = useRef(paused)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    pauseState.current = paused
    world.current?.setPaused(paused)
  }, [paused])

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let disposed = false
    const frame = requestAnimationFrame(() => {
      void import('./world').then(({ mountWorld }) => {
        if (disposed) return
        const instance = mountWorld(element, () => {
          setReady(false)
          instance.dispose()
          world.current = null
        })
        world.current = instance
        instance.setPaused(pauseState.current)
        setReady(true)
      }).catch(() => { if (!disposed) setReady(false) })
    })
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      world.current?.dispose()
      world.current = null
    }
  }, [])

  return <canvas ref={canvas} className="cinematic-world" data-ready={ready} aria-hidden="true" />
}
