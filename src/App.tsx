import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import type { CinemaEngine, CinemaStatus } from './cinema/CinemaEngine'
import type { QualityMode } from './cinema/quality'
import { Atmosphere } from './components/Atmosphere'
import { CinemaHUD } from './components/CinemaHUD'
import { Navigation } from './components/Navigation'
import { Brand, Socials } from './components/shared'
import { person } from './data/portfolio'
import { Hero } from './sections/Hero'
import { Projects } from './sections/Projects'
import { About, Experience, Education, Credentials, Resume, Skills } from './sections/Profile'
import { Contact } from './sections/Contact'

export default function App() {
  const reducedMotion = Boolean(useReducedMotion())
  const engineRef = useRef<CinemaEngine | null>(null)
  const [paused, setPaused] = useState(false)
  const [qualityMode, setQualityMode] = useState<QualityMode>('auto')
  const [showSubtitles, setShowSubtitles] = useState(true)
  const [webglUnavailable, setWebglUnavailable] = useState(false)
  const [status, setStatus] = useState<CinemaStatus | null>(null)

  useLayoutEffect(() => {
    const id = window.location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
  }, [])

  const startExperience = () => {
    setPaused(false)
    const engine = engineRef.current
    if (!engine) return
    engine.audio.unlockAudio()
    engine.audio.setMuted(false)
    engine.audio.startIntroduction(true)
    engine.setAutoplay(true)
  }

  const togglePlay = () => {
    const engine = engineRef.current
    if (!engine) return
    if (paused) {
      setPaused(false)
      engine.setPaused(false)
      engine.setAutoplay(true)
      return
    }
    if (status?.autoplay) {
      engine.setAutoplay(false)
    } else {
      engine.audio.unlockAudio()
      engine.setAutoplay(true)
    }
  }

  const selectChapter = (anchorId: string, progress: number) => {
    const el = document.getElementById(anchorId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    } else {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      window.scrollTo({ top: progress * maxScroll, behavior: 'smooth' })
    }
  }

  return (
    <>
      <Atmosphere
        paused={paused}
        qualityMode={qualityMode}
        engineRef={engineRef}
        onStatusChange={setStatus}
        onWebglUnavailable={setWebglUnavailable}
        webglUnavailable={webglUnavailable}
      />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navigation />
      <main id="main" tabIndex={-1}>
        <Hero
          scenePaused={paused}
          toggleScene={() => setPaused(value => !value)}
          status={status}
          onStartExperience={startExperience}
          onPlayVoice={() => {
            engineRef.current?.audio.unlockAudio()
            engineRef.current?.audio.startIntroduction(true)
          }}
          onStopVoice={() => engineRef.current?.audio.stopIntroduction()}
          onVolumeChange={vol => engineRef.current?.audio.setVolume(vol)}
        />
        <About />
        <Education />
        <Skills />
        <Experience />
        <div className="cinema-passage" id="bike-mount" aria-hidden="true" />
        <div className="cinema-passage" id="circuit" aria-hidden="true" />
        <Projects />
        <Credentials />
        <Resume />
        <Contact />
      </main>
      <CinemaHUD
        status={status}
        webglUnavailable={webglUnavailable}
        reducedMotion={reducedMotion}
        qualityMode={qualityMode}
        showSubtitles={showSubtitles}
        onToggleSubtitles={() => setShowSubtitles(v => !v)}
        onStartExperience={startExperience}
        onTogglePlay={togglePlay}
        onReplay={() => {
          setPaused(false)
          engineRef.current?.replayExperience()
        }}
        onToggleMute={() => {
          const engine = engineRef.current
          if (!engine) return
          engine.audio.unlockAudio()
          engine.audio.setMuted(!engine.audio.isMuted())
        }}
        onChangeQuality={setQualityMode}
        onSelectChapter={selectChapter}
      />
      <footer className="footer">
        <div className="shell footer-inner">
          <div>
            <Brand footer />
            <p>{person.tagline}</p>
          </div>
          <Socials />
          <a className="button button-secondary" href="#home">
            <ArrowUp aria-hidden="true" />
            Back to Top
          </a>
          <small>
            © {new Date().getFullYear()} {person.brand}
          </small>
        </div>
      </footer>
    </>
  )
}
