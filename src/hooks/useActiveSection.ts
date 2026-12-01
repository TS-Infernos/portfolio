import { useEffect, useState } from 'react'

export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState('home')

  useEffect(() => {
    const sections = ids.map(id => document.getElementById(id))
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const marker = Math.min(window.innerHeight * 0.32, 240)
        let current = ids[0]
        sections.forEach((section, index) => {
          if (section && section.getBoundingClientRect().top <= marker) current = ids[index]
        })
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 5) {
          current = ids[ids.length - 1]
        }
        setActive(current)
      })
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [ids])

  return active
}
