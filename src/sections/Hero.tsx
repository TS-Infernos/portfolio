import { useEffect, useState } from 'react'
import { ArrowDown, BriefcaseBusiness, Pause, Play } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ResumeAction, Socials } from '../components/shared'
import { person } from '../data/portfolio'

const nameParts = person.name.split(' ')

export function Hero({ scenePaused, toggleScene, angle, setAngle, characterAvailable }: {
  scenePaused: boolean
  toggleScene: () => void
  angle: number | null
  setAngle: (value: number | null) => void
  characterAvailable: boolean
}) {
  const reduce = useReducedMotion()
  const [role, setRole] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused || reduce) return
    const timer = window.setInterval(() => setRole(index => (index + 1) % person.roles.length), 3400)
    return () => window.clearInterval(timer)
  }, [paused, reduce])

  return <section className="hero" id="home" aria-labelledby="hero-title">
    <div className="hero-layout shell">
      <div className="hero-copy">
        <div className="hero-heading">
          <p className="hero-greeting">Hello, I’m</p>
          <h1 id="hero-title">{nameParts.slice(0, -1).join(' ')} <span>{nameParts.at(-1)}</span></h1>
        </div>
        <p className="hero-brand">{person.brand} <span aria-hidden="true">/</span> {person.tagline}</p>
        <div className="roles">
          <span className="sr-only">{person.roles.join(', ')}</span>
          <div className="role-slot" aria-hidden="true">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={role} initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduce ? 0 : -8 }} transition={{ duration: .17 }}>{person.roles[role]}</motion.span>
            </AnimatePresence>
          </div>
          {!reduce && <button className="role-control icon-button" type="button" aria-label={paused ? 'Play role rotation' : 'Pause role rotation'} onClick={() => setPaused(!paused)}>
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>}
        </div>
        <p className="hero-intro">{person.intro}</p>
        <div className="actions hero-actions">
          <a className="button button-primary" href="#projects"><BriefcaseBusiness aria-hidden="true" />Explore My Work</a>
          <ResumeAction download />
        </div>
        <Socials />
      </div>
      <div className="hero-controls">
        <a className="scroll-link" href="#about"><ArrowDown aria-hidden="true" />Scroll to explore</a>
        <div className="hero-playback">
          {!reduce && <button className="button button-secondary" type="button" onClick={toggleScene}>
            {scenePaused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            {scenePaused ? 'Play background' : 'Pause background'}
          </button>}
          {characterAvailable && <label className="character-turn">
            <span>Character view</span>
            <input type="range" min="0" max="100" value={Math.round((angle ?? 0) * 100)}
              onChange={event => setAngle(Number(event.currentTarget.value) / 100)} />
          </label>}
          {angle !== null && <button className="button button-secondary" type="button" onClick={() => setAngle(null)}>Reset view</button>}
        </div>
      </div>
    </div>
  </section>
}

